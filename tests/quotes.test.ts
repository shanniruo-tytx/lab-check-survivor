import { describe, expect, it } from 'vitest';
import { ATTACKS, ATTACK_BY_ID } from '../src/config/attacks';
import { GAME } from '../src/config/game';
import { PICKUPS } from '../src/config/pickups';
import { HIT_QUOTES, PICKUP_QUOTES, REACTION_DURATION } from '../src/config/quotes';
import { Simulation, type Pickup, type Zone } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;

function forcePickup(sim: Simulation, kind: Pickup['kind']): void {
  sim.pickups.push({
    id: 90001 + sim.pickups.length,
    kind,
    x: sim.player.x + 5,
    y: sim.player.y,
    remain: GAME.PICKUP.LIFETIME,
    lifetime: GAME.PICKUP.LIFETIME,
  });
}

function cleanHit(sim: Simulation): void {
  sim.invuln = 0;
  sim.barrierTimer = 0;
  sim.cooldowns.set('loss_shield', 99);
  sim.drainEvents();
}

function makeZone(attackId: Zone['attack']['id']): Zone {
  const attack = ATTACK_BY_ID[attackId];
  return {
    id: 90002,
    attack,
    shape: 'circle',
    x: GAME.WIDTH / 2,
    y: GAME.HEIGHT / 2 + 90,
    radius: 80,
    remain: 2,
    activeDuration: 2,
  };
}

describe('反应气泡台词表：与道具 / 招式一一对应', () => {
  it('5 种补给各有 3 句独立幽默吐槽，长度适合气泡显示', () => {
    expect(Object.keys(PICKUP_QUOTES).sort()).toEqual(PICKUPS.map((p) => p.id).sort());
    for (const p of PICKUPS) {
      const lines = PICKUP_QUOTES[p.id];
      expect(lines.length).toBeGreaterThanOrEqual(3);
      expect(new Set(lines).size).toBe(lines.length);
      for (const line of lines) {
        expect(line.length).toBeGreaterThan(4);
        expect(line.length).toBeLessThanOrEqual(20);
      }
    }
  });

  it('14 招各有 3 句独立补刀台词，长度适合气泡显示', () => {
    expect(Object.keys(HIT_QUOTES).sort()).toEqual(ATTACKS.map((a) => a.id).sort());
    for (const a of ATTACKS) {
      const lines = HIT_QUOTES[a.id];
      expect(lines.length).toBeGreaterThanOrEqual(3);
      expect(new Set(lines).size).toBe(lines.length);
      for (const line of lines) {
        expect(line.length).toBeGreaterThan(4);
        expect(line.length).toBeLessThanOrEqual(20);
      }
    }
  });

  it('吃到任意补给时弹出学生吐槽气泡，名称/图标/颜色/台词均与道具对应', () => {
    for (const p of PICKUPS) {
      const sim = new Simulation(501);
      forcePickup(sim, p.id);
      sim.step(DT, { dx: 0, dy: 0 });
      const r = sim.snapshot().activeReaction;
      expect(r?.speaker).toBe('student');
      expect(r?.source).toBe(p.id);
      expect(r?.label).toBe(p.name);
      expect(r?.icon).toBe(p.icon);
      expect(r?.color).toBe(p.color);
      expect(PICKUP_QUOTES[p.id]).toContain(r?.text);
      expect(r?.remain).toBeCloseTo(REACTION_DURATION, 3);
      const ev = sim.drainEvents().find((e) => e.type === 'reaction');
      expect(ev?.type === 'reaction' && ev.reaction.source).toBe(p.id);
    }
  });

  it('气泡按时长自动消失，重开时清空', () => {
    const sim = new Simulation(502);
    forcePickup(sim, 'haste');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.snapshot().activeReaction).toBeDefined();
    for (let i = 0; i < Math.round((REACTION_DURATION + 0.1) / DT); i++) {
      sim.invuln = 1;
      if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
      sim.step(DT, { dx: 0, dy: 0 });
    }
    expect(sim.snapshot().activeReaction).toBeUndefined();
    forcePickup(sim, 'spirit');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.snapshot().activeReaction).toBeDefined();
    sim.reset(503);
    expect(sim.snapshot().activeReaction).toBeUndefined();
  });
});

