/** 与渲染解耦的纯规则模拟层：可在 Node 下直接单测与压测 */
import {
  ATTACKS, ATTACK_BY_ID,
  type AttackConfig, type AttackId, type ProjectilePattern, type WallEdge,
} from '../config/attacks';
import { DIFFICULTY, attackIntervalAt, effectiveTime, phaseAt } from '../config/difficulty';
import { GAME } from '../config/game';
import { PICKUPS, PICKUP_BY_ID, type PickupKind } from '../config/pickups';
import {
  BOSS_QUOTES, HIT_QUOTES, PICKUP_QUOTES, REACTION_DURATION,
  achievementsFor, titleFor, type RunSummary,
} from '../config/quotes';
import {
  SKILL_EFFECT, SKILL_MAX_LEVEL, SKILL_SETS, SKILL_BY_ID, SKILLS,
  levelOf, setTier, tableAt,
  type SkillId, type SkillLevels, type SkillSet,
} from '../config/skills';
import { Rng } from '../utils/rng';
import { angleTo, circleCircle, circleRect, clamp, normalize, type Rect, type Vec2 } from './geometry';

export type SimEvent =
  | { type: 'telegraph'; attack: AttackConfig; quote: string }
  | { type: 'fire'; attack: AttackConfig; x: number; y: number }
  | { type: 'hit'; x: number; y: number }
  | { type: 'burn'; x: number; y: number }
  | { type: 'barrier'; x: number; y: number }
  | { type: 'shield_block'; x: number; y: number }
  | { type: 'clear'; count: number; x: number; y: number; radius: number }
  | { type: 'coffee'; x: number; y: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; value: number }
  | { type: 'reaction'; reaction: ActiveReaction }
  | { type: 'upgrade_offer'; choices: SkillId[] }
  | { type: 'upgrade_picked'; skill: SkillId; level: number }
  | { type: 'pool_empty' }
  | { type: 'revive_offer' }
  | { type: 'supply_refresh'; count: number }
  | { type: 'death' }
  | { type: 'phase'; index: number; name: string };

/** 当前展示的导师台词，严格绑定正在预警或刚发射的招式 */
export interface ActiveQuote {
  attackId: AttackId;
  name: string;
  shortWord: string;
  icon: string;
  text: string;
  remain: number;
}

/** 吃到补给（学生吐槽）或受击（导师补刀）时弹出的反应气泡 */
export interface ActiveReaction {
  speaker: 'student' | 'boss';
  /** 来源：补给 id 或致伤招式 id */
  source: PickupKind | AttackId;
  label: string;
  icon: string;
  text: string;
  color: number;
  remain: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  baseVx: number;
  baseVy: number;
  radius: number;
  ttl: number;
  /** 生成该弹幕的招式（用于受击台词精确对应；手工构造的测试弹幕可省略） */
  attackId?: AttackId;
  icon: string;
  shortWord: string;
  angle: number;
  pattern?: ProjectilePattern;
  homing?: { turnRate: number; remain: number };
  boomerang?: { turnAt: number; elapsed: number; returning: boolean };
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  remain: number;
  lifetime: number;
}

export interface Telegraph {
  id: number;
  attack: AttackConfig;
  remain: number;
  duration: number;
  targetX: number;
  targetY: number;
  aimAngle: number;
  combo: boolean;
  edge?: WallEdge;
  gapCenter?: number;
  gapWidth?: number;
}

export interface Zone {
  id: number;
  groupId?: number;
  attack: AttackConfig;
  shape: 'circle' | 'rect';
  x: number;
  y: number;
  radius?: number;
  rect?: Rect;
  remain: number;
  activeDuration: number;
}

type PendingAction =
  | {
    kind: 'projectile_wave';
    at: number;
    attack: AttackConfig;
    aimAngle: number;
    wave: number;
    reaim?: boolean;
    edge?: WallEdge;
    gapCenter?: number;
  }
  | {
    kind: 'zone_chain';
    at: number;
    attack: AttackConfig;
    x: number;
    y: number;
    radius: number;
    groupId: number;
    index: number;
  };

export interface InputState {
  dx: number;
  dy: number;
}

export interface Snapshot {
  elapsed: number;
  spirit: number;
  maxSpirit: number;
  hits: number;
  cleared: number;
  invuln: number;
  phaseIndex: number;
  paused: boolean;
  dead: boolean;
  player: Vec2;
  boss: Vec2;
  projectiles: readonly Projectile[];
  pickups: readonly Pickup[];
  telegraphs: readonly Telegraph[];
  zones: readonly Zone[];
  skills: readonly SkillId[];
  skillLevels: Readonly<Record<SkillId, number>>;
  setTiers: Readonly<Record<SkillSet, 0 | 2 | 4>>;
  pendingChoices: readonly SkillId[];
  activeQuote: ActiveQuote | undefined;
  activeReaction: ActiveReaction | undefined;
  shieldReady: boolean;
  /** 补给状态：免打扰无敌 / 冰美式加速 / 缓速贴减速弹幕 / 减速场影响 */
  barrierTimer: number;
  hastePickupTimer: number;
  bulletSlowTimer: number;
  zoneSlowTimer: number;
  auraActive: boolean;
  /** 复活 / 刷新补给剩余次数（每局限制） */
  reviveLeft: number;
  refreshLeft: number;
  /** 精神归零后等待玩家决定是否看广告复活，期间模拟冻结 */
  reviveOffer: boolean;
  summary: RunSummary;
}

export class Simulation {
  elapsed = 0;
  spirit: number = GAME.PLAYER.MAX_SPIRIT;
  hits = 0;
  cleared = 0;
  invuln = 0;
  paused = false;
  dead = false;
  /** 页面启用商业化复活入口；默认 false 保持旧测试与纯玩法行为 */
  allowRevive = false;
  reviveLeft = 1;
  refreshLeft = 2;
  reviveOffer = false;
  player: Vec2 = { x: GAME.WIDTH / 2, y: GAME.HEIGHT / 2 + 90 };
  boss: Vec2 = { x: GAME.WIDTH / 2, y: 190 };
  projectiles: Projectile[] = [];
  pickups: Pickup[] = [];
  telegraphs: Telegraph[] = [];
  zones: Zone[] = [];
  /** 已拥有的不同能力（用于兼容摘要与旧调用） */
  skills = new Set<SkillId>();
  /** 每项能力的当前等级 1..3 */
  skillLevels: SkillLevels = new Map<SkillId, number>();
  cooldowns = new Map<SkillId, number>();
  pendingChoices: SkillId[] = [];
  activeQuote?: ActiveQuote;
  activeReaction?: ActiveReaction;
  events: SimEvent[] = [];

