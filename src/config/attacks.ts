/** 攻击配置：保留 GDD.md V0.2 五类攻击的解锁/预警数值，扩充阶段内变体；配置驱动，不含硬编码逻辑 */
import type { SfxKey } from '../systems/SoundSystem';

export type AttackId =
  | 'result' | 'deadline' | 'why' | 'literature' | 'call'
  | 'revision' | 'meeting' | 'groupchat' | 'ring' | 'review'
  | 'slow_field' | 'burn' | 'aura' | 'pull';

export type AttackKind = 'projectile' | 'zone';
export type ZoneEffect = 'damage' | 'slow' | 'burn' | 'pull';

export type ProjectilePattern =
  | 'aim'          // 单发瞄准
  | 'snipe'        // 三连高速狙击（每波重新锁定）
  | 'homing'       // 追踪
  | 'fan'          // 扇形齐射
  | 'spiral'       // 多波旋转风车
  | 'boomerang'    // 折返回旋
  | 'edge_wall'    // 边缘推进弹幕带（带缺口）
  | 'gap_wall'     // 横向留缝弹墙（多波错位缺口）
  | 'aura_pulse'   // 导师自身周围扩散脉冲
  | 'ring';        // 全向环形

export type WallEdge = 'top' | 'bottom' | 'left' | 'right';

export interface ProjectileConfig {
  count: number;
  speed: number;
  /** 扇形/环形总张角；count=1 时为 0 */
  spreadDeg: number;
  radius: number;
  pattern: ProjectilePattern;
  /** 波数（默认 1） */
  waves?: number;
  /** 波间隔（秒） */
  waveGap?: number;
  /** 每波额外旋转角（度） */
  spinDeg?: number;
  /** 狙击每波是否重新锁定玩家 */
  reaim?: boolean;
  /** 折返弹掉头时刻（秒） */
  turnAt?: number;
  /** 追踪弹最大转向角速度（弧度/秒） */
  homingTurn?: number;
  /** 追踪持续时长（秒） */
  homingDuration?: number;
  /** 弹幕带缺口数量 */
  gaps?: number;
  /** 单个缺口宽度（逻辑像素） */
  gapWidth?: number;
}

export interface ZoneConfig {
  shape: 'circle' | 'rect';
  /** circle 半径；rect 宽高 */
  radius?: number;
  width?: number;
  height?: number;
  /** 预警结束后的生效时长；0 表示瞬时爆发 */
  activeDuration: number;
  /** 区域机制：默认伤害；slow 减速 / burn 持续灼烧 / pull 强制牵引 */
  effect?: ZoneEffect;
  /** slow：区域内移速倍率 */
  slowFactor?: number;
  /** burn：每次灼烧间隔与伤害 */
  burnTick?: number;
  burnDamage?: number;
  /** pull：指向导师的牵引速度（像素/秒） */
  pullStrength?: number;
  /** 连环爆发（主爆后按 gap 秒追加 count-1 次小爆） */
  chain?: { count: number; gap: number; radiusScale: number };
}

export interface AttackConfig {
  id: AttackId;
  name: string;
  shortWord: string;
  kind: AttackKind;
  /** 视觉与声音预警时长（秒） */
  telegraph: number;
  /** 解锁时间（秒，按裁去前 60 秒后的有效时间） */
  unlockAt: number;
  /** 弹幕图标资源 key */
  icon: string;
  /** 短音效 key */
  sound: SfxKey;
  /** 机制主题色（预警、语录框、发射闪光统一按此着色） */
  color: number;
  colorHex: string;
  projectile?: ProjectileConfig;
  zone?: ZoneConfig;
  /** 导师自身近身压迫圈（持续施压，逼迫玩家保持距离） */
  bodyAura?: { radius: number; damage: number; tick: number };
}

