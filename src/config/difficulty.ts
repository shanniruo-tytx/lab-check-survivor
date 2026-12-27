/** 难度曲线：裁去原 0–60s 的入门段，开局直接进入原 60s 强度 */
export interface PhaseDef {
  at: number;
  name: string;
  bossTexture: string;
}

export const DIFFICULTY: {
  /** 开局直接跳过原曲线的前 60 秒（招式解锁、攻击间隔、导师形态同步前移） */
  START_OFFSET: number;
  INTERVAL_START: number;
  INTERVAL_MIN: number;
  INTERVAL_RAMP_SECONDS: number;
  FIRST_ATTACK_DELAY: number;
  AREA_MIN_GAP: number;
  PHASES: readonly PhaseDef[];
  COMBO_AFTER: number;
} = {
  START_OFFSET: 60,
  /** 原 2.2s 曲线在 t=60s 处为 1.8125s，此处即开局实际间隔 */
  INTERVAL_START: 2.2,
  INTERVAL_MIN: 0.65,
  INTERVAL_RAMP_SECONDS: 240,
  /** 开局 0.55s 后即出现首次预警 */
  FIRST_ATTACK_DELAY: 0.55,
  /** 区域攻击（Call / 会议）不会连续叠加，保证可达安全空间 */
  AREA_MIN_GAP: 2.8,
  /** 形态阈值按实际生存秒数：开局阶段二，120 秒进入阶段三（原 180 秒） */
  PHASES: [
    { at: 0, name: '连环追问', bossTexture: 'boss_p2' },
    { at: 120, name: '数据轰炸', bossTexture: 'boss_p3' },
  ],
  /** 组合压迫按实际 120 秒开启（原 180 秒），预警时长不削减 */
  COMBO_AFTER: 120,
};

/** 将实际生存秒数映射为裁去前 60 秒后的有效难度时间（攻击间隔与招式解锁用） */
export function effectiveTime(elapsed: number): number {
  return Math.max(0, elapsed) + DIFFICULTY.START_OFFSET;
}

export function attackIntervalAt(elapsed: number): number {
  const t = Math.min(1, Math.max(0, effectiveTime(elapsed) / DIFFICULTY.INTERVAL_RAMP_SECONDS));
  return DIFFICULTY.INTERVAL_START +
    (DIFFICULTY.INTERVAL_MIN - DIFFICULTY.INTERVAL_START) * t;
}

export function phaseAt(elapsed: number): PhaseDef {
  let current = DIFFICULTY.PHASES[0];
  for (const p of DIFFICULTY.PHASES) {
    if (elapsed >= p.at) current = p;
  }
  return current;
}
