import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { SKILLS, type SkillId } from '../src/config/skills';
import { Simulation } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;
const PRIORITY: SkillId[] = [
  'fast_escape', 'loss_shield', 'steady_hand', 'coffee', 'spirit_cap',
  'auto_report', 'read_receipt', 'desk_shift', 'slack_break', 'thermos',
  'intel_network', 'radar_pickup',
];

/** 简易启发式闪避 AI：用于数值平衡压测，不进入游戏代码 */
function aiInput(sim: Simulation, lookahead = 0.35, reactionNoise = 0): { dx: number; dy: number } {
  const candidates: Array<[number, number]> = [
    [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  const speed = GAME.PLAYER.SPEED * sim.playerSpeedMultiplier;
  let best = candidates[0];
  let bestScore = -Infinity;
  for (const [dx, dy] of candidates) {
    const len = Math.hypot(dx, dy) || 1;
    const px = Math.max(GAME.BOUNDS.left, Math.min(GAME.BOUNDS.right, sim.player.x + (dx / len) * speed * lookahead));
    const py = Math.max(GAME.BOUNDS.top, Math.min(GAME.BOUNDS.bottom, sim.player.y + (dy / len) * speed * lookahead));
    let score = -Math.hypot(px - GAME.WIDTH / 2, (py - 320) * 0.6) * 0.015;
    for (const p of sim.projectiles) {
      const bx = p.x + p.baseVx * sim.speedMultiplier * lookahead;
      const by = p.y + p.baseVy * sim.speedMultiplier * lookahead;
      const d = Math.hypot(px - bx, py - by) - (p.radius + GAME.PLAYER.HIT_RADIUS);
      score += Math.min(d, 80) * 0.5;
      if (d < 0) score -= 300;
    }
    for (const z of sim.zones) {
      const inside = z.shape === 'circle' && z.radius !== undefined
        ? Math.hypot(px - z.x, py - z.y) < z.radius + 12
        : z.rect !== undefined && px > z.rect.x - 12 && px < z.rect.x + z.rect.w + 12 &&
          py > z.rect.y - 12 && py < z.rect.y + z.rect.h + 12;
      if (inside) score -= 250;
    }
    for (const t of sim.telegraphs) {
      if (t.attack.zone?.shape === 'circle' && t.attack.zone.radius !== undefined) {
        const d = Math.hypot(px - t.targetX, py - t.targetY);
        if (d < t.attack.zone.radius + 12) score -= 90;
      } else if (t.attack.zone?.shape === 'rect') {
        const w = t.attack.zone.width ?? 150;
        const h = t.attack.zone.height ?? 96;
        if (Math.abs(px - t.targetX) < w / 2 + 10 && Math.abs(py - t.targetY) < h / 2 + 10) score -= 90;
      }
    }
    // 顺路拾取青绿补给
    for (const p of sim.pickups) {
      const d = Math.hypot(px - p.x, py - p.y);
      if (d < sim.pickupReach + 10) score += 85;
      else score += Math.max(0, 20 - d * 0.03);
    }
    if (reactionNoise > 0) {
      score += reactionNoise * Math.sin(sim.elapsed * 7.3 + dx * 2.1 + dy * 1.7);
    }
    if (score > bestScore) {
      bestScore = score;
      best = [dx, dy];
    }
  }
  return { dx: best[0], dy: best[1] };
}

function runBatch(lookahead: number, noise: number): number[] {
  const results: number[] = [];
  for (let seed = 1; seed <= 12; seed++) {
    const sim = new Simulation(seed * 1009);
    for (let i = 0; i < Math.round(300 / DT); i++) {
      if (sim.paused) {
        const pick = PRIORITY.find((id) => sim.pendingChoices.includes(id)) ?? sim.pendingChoices[0];
        sim.chooseSkill(pick);
      }
      sim.step(DT, aiInput(sim, lookahead, noise));
      sim.drainEvents();
      if (sim.dead) break;
    }
    results.push(Math.floor(sim.elapsed));
  }
  return results;
}

describe('阶段七：数值平衡模拟（12 个种子，两套反应模型）', () => {
  it('高反应模型可长期存活，验证「无限生存」可行', () => {
    const results = runBatch(0.35, 0);
    const median = [...results].sort((a, b) => a - b)[6];
    console.log('[高反应压测] 生存秒数:', results.join(', '), '| 中位数:', median);
    expect(results.every((s) => s >= 30)).toBe(true);
    expect(median).toBeGreaterThanOrEqual(120);
    expect(SKILLS.length).toBe(12);
  }, 30_000);

  it('普通反应模型（0.12s预判+操作抖动）分布在可玩区间', () => {
    const results = runBatch(0.12, 45);
    const sorted = [...results].sort((a, b) => a - b);
    const median = sorted[6];
    console.log('[普通反应压测] 生存秒数:', results.join(', '), '| 中位数:', median);
    expect(median).toBeGreaterThanOrEqual(30);
    expect(median).toBeLessThanOrEqual(240);
  }, 30_000);
});
