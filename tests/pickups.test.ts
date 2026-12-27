import { describe, expect, it } from 'vitest';
import { GAME } from '../src/config/game';
import { Simulation, type Pickup } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;

function step(sim: Simulation, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) sim.step(DT, { dx: 0, dy: 0 });
}

function forcePickup(sim: Simulation, kind: Pickup['kind']): Pickup {
  const p: Pickup = {
    id: 90001 + sim.pickups.length,
    kind,
    x: sim.player.x + 5,
    y: sim.player.y,
    remain: GAME.PICKUP.LIFETIME,
    lifetime: GAME.PICKUP.LIFETIME,
  };
  sim.pickups.push(p);
  return p;
}

describe('可拾取补给与难度前移', () => {
  it('开局即处于原 60 秒难度：阶段二形态、前五招解锁、首击 <1 秒', () => {
    const sim = new Simulation(101);
    expect(sim.snapshot().phaseIndex).toBe(0);
    expect(sim.elapsed).toBe(0);
    expect(Simulation.unlockedAttacks(0)).toEqual([
      'result', 'deadline', 'why', 'slow_field', 'literature', 'call',
    ]);
    step(sim, 0.6);
    expect(sim.telegraphs.length).toBeGreaterThan(0);
  });

  it('热可可恢复精神，续命套二件与保温杯加成叠加且不超上限', () => {
    const sim = new Simulation(41);
    sim.spirit = 40;
    forcePickup(sim, 'spirit');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(55);
    expect(sim.pickups.length).toBe(0);
    expect(sim.drainEvents().some((e) => e.type === 'pickup' && e.kind === 'spirit')).toBe(true);

    sim.setSkillLevel('thermos', 2); // +10
    sim.setSkillLevel('coffee', 1); sim.setSkillLevel('spirit_cap', 1); // 续命2件 ×1.25
    sim.cooldowns.set('coffee', 999); // 隔离周期回血
    sim.spirit = 40;
    forcePickup(sim, 'spirit');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(40 + 25 * 1.25);

    sim.spirit = sim.maxSpirit - 3;
    forcePickup(sim, 'spirit');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(sim.maxSpirit);
  });

  it('冷静便签清除附近弹幕，保留远处弹幕并计入 cleared', () => {
    const sim = new Simulation(42);
    const near = 30;
    const far = GAME.PICKUP.CALM_RADIUS + 40;
    sim.projectiles.push(
      { id: 1, x: sim.player.x + near, y: sim.player.y, baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0 },
      { id: 2, x: sim.player.x + far, y: sim.player.y, baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
        icon: 'bullet_question', shortWord: '?', angle: 0 },
    );
    sim.invuln = 1;
    forcePickup(sim, 'calm');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.projectiles.length).toBe(1);
    expect(sim.projectiles[0].id).toBe(2);
    expect(sim.cleared).toBe(1);
    expect(sim.drainEvents().some((e) => e.type === 'pickup' && e.kind === 'calm')).toBe(true);
  });

  it('冷静便签基础半径 200 + 保温杯 Lv3 扩至 335，清弹后获得 0.75 秒护身', () => {
    const sim = new Simulation(421);
    const makeBullet = (id: number, offset: number) => ({
      id, x: sim.player.x + offset, y: sim.player.y, baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.projectiles.push(makeBullet(1, 180), makeBullet(2, GAME.PICKUP.CALM_RADIUS + 30));
    forcePickup(sim, 'calm');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.projectiles.map((p) => p.id)).toEqual([2]);
    expect(sim.invuln).toBeGreaterThanOrEqual(GAME.PICKUP.CALM_INVULN - DT);
    const ev = sim.drainEvents().find((e) => e.type === 'clear');
    expect(ev?.type === 'clear' && ev.radius).toBe(200);

    // 护身期间贴脸中弹不扣精神
    sim.projectiles.push(makeBullet(3, 0));
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.hits).toBe(0);
    expect(sim.spirit).toBe(100);

    sim.setSkillLevel('thermos', 3);
    sim.projectiles = [];
    sim.projectiles.push(makeBullet(4, 300), makeBullet(5, 360));
    forcePickup(sim, 'calm');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.projectiles.map((p) => p.id)).toEqual([5]);
    const ev2 = sim.drainEvents().find((e) => e.type === 'clear');
    expect(ev2?.type === 'clear' && ev2.radius).toBe(335);
  });

  it('补给按节奏生成、限时消失、不超出同屏上限', () => {
    const sim = new Simulation(43);
    let maxPickups = 0;
    for (let i = 0; i < Math.round(45 / DT); i++) {
      sim.invuln = 1;
      if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
      sim.step(DT, { dx: 0, dy: 0 });
      sim.drainEvents();
      maxPickups = Math.max(maxPickups, sim.pickups.length);
    }
    expect(maxPickups).toBeGreaterThan(0);
    expect(maxPickups).toBeLessThanOrEqual(GAME.PICKUP.MAX);
    // 既有补给会在 LIFETIME 内消失（新补给可能随后生成，只核对原 ID）
    const oldIds = sim.pickups.map((p) => p.id);
    expect(oldIds.length).toBeGreaterThan(0);
    if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
    sim.pickups.forEach((p) => { p.remain = 0.02; });
    step(sim, 0.08);
    expect(sim.pickups.some((p) => oldIds.includes(p.id))).toBe(false);
  });

  it('群消息雷达提升补给上限，摸鱼套四件受击后加速', () => {
    const sim = new Simulation(44);
    sim.setSkillLevel('radar_pickup', 3);
    // Lv3 将生成间隔上限压低 6 秒，连续 40 秒内应出现至少 3 枚补给
    let spawned = 0;
    let seen = new Set<number>();
    for (let i = 0; i < Math.round(40 / DT); i++) {
      sim.invuln = 1;
      if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
      sim.step(DT, { dx: 0, dy: 0 });
      for (const p of sim.pickups) seen.add(p.id);
    }
    spawned = seen.size;
    expect(spawned).toBeGreaterThanOrEqual(3);
    for (const id of ['fast_escape', 'loss_shield', 'desk_shift', 'slack_break'] as const) {
      sim.setSkillLevel(id, 1);
    }
    expect(sim.activeSetTiers.slack).toBe(4);
    expect(sim.playerSpeedMultiplier).toBeCloseTo(1.27, 3); // 1 + 0.12(跑路) + 0.15(摸鱼4件)
    sim.cooldowns.set('loss_shield', 99);
    sim.invuln = 0;
    sim.projectiles.push({
      id: 999, x: sim.player.x, y: sim.player.y, baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.playerSpeedMultiplier).toBeCloseTo(1.27 + 0.45, 3); // 摸鱼4件受击疾跑 +45%
  });
});