  private rng: Rng;
  private nextId = 1;
  private nextAttackAt: number = DIFFICULTY.FIRST_ATTACK_DELAY;
  private nextUpgradeAt = GAME.UPGRADE_INTERVAL;
  private nextPickupAt: number = GAME.PICKUP.FIRST_AT;
  private lastAreaEnd = -999;
  private phaseIndex = 0;
  private recentAttacks: AttackId[] = [];
  private pendingActions: PendingAction[] = [];
  private hasteTimer = 0;
  private intelClearTimer = 12;
  private vitalityRegenTimer = 16;
  barrierTimer = 0;
  hastePickupTimer = 0;
  bulletSlowTimer = 0;
  zoneSlowTimer = 0;
  private auraTickTimer = 0;
  private burnTickTimers = new Map<number, number>();

  constructor(seed?: number) {
    this.rng = new Rng(seed);
  }

  reset(seed?: number): void {
    if (seed !== undefined) this.rng = new Rng(seed);
    this.elapsed = 0;
    this.spirit = GAME.PLAYER.MAX_SPIRIT;
    this.hits = 0;
    this.cleared = 0;
    this.invuln = 0;
    this.paused = false;
    this.dead = false;
    this.reviveLeft = 1;
    this.refreshLeft = 2;
    this.reviveOffer = false;
    this.player = { x: GAME.WIDTH / 2, y: GAME.HEIGHT / 2 + 90 };
    this.boss = { x: GAME.WIDTH / 2, y: 190 };
    this.projectiles = [];
    this.pickups = [];
    this.telegraphs = [];
    this.zones = [];
    this.skills.clear();
    this.skillLevels.clear();
    this.cooldowns.clear();
    this.pendingChoices = [];
    this.activeQuote = undefined;
    this.activeReaction = undefined;
    this.events = [];
    this.nextAttackAt = DIFFICULTY.FIRST_ATTACK_DELAY;
    this.nextUpgradeAt = GAME.UPGRADE_INTERVAL;
    this.nextPickupAt = GAME.PICKUP.FIRST_AT;
    this.lastAreaEnd = -999;
    this.phaseIndex = 0;
    this.recentAttacks = [];
    this.pendingActions = [];
    this.hasteTimer = 0;
    this.intelClearTimer = 12;
    this.vitalityRegenTimer = 16;
    this.barrierTimer = 0;
    this.hastePickupTimer = 0;
    this.bulletSlowTimer = 0;
    this.zoneSlowTimer = 0;
    this.auraTickTimer = 0;
    this.burnTickTimers.clear();
  }

  drainEvents(): SimEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** 全屏清弹（复活 / 刷新补给），clear 事件半径受控以便冲击环可见但不铺满全屏 */
  private clearAllBullets(): number {
    const count = this.projectiles.length;
    if (count === 0) return 0;
    this.projectiles = [];
    this.cleared += count;
    this.events.push({ type: 'clear', count, x: this.player.x, y: this.player.y, radius: 260 });
    return count;
  }

  /** 放弃复活，正常结算 */
  declineRevive(): void {
    if (!this.reviveOffer) return;
    this.reviveOffer = false;
    this.dead = true;
    this.events.push({ type: 'death' });
  }

  /** 看广告复活：回 60% 精神、全屏清弹、2.5s 无敌保底；时间与难度不回退 */
  revive(): boolean {
    if (!this.reviveOffer || this.reviveLeft <= 0) return false;
    this.reviveOffer = false;
    this.dead = false;
    this.reviveLeft--;
    this.spirit = Math.max(1, Math.ceil(this.maxSpirit * 0.6));
    this.invuln = 2.5;
    this.barrierTimer = Math.max(this.barrierTimer, 1.2);
    this.telegraphs = [];
    this.pendingActions = [];
    this.clearAllBullets();
    this.events.push({ type: 'barrier', x: this.player.x, y: this.player.y });
    return true;
  }

  /** 看广告刷新补给：全屏清弹 + 玩家附近立刻刷出 2 个补给 */
  refreshSupplies(): boolean {
    if (this.paused || this.dead || this.reviveOffer || this.refreshLeft <= 0) return false;
    this.refreshLeft--;
    this.clearAllBullets();
    const kinds: PickupKind[] = ['spirit', 'calm', 'barrier', 'haste', 'slow'];
    const chosen: PickupKind[] = [this.rng.pick<PickupKind>(['spirit', 'calm']), this.rng.pick<PickupKind>(kinds)];
    let added = 0;
    for (const kind of chosen) {
      const spot = this.findNearPickupSpot();
      if (!spot) continue;
      this.pickups.push({
        id: this.nextId++, kind, x: spot.x, y: spot.y,
        remain: GAME.PICKUP.LIFETIME, lifetime: GAME.PICKUP.LIFETIME,
      });
      added++;
    }
    this.events.push({ type: 'supply_refresh', count: added });
    return true;
  }

