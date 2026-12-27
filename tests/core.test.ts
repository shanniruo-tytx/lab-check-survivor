import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { Simulation } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;

function advance(sim: Simulation, seconds: number, input = { dx: 0, dy: 0 }): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) sim.step(DT, input);
}

describe('阶段二：核心生存循环', () => {
  it('斜向移动归一化，速度不因方向翻倍', () => {
    const a = new Simulation(1);
    const b = new Simulation(1);
    advance(a, 1, { dx: 1, dy: 0 });
    advance(b, 1, { dx: 1, dy: 1 });
    const distA = a.player.x - GAME.WIDTH / 2;
    const distB = Math.hypot(b.player.x - GAME.WIDTH / 2, b.player.y - (GAME.HEIGHT / 2 + 90));
    expect(distA).toBeCloseTo(GAME.PLAYER.SPEED, 3);
    expect(distB).toBeCloseTo(GAME.PLAYER.SPEED, 3);
  });

  it('边界限制移动，不会走出实验室', () => {
    const sim = new Simulation(2);
    advance(sim, 8, { dx: -1, dy: -1 });
    expect(sim.player.x).toBe(GAME.BOUNDS.left);
    expect(sim.player.y).toBe(GAME.BOUNDS.top);
    advance(sim, 12, { dx: 1, dy: 1 });
    expect(sim.player.x).toBe(GAME.BOUNDS.right);
    expect(sim.player.y).toBe(GAME.BOUNDS.bottom);
  });

  it('首轮攻击 0.6 秒预警后发射三波五连高速狙击，每波重新锁定', () => {
    const sim = new Simulation(3);
    sim.invuln = 10; // 隔离命中移除，仅验证三波发射数与弹道
    advance(sim, 1.0);
    expect(sim.telegraphs.length).toBe(1);
    expect(sim.telegraphs[0].attack.id).toBe('result');
    expect(sim.telegraphs[0].duration).toBeCloseTo(0.6, 3);
    const lockedAngle = sim.telegraphs[0].aimAngle;
    advance(sim, 0.61);
    expect(sim.projectiles.length).toBe(15);
    for (const p of sim.projectiles) {
      expect(Math.hypot(p.baseVx, p.baseVy)).toBeCloseTo(320, 3);
    }
    // 每波五发呈 26° 小扇面；玩家静止时三波中心角均与预警锁定角一致
    const centers = sim.projectiles.filter((_, i) => i % 5 === 2)
      .map((p) => Math.atan2(p.baseVy, p.baseVx));
    for (const c of centers) expect(c).toBeCloseTo(lockedAngle, 3);
    expect(Math.abs(Math.atan2(sim.projectiles[0].baseVy, sim.projectiles[0].baseVx) - lockedAngle))
      .toBeCloseTo((13 * Math.PI) / 180, 3);
  });

  it('受击扣 10 精神并获得 0.8 秒无敌，期间不再受伤', () => {
    const sim = new Simulation(4);
    const evs: string[] = [];
    // 用固定子弹直接命中来隔离攻击调度
    sim.projectiles.push({
      id: 9001, x: sim.player.x, y: sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.projectiles.push({
      id: 9002, x: sim.player.x, y: sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(90);
    expect(sim.hits).toBe(1);
    expect(sim.invuln).toBeCloseTo(GAME.PLAYER.INVULNERABLE, 3);
    advance(sim, 0.5);
    expect(sim.spirit).toBe(90);
    for (const e of sim.drainEvents()) evs.push(e.type);
    expect(evs).toContain('hit');
  });

  it('精神值归零后死亡，死亡后模拟冻结且可完全重置', () => {
    const sim = new Simulation(5);
    for (let hit = 0; hit < 10; hit++) {
      sim.invuln = 0;
      sim.projectiles.push({
        id: 10000 + hit, x: sim.player.x, y: sim.player.y,
        baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0,
      });
      sim.step(DT, { dx: 0, dy: 0 });
    }
    expect(sim.spirit).toBe(0);
    expect(sim.dead).toBe(true);
    const elapsedAtDeath = sim.elapsed;
    advance(sim, 2);
    expect(sim.elapsed).toBeCloseTo(elapsedAtDeath, 5);

    sim.reset(5);
    expect(sim.dead).toBe(false);
    expect(sim.spirit).toBe(100);
    expect(sim.elapsed).toBe(0);
    expect(sim.hits).toBe(0);
    expect(sim.projectiles.length).toBe(0);
    expect(sim.skills.size).toBe(0);
  });
});
