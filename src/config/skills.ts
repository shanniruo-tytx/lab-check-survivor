/** 局内能力：12 张卡 × 3 级 × 3 套组；全部仅本局有效，无叠层上限以外的养成 */
export type SkillSet = 'slack' | 'intel' | 'vitality';

export type SkillId =
  | 'fast_escape' | 'loss_shield' | 'desk_shift' | 'slack_break'
  | 'intel_network' | 'auto_report' | 'read_receipt' | 'radar_pickup'
  | 'coffee' | 'spirit_cap' | 'steady_hand' | 'thermos';

export const SKILL_MAX_LEVEL = 3;

/** 三套组高区分度主题色：青绿 / 蓝紫 / 暖金，避开危险弹幕的橙红 */
export const SET_COLORS = {
  slack: 0x4fd1a5,
  intel: 0x7a9bff,
  vitality: 0xf6d35c,
} as const;

export interface SkillSetDef {
  id: SkillSet;
  name: string;
  color: number;
  colorHex: string;
  bonus2: string;
  bonus4: string;
  /** HUD 胶囊内的精简文案，避免遮挡地图 */
  bonus2Short: string;
  bonus4Short: string;
}

export const SKILL_SETS: readonly SkillSetDef[] = [
  {
    id: 'slack', name: '摸鱼套', color: SET_COLORS.slack, colorHex: '#4FD1A5',
    bonus2: '拾取范围 +12',
    bonus4: '移速 +15%，受击后 1.2 秒移速 +45%，且受击无敌 +0.35 秒',
    bonus2Short: '拾取范围 +12',
    bonus4Short: '移速+15% · 受击疾跑+45% · 无敌+0.35s',
  },
  {
    id: 'intel', name: '情报套', color: SET_COLORS.intel, colorHex: '#7A9BFF',
    bonus2: '所有预警 +0.15 秒',
    bonus4: '预警再 +0.35 秒；每 12 秒自动清除半径 200 内弹幕',
    bonus2Short: '所有预警 +0.15s',
    bonus4Short: '预警再+0.35s · 每12s清弹半径200',
  },
  {
    id: 'vitality', name: '续命套', color: SET_COLORS.vitality, colorHex: '#F6D35C',
    bonus2: '所有精神恢复 +25%',
    bonus4: '精神上限 +35 并立刻回 35；恢复 ×1.6；每 16 秒额外回 8 精神',
    bonus2Short: '精神恢复 +25%',
    bonus4Short: '上限+35 · 恢复×1.6 · 每16s回8',
  },
];

export const SET_BY_ID: Record<SkillSet, SkillSetDef> = Object.fromEntries(
  SKILL_SETS.map((s) => [s.id, s]),
) as Record<SkillSet, SkillSetDef>;

export interface SkillConfig {
  id: SkillId;
  name: string;
  short: string;
  set: SkillSet;
  /** 三个等级的效果描述（对应 Lv1 / Lv2 / Lv3） */
  descriptions: readonly [string, string, string];
  icon: string;
  /** 三个等级的冷却秒数；被动为 0 */
  cooldown: readonly [number, number, number];
  color: number;
}