  private findNearPickupSpot(): Vec2 | undefined {
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = this.rng.range(0, Math.PI * 2);
      const dist = this.rng.range(85, 155);
      const x = clamp(this.player.x + Math.cos(angle) * dist, GAME.BOUNDS.left + 36, GAME.BOUNDS.right - 36);
      const y = clamp(this.player.y + Math.sin(angle) * dist, GAME.BOUNDS.top + 36, GAME.BOUNDS.bottom - 36);
      if (this.pickups.some((p) => Math.hypot(x - p.x, y - p.y) < 48)) continue;
      return { x, y };
    }
    return undefined;
  }

  /** 测试/调试辅助：直接设置某项能力等级 */
  setSkillLevel(id: SkillId, level: number): void {
    const before = this.maxSpirit;
    if (level <= 0) {
      this.skillLevels.delete(id);
      this.skills.delete(id);
      this.cooldowns.delete(id);
    } else {
      const lv = Math.min(SKILL_MAX_LEVEL, level);
      this.skillLevels.set(id, lv);
      this.skills.add(id);
      if (id === 'loss_shield' && !this.cooldowns.has(id)) this.cooldowns.set(id, 0);
    }
    const after = this.maxSpirit;
    if (after > before) this.spirit = Math.min(after, this.spirit + (after - before));
    else this.spirit = Math.min(after, this.spirit);
  }

  get activeSetTiers(): Record<SkillSet, 0 | 2 | 4> {
    return {
      slack: setTier(this.skillLevels, 'slack'),
      intel: setTier(this.skillLevels, 'intel'),
      vitality: setTier(this.skillLevels, 'vitality'),
    };
  }

  get maxSpirit(): number {
    return GAME.PLAYER.MAX_SPIRIT +
      tableAt(SKILL_EFFECT.spiritCapBonus, levelOf(this.skillLevels, 'spirit_cap')) +
      (setTier(this.skillLevels, 'vitality') === 4 ? 35 : 0);
  }

  get shieldCooldown(): number {
    return tableAt(SKILL_EFFECT.shieldCooldown, levelOf(this.skillLevels, 'loss_shield'));
  }

  get shieldReady(): boolean {
    return levelOf(this.skillLevels, 'loss_shield') > 0 &&
      (this.cooldowns.get('loss_shield') ?? 0) <= 0;
  }

  get speedMultiplier(): number {
    const skill = clamp(1 - tableAt(SKILL_EFFECT.projectileSlow, levelOf(this.skillLevels, 'read_receipt')), 0.5, 1);
    return skill * (this.bulletSlowTimer > 0 ? GAME.PICKUP.BULLET_SLOW_FACTOR : 1);
  }

  get playerSpeedMultiplier(): number {
    const tier4 = setTier(this.skillLevels, 'slack') === 4;
    const base = 1 + tableAt(SKILL_EFFECT.speedBonus, levelOf(this.skillLevels, 'fast_escape')) +
      (tier4 ? 0.15 : 0) +
      (this.hasteTimer > 0 ? (tier4 ? 0.45 : 0.25) : 0) +
      (this.hastePickupTimer > 0 ? GAME.PICKUP.HASTE_BONUS : 0);
    return base * (this.zoneSlowTimer > 0 ? GAME.PICKUP.ZONE_SLOW_FACTOR : 1);
  }

  get auraActive(): boolean {
    return effectiveTime(this.elapsed) >= ATTACK_BY_ID.aura.unlockAt;
  }

  get pickupReach(): number {
    return GAME.PLAYER.HIT_RADIUS + GAME.PICKUP.RADIUS + GAME.PLAYER.PICKUP_REACH +
      (setTier(this.skillLevels, 'slack') === 2 || setTier(this.skillLevels, 'slack') === 4 ? 12 : 0);
  }

  snapshot(): Snapshot {
    const levels = {} as Record<SkillId, number>;
    for (const s of SKILLS) levels[s.id] = levelOf(this.skillLevels, s.id);
    return {
      elapsed: this.elapsed,
      spirit: this.spirit,
      maxSpirit: this.maxSpirit,
      hits: this.hits,
      cleared: this.cleared,
      invuln: this.invuln,
      phaseIndex: this.phaseIndex,
      paused: this.paused,
      dead: this.dead,
      player: { ...this.player },
      boss: { ...this.boss },
      projectiles: this.projectiles,
      pickups: this.pickups,
      telegraphs: this.telegraphs,
      zones: this.zones,
      skills: [...this.skills],
      skillLevels: levels,
      setTiers: this.activeSetTiers,
      pendingChoices: [...this.pendingChoices],
      activeQuote: this.activeQuote ? { ...this.activeQuote } : undefined,
      activeReaction: this.activeReaction ? { ...this.activeReaction } : undefined,
      shieldReady: this.shieldReady,
      barrierTimer: this.barrierTimer,
      hastePickupTimer: this.hastePickupTimer,
      bulletSlowTimer: this.bulletSlowTimer,
      zoneSlowTimer: this.zoneSlowTimer,
      auraActive: this.auraActive,
      reviveLeft: this.reviveLeft,
      refreshLeft: this.refreshLeft,
      reviveOffer: this.reviveOffer,
      summary: this.summary(),
    };
  }

  summary(): RunSummary {
    return {
      seconds: Math.floor(this.elapsed),
      hits: this.hits,
      cleared: this.cleared,
      skills: [...this.skills],
      skillLevels: SKILLS.filter((s) => levelOf(this.skillLevels, s.id) > 0)
        .map((s) => [s.id, levelOf(this.skillLevels, s.id)]),
      sets: SKILL_SETS.filter((set) => setTier(this.skillLevels, set.id) > 0)
        .map((set) => set.id),
    };
  }

  step(dt: number, input: InputState): void {
    if (this.paused || this.dead || this.reviveOffer) return;
    const stepDt = clamp(dt, 0, GAME.MAX_FRAME_DELTA);
    if (stepDt <= 0) return;

    this.elapsed += stepDt;
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - stepDt);
    if (this.hasteTimer > 0) this.hasteTimer = Math.max(0, this.hasteTimer - stepDt);
    if (this.barrierTimer > 0) this.barrierTimer = Math.max(0, this.barrierTimer - stepDt);
    if (this.hastePickupTimer > 0) this.hastePickupTimer = Math.max(0, this.hastePickupTimer - stepDt);
    if (this.bulletSlowTimer > 0) this.bulletSlowTimer = Math.max(0, this.bulletSlowTimer - stepDt);
    if (this.zoneSlowTimer > 0) this.zoneSlowTimer = Math.max(0, this.zoneSlowTimer - stepDt);
    if (this.activeQuote) {
      this.activeQuote.remain -= stepDt;
      if (this.activeQuote.remain <= 0) this.activeQuote = undefined;
    }
    if (this.activeReaction) {
      this.activeReaction.remain -= stepDt;
      if (this.activeReaction.remain <= 0) this.activeReaction = undefined;
    }

    this.updatePhase();
    this.updateBoss(stepDt);
    this.updatePlayer(stepDt, input);
    this.updateBodyAura(stepDt);
    this.updateSkills(stepDt);
    this.updateAttackSchedule();
    this.updateTelegraphs(stepDt);
    this.updatePendingActions();
    this.updateZones(stepDt);
    this.updateProjectiles(stepDt);
    this.updatePickups(stepDt);
    this.checkUpgrade();
  }

  chooseSkill(id: SkillId): boolean {
    if (!this.paused || !this.pendingChoices.includes(id)) return false;
    const nextLevel = levelOf(this.skillLevels, id) + 1;
    if (nextLevel > SKILL_MAX_LEVEL) return false;
    const beforeMax = this.maxSpirit;
    this.setSkillLevel(id, nextLevel);
    const cd = SKILL_BY_ID[id].cooldown[nextLevel - 1];
    // Loss护盾选中即充能可用；周期类能力从选中时刻开始计冷却
    this.cooldowns.set(id, id === 'loss_shield' ? 0 : cd);
    const afterMax = this.maxSpirit;
    if (afterMax > beforeMax) this.spirit = Math.min(afterMax, this.spirit + (afterMax - beforeMax));
    this.pendingChoices = [];
    this.paused = false;
    this.events.push({ type: 'upgrade_picked', skill: id, level: nextLevel });
    return true;
  }

  private updatePhase(): void {
    const phase = phaseAt(this.elapsed);
    const idx = DIFFICULTY.PHASES.indexOf(phase);
    if (idx !== this.phaseIndex) {
      this.phaseIndex = idx;
      this.events.push({ type: 'phase', index: idx, name: phase.name });
    }
  }

  private updatePlayer(dt: number, input: InputState): void {
    const dir = normalize(input.dx, input.dy);
    const speed = GAME.PLAYER.SPEED * this.playerSpeedMultiplier;
    let fx = dir.x * speed;
    let fy = dir.y * speed;
    // 强制牵引：处于「来我办公室一趟」区域内时，额外施加指向导师的位移（玩家可反向挣脱）
    for (const z of this.zones) {
      if (z.attack.zone?.effect !== 'pull') continue;
      const inside = z.shape === 'circle' && z.radius !== undefined
        ? circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.x, z.y, z.radius)
        : z.rect !== undefined && circleRect(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.rect);
      if (!inside) continue;
      const pull = normalize(this.boss.x - this.player.x, this.boss.y - this.player.y);
      fx += pull.x * (z.attack.zone.pullStrength ?? 150);
      fy += pull.y * (z.attack.zone.pullStrength ?? 150);
    }
    this.player.x = clamp(this.player.x + fx * dt, GAME.BOUNDS.left, GAME.BOUNDS.right);
    this.player.y = clamp(this.player.y + fy * dt, GAME.BOUNDS.top, GAME.BOUNDS.bottom);
  }

  private updateBoss(dt: number): void {
    const b = GAME.BOSS.BOUNDS;
    const targetX = clamp(this.player.x, b.left + 30, b.right - 30);
    const targetY = clamp(260 + Math.sin(this.elapsed * 0.72) * 120, b.top, b.bottom);
    const dir = normalize(targetX - this.boss.x, targetY - this.boss.y);
    this.boss.x = clamp(this.boss.x + dir.x * GAME.BOSS.SPEED * dt, b.left, b.right);
    this.boss.y = clamp(this.boss.y + dir.y * GAME.BOSS.SPEED * dt, b.top, b.bottom);
  }

  /** 导师自身近身压迫圈：解锁后贴脸持续施压，逼迫玩家拉开距离 */
  private updateBodyAura(dt: number): void {
    const aura = ATTACK_BY_ID.aura.bodyAura;
    if (!this.auraActive || !aura) {
      this.auraTickTimer = 0;
      return;
    }
    this.auraTickTimer -= dt;
    if (this.auraTickTimer > 0) return;
    const dist = Math.hypot(this.player.x - this.boss.x, this.player.y - this.boss.y);
    if (dist > aura.radius + GAME.PLAYER.HIT_RADIUS) {
      this.auraTickTimer = 0.1;
      return;
    }
    this.auraTickTimer = aura.tick;
    this.applyDamage(aura.damage, 'aura');
  }

  private heal(amount: number): number {
    const tier = setTier(this.skillLevels, 'vitality');
    const mult = tier === 4 ? 1.6 : tier >= 2 ? 1.25 : 1;
    const actual = Math.min(this.maxSpirit - this.spirit, amount * mult);
    this.spirit = Math.min(this.maxSpirit, this.spirit + amount * mult);
    return actual;
  }

  private updateSkills(dt: number): void {
    for (const [id, remain] of this.cooldowns) {
      if (remain > 0) this.cooldowns.set(id, Math.max(0, remain - dt));
    }

    const reportLv = levelOf(this.skillLevels, 'auto_report');
    if (reportLv > 0) {
      const next = (this.cooldowns.get('auto_report') ?? 0) - dt;
      if (next <= 0) {
        const cd = tableAt(SKILL_EFFECT.reportCooldown, reportLv);
        this.cooldowns.set('auto_report', cd);
        this.clearBulletsInRadius(this.player.x, this.player.y, tableAt(SKILL_EFFECT.reportRadius, reportLv));
      } else {
        this.cooldowns.set('auto_report', next);
      }
    }

    const coffeeLv = levelOf(this.skillLevels, 'coffee');
    if (coffeeLv > 0) {
      const next = (this.cooldowns.get('coffee') ?? 0) - dt;
      if (next <= 0) {
        this.cooldowns.set('coffee', 20);
        this.heal(tableAt(SKILL_EFFECT.coffeeHeal, coffeeLv));
        this.events.push({ type: 'coffee', x: this.player.x, y: this.player.y });
      } else {
        this.cooldowns.set('coffee', next);
      }
    }

    const slackLv = levelOf(this.skillLevels, 'slack_break');
    if (slackLv > 0) {
      const next = (this.cooldowns.get('slack_break') ?? 0) - dt;
      if (next <= 0) {
        this.cooldowns.set('slack_break', 22);
        this.heal(tableAt(SKILL_EFFECT.slackHeal, slackLv));
        this.events.push({ type: 'coffee', x: this.player.x, y: this.player.y });
      } else {
        this.cooldowns.set('slack_break', next);
      }
    }

    // 情报套 4 件：每 12 秒自动清除半径 200 内弹幕
    if (setTier(this.skillLevels, 'intel') === 4) {
      this.intelClearTimer -= dt;
      if (this.intelClearTimer <= 0) {
        this.intelClearTimer = 12;
        this.clearBulletsInRadius(this.player.x, this.player.y, 200);
      }
    }

    // 续命套 4 件：每 16 秒额外恢复 8 精神（再乘套组恢复加成）
    if (setTier(this.skillLevels, 'vitality') === 4) {
      this.vitalityRegenTimer -= dt;
      if (this.vitalityRegenTimer <= 0) {
        this.vitalityRegenTimer = 16;
        this.heal(8);
        this.events.push({ type: 'coffee', x: this.player.x, y: this.player.y });
      }
    }
  }

  private clearBulletsInRadius(x: number, y: number, radius: number): number {
    let removed = 0;
    this.projectiles = this.projectiles.filter((p) => {
      const hit = circleCircle(x, y, radius, p.x, p.y, p.radius);
      if (hit) removed++;
      return !hit;
    });
    if (removed > 0) {
      this.cleared += removed;
      this.events.push({ type: 'clear', count: removed, x, y, radius });
    }
    return removed;
  }

  private hasActiveArea(): boolean {
    return this.zones.length > 0 ||
      this.telegraphs.some((t) => t.attack.kind === 'zone') ||
      this.pendingActions.some((a) => a.kind === 'zone_chain');
  }

  private updateAttackSchedule(): void {
    if (this.elapsed < this.nextAttackAt) return;
    const jitter = this.rng.range(0.92, 1.08);
    this.nextAttackAt = this.elapsed + attackIntervalAt(this.elapsed) * jitter;

    const eff = effectiveTime(this.elapsed);
    const candidates = ATTACKS.filter((a) => a.unlockAt <= eff);
    const safe = candidates.filter((a) =>
      a.kind !== 'zone' || (!this.hasActiveArea() && this.elapsed - this.lastAreaEnd >= DIFFICULTY.AREA_MIN_GAP),
    );
    const fallback = safe.length > 0 ? safe : candidates.filter((a) => a.kind !== 'zone');
    const lastTwo = this.recentAttacks.slice(-2);
    const fresh = fallback.filter((a) => !lastTwo.includes(a.id));
    const pool = fresh.length > 0 ? fresh : fallback;
    const chosen = this.rng.pick(pool.length > 0 ? pool : [ATTACKS[0]]);
    this.rememberAttack(chosen.id);
    this.scheduleAttack(chosen, false);

    if (this.elapsed >= DIFFICULTY.COMBO_AFTER &&
        chosen.kind !== 'zone' &&
        !this.hasActiveArea() &&
        this.rng.next() < 0.35) {
      const others = fallback.filter((a) => a.kind !== 'zone' && a.id !== chosen.id);
      if (others.length > 0) {
        const extra = this.rng.pick(others);
        this.rememberAttack(extra.id);
        this.scheduleAttack(extra, true);
      }
    }
  }

  private rememberAttack(id: AttackId): void {
    this.recentAttacks.push(id);
    if (this.recentAttacks.length > 3) this.recentAttacks.shift();
  }

  private wallGapCenter(spanStart: number, spanEnd: number, gapWidth: number, avoid?: number): number {
    const margin = gapWidth / 2 + 16;
    let value = this.rng.range(spanStart + margin, spanEnd - margin);
    if (avoid !== undefined && Math.abs(value - avoid) < gapWidth + 60) {
      value = avoid + (avoid > (spanStart + spanEnd) / 2 ? -(gapWidth + 90) : (gapWidth + 90));
    }
    return clamp(value, spanStart + margin, spanEnd - margin);
  }

  /** 调度一次带预警的攻击（仅供测试/调试直接调用） */
  scheduleAttack(attack: AttackConfig, combo: boolean): void {
    let duration = attack.telegraph;
    if (attack.kind === 'zone') {
      duration += tableAt(SKILL_EFFECT.zoneTelegraphBonus, levelOf(this.skillLevels, 'intel_network'));
    }
    const intelTier = setTier(this.skillLevels, 'intel');
    if (intelTier >= 2) duration += 0.15;
    if (intelTier === 4) duration += 0.35;
    if (combo) duration += 0.35;
    const aimAngle = angleTo(this.boss, this.player);

    let edge: WallEdge | undefined;
    let gapCenter: number | undefined;
    let gapWidth: number | undefined;
    if (attack.projectile?.pattern === 'edge_wall') {
      edge = this.rng.pick<WallEdge>(['top', 'bottom', 'left', 'right']);
      gapWidth = attack.projectile.gapWidth ?? 96;
      const horizontal = edge === 'top' || edge === 'bottom';
      gapCenter = this.wallGapCenter(
        horizontal ? GAME.BOUNDS.left : GAME.BOUNDS.top,
        horizontal ? GAME.BOUNDS.right : GAME.BOUNDS.bottom,
        gapWidth,
      );
    } else if (attack.projectile?.pattern === 'gap_wall') {
      gapWidth = attack.projectile.gapWidth ?? 120;
      gapCenter = this.wallGapCenter(GAME.BOUNDS.left, GAME.BOUNDS.right, gapWidth);
    }

    this.telegraphs.push({
      id: this.nextId++,
      attack,
      remain: duration,
      duration,
      targetX: this.player.x,
      targetY: this.player.y,
      aimAngle,
      combo,
      edge,
      gapCenter,
      gapWidth,
    });
    const quote = this.rng.pick(BOSS_QUOTES[attack.id]);
    this.activeQuote = {
      attackId: attack.id,
      name: attack.name,
      shortWord: attack.shortWord,
      icon: attack.icon,
      text: quote,
      remain: duration + 0.35,
    };
    this.events.push({ type: 'telegraph', attack, quote });
  }

  private updateTelegraphs(dt: number): void {
    for (const t of this.telegraphs) t.remain -= dt;
    const fired = this.telegraphs.filter((t) => t.remain <= 0);
    this.telegraphs = this.telegraphs.filter((t) => t.remain > 0);
    for (const t of fired) this.fire(t);
  }

  private fire(t: Telegraph): void {
    const attack = t.attack;
    this.events.push({ type: 'fire', attack, x: this.boss.x, y: this.boss.y });
    if (this.activeQuote?.attackId === attack.id) {
      this.activeQuote.remain = Math.max(this.activeQuote.remain, 0.45);
    }

    if (attack.projectile) {
      this.spawnWave(attack, t.aimAngle, 0, t.edge, t.gapCenter);
      const cfg = attack.projectile;
      const waves = cfg.waves ?? 1;
      for (let wave = 1; wave < waves; wave++) {
        this.pendingActions.push({
          kind: 'projectile_wave',
          at: this.elapsed + (cfg.waveGap ?? 0.3) * wave,
          attack,
          aimAngle: t.aimAngle,
          wave,
          reaim: cfg.reaim,
          edge: t.edge,
          gapCenter: t.gapCenter,
        });
      }
      return;
    }
    if (!attack.zone) return;
    const groupId = this.nextId++;
    if (attack.zone.shape === 'circle') {
      const radius = attack.zone.radius ?? 55;
      const cx = clamp(t.targetX, GAME.BOUNDS.left + radius, GAME.BOUNDS.right - radius);
      const cy = clamp(t.targetY, GAME.BOUNDS.top + radius, GAME.BOUNDS.bottom - radius);
      this.spawnCircleBurst(attack, cx, cy, radius, groupId);
      const chain = attack.zone.chain;
      if (chain) {
        const dir = normalize(cx - this.boss.x, cy - this.boss.y);
        for (let i = 1; i < chain.count; i++) {
          const offset = (i % 2 === 1 ? 1 : -1) * 34 * Math.ceil(i / 2);
          const bx = clamp(cx + dir.x * offset, GAME.BOUNDS.left + radius, GAME.BOUNDS.right - radius);
          const by = clamp(cy + dir.y * offset, GAME.BOUNDS.top + radius, GAME.BOUNDS.bottom - radius);
          this.pendingActions.push({
            kind: 'zone_chain',
            at: this.elapsed + chain.gap * i,
            attack,
            x: bx,
            y: by,
            radius: radius * Math.pow(chain.radiusScale, i),
            groupId,
            index: i,
          });
        }
      }
    } else {
      const w = attack.zone.width ?? 150;
      const h = attack.zone.height ?? 96;
      const x = clamp(t.targetX - w / 2, GAME.BOUNDS.left, GAME.BOUNDS.right - w);
      const y = clamp(t.targetY - h / 2, GAME.BOUNDS.top, GAME.BOUNDS.bottom - h);
      this.zones.push({
        id: this.nextId++,
        groupId,
        attack,
        shape: 'rect',
        x,
        y,
        rect: { x, y, w, h },
        remain: attack.zone.activeDuration,
        activeDuration: attack.zone.activeDuration,
      });
    }
  }

  private updatePendingActions(): void {
    const due = this.pendingActions.filter((a) => a.at <= this.elapsed);
    if (due.length === 0) return;
    this.pendingActions = this.pendingActions.filter((a) => a.at > this.elapsed);
    for (const action of due) {
      if (action.kind === 'projectile_wave') {
        const cfg = action.attack.projectile;
        if (!cfg) continue;
        let gapCenter = action.gapCenter;
        if (cfg.pattern === 'gap_wall' && action.wave > 0 && gapCenter !== undefined) {
          gapCenter = this.wallGapCenter(
            GAME.BOUNDS.left, GAME.BOUNDS.right, cfg.gapWidth ?? 120, gapCenter,
          );
        }
        const aim = action.reaim ? angleTo(this.boss, this.player) : action.aimAngle;
        this.spawnWave(action.attack, aim, action.wave, action.edge, gapCenter);
      } else {
        this.spawnCircleBurst(action.attack, action.x, action.y, action.radius, action.groupId);
      }
    }
  }

  private spawnCircleBurst(attack: AttackConfig, cx: number, cy: number, radius: number, groupId: number): void {
    const existing = this.zones.find((z) => z.groupId === groupId);
    const activeDuration = attack.zone?.activeDuration ?? 0.35;
    if (existing) {
      existing.x = cx;
      existing.y = cy;
      existing.radius = radius;
      existing.remain = activeDuration;
      existing.activeDuration = activeDuration;
    } else {
      this.zones.push({
        id: this.nextId++,
        groupId,
        attack,
        shape: 'circle',
        x: cx,
        y: cy,
        radius,
        remain: activeDuration,
        activeDuration,
      });
    }
    if ((attack.zone?.effect ?? 'damage') === 'damage' &&
        circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, cx, cy, radius)) {
      this.applyDamage(GAME.PLAYER.HIT_DAMAGE, attack.id);
    }
  }

  private spawnWave(
    attack: AttackConfig, aimAngle: number, wave: number,
    edge?: WallEdge, gapCenter?: number,
  ): void {
    const cfg = attack.projectile;
    if (!cfg) return;
    const base = cfg.speed * this.speedMultiplier;
    const spin = ((cfg.spinDeg ?? 0) * wave * Math.PI) / 180;
    const common = {
      radius: cfg.radius,
      ttl: GAME.PROJECTILE.TTL,
      attackId: attack.id,
      icon: attack.icon,
      shortWord: attack.shortWord,
      pattern: cfg.pattern,
    };

    const push = (x: number, y: number, angle: number, extras?: Partial<Projectile>) => {
      if (this.projectiles.length >= GAME.PROJECTILE.MAX) return;
      this.projectiles.push({
        id: this.nextId++,
        x, y,
        baseVx: Math.cos(angle) * base,
        baseVy: Math.sin(angle) * base,
        angle,
        ...common,
        ...extras,
      });
    };

    if (cfg.pattern === 'edge_wall' && edge !== undefined && gapCenter !== undefined) {
      const horizontal = edge === 'top' || edge === 'bottom';
      const gapWidth = cfg.gapWidth ?? 96;
      const gaps = cfg.gaps ?? 2;
      const centers: number[] = [];
      for (let g = 0; g < gaps; g++) {
        const offset = gaps === 1 ? 0 : (g - (gaps - 1) / 2) * 150;
        centers.push(gapCenter + offset);
      }
      const start = horizontal ? GAME.BOUNDS.left + 14 : GAME.BOUNDS.top + 14;
      const end = horizontal ? GAME.BOUNDS.right - 14 : GAME.BOUNDS.bottom - 14;
      const angle = edge === 'top' ? Math.PI / 2 : edge === 'bottom' ? -Math.PI / 2
        : edge === 'left' ? 0 : Math.PI;
      for (let i = 0; i < cfg.count; i++) {
        const pos = start + ((end - start) * i) / Math.max(1, cfg.count - 1);
        if (centers.some((gc) => Math.abs(pos - gc) < gapWidth / 2 + cfg.radius)) continue;
        const x = horizontal ? pos : (edge === 'left' ? GAME.BOUNDS.left - 10 : GAME.BOUNDS.right + 10);
        const y = horizontal ? (edge === 'top' ? GAME.BOUNDS.top - 10 : GAME.BOUNDS.bottom + 10) : pos;
        push(x, y, angle);
      }
      return;
    }

    if (cfg.pattern === 'gap_wall' && gapCenter !== undefined) {
      const gapWidth = cfg.gapWidth ?? 120;
      const start = GAME.BOUNDS.left + 14;
      const end = GAME.BOUNDS.right - 14;
      for (let i = 0; i < cfg.count; i++) {
        const x = start + ((end - start) * i) / Math.max(1, cfg.count - 1);
        if (Math.abs(x - gapCenter) < gapWidth / 2 + cfg.radius) continue;
        push(x, GAME.BOUNDS.top - 10, Math.PI / 2);
      }
      return;
    }

    for (let i = 0; i < cfg.count; i++) {
      if (this.projectiles.length >= GAME.PROJECTILE.MAX) break;
      let angle: number;
      if (cfg.spreadDeg >= 360) {
        angle = aimAngle + spin + (i / cfg.count) * Math.PI * 2;
      } else if (cfg.count === 1) {
        angle = aimAngle + spin;
      } else {
        const spread = (cfg.spreadDeg * Math.PI) / 180;
        angle = aimAngle + spin - spread / 2 + (spread / (cfg.count - 1)) * i;
      }
      push(this.boss.x, this.boss.y, angle,
        cfg.pattern === 'homing'
          ? { homing: { turnRate: cfg.homingTurn ?? 1.0, remain: cfg.homingDuration ?? 2.8 } }
          : cfg.pattern === 'boomerang'
            ? { boomerang: { turnAt: cfg.turnAt ?? 0.95, elapsed: 0, returning: false } }
            : undefined,
      );
    }
  }

  private updateZones(dt: number): void {
    const hadZones = this.zones.length > 0;
    for (const z of this.zones) z.remain -= dt;
    this.zones = this.zones.filter((z) => z.remain > 0);
    if (hadZones && this.zones.length === 0 && !this.hasActiveArea()) this.lastAreaEnd = this.elapsed;
    const activeIds = new Set<number>();
    for (const z of this.zones) {
      activeIds.add(z.id);
      const effect = z.attack.zone?.effect ?? 'damage';
      const hit = z.shape === 'circle' && z.radius !== undefined
        ? circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.x, z.y, z.radius)
        : z.rect !== undefined
          ? circleRect(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.rect)
          : false;
      if (!hit) continue;
      if (effect === 'slow') {
        // 离开减速区后 0.12 秒缓冲再恢复正常移速
        this.zoneSlowTimer = 0.12;
      } else if (effect === 'burn') {
        const tick = z.attack.zone?.burnTick ?? 0.55;
        const next = (this.burnTickTimers.get(z.id) ?? tick) - dt;
        if (next <= 0) {
          this.burnTickTimers.set(z.id, tick);
          this.applyDamage(z.attack.zone?.burnDamage ?? 5, z.attack.id);
          this.events.push({ type: 'burn', x: this.player.x, y: this.player.y });
        } else {
          this.burnTickTimers.set(z.id, next);
        }
      } else if (effect === 'pull') {
        // 强制位移由 updatePlayer 统一处理
      } else if (z.attack.id !== 'call') {
        this.applyDamage(GAME.PLAYER.HIT_DAMAGE, z.attack.id);
      }
    }
    for (const id of this.burnTickTimers.keys()) {
      if (!activeIds.has(id)) this.burnTickTimers.delete(id);
    }
  }

  private updateProjectiles(dt: number): void {
    const mult = this.speedMultiplier;
    const kept: Projectile[] = [];
    for (const p of this.projectiles) {
      const speed = Math.hypot(p.baseVx, p.baseVy);
      if (p.homing && p.homing.remain > 0) {
        const desired = angleTo(p, this.player);
        const current = Math.atan2(p.baseVy, p.baseVx);
        let delta = desired - current;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        const maxTurn = p.homing.turnRate * dt;
        const next = current + clamp(delta, -maxTurn, maxTurn);
        p.baseVx = Math.cos(next) * speed;
        p.baseVy = Math.sin(next) * speed;
        p.angle = next;
        p.homing.remain -= dt;
      }
      if (p.boomerang) {
        p.boomerang.elapsed += dt;
        if (!p.boomerang.returning && p.boomerang.elapsed >= p.boomerang.turnAt) {
          p.boomerang.returning = true;
          const back = angleTo(p, this.boss);
          p.baseVx = Math.cos(back) * speed;
          p.baseVy = Math.sin(back) * speed;
          p.angle = back;
        }
        if (p.boomerang.returning && circleCircle(p.x, p.y, p.radius, this.boss.x, this.boss.y, 26)) {
          continue;
        }
      }
      p.x += p.baseVx * mult * dt;
      p.y += p.baseVy * mult * dt;
      p.ttl -= dt;
      if (p.ttl <= 0 || p.x < -24 || p.x > GAME.WIDTH + 24 || p.y < -24 || p.y > GAME.HEIGHT + 24) {
        continue;
      }
      if (circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, p.x, p.y, p.radius)) {
        if (this.invuln <= 0) {
          this.applyDamage(GAME.PLAYER.HIT_DAMAGE, p.attackId);
          continue;
        }
      }
      kept.push(p);
    }
    this.projectiles = kept;
  }

  private updatePickups(dt: number): void {
    const max = GAME.PICKUP.MAX + tableAt(SKILL_EFFECT.pickupMaxBonus, levelOf(this.skillLevels, 'radar_pickup'));
    for (const p of this.pickups) p.remain -= dt;
    this.pickups = this.pickups.filter((p) => p.remain > 0);

    if (this.elapsed >= this.nextPickupAt && this.pickups.length < max) {
      const spot = this.findPickupSpot();
      if (spot) {
        const totalWeight = PICKUPS.reduce((sum, p) => sum + p.weight, 0);
        let roll = this.rng.next() * totalWeight;
        let kind: PickupKind = 'spirit';
        for (const p of PICKUPS) {
          roll -= p.weight;
          if (roll <= 0) {
            kind = p.id;
            break;
          }
        }
        this.pickups.push({
          id: this.nextId++,
          kind,
          x: spot.x,
          y: spot.y,
          remain: GAME.PICKUP.LIFETIME,
          lifetime: GAME.PICKUP.LIFETIME,
        });
      }
      const reduction = tableAt(SKILL_EFFECT.pickupIntervalReduction, levelOf(this.skillLevels, 'radar_pickup'));
      this.nextPickupAt = this.elapsed + clamp(
        this.rng.range(GAME.PICKUP.INTERVAL_MIN, GAME.PICKUP.INTERVAL_MAX) - reduction, 4, 20,
      );
    }

    const kept: Pickup[] = [];
    for (const p of this.pickups) {
      if (circleCircle(this.player.x, this.player.y, this.pickupReach, p.x, p.y, 0)) {
        let value = 0;
        if (p.kind === 'spirit') {
          value = Math.round(this.heal(
            GAME.PICKUP.SPIRIT_RESTORE + tableAt(SKILL_EFFECT.thermosRestore, levelOf(this.skillLevels, 'thermos')),
          ));
          if (value === 0) value = GAME.PICKUP.SPIRIT_RESTORE;
        } else if (p.kind === 'calm') {
          const radius = GAME.PICKUP.CALM_RADIUS +
            tableAt(SKILL_EFFECT.thermosCalmRadius, levelOf(this.skillLevels, 'thermos'));
          value = this.clearBulletsInRadius(this.player.x, this.player.y, radius);
          this.invuln = Math.max(this.invuln, GAME.PICKUP.CALM_INVULN);
        } else if (p.kind === 'barrier') {
          this.barrierTimer = GAME.PICKUP.BARRIER_DURATION;
          value = GAME.PICKUP.BARRIER_DURATION;
          this.events.push({ type: 'barrier', x: p.x, y: p.y });
        } else if (p.kind === 'haste') {
          this.hastePickupTimer = GAME.PICKUP.HASTE_DURATION;
          value = GAME.PICKUP.HASTE_DURATION;
        } else {
          this.bulletSlowTimer = GAME.PICKUP.BULLET_SLOW_DURATION;
          value = GAME.PICKUP.BULLET_SLOW_DURATION;
        }
        this.events.push({ type: 'pickup', kind: p.kind, x: p.x, y: p.y, value });
        this.sayPickup(p.kind);
      } else {
        kept.push(p);
      }
    }
    this.pickups = kept;
  }

  private findPickupSpot(): Vec2 | undefined {
    const pad = 48;
    for (let attempt = 0; attempt < 16; attempt++) {
      const x = this.rng.range(GAME.BOUNDS.left + pad, GAME.BOUNDS.right - pad);
      const y = this.rng.range(GAME.BOUNDS.top + pad, GAME.BOUNDS.bottom - pad);
      if (Math.hypot(x - this.player.x, y - this.player.y) < 70) continue;
      if (Math.hypot(x - this.boss.x, y - this.boss.y) < 60) continue;
      const inDanger = this.zones.some((z) =>
        z.shape === 'circle' && z.radius !== undefined
          ? Math.hypot(x - z.x, y - z.y) < z.radius + 24
          : z.rect !== undefined &&
            x > z.rect.x - 20 && x < z.rect.x + z.rect.w + 20 &&
            y > z.rect.y - 20 && y < z.rect.y + z.rect.h + 20,
      );
      if (inDanger) continue;
      if (this.pickups.some((p) => Math.hypot(x - p.x, y - p.y) < 60)) continue;
      return { x, y };
    }
    return undefined;
  }

  /** 学生吃补给的吐槽 / 导师受击命中时的补刀台词，均与来源 id 严格对应 */
  private sayReaction(reaction: Omit<ActiveReaction, 'remain'>): void {
    this.activeReaction = { ...reaction, remain: REACTION_DURATION };
    this.events.push({ type: 'reaction', reaction: { ...this.activeReaction } });
  }

  private sayPickup(kind: PickupKind): void {
    const cfg = PICKUP_BY_ID[kind];
    this.sayReaction({
      speaker: 'student',
      source: kind,
      label: cfg.name,
      icon: cfg.icon,
      color: cfg.color,
      text: this.rng.pick(PICKUP_QUOTES[kind]),
    });
  }

  private sayHit(source?: AttackId): void {
    const id = source ?? this.recentAttacks[this.recentAttacks.length - 1] ?? 'result';
    const attack = ATTACK_BY_ID[id];
    this.sayReaction({
      speaker: 'boss',
      source: id,
      label: attack.name,
      icon: attack.icon,
      color: attack.color,
      text: this.rng.pick(HIT_QUOTES[id]),
    });
  }

  private applyDamage(amount: number = GAME.PLAYER.HIT_DAMAGE, source?: AttackId): void {
    if (this.barrierTimer > 0 || this.invuln > 0 || this.dead) return;
    if (this.shieldReady) {
      this.cooldowns.set('loss_shield', this.shieldCooldown);
      this.invuln = 0.5;
      this.events.push({ type: 'shield_block', x: this.player.x, y: this.player.y });
      return;
    }
    const damage = Math.max(2, amount -
      tableAt(SKILL_EFFECT.damageReduction, levelOf(this.skillLevels, 'steady_hand')));
    this.spirit -= damage;
    this.hits++;
    const slackTier = setTier(this.skillLevels, 'slack');
    this.invuln = GAME.PLAYER.INVULNERABLE +
      tableAt(SKILL_EFFECT.extraInvuln, levelOf(this.skillLevels, 'desk_shift')) +
      (slackTier === 4 ? 0.35 : 0);
    if (slackTier === 4) this.hasteTimer = 1.2;
    this.events.push({ type: 'hit', x: this.player.x, y: this.player.y });
    this.sayHit(source);
    if (this.spirit <= 0) {
      this.spirit = 0;
      if (this.allowRevive && this.reviveLeft > 0) {
        this.reviveOffer = true;
        this.events.push({ type: 'revive_offer' });
      } else {
        this.dead = true;
        this.events.push({ type: 'death' });
      }
    }
  }

  private checkUpgrade(): void {
    if (this.elapsed < this.nextUpgradeAt) return;
    this.nextUpgradeAt += GAME.UPGRADE_INTERVAL;
    const remaining = SKILLS.filter((s) => levelOf(this.skillLevels, s.id) < SKILL_MAX_LEVEL).map((s) => s.id);
    if (remaining.length === 0) {
      this.heal(10);
      this.events.push({ type: 'pool_empty' });
      return;
    }
    // 尽量让三张卡覆盖不同套组，方便凑套
    const shuffled = this.rng.shuffle(remaining);
    const chosen: SkillId[] = [];
    const usedSets = new Set<SkillSet>();
    for (const id of shuffled) {
      const set = SKILL_BY_ID[id].set;
      if (!usedSets.has(set)) {
        chosen.push(id);
        usedSets.add(set);
      }
      if (chosen.length === GAME.UPGRADE_CHOICES) break;
    }
    for (const id of shuffled) {
      if (chosen.length >= GAME.UPGRADE_CHOICES) break;
      if (!chosen.includes(id)) chosen.push(id);
    }
    this.pendingChoices = chosen;
    this.paused = true;
    this.events.push({ type: 'upgrade_offer', choices: [...chosen] });
  }

  static unlockedAttacks(elapsed: number): AttackId[] {
    const eff = effectiveTime(elapsed);
    return ATTACKS.filter((a) => a.unlockAt <= eff).map((a) => a.id);
  }

  static attackById(id: AttackId): AttackConfig {
    return ATTACK_BY_ID[id];
  }
}

export function resultTitle(summary: RunSummary): string {
  return titleFor(summary);
}

export function earnedAchievements(summary: RunSummary): string[] {
  return achievementsFor(summary);
}
