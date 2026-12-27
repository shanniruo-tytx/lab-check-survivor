/** 资源清单：所有游戏纹理与音效由 tools/generate_assets.py、tools/generate_audio.py 原创生成 */
export const TEXTURES = {
  playerWalk: 'player_walk',
  playerIdle: 'player_idle',
  bossP1: 'boss_p1',
  bossP2: 'boss_p2',
  bossP3: 'boss_p3',
  bulletQuestion: 'bullet_question',
  bulletPhone: 'bullet_phone',
  bulletMeeting: 'bullet_meeting',
  bulletRing: 'bullet_ring',
  bulletClock: 'bullet_clock',
  bulletWhy: 'bullet_why',
  bulletPaper: 'bullet_paper',
  bulletReturn: 'bullet_return',
  bulletAt: 'bullet_at',
  bulletReview: 'bullet_review',
  bulletSlow: 'bullet_slow',
  bulletBurn: 'bullet_burn',
  bulletAura: 'bullet_aura',
  bulletPull: 'bullet_pull',
  pickupCocoa: 'pickup_cocoa',
  pickupCalm: 'pickup_calm',
  pickupBarrier: 'pickup_barrier',
  pickupHaste: 'pickup_haste',
  pickupSlow: 'pickup_slow',
  skillShield: 'skill_shield',
  skillReport: 'skill_report',
  skillRadar: 'skill_radar',
  skillCoffee: 'skill_coffee',
  skillShoes: 'skill_shoes',
  skillRead: 'skill_read',
  skillShift: 'skill_shift',
  skillBreak: 'skill_break',
  skillRadar2: 'skill_radar2',
  skillCap: 'skill_cap',
  skillSteady: 'skill_steady',
  skillThermos: 'skill_thermos',
  fxHit: 'fx_hit',
  fxShield: 'fx_shield',
  fxClear: 'fx_clear',
  fxCoffee: 'fx_coffee',
  uiPanel: 'ui_panel',
  uiPanelCream: 'ui_panel_cream',
  uiCard: 'ui_card',
  tiles: [
    'tile_floor_a', 'tile_floor_b', 'tile_wall', 'tile_wall_top', 'tile_wall_corner',
    'tile_door', 'tile_window', 'tile_desk', 'tile_desk_side', 'tile_chair',
    'tile_monitor', 'tile_keyboard', 'tile_server', 'tile_ac', 'tile_outlet',
    'tile_trash', 'tile_plant', 'tile_box', 'tile_whiteboard', 'tile_cabinet',
  ],
} as const;

export const BULLET_TEXTURES = [
  TEXTURES.bulletQuestion, TEXTURES.bulletClock, TEXTURES.bulletWhy, TEXTURES.bulletPaper,
  TEXTURES.bulletPhone, TEXTURES.bulletReturn, TEXTURES.bulletMeeting, TEXTURES.bulletAt,
  TEXTURES.bulletRing, TEXTURES.bulletReview,
  TEXTURES.bulletSlow, TEXTURES.bulletBurn, TEXTURES.bulletAura, TEXTURES.bulletPull,
] as const;

export const SKILL_TEXTURES = [
  TEXTURES.skillShield, TEXTURES.skillReport, TEXTURES.skillRadar, TEXTURES.skillCoffee,
  TEXTURES.skillShoes, TEXTURES.skillRead, TEXTURES.skillShift, TEXTURES.skillBreak,
  TEXTURES.skillRadar2, TEXTURES.skillCap, TEXTURES.skillSteady, TEXTURES.skillThermos,
] as const;

export const PICKUP_TEXTURES = [
  TEXTURES.pickupCocoa, TEXTURES.pickupCalm,
  TEXTURES.pickupBarrier, TEXTURES.pickupHaste, TEXTURES.pickupSlow,
] as const;

export const SFX = ['step', 'telegraph', 'phone', 'hit', 'upgrade', 'gameover', 'clear', 'shield', 'fire'] as const;

export const SHEET_FRAMES = {
  /** 角色 4方向×4帧，单元格 32×32（32×32 源像素 1× 最近邻，与碰撞半径 7 匹配） */
  playerWalk: { frameWidth: 32, frameHeight: 32 },
  playerIdle: { frameWidth: 32, frameHeight: 32 },
  bossP1: { frameWidth: 32, frameHeight: 32 },
  bossP2: { frameWidth: 32, frameHeight: 32 },
  /** 阶段三六臂完全体 48×48 源像素 1×（比阶段一二大 1.5 倍，形态差异明显） */
  bossP3: { frameWidth: 48, frameHeight: 48 },
  /** 特效 4帧，单元格 96×96（48×48 源像素 2×） */
  fx: { frameWidth: 96, frameHeight: 96 },
} as const;