describe('受击台词：严格对应致伤招式', () => {
  it('弹幕命中时按弹幕自身 attackId 弹出导师补刀', () => {
    for (const id of ['result', 'deadline', 'revision', 'review'] as const) {
      const sim = new Simulation(601);
      cleanHit(sim);
      sim.projectiles.push({
        id: 91001, x: sim.player.x, y: sim.player.y,
        baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        attackId: id, icon: ATTACK_BY_ID[id].icon, shortWord: ATTACK_BY_ID[id].shortWord, angle: 0,
      });
      sim.step(DT, { dx: 0, dy: 0 });
      expect(sim.hits).toBe(1);
      const r = sim.snapshot().activeReaction;
      expect(r?.speaker).toBe('boss');
      expect(r?.source).toBe(id);
      expect(r?.label).toBe(ATTACK_BY_ID[id].name);
      expect(r?.icon).toBe(ATTACK_BY_ID[id].icon);
      expect(r?.color).toBe(ATTACK_BY_ID[id].color);
      expect(HIT_QUOTES[id]).toContain(r?.text);
    }
  });

  it('区域伤害与持续灼烧分别对应各自招式', () => {
    const sim = new Simulation(602);
    cleanHit(sim);
    sim.zones.push(makeZone('meeting'));
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.snapshot().activeReaction?.source).toBe('meeting');
    expect(HIT_QUOTES.meeting).toContain(sim.snapshot().activeReaction?.text);

    // 灼烧区：第一个 tick 立即触发（burnTickTimers 无记录时从 tick 起算，推进一个 tick）
    const sim2 = new Simulation(603);
    cleanHit(sim2);
    sim2.zones.push(makeZone('burn'));
    for (let i = 0; i < Math.ceil((ATTACK_BY_ID.burn.zone!.burnTick ?? 0.55) / DT) + 2; i++) {
      sim2.invuln = 0;
      sim2.step(DT, { dx: 0, dy: 0 });
    }
    expect(sim2.snapshot().activeReaction?.source).toBe('burn');
    expect(sim2.snapshot().activeReaction?.speaker).toBe('boss');
  });

  it('导师贴身查岗光环致伤时对应 aura 台词', () => {
    const sim = new Simulation(604);
    cleanHit(sim);
    sim.elapsed = 50; // effectiveTime = 110 → 贴身查岗已解锁
    sim.boss = { x: sim.player.x + 12, y: sim.player.y };
    (sim as unknown as { auraTickTimer: number }).auraTickTimer = 0;
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.hits).toBe(1);
    expect(sim.snapshot().activeReaction?.source).toBe('aura');
    expect(HIT_QUOTES.aura).toContain(sim.snapshot().activeReaction?.text);
  });

  it('真实发射的弹幕均携带 attackId，免打扰挡伤不弹补刀台词', () => {
    const sim = new Simulation(605);
    sim.invuln = 1;
    for (let i = 0; i < Math.round(6 / DT); i++) {
      if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
      sim.step(DT, { dx: 0, dy: 0 });
      sim.drainEvents();
    }
    expect(sim.projectiles.length).toBeGreaterThan(0);
    expect(sim.projectiles.every((p) => Boolean(p.attackId))).toBe(true);
    expect(sim.projectiles.every((p) => p.attackId && HIT_QUOTES[p.attackId])).toBe(true);

    cleanHit(sim);
    sim.barrierTimer = 2;
    const hitsBefore = sim.hits;
    const reactionBefore = sim.snapshot().activeReaction;
    sim.projectiles.push({
      id: 91002, x: sim.player.x, y: sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      attackId: 'result', icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.hits).toBe(hitsBefore);
    expect(sim.snapshot().activeReaction?.source).toBe(reactionBefore?.source);
    expect(sim.snapshot().activeReaction?.text).toBe(reactionBefore?.text);
  });
});