describe('迭代四：五种补给与状态效果', () => {
  it('免打扰牌提供短时无敌，期间不受弹幕与近身伤害', () => {
    const sim = new Simulation(81);
    forcePickup(sim, 'barrier');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.barrierTimer).toBeCloseTo(GAME.PICKUP.BARRIER_DURATION, 3);
    sim.projectiles.push({
      id: 901, x: sim.player.x, y: sim.player.y, baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.spirit).toBe(100);
    expect(sim.hits).toBe(0);
    expect(sim.drainEvents().some((e) => e.type === 'barrier')).toBe(true);
  });

  it('冰美式提升移速，缓速贴降低弹幕速度，均按时长恢复', () => {
    const sim = new Simulation(82);
    forcePickup(sim, 'haste');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.playerSpeedMultiplier).toBeCloseTo(1 + GAME.PICKUP.HASTE_BONUS, 3);
    forcePickup(sim, 'slow');
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.speedMultiplier).toBeCloseTo(GAME.PICKUP.BULLET_SLOW_FACTOR, 3);
    for (let i = 0; i < Math.round(5.2 / DT); i++) {
      sim.invuln = 1;
      if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
      sim.step(DT, { dx: 0, dy: 0 });
    }
    expect(sim.playerSpeedMultiplier).toBeCloseTo(1, 3);
    expect(sim.speedMultiplier).toBeCloseTo(1, 3);
  });

  it('五种补给均可由权重随机生成', () => {
    const sim = new Simulation(83);
    const seen = new Set<string>();
    for (let i = 0; i < Math.round(180 / DT); i++) {
      sim.invuln = 1;
      if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
      sim.step(DT, { dx: 0, dy: 0 });
      sim.drainEvents();
      for (const p of sim.pickups) seen.add(p.kind);
    }
    expect([...seen].sort()).toEqual(['barrier', 'calm', 'haste', 'slow', 'spirit']);
  });
});