export const SKILLS: readonly SkillConfig[] = [
  // 摸鱼套：机动与躲避（青绿）
  {
    id: 'fast_escape', name: '熟练跑路', short: '跑路', set: 'slack', icon: 'skill_shoes',
    descriptions: ['移动速度 +12%', '移动速度 +20%', '移动速度 +28%'],
    cooldown: [0, 0, 0], color: SET_COLORS.slack,
  },
  {
    id: 'loss_shield', name: 'Loss护盾', short: '护盾', set: 'slack', icon: 'skill_shield',
    descriptions: ['每20秒充能，抵挡1次伤害', '每16秒充能，抵挡1次伤害', '每12秒充能，抵挡1次伤害'],
    cooldown: [20, 16, 12], color: SET_COLORS.slack,
  },
  {
    id: 'desk_shift', name: '工位腾挪', short: '腾挪', set: 'slack', icon: 'skill_shift',
    descriptions: ['受击无敌 +0.15秒', '受击无敌 +0.30秒', '受击无敌 +0.45秒'],
    cooldown: [0, 0, 0], color: SET_COLORS.slack,
  },
  {
    id: 'slack_break', name: '摸鱼间隙', short: '摸鱼', set: 'slack', icon: 'skill_break',
    descriptions: ['每22秒恢复6精神', '每22秒恢复10精神', '每22秒恢复14精神'],
    cooldown: [22, 22, 22], color: SET_COLORS.slack,
  },
  // 情报套：预警与清弹（蓝紫）
  {
    id: 'intel_network', name: '师兄情报网', short: '情报', set: 'intel', icon: 'skill_radar',
    descriptions: ['范围预警 +0.3秒', '范围预警 +0.5秒', '范围预警 +0.7秒'],
    cooldown: [0, 0, 0], color: SET_COLORS.intel,
  },
  {
    id: 'auto_report', name: '自动日报', short: '日报', set: 'intel', icon: 'skill_report',
    descriptions: ['每12秒清除半径90弹幕', '每10秒清除半径110弹幕', '每8秒清除半径130弹幕'],
    cooldown: [12, 10, 8], color: SET_COLORS.intel,
  },
  {
    id: 'read_receipt', name: '已读不回', short: '已读', set: 'intel', icon: 'skill_read',
    descriptions: ['所有弹幕减速12%', '所有弹幕减速22%', '所有弹幕减速32%'],
    cooldown: [0, 0, 0], color: SET_COLORS.intel,
  },
  {
    id: 'radar_pickup', name: '群消息雷达', short: '雷达', set: 'intel', icon: 'skill_radar2',
    descriptions: ['补给间隔 -2秒', '补给间隔 -4秒', '补给间隔 -6秒，上限+1'],
    cooldown: [0, 0, 0], color: SET_COLORS.intel,
  },
  // 续命套：精神与补给（暖金）
  {
    id: 'coffee', name: '咖啡续命', short: '咖啡', set: 'vitality', icon: 'skill_coffee',
    descriptions: ['每20秒恢复6精神', '每20秒恢复10精神', '每20秒恢复14精神'],
    cooldown: [20, 20, 20], color: SET_COLORS.vitality,
  },
  {
    id: 'spirit_cap', name: '心理建设', short: '心态', set: 'vitality', icon: 'skill_cap',
    descriptions: ['精神上限+15，立刻回15', '精神上限+30，立刻回30', '精神上限+45，立刻回45'],
    cooldown: [0, 0, 0], color: SET_COLORS.vitality,
  },
  {
    id: 'steady_hand', name: '稳住心态', short: '稳住', set: 'vitality', icon: 'skill_steady',
    descriptions: ['受击伤害 -1', '受击伤害 -2', '受击伤害 -3'],
    cooldown: [0, 0, 0], color: SET_COLORS.vitality,
  },
  {
    id: 'thermos', name: '保温杯', short: '保温', set: 'vitality', icon: 'skill_thermos',
    descriptions: ['热可可多回5，冷静范围+45', '热可可多回10，冷静范围+90', '热可可多回15，冷静范围+135'],
    cooldown: [0, 0, 0], color: SET_COLORS.vitality,
  },
];

export const SKILL_BY_ID: Record<SkillId, SkillConfig> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s]),
) as Record<SkillId, SkillConfig>;

export type SkillLevels = Map<SkillId, number>;

export function levelOf(levels: ReadonlyMap<SkillId, number>, id: SkillId): number {
  return levels.get(id) ?? 0;
}

/** 按等级取数值表；等级 0 返回基准值 */
export function tableAt(table: readonly number[], level: number): number {
  return table[Math.min(Math.max(0, level), table.length - 1)] ?? 0;
}

/** 套组内不同能力数量（等级 ≥ 1 计入） */
export function setCount(levels: ReadonlyMap<SkillId, number>, set: SkillSet): number {
  return SKILLS.filter((s) => s.set === set && levelOf(levels, s.id) > 0).length;
}

/** 套组激活档位：0 / 2 / 4 */
export function setTier(levels: ReadonlyMap<SkillId, number>, set: SkillSet): 0 | 2 | 4 {
  const count = setCount(levels, set);
  return count >= 4 ? 4 : count >= 2 ? 2 : 0;
}

export const SKILL_EFFECT = {
  speedBonus: [0, 0.12, 0.20, 0.28],
  shieldCooldown: [20, 20, 16, 12],
  extraInvuln: [0, 0.15, 0.30, 0.45],
  slackHeal: [0, 6, 10, 14],
  zoneTelegraphBonus: [0, 0.3, 0.5, 0.7],
  reportRadius: [0, 90, 110, 130],
  reportCooldown: [0, 12, 10, 8],
  projectileSlow: [0, 0.12, 0.22, 0.32],
  pickupIntervalReduction: [0, 2, 4, 6],
  pickupMaxBonus: [0, 0, 0, 1],
  coffeeHeal: [0, 6, 10, 14],
  spiritCapBonus: [0, 15, 30, 45],
  damageReduction: [0, 1, 2, 3],
  thermosRestore: [0, 5, 10, 15],
  thermosCalmRadius: [0, 45, 90, 135],
} as const;
