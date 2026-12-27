import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { ATTACKS } from '../src/config/attacks';
import { SKILL_MAX_LEVEL, SKILL_SETS, SKILLS, type SkillId } from '../src/config/skills';
import { Simulation } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;

function step(sim: Simulation, seconds: number, input = { dx: 0, dy: 0 }): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) sim.step(DT, input);
}

/** 推进至下一次升级事件；全部满级时返回空数组 */
function reachUpgrade(sim: Simulation): SkillId[] {
  for (let i = 0; i < 60 * 35; i++) {
    sim.invuln = 1;
    sim.step(DT, { dx: 0, dy: 0 });
    const events = sim.drainEvents();
    if (events.some((e) => e.type === 'pool_empty')) return [];
    if (sim.paused) return [...sim.pendingChoices];
  }
  return [];
}

describe('阶段四：每30秒三选一、12项可升级能力与三套组', () => {
  it('每 30 秒暂停三选一，暂停期间计时与冷却完全冻结', () => {
    const sim = new Simulation(21);
    const choices = reachUpgrade(sim);
    expect(sim.paused).toBe(true);
    expect(sim.elapsed).toBeGreaterThanOrEqual(30);
    expect(choices.length).toBe(3);
    expect(new Set(choices).size).toBe(3);
    // 三张卡尽量覆盖不同套组
    const sets = choices.map((id) => SKILLS.find((s) => s.id === id)!.set);
    expect(new Set(sets).size).toBeGreaterThanOrEqual(2);

    const frozenTime = sim.elapsed;
    sim.cooldowns.set('auto_report', 5);
    step(sim, 5);
    expect(sim.elapsed).toBe(frozenTime);
    expect(sim.cooldowns.get('auto_report')).toBe(5);

    expect(sim.chooseSkill(choices[0])).toBe(true);
    expect(sim.paused).toBe(false);
    expect(sim.skillLevels.get(choices[0])).toBe(1);
    sim.cooldowns.set('auto_report', 5);
    step(sim, 1);
    expect(sim.elapsed).toBeGreaterThan(frozenTime + 0.9);
    expect((sim.cooldowns.get('auto_report') ?? 0)).toBeLessThan(5);
  });

  it('同一能力可连续升级至 Lv3，满级后不再出现在卡池，池空改回精神', () => {
    const sim = new Simulation(22);
    let upgrades = 0;
    let poolEmpty = false;
    for (let round = 0; round < 42; round++) {
      const choices = reachUpgrade(sim);
      if (choices.length === 0) {
        poolEmpty = true;
        break;
      }
      // 优先把第一张卡反复升满，验证升级可用
      const pick = choices.includes('fast_escape') ? 'fast_escape' : choices[0];
      expect(sim.chooseSkill(pick)).toBe(true);
      expect(sim.skillLevels.get(pick)).toBeLessThanOrEqual(SKILL_MAX_LEVEL);
      upgrades++;
    }
    expect(upgrades).toBeGreaterThanOrEqual(30);
    expect(poolEmpty).toBe(true);
    expect([...sim.skillLevels.values()].every((lv) => lv === SKILL_MAX_LEVEL)).toBe(true);
    expect(sim.skills.size).toBe(12);

    // 隔离周期回血，仅验证池空时 +10 精神且不超过上限
    sim.cooldowns.set('coffee', 999);
    sim.cooldowns.set('slack_break', 999);
    const internals = sim as unknown as { nextPickupAt: number; vitalityRegenTimer: number };
    internals.nextPickupAt = 1e9;
    internals.vitalityRegenTimer = 1e9;
    sim.pickups = [];
    sim.spirit = 80;
    reachUpgrade(sim);
    expect(sim.spirit).toBeCloseTo(96, 3); // 80 + 10(池空) × 1.6(续命4件)
  });

  it('熟练跑路升级：Lv1 +12%、Lv2 +20%、Lv3 +28% 移速', () => {
    for (const [lv, expected] of [[1, 1.12], [2, 1.20], [3, 1.28]] as const) {
      const base = new Simulation(27);
      const fast = new Simulation(27);
      fast.setSkillLevel('fast_escape', lv);
      step(fast, 1, { dx: 1, dy: 0 });
      step(base, 1, { dx: 1, dy: 0 });
      expect((fast.player.x - GAME.WIDTH / 2) / (base.player.x - GAME.WIDTH / 2)).toBeCloseTo(expected, 3);
    }
  });

  it('Loss护盾升级：冷却 20 / 16 / 12 秒，抵挡一次伤害', () => {
    const sim = new Simulation(23);
    for (const [lv, cd] of [[1, 20], [2, 16], [3, 12]] as const) {
      sim.setSkillLevel('loss_shield', lv);
      sim.invuln = 0;
      sim.cooldowns.set('loss_shield', 0);
      expect(sim.shieldReady).toBe(true);
      sim.projectiles.push({
        id: 5555 + lv, x: sim.player.x, y: sim.player.y,
        baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0,
      });
      sim.step(DT, { dx: 0, dy: 0 });
      expect(sim.spirit).toBe(100);
      expect(sim.hits).toBe(0);
      expect(sim.shieldReady).toBe(false);
      expect(sim.cooldowns.get('loss_shield')).toBeCloseTo(cd, 3);
    }
    expect(sim.drainEvents().filter((e) => e.type === 'shield_block').length).toBe(3);
  });

  it('自动日报升级：清弹半径与冷却按等级提升', () => {
    for (const [lv, cd, radius] of [[1, 12, 90], [2, 10, 110], [3, 8, 130]] as const) {
      const sim = new Simulation(24);
      sim.setSkillLevel('auto_report', lv);
      sim.cooldowns.set('auto_report', 0.01);
      sim.projectiles.push({
        id: 6000, x: sim.player.x + radius - 12, y: sim.player.y,
        baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0,
      });
      sim.projectiles.push({
        id: 6099, x: sim.player.x + radius + 20, y: sim.player.y,
        baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0,
      });
      sim.invuln = 1;
      sim.step(DT, { dx: 0, dy: 0 });
      expect(sim.projectiles.length).toBe(1);
      expect(sim.cleared).toBe(1);
      expect(sim.cooldowns.get('auto_report')).toBeCloseTo(cd, 3);
    }
  });

  it('师兄情报网：范围预警随等级延长 0.3 / 0.5 / 0.7 秒', () => {
    const expected = [0.3, 0.5, 0.7];
    for (let lv = 1; lv <= 3; lv++) {
      const sim = new Simulation(25);
      sim.setSkillLevel('intel_network', lv);
      let minZone = Infinity;
      for (let i = 0; i < 60 * 40; i++) {
        sim.invuln = 1;
        if (sim.paused) sim.chooseSkill(sim.pendingChoices.find((id) => id !== 'intel_network') ?? sim.pendingChoices[0]);
        sim.step(DT, { dx: 0, dy: 0 });
        for (const t of sim.telegraphs) {
          if (t.attack.kind === 'zone') minZone = Math.min(minZone, t.duration);
        }
      }
      const baseZone = Math.min(...ATTACKS.filter((a) => a.kind === 'zone').map((a) => a.telegraph));
      expect(minZone - baseZone).toBeCloseTo(expected[lv - 1], 3);
    }
  });

  it('咖啡续命与心理建设：精神恢复、上限提升且不超过上限', () => {
    const sim = new Simulation(26);
    sim.setSkillLevel('coffee', 1);
    sim.cooldowns.set('coffee', 0.01);
    sim.spirit = 90;
    sim.invuln = 1;
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(96);
    expect(sim.cooldowns.get('coffee')).toBeCloseTo(20, 3);

    sim.setSkillLevel('spirit_cap', 2); // +30 上限并立即恢复 30
    expect(sim.maxSpirit).toBe(130);
    expect(sim.spirit).toBe(126);
    sim.cooldowns.set('coffee', 0.01);
    for (let i = 0; i < Math.round(20.05 / DT); i++) {
      sim.invuln = 1;
      sim.step(DT, { dx: 0, dy: 0 });
    }
    expect(sim.spirit).toBe(130);
  });

  it('已读不回升级：弹幕减速 12% / 22% / 32%', () => {
    for (const [lv, expected] of [[1, 0.88], [2, 0.78], [3, 0.68]] as const) {
      const normal = new Simulation(28);
      const read = new Simulation(28);
      read.setSkillLevel('read_receipt', lv);
      normal.projectiles.push({
        id: 7001, x: 100, y: 100, baseVx: 160, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0,
      });
      read.projectiles.push({
        id: 7001, x: 100, y: 100, baseVx: 160, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0,
      });
      step(normal, 1);
      step(read, 1);
      expect((read.projectiles[0].x - 100) / (normal.projectiles[0].x - 100)).toBeCloseTo(expected, 3);
    }
  });

  it('稳住心态与工位腾挪：降低受击伤害并延长无敌时间', () => {
    const sim = new Simulation(29);
    sim.setSkillLevel('steady_hand', 3);
    sim.setSkillLevel('desk_shift', 2);
    sim.projectiles.push({
      id: 8001, x: sim.player.x, y: sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(93);
    expect(sim.invuln).toBeCloseTo(1.1, 3);
  });

  it('套组协同：2/4 件激活对应效果', () => {
    const sim = new Simulation(30);
    // 摸鱼套 2 件：拾取范围 +12
    const baseReach = sim.pickupReach;
    sim.setSkillLevel('fast_escape', 1);
    sim.setSkillLevel('loss_shield', 1);
    expect(sim.activeSetTiers.slack).toBe(2);
    expect(sim.pickupReach).toBe(baseReach + 12);

    // 情报套 2 件：预警 +0.15；4 件后每 30 秒自动清弹
    sim.setSkillLevel('intel_network', 1);
    sim.setSkillLevel('auto_report', 1);
    expect(sim.activeSetTiers.intel).toBe(2);
    expect(sim.activeSetTiers.slack).toBe(2);
    const simIntel = new Simulation(31);
    simIntel.setSkillLevel('intel_network', 1);
    simIntel.setSkillLevel('auto_report', 1);
    let zoneDuration = 0;
    for (let i = 0; i < 60 * 20; i++) {
      simIntel.invuln = 1;
      if (simIntel.paused) simIntel.chooseSkill(simIntel.pendingChoices[0]);
      simIntel.step(DT, { dx: 0, dy: 0 });
      const z = simIntel.telegraphs.find((t) => t.attack.kind === 'zone');
      if (z) { zoneDuration = z.duration; break; }
    }
    expect(zoneDuration).toBeGreaterThanOrEqual(1.45);

    // 续命套 4 件：精神上限 +20 并恢复 20、精神恢复 +25%
    const vit = new Simulation(32);
    vit.spirit = 50;
    for (const id of ['coffee', 'spirit_cap', 'steady_hand', 'thermos'] as SkillId[]) {
      vit.setSkillLevel(id, 1);
    }
    expect(vit.activeSetTiers.vitality).toBe(4);
    expect(vit.maxSpirit).toBe(150); // 100 + 15(心理建设) + 35(续命4件)
    expect(vit.spirit).toBe(100); // 50 + 50(上限增量同步回精神)
    expect(vit.activeSetTiers.slack).toBe(0);
    // 四件套明显强于二件套：移速、预警、清弹与恢复都质变
    expect(SKILL_SETS.find((x) => x.id === 'vitality')?.bonus4).toContain('+35');
    expect(SKILL_SETS.find((x) => x.id === 'intel')?.bonus4).toContain('12 秒');
  });

  it('12 项能力定义与三组套组完整', () => {
    expect(SKILLS.length).toBe(12);
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(12);
    expect(SKILLS.every((s) => s.descriptions.length === 3 && s.cooldown.length === 3)).toBe(true);
  });
});
