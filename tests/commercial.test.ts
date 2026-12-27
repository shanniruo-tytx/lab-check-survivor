import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { Simulation } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;

function setupRevivable(): Simulation {
  const sim = new Simulation(1234);
  sim.allowRevive = true;
  sim.drainEvents();
  return sim;
}

function lethalHit(sim: Simulation): void {
  sim.invuln = 0;
  sim.barrierTimer = 0;
  sim.cooldowns.set('loss_shield', 99);
  sim.spirit = 1;
  sim.projectiles.push({
    id: 99001, x: sim.player.x, y: sim.player.y,
    baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
    attackId: 'result', icon: 'bullet_question', shortWord: '?', angle: 0,
  });
  sim.step(DT, { dx: 0, dy: 0 });
}

describe('商业化机制：每局一次复活与看广告刷新补给', () => {
  it('启用复活时精神归零进入 revive_offer，模拟冻结且不直接结算', () => {
    const sim = setupRevivable();
    lethalHit(sim);
    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'revive_offer')).toBe(true);
    expect(events.some((e) => e.type === 'death')).toBe(false);
    expect(sim.reviveOffer).toBe(true);
    expect(sim.dead).toBe(false);
    const t = sim.elapsed;
    sim.step(DT, { dx: 1, dy: 0 });
    expect(sim.elapsed).toBe(t);
  });

  it('revive() 回 60% 精神、全屏清弹、2.5s 无敌保底，时间与难度不回退', () => {
    const sim = setupRevivable();
    sim.elapsed = 75;
    lethalHit(sim);
    sim.projectiles.push({
      id: 99002, x: sim.player.x + 250, y: sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      attackId: 'deadline', icon: 'bullet_deadline', shortWord: 'DDL', angle: 0,
    });
    sim.drainEvents();
    expect(sim.revive()).toBe(true);
    expect(sim.reviveOffer).toBe(false);
    expect(sim.dead).toBe(false);
    expect(sim.reviveLeft).toBe(0);
    expect(sim.spirit).toBe(Math.ceil(sim.maxSpirit * 0.6));
    expect(sim.invuln).toBeGreaterThanOrEqual(2.5);
    expect(sim.projectiles.length).toBe(0);
    expect(sim.elapsed).toBeGreaterThanOrEqual(75);
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.elapsed).toBeGreaterThan(75);
  });

  it('复活用尽后再次死亡立即结算；declineRevive() 也可主动放弃', () => {
    const sim = setupRevivable();
    lethalHit(sim);
    expect(sim.revive()).toBe(true);
    sim.drainEvents();
    sim.invuln = 0;
    lethalHit(sim);
    expect(sim.drainEvents().some((e) => e.type === 'death')).toBe(true);
    expect(sim.dead).toBe(true);
    expect(sim.revive()).toBe(false);

    const sim2 = setupRevivable();
    lethalHit(sim2);
    sim2.drainEvents();
    sim2.declineRevive();
    expect(sim2.dead).toBe(true);
    expect(sim2.drainEvents().some((e) => e.type === 'death')).toBe(true);
  });

  it('refreshSupplies() 全屏清弹并在玩家附近刷 2 个补给，每局最多 2 次', () => {
    const sim = setupRevivable();
    sim.projectiles.push({
      id: 99003, x: sim.player.x + 120, y: sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      attackId: 'result', icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    expect(sim.refreshSupplies()).toBe(true);
    expect(sim.projectiles.length).toBe(0);
    expect(sim.pickups.length).toBe(2);
    expect(sim.refreshLeft).toBe(1);
    for (const p of sim.pickups) {
      expect(Math.hypot(p.x - sim.player.x, p.y - sim.player.y)).toBeLessThan(220);
    }
    const ev = sim.drainEvents();
    expect(ev.some((e) => e.type === 'supply_refresh' && e.count === 2)).toBe(true);
    expect(ev.some((e) => e.type === 'clear' && e.count === 1)).toBe(true);

    expect(sim.refreshSupplies()).toBe(true);
    expect(sim.refreshLeft).toBe(0);
    expect(sim.refreshSupplies()).toBe(false);
  });

  it('死亡等待中或已结算时不能刷新补给；reset 恢复次数', () => {
    const sim = setupRevivable();
    lethalHit(sim);
    expect(sim.refreshSupplies()).toBe(false);
    sim.declineRevive();
    expect(sim.refreshSupplies()).toBe(false);
    sim.reset();
    expect(sim.reviveLeft).toBe(1);
    expect(sim.refreshLeft).toBe(2);
    expect(sim.reviveOffer).toBe(false);
  });
});
