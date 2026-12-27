import { describe, expect, it } from 'vitest';
import { ATTACKS, ATTACK_BY_ID, type AttackId } from '../src/config/attacks';
import { attackIntervalAt, DIFFICULTY, phaseAt } from '../src/config/difficulty';
import { GAME } from '../src/config/game';
import { BOSS_QUOTES } from '../src/config/quotes';
import { Simulation, type SimEvent } from '../src/systems/Simulation';

const DT = GAME.FIXED_DT;

/** 调度压测辅助：免疫伤害并自动选取升级，以覆盖完整时间轴 */
function stepFor(sim: Simulation, seconds: number, onStep?: (events: SimEvent[]) => void): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    sim.invuln = 1;
    if (sim.paused && sim.pendingChoices.length) sim.chooseSkill(sim.pendingChoices[0]);
    sim.step(DT, { dx: 0, dy: 0 });
    onStep?.(sim.drainEvents());
  }
}

describe('阶段三：攻击、预警与难度曲线', () => {
  it('GDD 五类核心攻击解锁时间与预警时长未被改动', () => {
    expect(ATTACKS.map((a) => [a.id, a.unlockAt, a.telegraph]).filter(
      ([id]) => ['result', 'why', 'call', 'meeting', 'ring'].includes(id as string),
    )).toEqual([
      ['result', 0, 0.6],
      ['why', 30, 0.7],
      ['call', 60, 1.0],
      ['meeting', 90, 1.2],
      ['ring', 120, 0.8],
    ]);
    expect(ATTACK_BY_ID.why.projectile?.count).toBe(5);
    expect(ATTACK_BY_ID.why.projectile?.spreadDeg).toBe(72);
    expect(ATTACK_BY_ID.call.zone?.radius).toBe(55);
    expect(ATTACK_BY_ID.ring.projectile?.count).toBe(12);
    expect(ATTACK_BY_ID.meeting.zone?.activeDuration).toBe(2.0);
  });

  it('十四种招式按解锁节奏排布，各有独立图标、短词、机制色与专属台词池', () => {
    expect(ATTACKS.map((a) => [a.id, a.unlockAt, a.telegraph])).toEqual([
      ['result', 0, 0.6],
      ['deadline', 15, 0.7],
      ['why', 30, 0.7],
      ['slow_field', 40, 0.9],
      ['literature', 45, 0.8],
      ['call', 60, 1.0],
      ['burn', 70, 1.0],
      ['revision', 75, 0.7],
      ['meeting', 90, 1.2],
      ['aura', 100, 0.85],
      ['groupchat', 105, 0.9],
      ['ring', 120, 0.8],
      ['pull', 135, 0.95],
      ['review', 150, 1.0],
    ]);
    expect(new Set(ATTACKS.map((a) => a.color)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(ATTACKS.map((a) => a.icon)).size).toBe(ATTACKS.length);
    expect(new Set(ATTACKS.map((a) => a.shortWord)).size).toBe(ATTACKS.length);
    for (const a of ATTACKS) {
      expect(BOSS_QUOTES[a.id].length).toBeGreaterThanOrEqual(4);
      expect(new Set(BOSS_QUOTES[a.id]).size).toBe(BOSS_QUOTES[a.id].length);
    }
  });

  it('台词与招式严格同步：每帧 activeQuote 均对应当前预警或刚发射的招式', () => {
    const sim = new Simulation(4242);
    const lastFired = new Map<AttackId, number>();
    let quoteFrames = 0;
    stepFor(sim, 200, (events) => {
      for (const e of events) {
        if (e.type === 'telegraph') {
          expect(BOSS_QUOTES[e.attack.id]).toContain(e.quote);
        }
        if (e.type === 'fire') lastFired.set(e.attack.id, sim.elapsed);
      }
      const q = sim.activeQuote;
      if (!q) return;
      quoteFrames++;
      const def = ATTACK_BY_ID[q.attackId];
      expect(q.name).toBe(def.name);
      expect(q.icon).toBe(def.icon);
      expect(q.shortWord).toBe(def.shortWord);
      expect(BOSS_QUOTES[q.attackId]).toContain(q.text);
      const inTelegraph = sim.telegraphs.some((t) => t.attack.id === q.attackId);
      const recentlyFired = sim.elapsed - (lastFired.get(q.attackId) ?? -999) <= 0.5;
      expect(inTelegraph || recentlyFired).toBe(true);
    });
    expect(quoteFrames).toBeGreaterThan(6000);
  });

  it('裁去前60秒后，攻击间隔从 1.8125s 单调降至 0.65s 下限', () => {
    expect(attackIntervalAt(0)).toBeCloseTo(1.8125, 3);
    expect(attackIntervalAt(120)).toBeCloseTo(1.0375, 3);
    expect(attackIntervalAt(180)).toBeCloseTo(0.65, 3);
    expect(attackIntervalAt(999)).toBeCloseTo(0.65, 3);
  });

  it('阶段阈值前移 60 秒（开局阶段二，120 秒阶段三）', () => {
    expect(phaseAt(0).bossTexture).toBe('boss_p2');
    expect(phaseAt(119.9).name).toBe('连环追问');
    expect(phaseAt(120).bossTexture).toBe('boss_p3');
    expect(phaseAt(300).name).toBe('数据轰炸');
  });

  it('每次攻击均先产生预警再开火，弹幕不超上限', () => {
    const sim = new Simulation(11);
    let maxProjectiles = 0;
    let telegraphCount = 0;
    let fireCount = 0;
    stepFor(sim, 200, (events) => {
      for (const e of events) {
        if (e.type === 'telegraph') telegraphCount++;
        if (e.type === 'fire') fireCount++;
      }
      maxProjectiles = Math.max(maxProjectiles, sim.projectiles.length);
    });
    expect(telegraphCount - fireCount).toBe(sim.telegraphs.length);
    expect(telegraphCount).toBeGreaterThan(80);
    expect(maxProjectiles).toBeLessThanOrEqual(GAME.PROJECTILE.MAX);
    expect(sim.elapsed).toBeCloseTo(200, 1);
  });

  it('区域攻击不叠加：任意时刻最多 1 个区域预警或生效区域，且间隔受控', () => {
    const sim = new Simulation(12);
    let maxAreaOverlap = 0;
    let minAreaGap = Infinity;
    let lastAreaEnd = -Infinity;
    let areaActive = false;
    stepFor(sim, 300, () => {
      const areaCount = sim.telegraphs.filter((t) => t.attack.kind === 'zone').length + sim.zones.length;
      maxAreaOverlap = Math.max(maxAreaOverlap, areaCount);
      const nowArea = areaCount > 0;
      if (nowArea && !areaActive) minAreaGap = Math.min(minAreaGap, sim.elapsed - lastAreaEnd);
      if (!nowArea && areaActive) lastAreaEnd = sim.elapsed;
      areaActive = nowArea;
    });
    expect(maxAreaOverlap).toBeLessThanOrEqual(1);
    expect(minAreaGap).toBeGreaterThanOrEqual(DIFFICULTY.AREA_MIN_GAP - 0.05);
    expect(sim.elapsed).toBeCloseTo(300, 1);
  });

  it('同一种子可复现完整弹幕序列', () => {
    const a = new Simulation(777);
    const b = new Simulation(777);
    for (let i = 0; i < 60 * 40; i++) {
      a.step(DT, { dx: 1, dy: 0 });
      b.step(DT, { dx: 1, dy: 0 });
      a.drainEvents();
      b.drainEvents();
      if (a.paused) a.chooseSkill(a.pendingChoices[0]);
      if (b.paused) b.chooseSkill(b.pendingChoices[0]);
    }
    expect(a.snapshot().projectiles.map((p) => [p.x, p.y, p.icon]))
      .toEqual(b.snapshot().projectiles.map((p) => [p.x, p.y, p.icon]));
    expect(a.elapsed).toBeCloseTo(b.elapsed, 6);
  });

  it('120秒后组合压力仍保留每个预警', () => {
    const sim = new Simulation(99);
    stepFor(sim, 121);
    let sawCombo = false;
    stepFor(sim, 30, () => {
      for (const t of sim.telegraphs) {
        if (t.combo) sawCombo = true;
        expect(t.duration).toBeGreaterThanOrEqual(t.attack.telegraph);
      }
    });
    expect(sawCombo).toBe(true);
    expect(sim.elapsed).toBeCloseTo(151, 1);
  });
});

describe('阶段三扩充：五类新弹道机制', () => {
  it('DDL 追踪弹会持续转向玩家，但速度低于玩家可绕开', () => {
    const sim = new Simulation(31337);
    const tracked = new Map<number, number>();
    let turned = false;
    for (let i = 0; i < Math.round(60 / DT); i++) {
      sim.invuln = 1;
      if (sim.paused && sim.pendingChoices.length) sim.chooseSkill(sim.pendingChoices[0]);
      // 玩家横向移动，迫使追踪弹在飞行途中改变朝向
      sim.step(DT, { dx: Math.sin(sim.elapsed * 1.1) >= 0 ? 1 : -1, dy: 0 });
      sim.drainEvents();
      for (const p of sim.projectiles) {
        if (!p.homing) continue;
        const first = tracked.get(p.id);
        if (first === undefined) tracked.set(p.id, p.angle);
        else if (Math.abs(p.angle - first) > 0.05) turned = true;
      }
    }
    expect(tracked.size).toBeGreaterThan(0);
    expect(turned).toBe(true);
    expect(ATTACK_BY_ID.deadline.projectile!.speed).toBeLessThan(GAME.PLAYER.SPEED);
  });

  it('改回第一版：双波五发回旋弹飞出后掉头返回 Boss', () => {
    const cfg = ATTACK_BY_ID.revision.projectile!;
    expect(cfg.count).toBe(5);
    expect(cfg.waves).toBe(2);
    expect(cfg.speed).toBeGreaterThanOrEqual(200);
    // 伸拉射程 = 速度 × 折返时刻，覆盖 Boss 到玩家下半场
    expect(cfg.speed * (cfg.turnAt ?? 0)).toBeGreaterThanOrEqual(320);
    expect(cfg.spreadDeg).toBeGreaterThanOrEqual(75);
    const sim = new Simulation(8888);
    const seen = new Set<number>();
    let returned = false;
    let peak = 0;
    stepFor(sim, 160, () => {
      const boomerangs = sim.projectiles.filter((p) => p.boomerang);
      peak = Math.max(peak, boomerangs.length);
      for (const p of boomerangs) {
        if (p.boomerang?.returning) returned = true;
        seen.add(p.id);
      }
    });
    expect(seen.size).toBeGreaterThanOrEqual(10);
    expect(peak).toBeGreaterThan(cfg.count);
    expect(returned).toBe(true);
  });

  it('文献风车与盲审弹墙按配置分多波发射', () => {
    expect(ATTACK_BY_ID.literature.projectile?.waves).toBe(3);
    expect(ATTACK_BY_ID.review.projectile?.waves).toBe(2);
    const sim = new Simulation(555);
    const counts = new Map<string, number>();
    stepFor(sim, 200, () => {
      for (const p of sim.projectiles) {
        counts.set(p.icon, Math.max(counts.get(p.icon) ?? 0, sim.projectiles.filter((q) => q.icon === p.icon).length));
      }
    });
    // 单波文献 4 发、盲审 15 发扣缺口；多波叠加后峰值显著超过单波
    expect(counts.get('bullet_paper') ?? 0).toBeGreaterThan(4);
    expect(counts.get('bullet_review') ?? 0).toBeGreaterThan(15);
  });

  it('边缘弹幕带与盲审弹墙保留可通行缺口', () => {
    expect(ATTACK_BY_ID.groupchat.projectile?.gapWidth).toBeGreaterThanOrEqual(90);
    expect(ATTACK_BY_ID.review.projectile?.gapWidth).toBeGreaterThanOrEqual(110);
    const sim = new Simulation(6161);
    let sawWallGap = false;
    stepFor(sim, 200, () => {
      for (const edge of ['top', 'bottom', 'left', 'right'] as const) {
        const line = sim.projectiles.filter((p) => p.icon === 'bullet_at' &&
          (edge === 'top' || edge === 'bottom' ? Math.abs(p.y - (edge === 'top' ? GAME.BOUNDS.top - 10 : GAME.BOUNDS.bottom + 10)) < 20
            : Math.abs(p.x - (edge === 'left' ? GAME.BOUNDS.left - 10 : GAME.BOUNDS.right + 10)) < 20));
        if (line.length < 4) continue;
        const coords = (edge === 'top' || edge === 'bottom' ? line.map((p) => p.x) : line.map((p) => p.y))
          .sort((a, b) => a - b);
        for (let i = 1; i < coords.length; i++) {
          if (coords[i] - coords[i - 1] >= ATTACK_BY_ID.groupchat.projectile!.gapWidth!) sawWallGap = true;
        }
      }
    });
    expect(sawWallGap).toBe(true);
  });

  it('夺命连环 Call 依次爆发且不产生多个并存区域', () => {
    expect(ATTACK_BY_ID.call.zone?.chain?.count).toBe(3);
    const sim = new Simulation(2026);
    let bursts = 0;
    stepFor(sim, 160, () => {
      expect(sim.zones.length).toBeLessThanOrEqual(1);
    });
    // 观察一次实际 Call 的连环位置变更
    const sim2 = new Simulation(2026);
    let last: { x: number; y: number } | undefined;
    let changes = 0;
    stepFor(sim2, 160, () => {
      const z = sim2.zones[0];
      if (z?.attack.id === 'call') {
        if (last && Math.hypot(z.x - last.x, z.y - last.y) > 1) changes++;
        last = { x: z.x, y: z.y };
      } else {
        last = undefined;
      }
    });
    bursts = changes;
    expect(bursts).toBeGreaterThanOrEqual(2);
  });
});

describe('迭代四：强化狙击/DDL 与四类机制招式', () => {
  it('狙击升级为三波五连发重新锁定，DDL 升级为 6 发高速强追踪', () => {
    const snipe = ATTACK_BY_ID.result.projectile!;
    expect(snipe.pattern).toBe('snipe');
    expect(snipe.speed).toBeGreaterThanOrEqual(300);
    expect(snipe.count).toBe(5);
    expect(snipe.spreadDeg).toBeGreaterThanOrEqual(25);
    expect(snipe.waves).toBe(3);
    expect(snipe.reaim).toBe(true);
    const ddl = ATTACK_BY_ID.deadline.projectile!;
    expect(ddl.count).toBe(6);
    expect(ddl.speed).toBeGreaterThan(150);
    expect(ddl.speed).toBeLessThan(GAME.PLAYER.SPEED);
    expect(ddl.homingTurn!).toBeGreaterThan(1.5);
    expect(ddl.homingDuration!).toBeGreaterThanOrEqual(3.5);

    const sim = new Simulation(7001);
    const angles = new Map<number, number>();
    for (let i = 0; i < Math.round(1.8 / DT); i++) {
      sim.invuln = 1;
      sim.step(DT, { dx: Math.sin(sim.elapsed * 4) >= 0 ? 1 : -1, dy: 0 });
      for (const p of sim.projectiles) {
        if (p.icon === 'bullet_question' && !angles.has(p.id)) angles.set(p.id, p.angle);
      }
    }
    expect(angles.size).toBe(15);
    expect(new Set([...angles.values()].map((a) => a.toFixed(2))).size).toBeGreaterThan(1);
  });

  it('范围减速区：进入后移速降至 45%，离开后恢复', () => {
    const cfg = ATTACK_BY_ID.slow_field.zone!;
    expect(cfg.effect).toBe('slow');
    const sim = new Simulation(7002);
    sim.scheduleAttack(ATTACK_BY_ID.slow_field, false);
    const t = sim.telegraphs[0];
    t.targetX = sim.player.x;
    t.targetY = sim.player.y;
    for (let i = 0; i < Math.round(1.0 / DT); i++) {
      sim.invuln = 1;
      sim.step(DT, { dx: 0, dy: 0 });
    }
    expect(sim.zones.some((z) => z.attack.id === 'slow_field')).toBe(true);
    expect(sim.playerSpeedMultiplier).toBeCloseTo(GAME.PICKUP.ZONE_SLOW_FACTOR, 3);
    sim.zones = [];
    for (let i = 0; i < Math.round(0.3 / DT); i++) sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.playerSpeedMultiplier).toBeCloseTo(1, 3);
  });

  it('范围燃烧区：按 tick 持续扣精神，而不是一次性伤害', () => {
    const cfg = ATTACK_BY_ID.burn.zone!;
    expect(cfg.effect).toBe('burn');
    const sim = new Simulation(7003);
    sim.scheduleAttack(ATTACK_BY_ID.burn, false);
    const t = sim.telegraphs[0];
    t.targetX = sim.player.x;
    t.targetY = sim.player.y;
    let burnEvents = 0;
    for (let i = 0; i < Math.round(2.2 / DT); i++) {
      sim.step(DT, { dx: 0, dy: 0 });
      burnEvents += sim.drainEvents().filter((e) => e.type === 'burn').length;
    }
    expect(burnEvents).toBeGreaterThanOrEqual(2);
    expect(sim.spirit).toBeLessThan(100);
  });

  it('导师自身攻击：解锁近身压迫圈并释放多波周围扩散脉冲', () => {
    const aura = ATTACK_BY_ID.aura;
    expect(aura.bodyAura).toBeDefined();
    expect(aura.projectile?.pattern).toBe('aura_pulse');
    expect(aura.projectile?.waves).toBe(3);

    const sim = new Simulation(7004);
    sim.elapsed = 40; // effectiveTime = 100，刚好解锁 aura
    // 隔离自动调度与升级暂停，仅观察 aura 自身
    const internals = sim as unknown as { nextAttackAt: number; nextUpgradeAt: number };
    internals.nextAttackAt = 1e9;
    internals.nextUpgradeAt = 1e9;
    expect(sim.auraActive).toBe(true);
    sim.player.x = sim.boss.x + 10;
    sim.player.y = sim.boss.y;
    sim.step(DT, { dx: 0, dy: 0 });
    expect(sim.hits).toBeGreaterThan(0);

    sim.invuln = 1;
    sim.scheduleAttack(aura, false);
    for (let i = 0; i < Math.round(2.2 / DT); i++) {
      sim.invuln = 1;
      sim.step(DT, { dx: 0, dy: 0 });
      sim.drainEvents();
    }
    const pulses = sim.projectiles.filter((p) => p.icon === 'bullet_aura');
    expect(pulses.length).toBeGreaterThan(aura.projectile!.count);
  });

  it('强制位移：牵引区把静止玩家拉向导师，反向移动可挣脱', () => {
    const cfg = ATTACK_BY_ID.pull.zone!;
    expect(cfg.effect).toBe('pull');
    expect(cfg.pullStrength!).toBeLessThan(GAME.PLAYER.SPEED);

    const make = () => {
      const sim = new Simulation(7005);
      sim.scheduleAttack(ATTACK_BY_ID.pull, false);
      const t = sim.telegraphs[0];
      t.targetX = sim.player.x;
      t.targetY = sim.player.y;
      for (let i = 0; i < Math.round(1.0 / DT); i++) {
        sim.invuln = 1;
        sim.step(DT, { dx: 0, dy: 0 });
      }
      expect(sim.zones.some((z) => z.attack.id === 'pull')).toBe(true);
      return sim;
    };
    const idle = make();
    const before = Math.hypot(idle.player.x - idle.boss.x, idle.player.y - idle.boss.y);
    for (let i = 0; i < Math.round(0.5 / DT); i++) {
      idle.invuln = 1;
      idle.step(DT, { dx: 0, dy: 0 });
    }
    const after = Math.hypot(idle.player.x - idle.boss.x, idle.player.y - idle.boss.y);
    expect(before - after).toBeGreaterThan(20);

    const struggle = make();
    const dir = Math.sign(struggle.boss.x - struggle.player.x) || 1;
    const sBefore = Math.hypot(struggle.player.x - struggle.boss.x, struggle.player.y - struggle.boss.y);
    for (let i = 0; i < Math.round(0.5 / DT); i++) {
      struggle.invuln = 1;
      struggle.step(DT, { dx: -dir, dy: 0 });
    }
    const sAfter = Math.hypot(struggle.player.x - struggle.boss.x, struggle.player.y - struggle.boss.y);
    expect(sBefore - sAfter).toBeLessThan(before - after);
  });
});