export const ATTACKS: AttackConfig[] = [
  {
    id: 'result',
    name: '今天有什么结果',
    shortWord: '?',
    kind: 'projectile',
    telegraph: 0.6,
    unlockAt: 0,
    icon: 'bullet_question',
    sound: 'telegraph',
    color: 0xff4d4d,
    colorHex: '#FF4D4D',
    projectile: {
      pattern: 'snipe', count: 5, speed: 320, spreadDeg: 26, radius: 8,
      waves: 3, waveGap: 0.24, reaim: true,
    },
  },
  {
    id: 'deadline',
    name: 'DDL 倒计时',
    shortWord: 'DDL',
    kind: 'projectile',
    telegraph: 0.7,
    unlockAt: 15,
    icon: 'bullet_clock',
    sound: 'phone',
    color: 0xff7043,
    colorHex: '#FF7043',
    projectile: {
      pattern: 'homing', count: 6, speed: 165, spreadDeg: 90, radius: 9,
      homingTurn: 1.75, homingDuration: 3.8,
    },
  },
  {
    id: 'why',
    name: '为什么然后呢',
    shortWord: '为啥',
    kind: 'projectile',
    telegraph: 0.7,
    unlockAt: 30,
    icon: 'bullet_why',
    sound: 'telegraph',
    color: 0xe85d4a,
    colorHex: '#E85D4A',
    projectile: { pattern: 'fan', count: 5, speed: 155, spreadDeg: 72, radius: 8 },
  },
  {
    id: 'slow_field',
    name: '先别走，再聊两句',
    shortWord: '慢',
    kind: 'zone',
    telegraph: 0.9,
    unlockAt: 40,
    icon: 'bullet_slow',
    sound: 'telegraph',
    color: 0x7a9bff,
    colorHex: '#7A9BFF',
    zone: {
      shape: 'circle', radius: 120, activeDuration: 3.5,
      effect: 'slow', slowFactor: 0.45,
    },
  },
  {
    id: 'literature',
    name: '文献轰炸',
    shortWord: '文献',
    kind: 'projectile',
    telegraph: 0.8,
    unlockAt: 45,
    icon: 'bullet_paper',
    sound: 'telegraph',
    color: 0xe85d4a,
    colorHex: '#E85D4A',
    projectile: {
      pattern: 'spiral', count: 4, speed: 140, spreadDeg: 360, radius: 8,
      waves: 3, waveGap: 0.28, spinDeg: 22,
    },
  },
  {
    id: 'call',
    name: '夺命连环Call',
    shortWord: 'Call',
    kind: 'zone',
    telegraph: 1.0,
    unlockAt: 60,
    icon: 'bullet_phone',
    sound: 'phone',
    color: 0xf5b942,
    colorHex: '#F5B942',
    zone: {
      shape: 'circle', radius: 55, activeDuration: 0.35,
      effect: 'damage',
      chain: { count: 3, gap: 0.3, radiusScale: 0.82 },
    },
  },
  {
    id: 'burn',
    name: '实验台过热',
    shortWord: '燃',
    kind: 'zone',
    telegraph: 1.0,
    unlockAt: 70,
    icon: 'bullet_burn',
    sound: 'phone',
    color: 0xff9b3d,
    colorHex: '#FF9B3D',
    zone: {
      shape: 'rect', width: 180, height: 110, activeDuration: 3.0,
      effect: 'burn', burnTick: 0.55, burnDamage: 5,
    },
  },
  {
    id: 'revision',
    name: '改回第一版',
    shortWord: '改',
    kind: 'projectile',
    telegraph: 0.7,
    unlockAt: 75,
    icon: 'bullet_return',
    sound: 'telegraph',
    color: 0xe85d4a,
    colorHex: '#E85D4A',
    projectile: {
      pattern: 'boomerang', count: 5, speed: 210, spreadDeg: 78, radius: 8,
      waves: 2, waveGap: 0.55, turnAt: 1.6, spinDeg: 12,
    },
  },
  {
    id: 'meeting',
    name: '简单开个会',
    shortWord: '会',
    kind: 'zone',
    telegraph: 1.2,
    unlockAt: 90,
    icon: 'bullet_meeting',
    sound: 'telegraph',
    color: 0xf5b942,
    colorHex: '#F5B942',
    zone: { shape: 'rect', width: 150, height: 96, activeDuration: 2.0, effect: 'damage' },
  },
  {
    id: 'aura',
    name: '贴身查岗',
    shortWord: '盯',
    kind: 'projectile',
    telegraph: 0.85,
    unlockAt: 100,
    icon: 'bullet_aura',
    sound: 'telegraph',
    color: 0xd95fa8,
    colorHex: '#D95FA8',
    projectile: {
      pattern: 'aura_pulse', count: 14, speed: 135, spreadDeg: 360, radius: 8,
      waves: 3, waveGap: 0.6, spinDeg: 13,
    },
    bodyAura: { radius: 38, damage: 8, tick: 0.9 },
  },
  {
    id: 'groupchat',
    name: '群内 @全体',
    shortWord: '@',
    kind: 'projectile',
    telegraph: 0.9,
    unlockAt: 105,
    icon: 'bullet_at',
    sound: 'phone',
    color: 0xe85d4a,
    colorHex: '#E85D4A',
    projectile: {
      pattern: 'edge_wall', count: 13, speed: 135, spreadDeg: 0, radius: 8,
      gaps: 2, gapWidth: 96,
    },
  },
  {
    id: 'ring',
    name: '全员查岗',
    shortWord: '!',
    kind: 'projectile',
    telegraph: 0.8,
    unlockAt: 120,
    icon: 'bullet_ring',
    sound: 'telegraph',
    color: 0xe85d4a,
    colorHex: '#E85D4A',
    projectile: { pattern: 'ring', count: 12, speed: 150, spreadDeg: 360, radius: 8 },
  },
  {
    id: 'pull',
    name: '来我办公室一趟',
    shortWord: '来',
    kind: 'zone',
    telegraph: 0.95,
    unlockAt: 135,
    icon: 'bullet_pull',
    sound: 'phone',
    color: 0x4fd1e5,
    colorHex: '#4FD1E5',
    zone: {
      shape: 'circle', radius: 155, activeDuration: 1.3,
      effect: 'pull', pullStrength: 155,
    },
  },
  {
    id: 'review',
    name: '盲审意见',
    shortWord: '审',
    kind: 'projectile',
    telegraph: 1.0,
    unlockAt: 150,
    icon: 'bullet_review',
    sound: 'telegraph',
    color: 0xe85d4a,
    colorHex: '#E85D4A',
    projectile: {
      pattern: 'gap_wall', count: 15, speed: 150, spreadDeg: 0, radius: 8,
      waves: 2, waveGap: 1.35, gapWidth: 120,
    },
  },
];

export const ATTACK_BY_ID: Record<AttackId, AttackConfig> = Object.fromEntries(
  ATTACKS.map((a) => [a.id, a]),
) as Record<AttackId, AttackConfig>;
