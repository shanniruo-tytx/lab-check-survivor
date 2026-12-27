/** 核心规则常量：依据 GDD.md V0.2 第2节，并按实机画质/手感实测校准 */
export const GAME = {
  /** 1.2x 扩展画布：地图可行走面积较初版 +36%，HUD 第二行独立承载套组协同栏 */
  WIDTH: 1152,
  HEIGHT: 648,
  /** 固定步长模拟，受限 delta 防止切标签后跳帧 */
  FIXED_DT: 1 / 60,
  MAX_FRAME_DELTA: 0.05,
  /** 玩家可行走边界（家具沿边装饰，不参与碰撞；HUD 高 100，不覆盖地图） */
  BOUNDS: { left: 36, right: 1116, top: 112, bottom: 612 },
  PLAYER: {
    SPEED: 180,
    MAX_SPIRIT: 100,
    HIT_DAMAGE: 10,
    INVULNERABLE: 0.8,
    /** 与 1x 像素角色的可见躯干宽度（约 13px）一致，缩小判定便于穿过弹幕缝 */
    HIT_RADIUS: 7,
    /** 拾取物基础触碰距离（额外加拾取物半径） */
    PICKUP_REACH: 8,
  },
  BOSS: {
    SPEED: 40,
    RADIUS: 9,
    PHASE3_RADIUS: 14,
    BOUNDS: { left: 140, right: 1012, top: 126, bottom: 420 },
  },
  PROJECTILE: {
    MAX: 200,
    TTL: 6,
    /** 与 32px 弹幕图标的可见核心半径一致 */
    HIT_RADIUS: 8,
  },
  PICKUP: {
    MAX: 3,
    RADIUS: 12,
    LIFETIME: 11,
    FIRST_AT: 5,
    INTERVAL_MIN: 9,
    INTERVAL_MAX: 13,
    SPIRIT_RESTORE: 15,
    CALM_RADIUS: 200,
    /** 冷静便签清弹后短时护身，避免刚清完就被补刀 */
    CALM_INVULN: 0.75,
    BARRIER_DURATION: 2.6,
    HASTE_DURATION: 5,
    HASTE_BONUS: 0.35,
    BULLET_SLOW_DURATION: 5,
    BULLET_SLOW_FACTOR: 0.55,
    ZONE_SLOW_FACTOR: 0.45,
  },
  UPGRADE_INTERVAL: 30,
  UPGRADE_CHOICES: 3,
  STORAGE_KEY: 'lab-check-survivor:save:v1',
} as const;
