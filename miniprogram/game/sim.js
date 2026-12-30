"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// tools/mp-entry.ts
var mp_entry_exports = {};
__export(mp_entry_exports, {
  ACHIEVEMENTS: () => ACHIEVEMENTS,
  ATTACKS: () => ATTACKS,
  ATTACK_BY_ID: () => ATTACK_BY_ID,
  BOSS_QUOTES: () => BOSS_QUOTES,
  BULLET_TEXTURES: () => BULLET_TEXTURES,
  CONTROL_DEFAULTS: () => CONTROL_DEFAULTS,
  CONTROL_MODES: () => CONTROL_MODES,
  DIFFICULTY: () => DIFFICULTY,
  GAME: () => GAME,
  HIT_QUOTES: () => HIT_QUOTES,
  JOYSTICK_SIZES: () => JOYSTICK_SIZES,
  PICKUPS: () => PICKUPS,
  PICKUP_BY_ID: () => PICKUP_BY_ID,
  PICKUP_QUOTES: () => PICKUP_QUOTES,
  PICKUP_TEXTURES: () => PICKUP_TEXTURES,
  REACTION_DURATION: () => REACTION_DURATION,
  SET_BY_ID: () => SET_BY_ID,
  SHEET_FRAMES: () => SHEET_FRAMES,
  SKILLS: () => SKILLS,
  SKILL_BY_ID: () => SKILL_BY_ID,
  SKILL_MAX_LEVEL: () => SKILL_MAX_LEVEL,
  SKILL_SETS: () => SKILL_SETS,
  SKILL_TEXTURES: () => SKILL_TEXTURES,
  Simulation: () => Simulation,
  TAGLINE: () => TAGLINE,
  TEXTURES: () => TEXTURES,
  TITLES: () => TITLES,
  achievementsFor: () => achievementsFor,
  controlGeometry: () => controlGeometry,
  controlSizing: () => controlSizing,
  hitDpadButton: () => hitDpadButton,
  isControlMode: () => isControlMode,
  isJoystickSize: () => isJoystickSize,
  setCount: () => setCount,
  titleFor: () => titleFor
});
module.exports = __toCommonJS(mp_entry_exports);

// src/config/attacks.ts
var ATTACKS = [
  {
    id: "result",
    name: "\u4ECA\u5929\u6709\u4EC0\u4E48\u7ED3\u679C",
    shortWord: "?",
    kind: "projectile",
    telegraph: 0.6,
    unlockAt: 0,
    icon: "bullet_question",
    sound: "telegraph",
    color: 16731469,
    colorHex: "#FF4D4D",
    projectile: {
      pattern: "snipe",
      count: 5,
      speed: 320,
      spreadDeg: 26,
      radius: 8,
      waves: 3,
      waveGap: 0.24,
      reaim: true
    }
  },
  {
    id: "deadline",
    name: "DDL \u5012\u8BA1\u65F6",
    shortWord: "DDL",
    kind: "projectile",
    telegraph: 0.7,
    unlockAt: 15,
    icon: "bullet_clock",
    sound: "phone",
    color: 16740419,
    colorHex: "#FF7043",
    projectile: {
      pattern: "homing",
      count: 6,
      speed: 165,
      spreadDeg: 90,
      radius: 9,
      homingTurn: 1.75,
      homingDuration: 3.8
    }
  },
  {
    id: "why",
    name: "\u4E3A\u4EC0\u4E48\u7136\u540E\u5462",
    shortWord: "\u4E3A\u5565",
    kind: "projectile",
    telegraph: 0.7,
    unlockAt: 30,
    icon: "bullet_why",
    sound: "telegraph",
    color: 15228234,
    colorHex: "#E85D4A",
    projectile: { pattern: "fan", count: 5, speed: 155, spreadDeg: 72, radius: 8 }
  },
  {
    id: "slow_field",
    name: "\u5148\u522B\u8D70\uFF0C\u518D\u804A\u4E24\u53E5",
    shortWord: "\u6162",
    kind: "zone",
    telegraph: 0.9,
    unlockAt: 40,
    icon: "bullet_slow",
    sound: "telegraph",
    color: 8035327,
    colorHex: "#7A9BFF",
    zone: {
      shape: "circle",
      radius: 120,
      activeDuration: 3.5,
      effect: "slow",
      slowFactor: 0.45
    }
  },
  {
    id: "literature",
    name: "\u6587\u732E\u8F70\u70B8",
    shortWord: "\u6587\u732E",
    kind: "projectile",
    telegraph: 0.8,
    unlockAt: 45,
    icon: "bullet_paper",
    sound: "telegraph",
    color: 15228234,
    colorHex: "#E85D4A",
    projectile: {
      pattern: "spiral",
      count: 4,
      speed: 140,
      spreadDeg: 360,
      radius: 8,
      waves: 3,
      waveGap: 0.28,
      spinDeg: 22
    }
  },
  {
    id: "call",
    name: "\u593A\u547D\u8FDE\u73AFCall",
    shortWord: "Call",
    kind: "zone",
    telegraph: 1,
    unlockAt: 60,
    icon: "bullet_phone",
    sound: "phone",
    color: 16103746,
    colorHex: "#F5B942",
    zone: {
      shape: "circle",
      radius: 55,
      activeDuration: 0.35,
      effect: "damage",
      chain: { count: 3, gap: 0.3, radiusScale: 0.82 }
    }
  },
  {
    id: "burn",
    name: "\u5B9E\u9A8C\u53F0\u8FC7\u70ED",
    shortWord: "\u71C3",
    kind: "zone",
    telegraph: 1,
    unlockAt: 70,
    icon: "bullet_burn",
    sound: "phone",
    color: 16751421,
    colorHex: "#FF9B3D",
    zone: {
      shape: "rect",
      width: 180,
      height: 110,
      activeDuration: 3,
      effect: "burn",
      burnTick: 0.55,
      burnDamage: 5
    }
  },
  {
    id: "revision",
    name: "\u6539\u56DE\u7B2C\u4E00\u7248",
    shortWord: "\u6539",
    kind: "projectile",
    telegraph: 0.7,
    unlockAt: 75,
    icon: "bullet_return",
    sound: "telegraph",
    color: 15228234,
    colorHex: "#E85D4A",
    projectile: {
      pattern: "boomerang",
      count: 5,
      speed: 210,
      spreadDeg: 78,
      radius: 8,
      waves: 2,
      waveGap: 0.55,
      turnAt: 1.6,
      spinDeg: 12
    }
  },
  {
    id: "meeting",
    name: "\u7B80\u5355\u5F00\u4E2A\u4F1A",
    shortWord: "\u4F1A",
    kind: "zone",
    telegraph: 1.2,
    unlockAt: 90,
    icon: "bullet_meeting",
    sound: "telegraph",
    color: 16103746,
    colorHex: "#F5B942",
    zone: { shape: "rect", width: 150, height: 96, activeDuration: 2, effect: "damage" }
  },
  {
    id: "aura",
    name: "\u8D34\u8EAB\u67E5\u5C97",
    shortWord: "\u76EF",
    kind: "projectile",
    telegraph: 0.85,
    unlockAt: 100,
    icon: "bullet_aura",
    sound: "telegraph",
    color: 14245800,
    colorHex: "#D95FA8",
    projectile: {
      pattern: "aura_pulse",
      count: 14,
      speed: 135,
      spreadDeg: 360,
      radius: 8,
      waves: 3,
      waveGap: 0.6,
      spinDeg: 13
    },
    bodyAura: { radius: 38, damage: 8, tick: 0.9 }
  },
  {
    id: "groupchat",
    name: "\u7FA4\u5185 @\u5168\u4F53",
    shortWord: "@",
    kind: "projectile",
    telegraph: 0.9,
    unlockAt: 105,
    icon: "bullet_at",
    sound: "phone",
    color: 15228234,
    colorHex: "#E85D4A",
    projectile: {
      pattern: "edge_wall",
      count: 13,
      speed: 135,
      spreadDeg: 0,
      radius: 8,
      gaps: 2,
      gapWidth: 96
    }
  },
  {
    id: "ring",
    name: "\u5168\u5458\u67E5\u5C97",
    shortWord: "!",
    kind: "projectile",
    telegraph: 0.8,
    unlockAt: 120,
    icon: "bullet_ring",
    sound: "telegraph",
    color: 15228234,
    colorHex: "#E85D4A",
    projectile: { pattern: "ring", count: 12, speed: 150, spreadDeg: 360, radius: 8 }
  },
  {
    id: "pull",
    name: "\u6765\u6211\u529E\u516C\u5BA4\u4E00\u8D9F",
    shortWord: "\u6765",
    kind: "zone",
    telegraph: 0.95,
    unlockAt: 135,
    icon: "bullet_pull",
    sound: "phone",
    color: 5231077,
    colorHex: "#4FD1E5",
    zone: {
      shape: "circle",
      radius: 155,
      activeDuration: 1.3,
      effect: "pull",
      pullStrength: 155
    }
  },
  {
    id: "review",
    name: "\u76F2\u5BA1\u610F\u89C1",
    shortWord: "\u5BA1",
    kind: "projectile",
    telegraph: 1,
    unlockAt: 150,
    icon: "bullet_review",
    sound: "telegraph",
    color: 15228234,
    colorHex: "#E85D4A",
    projectile: {
      pattern: "gap_wall",
      count: 15,
      speed: 150,
      spreadDeg: 0,
      radius: 8,
      waves: 2,
      waveGap: 1.35,
      gapWidth: 120
    }
  }
];
var ATTACK_BY_ID = Object.fromEntries(
  ATTACKS.map((a) => [a.id, a])
);

// src/config/difficulty.ts
var DIFFICULTY = {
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
    { at: 0, name: "\u8FDE\u73AF\u8FFD\u95EE", bossTexture: "boss_p2" },
    { at: 120, name: "\u6570\u636E\u8F70\u70B8", bossTexture: "boss_p3" }
  ],
  /** 组合压迫按实际 120 秒开启（原 180 秒），预警时长不削减 */
  COMBO_AFTER: 120
};
function effectiveTime(elapsed) {
  return Math.max(0, elapsed) + DIFFICULTY.START_OFFSET;
}
function attackIntervalAt(elapsed) {
  const t = Math.min(1, Math.max(0, effectiveTime(elapsed) / DIFFICULTY.INTERVAL_RAMP_SECONDS));
  return DIFFICULTY.INTERVAL_START + (DIFFICULTY.INTERVAL_MIN - DIFFICULTY.INTERVAL_START) * t;
}
function phaseAt(elapsed) {
  let current = DIFFICULTY.PHASES[0];
  for (const p of DIFFICULTY.PHASES) {
    if (elapsed >= p.at) current = p;
  }
  return current;
}

// src/config/game.ts
var GAME = {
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
    PICKUP_REACH: 8
  },
  BOSS: {
    SPEED: 40,
    RADIUS: 9,
    PHASE3_RADIUS: 14,
    BOUNDS: { left: 140, right: 1012, top: 126, bottom: 420 }
  },
  PROJECTILE: {
    MAX: 200,
    TTL: 6,
    /** 与 32px 弹幕图标的可见核心半径一致 */
    HIT_RADIUS: 8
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
    ZONE_SLOW_FACTOR: 0.45
  },
  UPGRADE_INTERVAL: 30,
  UPGRADE_CHOICES: 3,
  STORAGE_KEY: "lab-check-survivor:save:v1"
};

// src/config/pickups.ts
var PICKUPS = [
  { id: "spirit", name: "\u7EED\u547D\u70ED\u53EF\u53EF", short: "+\u7CBE\u795E", icon: "pickup_cocoa", color: 7719333, colorHex: "#75C9A5", weight: 30 },
  { id: "calm", name: "\u51B7\u9759\u4FBF\u7B7E", short: "\u6E05\u5F39\u5E55", icon: "pickup_calm", color: 4426394, colorHex: "#438A9A", weight: 22 },
  { id: "barrier", name: "\u514D\u6253\u6270\u724C", short: "\u77ED\u6682\u65E0\u654C", icon: "pickup_barrier", color: 8035327, colorHex: "#7A9BFF", weight: 16 },
  { id: "haste", name: "\u51B0\u7F8E\u5F0F", short: "\u52A0\u901F", icon: "pickup_haste", color: 5231077, colorHex: "#4FD1E5", weight: 16 },
  { id: "slow", name: "\u6478\u9C7C\u7F13\u901F\u8D34", short: "\u5F39\u5E55\u51CF\u901F", icon: "pickup_slow", color: 16175964, colorHex: "#F6D35C", weight: 16 }
];
var PICKUP_BY_ID = Object.fromEntries(
  PICKUPS.map((p) => [p.id, p])
);

// src/config/quotes.ts
var REACTION_DURATION = 2;
var BOSS_QUOTES = {
  result: [
    "\u4ECA\u5929\u6709\u4EC0\u4E48\u7ED3\u679C\uFF1F",
    "\u5B9E\u9A8C\u8DD1\u51FA\u6570\u4E86\u5417\uFF1F",
    "\u8FDB\u5EA6\u53D1\u6211\u4E00\u4E0B",
    "\u8FD9\u4E2A\u56FE\u600E\u4E48\u8FD8\u6CA1\u51FA\uFF1F"
  ],
  deadline: [
    "DDL \u662F\u4ECA\u665A\u5341\u4E8C\u70B9",
    "\u622A\u6B62\u65E5\u671F\u4E0D\u6539",
    "\u6765\u4E0D\u53CA\u4E5F\u8981\u4EA4",
    "\u5012\u8BA1\u65F6\u5F00\u59CB\u4E86"
  ],
  why: [
    "\u4E3A\u4EC0\u4E48\u7136\u540E\u5462\uFF1F",
    "\u518D\u89E3\u91CA\u4E00\u4E0B\u8FD9\u4E2A\u73B0\u8C61",
    "\u4F60\u786E\u5B9A\u8FD9\u4E0D\u662F\u5076\u7136\uFF1F",
    "\u540E\u7EED\u8BA1\u5212\u5462\uFF1F"
  ],
  slow_field: [
    "\u5148\u522B\u8D70\uFF0C\u518D\u804A\u4E24\u53E5",
    "\u7AD9\u4F4F\uFF0C\u628A\u7EC6\u8282\u8BF4\u5B8C",
    "\u8FD9\u95EE\u9898\u5F97\u5F53\u9762\u8BB2\u6E05\u695A",
    "\u4E24\u5206\u949F\uFF0C\u5F88\u5FEB\u7684"
  ],
  literature: [
    "\u8FD9\u7BC7\u6587\u732E\u4F60\u770B\u4E86\u5417",
    "\u8865\u4E00\u4E0B\u76F8\u5173\u5DE5\u4F5C",
    "\u7EFC\u8FF0\u8BFB\u5B8C\u4E86\u5417",
    "\u5F15\u7528\u683C\u5F0F\u4E0D\u5BF9"
  ],
  call: [
    "\u63A5\u4E2A\u7535\u8BDD\uFF0C\u6025\u4E8B",
    "\u593A\u547D\u8FDE\u73AF Call",
    "\u521A\u53D1\u7684\u6D88\u606F\u770B\u4E86\u5417\uFF1F",
    "\u73B0\u5728\u65B9\u4FBF\u804A\u4E24\u53E5\u5417\uFF1F"
  ],
  burn: [
    "\u5B9E\u9A8C\u53F0\u600E\u4E48\u53C8\u8FC7\u70ED\u4E86",
    "\u8FD9\u4E2A\u6E29\u5EA6\u4F60\u76EF\u7740\u70B9",
    "\u670D\u52A1\u5668\u5FEB\u70E7\u8D77\u6765\u4E86",
    "\u522B\u79BB\u5F00\uFF0C\u9A6C\u4E0A\u5C31\u597D"
  ],
  revision: [
    "\u8FD8\u662F\u6539\u56DE\u7B2C\u4E00\u7248\u5427",
    "\u518D\u6539\u4E00\u7248",
    "\u6211\u89C9\u5F97\u4E0A\u4E00\u7248\u66F4\u597D",
    "\u91CD\u505A\uFF0C\u8C22\u8C22"
  ],
  meeting: [
    "\u7B80\u5355\u5F00\u4E2A\u4F1A\uFF0C\u5341\u5206\u949F",
    "\u7EC4\u4F1A\u9A6C\u4E0A\u5F00\u59CB",
    "\u5927\u5BB6\u90FD\u6765\u8BB2\u4E00\u4E0B\u8FDB\u5EA6",
    "\u6765\u4E00\u4E0B\u529E\u516C\u5BA4"
  ],
  aura: [
    "\u6211\u7AD9\u4F60\u65C1\u8FB9\u770B\u5C4F\u5E55",
    "\u7AD9\u8FD9\u8FB9\u522B\u52A8",
    "\u7ED9\u6211\u770B\u770B\u4F60\u5C4F\u5E55",
    "\u5C31\u5728\u8FD9\u513F\u7B49\u6211"
  ],
  groupchat: [
    "\u7FA4\u91CC @ \u4F60\u4E86",
    "\u5168\u4F53\u6210\u5458\u770B\u4E00\u4E0B\u901A\u77E5",
    "\u522B\u88C5\u6CA1\u770B\u89C1",
    "\u6536\u5230\u8BF7\u56DE\u590D"
  ],
  ring: [
    "\u5168\u5458\u67E5\u5C97\uFF01",
    "\u6BCF\u4E2A\u4EBA\u6C47\u62A5\u4E00\u4E0B",
    "\u6211\u628A\u5927\u5BB6\u90FD\u62C9\u8FDB\u6765\u4E86",
    "\u4ECA\u665A\u4E4B\u524D\u4EA4\u5468\u62A5"
  ],
  pull: [
    "\u6765\u6211\u529E\u516C\u5BA4\u4E00\u8D9F",
    "\u73B0\u5728\u8FC7\u6765\u4E00\u4E0B",
    "\u5F53\u9762\u8BF4\uFF0C\u522B\u53D1\u6D88\u606F",
    "\u6211\u5728\u529E\u516C\u5BA4\u7B49\u4F60"
  ],
  review: [
    "\u76F2\u5BA1\u610F\u89C1\u53D1\u4F60\u4E86",
    "\u9010\u6761\u56DE\u590D\u5BA1\u7A3F\u610F\u89C1",
    "\u8FD9\u5904\u9700\u8981\u8865\u5145\u5B9E\u9A8C",
    "\u8FD4\u4FEE\uFF0C\u6309\u610F\u89C1\u6539"
  ]
};
var PICKUP_QUOTES = {
  spirit: [
    "\u7EED\u4E0A\u4E00\u53E3\u547D\uFF0C\u8FD8\u80FD\u518D\u88AB\u67E5\u4E09\u56DE",
    "\u8FD9\u676F\u4E0B\u53BB\uFF0C\u7CBE\u795E\u6BD4\u5BFC\u5E08\u7684\u671F\u5F85\u8FD8\u9AD8",
    "\u7EED\u547D\u6210\u529F\uFF0C\u5148\u522B\u544A\u8BC9\u5BFC\u5E08"
  ],
  calm: [
    "\u8D34\u5F20\u51B7\u9759\u4FBF\u7B7E\uFF0C\u628A\u95EE\u53F7\u5168\u64E6\u6389",
    "\u5148\u51B7\u9759\uFF0C\u5F39\u5E55\u4E5F\u662F\u7EB8\u8001\u864E",
    "\u6DF1\u547C\u5438\u2026\u2026\u7136\u540E\u4E00\u952E\u6E05\u5C4F"
  ],
  barrier: [
    "\u514D\u6253\u6270\u5DF2\u6302\uFF0C\u6B64\u5B66\u751F\u6B63\u5728\u9690\u8EAB",
    "\u95E8\u4E0A\u6302\u724C\u5B50\u4E86\uFF1A\u67E5\u5C97\u52FF\u6270",
    "\u8FD9\u4E24\u79D2\uFF0C\u6211\u4EBA\u95F4\u84B8\u53D1"
  ],
  haste: [
    "\u51B0\u7F8E\u5F0F\u4E0B\u809A\uFF0C\u8DD1\u5F97\u6BD4\u5468\u62A5\u8FD8\u5FEB",
    "\u5496\u5561\u56E0\u5230\u8D26\uFF0C\u5BFC\u5E08\u8FFD\u4E0D\u4E0A",
    "\u8FD9\u901F\u5EA6\uFF0C\u591F\u6211\u987A\u8DEF\u53BB\u8D9F\u6D17\u624B\u95F4"
  ],
  slow: [
    "\u7ED9\u95EE\u53F7\u6309\u4E86\u4E2A 0.5 \u500D\u901F",
    "\u6478\u9C7C\u8D34\u4E00\u8D34\uFF0C\u5F39\u5E55\u96C6\u4F53\u6478\u9C7C",
    "\u5BFC\u5E08\u7684\u7F51\u662F\u4E0D\u662F\u4E5F\u5361\u4E86\uFF1F"
  ]
};
var HIT_QUOTES = {
  result: [
    "\u95EE\u4F60\u7ED3\u679C\uFF0C\u4E0D\u662F\u95EE\u4F60\u8840\u6761",
    "\u8FD9\u4E2A\u95EE\u53F7\uFF0C\u7B54\u4E0D\u4E0A\u6765\u5427",
    "\u7ED3\u679C\u6CA1\u4EA4\uFF0C\u7CBE\u795E\u5148\u4EA4\u4E86"
  ],
  deadline: [
    "DDL \u4E0D\u8BA4\u62A2\u6551\uFF0C\u53EA\u8BA4\u622A\u56FE",
    "\u5012\u8BA1\u65F6\u5F52\u96F6\uFF0C\u7CBE\u795E\u4E5F\u5F52\u96F6",
    "\u5EF6\u671F\u7533\u8BF7\uFF1F\u9A73\u56DE"
  ],
  why: [
    "\u4E3A\u4EC0\u4E48\u6328\u6253\uFF1F\u518D\u89E3\u91CA\u4E00\u4E0B",
    "\u7136\u540E\u5462\uFF1F\u7136\u540E\u4F60\u8840\u6761\u6CA1\u4E86",
    "\u8FD9\u4E2A\u73B0\u8C61\uFF0C\u4F60\u81EA\u5DF1\u89E3\u91CA"
  ],
  slow_field: [
    "\u8BF4\u597D\u7684\u4E24\u5206\u949F\uFF0C\u6211\u4FE1\u4F60\u4E2A\u9B3C",
    "\u522B\u8D70\uFF0C\u8FD9\u8BDD\u8FD8\u6CA1\u8BF4\u5B8C\u5462",
    "\u7AD9\u4F4F\uFF0C\u672C\u6B21\u804A\u5929\u4E0D\u9650\u65F6"
  ],
  literature: [
    "\u6587\u732E\u7838\u4E2D\u4E86\uFF0C\u8BF4\u660E\u4F60\u6CA1\u8BFB",
    "\u5F15\u7528\u683C\u5F0F\u9519\u4E86\uFF0C\u7F5A\u4E00\u4E0B",
    "\u8FD9\u7BC7\u7EFC\u8FF0\uFF0C\u7528\u8138\u63A5\u4F4F\u4E86\uFF1F"
  ],
  call: [
    "\u63A5\u7535\u8BDD\u5417\uFF1F\u73B0\u5728\u5C31\u63A5",
    "\u672A\u63A5\u6765\u7535 +1\uFF0C\u7CBE\u795E -1",
    "\u593A\u547D\u8FDE\u73AF\uFF0C\u8EB2\u5F97\u8FC7\u521D\u4E00\u8EB2\u4E0D\u8FC7\u5341\u4E94"
  ],
  burn: [
    "\u5B9E\u9A8C\u53F0\u8FC7\u70ED\uFF0C\u4F60\u4E5F\u8FC7\u70ED\u4E86",
    "\u6E29\u5EA6\u76EF\u597D\u4E86\u5417\uFF1F\u70EB\u5427",
    "\u4EEA\u5668\u70E7\u4E86\u4E0D\u8981\u7D27\uFF0C\u4F60\u5148\u51B7\u9759"
  ],
  revision: [
    "\u6539\u56DE\u7B2C\u4E00\u7248\uFF0C\u8840\u6761\u4E5F\u6539\u56DE\u53BB\u5427",
    "\u518D\u6539\u4E00\u7248\uFF0C\u518D\u6328\u4E00\u7248",
    "\u4E0A\u4E00\u7248\u597D\uFF0C\u81F3\u5C11\u4E0A\u4E00\u7248\u8FD8\u6709\u8840"
  ],
  meeting: [
    "\u5341\u5206\u949F\u4F1A\u8BAE\uFF0C\u4E09\u5C0F\u65F6\u8D77\u6B65",
    "\u7B80\u5355\u5F00\u4E2A\u4F1A\uFF0C\u7B80\u5355\u6328\u4E00\u4E0B",
    "\u5750\u4E0B\uFF0C\u4F1A\u8BAE\u65F6\u957F\u7531\u6211\u5B9A"
  ],
  aura: [
    "\u6211\u7AD9\u8FD9\u513F\uFF0C\u4F60\u5F80\u54EA\u8EB2",
    "\u5C4F\u5E55\u7ED9\u6211\u770B\uFF0C\u8840\u6761\u4E5F\u7ED9\u6211\u770B",
    "\u8D34\u8EAB\u6307\u5BFC\uFF0C\u5305\u6559\u5305\u6328"
  ],
  groupchat: [
    "\u7FA4\u91CC @ \u4F60\u4E86\uFF0C\u88C5\u6CA1\u770B\u89C1\uFF1F",
    "\u5DF2\u8BFB\u4E0D\u56DE\uFF0C\u7F5A\u4E00\u4E0B",
    "\u5168\u4F53\u6210\u5458\uFF0C\u6328\u6253\u7EDF\u4E00\u53D1\u8D27"
  ],
  ring: [
    "\u5168\u5458\u67E5\u5C97\uFF0C\u4E00\u4E2A\u90FD\u522B\u60F3\u8DD1",
    "\u62C9\u7FA4\u4E86\uFF0C\u5148\u6328\u4E3A\u656C",
    "\u4ECA\u665A\u5468\u62A5\uFF0C\u987A\u4FBF\u4EA4\u4E2A\u8840\u6761"
  ],
  pull: [
    "\u6765\u6211\u529E\u516C\u5BA4\uFF0C\u4EBA\u6CA1\u5230\u7CBE\u795E\u5148\u5230",
    "\u522B\u53D1\u6D88\u606F\uFF0C\u8FC7\u6765\u6328\u2026\u2026\u804A",
    "\u5F53\u9762\u8BF4\uFF0C\u6328\u5F97\u66F4\u5B9E\u5728"
  ],
  review: [
    "\u76F2\u5BA1\u610F\u89C1\uFF1A\u5EFA\u8BAE\u91CD\u505A",
    "\u9010\u6761\u56DE\u590D\uFF0C\u5148\u56DE\u7B2C\u4E00\u6761",
    "\u8865\u5145\u5B9E\u9A8C\uFF0C\u987A\u4FBF\u8865\u70B9\u8840\uFF1F"
  ]
};
var TAGLINE = "\u4F60\u6700\u5927\u7684\u79D1\u7814\u969C\u788D\uFF0C\u6B63\u5728\u8BE2\u95EE\u4F60\u7684\u79D1\u7814\u8FDB\u5EA6\u3002";
var TITLES = [
  { name: "\u5B66\u672F\u754C\u6CE5\u9CC5", test: (s) => s.seconds >= 240 && s.hits <= 2 },
  { name: "\u7535\u8BDD\u7EDD\u7F18\u4F53", test: (s) => s.seconds >= 120 && s.hits <= 4 },
  { name: "\u79D1\u7814\u8010\u538B\u6D4B\u8BD5\u5458", test: (s) => s.seconds >= 90 },
  { name: "\u5DF2\u8BFB\u4E0D\u56DE\u5B66\u5F92", test: (s) => s.seconds >= 45 },
  { name: "\u5468\u62A5\u9003\u5175", test: () => true }
];
function titleFor(summary) {
  var _a, _b;
  return (_b = (_a = TITLES.find((t) => t.test(summary))) == null ? void 0 : _a.name) != null ? _b : TITLES[TITLES.length - 1].name;
}
var ACHIEVEMENTS = [
  { id: "survive_60", name: "\u6491\u8FC7\u4E00\u5206\u949F", desc: "\u5355\u5C40\u751F\u5B58\u8FBE\u5230 60 \u79D2", test: (s) => s.seconds >= 60 },
  { id: "survive_180", name: "\u4E09\u7EC4\u4F1A\u4E0D\u5012", desc: "\u5355\u5C40\u751F\u5B58\u8FBE\u5230 180 \u79D2", test: (s) => s.seconds >= 180 },
  { id: "no_hit_30", name: "\u6BEB\u65E0\u7834\u7EFD", desc: "\u524D 30 \u79D2\u672A\u53D7\u51FB", test: (s) => s.seconds >= 30 && s.hits === 0 },
  { id: "clear_50", name: "\u65E5\u62A5\u8FBE\u4EBA", desc: "\u5355\u5C40\u6E05\u9664 50 \u53D1\u5F39\u5E55", test: (s) => s.cleared >= 50 }
];
function achievementsFor(summary) {
  return ACHIEVEMENTS.filter((a) => a.test(summary)).map((a) => a.id);
}

// src/config/skills.ts
var SKILL_MAX_LEVEL = 3;
var SET_COLORS = {
  slack: 5231013,
  intel: 8035327,
  vitality: 16175964
};
var SKILL_SETS = [
  {
    id: "slack",
    name: "\u6478\u9C7C\u5957",
    color: SET_COLORS.slack,
    colorHex: "#4FD1A5",
    bonus2: "\u62FE\u53D6\u8303\u56F4 +12",
    bonus4: "\u79FB\u901F +15%\uFF0C\u53D7\u51FB\u540E 1.2 \u79D2\u79FB\u901F +45%\uFF0C\u4E14\u53D7\u51FB\u65E0\u654C +0.35 \u79D2",
    bonus2Short: "\u62FE\u53D6\u8303\u56F4 +12",
    bonus4Short: "\u79FB\u901F+15% \xB7 \u53D7\u51FB\u75BE\u8DD1+45% \xB7 \u65E0\u654C+0.35s"
  },
  {
    id: "intel",
    name: "\u60C5\u62A5\u5957",
    color: SET_COLORS.intel,
    colorHex: "#7A9BFF",
    bonus2: "\u6240\u6709\u9884\u8B66 +0.15 \u79D2",
    bonus4: "\u9884\u8B66\u518D +0.35 \u79D2\uFF1B\u6BCF 12 \u79D2\u81EA\u52A8\u6E05\u9664\u534A\u5F84 200 \u5185\u5F39\u5E55",
    bonus2Short: "\u6240\u6709\u9884\u8B66 +0.15s",
    bonus4Short: "\u9884\u8B66\u518D+0.35s \xB7 \u6BCF12s\u6E05\u5F39\u534A\u5F84200"
  },
  {
    id: "vitality",
    name: "\u7EED\u547D\u5957",
    color: SET_COLORS.vitality,
    colorHex: "#F6D35C",
    bonus2: "\u6240\u6709\u7CBE\u795E\u6062\u590D +25%",
    bonus4: "\u7CBE\u795E\u4E0A\u9650 +35 \u5E76\u7ACB\u523B\u56DE 35\uFF1B\u6062\u590D \xD71.6\uFF1B\u6BCF 16 \u79D2\u989D\u5916\u56DE 8 \u7CBE\u795E",
    bonus2Short: "\u7CBE\u795E\u6062\u590D +25%",
    bonus4Short: "\u4E0A\u9650+35 \xB7 \u6062\u590D\xD71.6 \xB7 \u6BCF16s\u56DE8"
  }
];
var SET_BY_ID = Object.fromEntries(
  SKILL_SETS.map((s) => [s.id, s])
);
var SKILLS = [
  // 摸鱼套：机动与躲避（青绿）
  {
    id: "fast_escape",
    name: "\u719F\u7EC3\u8DD1\u8DEF",
    short: "\u8DD1\u8DEF",
    set: "slack",
    icon: "skill_shoes",
    descriptions: ["\u79FB\u52A8\u901F\u5EA6 +12%", "\u79FB\u52A8\u901F\u5EA6 +20%", "\u79FB\u52A8\u901F\u5EA6 +28%"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.slack
  },
  {
    id: "loss_shield",
    name: "Loss\u62A4\u76FE",
    short: "\u62A4\u76FE",
    set: "slack",
    icon: "skill_shield",
    descriptions: ["\u6BCF20\u79D2\u5145\u80FD\uFF0C\u62B5\u63211\u6B21\u4F24\u5BB3", "\u6BCF16\u79D2\u5145\u80FD\uFF0C\u62B5\u63211\u6B21\u4F24\u5BB3", "\u6BCF12\u79D2\u5145\u80FD\uFF0C\u62B5\u63211\u6B21\u4F24\u5BB3"],
    cooldown: [20, 16, 12],
    color: SET_COLORS.slack
  },
  {
    id: "desk_shift",
    name: "\u5DE5\u4F4D\u817E\u632A",
    short: "\u817E\u632A",
    set: "slack",
    icon: "skill_shift",
    descriptions: ["\u53D7\u51FB\u65E0\u654C +0.15\u79D2", "\u53D7\u51FB\u65E0\u654C +0.30\u79D2", "\u53D7\u51FB\u65E0\u654C +0.45\u79D2"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.slack
  },
  {
    id: "slack_break",
    name: "\u6478\u9C7C\u95F4\u9699",
    short: "\u6478\u9C7C",
    set: "slack",
    icon: "skill_break",
    descriptions: ["\u6BCF22\u79D2\u6062\u590D6\u7CBE\u795E", "\u6BCF22\u79D2\u6062\u590D10\u7CBE\u795E", "\u6BCF22\u79D2\u6062\u590D14\u7CBE\u795E"],
    cooldown: [22, 22, 22],
    color: SET_COLORS.slack
  },
  // 情报套：预警与清弹（蓝紫）
  {
    id: "intel_network",
    name: "\u5E08\u5144\u60C5\u62A5\u7F51",
    short: "\u60C5\u62A5",
    set: "intel",
    icon: "skill_radar",
    descriptions: ["\u8303\u56F4\u9884\u8B66 +0.3\u79D2", "\u8303\u56F4\u9884\u8B66 +0.5\u79D2", "\u8303\u56F4\u9884\u8B66 +0.7\u79D2"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.intel
  },
  {
    id: "auto_report",
    name: "\u81EA\u52A8\u65E5\u62A5",
    short: "\u65E5\u62A5",
    set: "intel",
    icon: "skill_report",
    descriptions: ["\u6BCF12\u79D2\u6E05\u9664\u534A\u5F8490\u5F39\u5E55", "\u6BCF10\u79D2\u6E05\u9664\u534A\u5F84110\u5F39\u5E55", "\u6BCF8\u79D2\u6E05\u9664\u534A\u5F84130\u5F39\u5E55"],
    cooldown: [12, 10, 8],
    color: SET_COLORS.intel
  },
  {
    id: "read_receipt",
    name: "\u5DF2\u8BFB\u4E0D\u56DE",
    short: "\u5DF2\u8BFB",
    set: "intel",
    icon: "skill_read",
    descriptions: ["\u6240\u6709\u5F39\u5E55\u51CF\u901F12%", "\u6240\u6709\u5F39\u5E55\u51CF\u901F22%", "\u6240\u6709\u5F39\u5E55\u51CF\u901F32%"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.intel
  },
  {
    id: "radar_pickup",
    name: "\u7FA4\u6D88\u606F\u96F7\u8FBE",
    short: "\u96F7\u8FBE",
    set: "intel",
    icon: "skill_radar2",
    descriptions: ["\u8865\u7ED9\u95F4\u9694 -2\u79D2", "\u8865\u7ED9\u95F4\u9694 -4\u79D2", "\u8865\u7ED9\u95F4\u9694 -6\u79D2\uFF0C\u4E0A\u9650+1"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.intel
  },
  // 续命套：精神与补给（暖金）
  {
    id: "coffee",
    name: "\u5496\u5561\u7EED\u547D",
    short: "\u5496\u5561",
    set: "vitality",
    icon: "skill_coffee",
    descriptions: ["\u6BCF20\u79D2\u6062\u590D6\u7CBE\u795E", "\u6BCF20\u79D2\u6062\u590D10\u7CBE\u795E", "\u6BCF20\u79D2\u6062\u590D14\u7CBE\u795E"],
    cooldown: [20, 20, 20],
    color: SET_COLORS.vitality
  },
  {
    id: "spirit_cap",
    name: "\u5FC3\u7406\u5EFA\u8BBE",
    short: "\u5FC3\u6001",
    set: "vitality",
    icon: "skill_cap",
    descriptions: ["\u7CBE\u795E\u4E0A\u9650+15\uFF0C\u7ACB\u523B\u56DE15", "\u7CBE\u795E\u4E0A\u9650+30\uFF0C\u7ACB\u523B\u56DE30", "\u7CBE\u795E\u4E0A\u9650+45\uFF0C\u7ACB\u523B\u56DE45"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.vitality
  },
  {
    id: "steady_hand",
    name: "\u7A33\u4F4F\u5FC3\u6001",
    short: "\u7A33\u4F4F",
    set: "vitality",
    icon: "skill_steady",
    descriptions: ["\u53D7\u51FB\u4F24\u5BB3 -1", "\u53D7\u51FB\u4F24\u5BB3 -2", "\u53D7\u51FB\u4F24\u5BB3 -3"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.vitality
  },
  {
    id: "thermos",
    name: "\u4FDD\u6E29\u676F",
    short: "\u4FDD\u6E29",
    set: "vitality",
    icon: "skill_thermos",
    descriptions: ["\u70ED\u53EF\u53EF\u591A\u56DE5\uFF0C\u51B7\u9759\u8303\u56F4+45", "\u70ED\u53EF\u53EF\u591A\u56DE10\uFF0C\u51B7\u9759\u8303\u56F4+90", "\u70ED\u53EF\u53EF\u591A\u56DE15\uFF0C\u51B7\u9759\u8303\u56F4+135"],
    cooldown: [0, 0, 0],
    color: SET_COLORS.vitality
  }
];
var SKILL_BY_ID = Object.fromEntries(
  SKILLS.map((s) => [s.id, s])
);
function levelOf(levels, id) {
  var _a;
  return (_a = levels.get(id)) != null ? _a : 0;
}
function tableAt(table, level) {
  var _a;
  return (_a = table[Math.min(Math.max(0, level), table.length - 1)]) != null ? _a : 0;
}
function setCount(levels, set) {
  return SKILLS.filter((s) => s.set === set && levelOf(levels, s.id) > 0).length;
}
function setTier(levels, set) {
  const count = setCount(levels, set);
  return count >= 4 ? 4 : count >= 2 ? 2 : 0;
}
var SKILL_EFFECT = {
  speedBonus: [0, 0.12, 0.2, 0.28],
  shieldCooldown: [20, 20, 16, 12],
  extraInvuln: [0, 0.15, 0.3, 0.45],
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
  thermosCalmRadius: [0, 45, 90, 135]
};

// src/utils/rng.ts
var Rng = class {
  constructor(seed = Date.now() >>> 0) {
    __publicField(this, "state");
    this.state = seed >>> 0;
  }
  next() {
    this.state = this.state + 1831565813 >>> 0;
    let t = this.state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  range(min, max) {
    return min + this.next() * (max - min);
  }
  int(maxExclusive) {
    return Math.floor(this.next() * maxExclusive);
  }
  pick(items) {
    return items[this.int(items.length)];
  }
  shuffle(items) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
};

// src/systems/geometry.ts
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
function normalize(x, y) {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}
function circleCircle(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy <= r * r;
}
function circleRect(cx, cy, r, rect) {
  const nx = clamp(cx, rect.x, rect.x + rect.w);
  const ny = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy <= r * r;
}
function angleTo(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

// src/systems/Simulation.ts
var Simulation = class {
  constructor(seed) {
    __publicField(this, "elapsed", 0);
    __publicField(this, "spirit", GAME.PLAYER.MAX_SPIRIT);
    __publicField(this, "hits", 0);
    __publicField(this, "cleared", 0);
    __publicField(this, "invuln", 0);
    __publicField(this, "paused", false);
    __publicField(this, "dead", false);
    /** 页面启用商业化复活入口；默认 false 保持旧测试与纯玩法行为 */
    __publicField(this, "allowRevive", false);
    __publicField(this, "reviveLeft", 1);
    __publicField(this, "refreshLeft", 2);
    __publicField(this, "reviveOffer", false);
    __publicField(this, "player", { x: GAME.WIDTH / 2, y: GAME.HEIGHT / 2 + 90 });
    __publicField(this, "boss", { x: GAME.WIDTH / 2, y: 190 });
    __publicField(this, "projectiles", []);
    __publicField(this, "pickups", []);
    __publicField(this, "telegraphs", []);
    __publicField(this, "zones", []);
    /** 已拥有的不同能力（用于兼容摘要与旧调用） */
    __publicField(this, "skills", /* @__PURE__ */ new Set());
    /** 每项能力的当前等级 1..3 */
    __publicField(this, "skillLevels", /* @__PURE__ */ new Map());
    __publicField(this, "cooldowns", /* @__PURE__ */ new Map());
    __publicField(this, "pendingChoices", []);
    __publicField(this, "activeQuote");
    __publicField(this, "activeReaction");
    __publicField(this, "events", []);
    __publicField(this, "rng");
    __publicField(this, "nextId", 1);
    __publicField(this, "nextAttackAt", DIFFICULTY.FIRST_ATTACK_DELAY);
    __publicField(this, "nextUpgradeAt", GAME.UPGRADE_INTERVAL);
    __publicField(this, "nextPickupAt", GAME.PICKUP.FIRST_AT);
    __publicField(this, "lastAreaEnd", -999);
    __publicField(this, "phaseIndex", 0);
    __publicField(this, "recentAttacks", []);
    __publicField(this, "pendingActions", []);
    __publicField(this, "hasteTimer", 0);
    __publicField(this, "intelClearTimer", 12);
    __publicField(this, "vitalityRegenTimer", 16);
    __publicField(this, "barrierTimer", 0);
    __publicField(this, "hastePickupTimer", 0);
    __publicField(this, "bulletSlowTimer", 0);
    __publicField(this, "zoneSlowTimer", 0);
    __publicField(this, "auraTickTimer", 0);
    __publicField(this, "burnTickTimers", /* @__PURE__ */ new Map());
    this.rng = new Rng(seed);
  }
  reset(seed) {
    if (seed !== void 0) this.rng = new Rng(seed);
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
    this.activeQuote = void 0;
    this.activeReaction = void 0;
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
  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
  /** 全屏清弹（复活 / 刷新补给），clear 事件半径受控以便冲击环可见但不铺满全屏 */
  clearAllBullets() {
    const count = this.projectiles.length;
    if (count === 0) return 0;
    this.projectiles = [];
    this.cleared += count;
    this.events.push({ type: "clear", count, x: this.player.x, y: this.player.y, radius: 260 });
    return count;
  }
  /** 放弃复活，正常结算 */
  declineRevive() {
    if (!this.reviveOffer) return;
    this.reviveOffer = false;
    this.dead = true;
    this.events.push({ type: "death" });
  }
  /** 看广告复活：回 60% 精神、全屏清弹、2.5s 无敌保底；时间与难度不回退 */
  revive() {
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
    this.events.push({ type: "barrier", x: this.player.x, y: this.player.y });
    return true;
  }
  /** 看广告刷新补给：全屏清弹 + 玩家附近立刻刷出 2 个补给 */
  refreshSupplies() {
    if (this.paused || this.dead || this.reviveOffer || this.refreshLeft <= 0) return false;
    this.refreshLeft--;
    this.clearAllBullets();
    const kinds = ["spirit", "calm", "barrier", "haste", "slow"];
    const chosen = [this.rng.pick(["spirit", "calm"]), this.rng.pick(kinds)];
    let added = 0;
    for (const kind of chosen) {
      const spot = this.findNearPickupSpot();
      if (!spot) continue;
      this.pickups.push({
        id: this.nextId++,
        kind,
        x: spot.x,
        y: spot.y,
        remain: GAME.PICKUP.LIFETIME,
        lifetime: GAME.PICKUP.LIFETIME
      });
      added++;
    }
    this.events.push({ type: "supply_refresh", count: added });
    return true;
  }
  findNearPickupSpot() {
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = this.rng.range(0, Math.PI * 2);
      const dist = this.rng.range(85, 155);
      const x = clamp(this.player.x + Math.cos(angle) * dist, GAME.BOUNDS.left + 36, GAME.BOUNDS.right - 36);
      const y = clamp(this.player.y + Math.sin(angle) * dist, GAME.BOUNDS.top + 36, GAME.BOUNDS.bottom - 36);
      if (this.pickups.some((p) => Math.hypot(x - p.x, y - p.y) < 48)) continue;
      return { x, y };
    }
    return void 0;
  }
  /** 测试/调试辅助：直接设置某项能力等级 */
  setSkillLevel(id, level) {
    const before = this.maxSpirit;
    if (level <= 0) {
      this.skillLevels.delete(id);
      this.skills.delete(id);
      this.cooldowns.delete(id);
    } else {
      const lv = Math.min(SKILL_MAX_LEVEL, level);
      this.skillLevels.set(id, lv);
      this.skills.add(id);
      if (id === "loss_shield" && !this.cooldowns.has(id)) this.cooldowns.set(id, 0);
    }
    const after = this.maxSpirit;
    if (after > before) this.spirit = Math.min(after, this.spirit + (after - before));
    else this.spirit = Math.min(after, this.spirit);
  }
  get activeSetTiers() {
    return {
      slack: setTier(this.skillLevels, "slack"),
      intel: setTier(this.skillLevels, "intel"),
      vitality: setTier(this.skillLevels, "vitality")
    };
  }
  get maxSpirit() {
    return GAME.PLAYER.MAX_SPIRIT + tableAt(SKILL_EFFECT.spiritCapBonus, levelOf(this.skillLevels, "spirit_cap")) + (setTier(this.skillLevels, "vitality") === 4 ? 35 : 0);
  }
  get shieldCooldown() {
    return tableAt(SKILL_EFFECT.shieldCooldown, levelOf(this.skillLevels, "loss_shield"));
  }
  get shieldReady() {
    var _a;
    return levelOf(this.skillLevels, "loss_shield") > 0 && ((_a = this.cooldowns.get("loss_shield")) != null ? _a : 0) <= 0;
  }
  get speedMultiplier() {
    const skill = clamp(1 - tableAt(SKILL_EFFECT.projectileSlow, levelOf(this.skillLevels, "read_receipt")), 0.5, 1);
    return skill * (this.bulletSlowTimer > 0 ? GAME.PICKUP.BULLET_SLOW_FACTOR : 1);
  }
  get playerSpeedMultiplier() {
    const tier4 = setTier(this.skillLevels, "slack") === 4;
    const base = 1 + tableAt(SKILL_EFFECT.speedBonus, levelOf(this.skillLevels, "fast_escape")) + (tier4 ? 0.15 : 0) + (this.hasteTimer > 0 ? tier4 ? 0.45 : 0.25 : 0) + (this.hastePickupTimer > 0 ? GAME.PICKUP.HASTE_BONUS : 0);
    return base * (this.zoneSlowTimer > 0 ? GAME.PICKUP.ZONE_SLOW_FACTOR : 1);
  }
  get auraActive() {
    return effectiveTime(this.elapsed) >= ATTACK_BY_ID.aura.unlockAt;
  }
  get pickupReach() {
    return GAME.PLAYER.HIT_RADIUS + GAME.PICKUP.RADIUS + GAME.PLAYER.PICKUP_REACH + (setTier(this.skillLevels, "slack") === 2 || setTier(this.skillLevels, "slack") === 4 ? 12 : 0);
  }
  snapshot() {
    const levels = {};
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
      activeQuote: this.activeQuote ? { ...this.activeQuote } : void 0,
      activeReaction: this.activeReaction ? { ...this.activeReaction } : void 0,
      shieldReady: this.shieldReady,
      barrierTimer: this.barrierTimer,
      hastePickupTimer: this.hastePickupTimer,
      bulletSlowTimer: this.bulletSlowTimer,
      zoneSlowTimer: this.zoneSlowTimer,
      auraActive: this.auraActive,
      reviveLeft: this.reviveLeft,
      refreshLeft: this.refreshLeft,
      reviveOffer: this.reviveOffer,
      summary: this.summary()
    };
  }
  summary() {
    return {
      seconds: Math.floor(this.elapsed),
      hits: this.hits,
      cleared: this.cleared,
      skills: [...this.skills],
      skillLevels: SKILLS.filter((s) => levelOf(this.skillLevels, s.id) > 0).map((s) => [s.id, levelOf(this.skillLevels, s.id)]),
      sets: SKILL_SETS.filter((set) => setTier(this.skillLevels, set.id) > 0).map((set) => set.id)
    };
  }
  step(dt, input) {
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
      if (this.activeQuote.remain <= 0) this.activeQuote = void 0;
    }
    if (this.activeReaction) {
      this.activeReaction.remain -= stepDt;
      if (this.activeReaction.remain <= 0) this.activeReaction = void 0;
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
  chooseSkill(id) {
    if (!this.paused || !this.pendingChoices.includes(id)) return false;
    const nextLevel = levelOf(this.skillLevels, id) + 1;
    if (nextLevel > SKILL_MAX_LEVEL) return false;
    const beforeMax = this.maxSpirit;
    this.setSkillLevel(id, nextLevel);
    const cd = SKILL_BY_ID[id].cooldown[nextLevel - 1];
    this.cooldowns.set(id, id === "loss_shield" ? 0 : cd);
    const afterMax = this.maxSpirit;
    if (afterMax > beforeMax) this.spirit = Math.min(afterMax, this.spirit + (afterMax - beforeMax));
    this.pendingChoices = [];
    this.paused = false;
    this.events.push({ type: "upgrade_picked", skill: id, level: nextLevel });
    return true;
  }
  updatePhase() {
    const phase = phaseAt(this.elapsed);
    const idx = DIFFICULTY.PHASES.indexOf(phase);
    if (idx !== this.phaseIndex) {
      this.phaseIndex = idx;
      this.events.push({ type: "phase", index: idx, name: phase.name });
    }
  }
  updatePlayer(dt, input) {
    var _a, _b, _c;
    const dir = normalize(input.dx, input.dy);
    const speed = GAME.PLAYER.SPEED * this.playerSpeedMultiplier;
    let fx = dir.x * speed;
    let fy = dir.y * speed;
    for (const z of this.zones) {
      if (((_a = z.attack.zone) == null ? void 0 : _a.effect) !== "pull") continue;
      const inside = z.shape === "circle" && z.radius !== void 0 ? circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.x, z.y, z.radius) : z.rect !== void 0 && circleRect(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.rect);
      if (!inside) continue;
      const pull = normalize(this.boss.x - this.player.x, this.boss.y - this.player.y);
      fx += pull.x * ((_b = z.attack.zone.pullStrength) != null ? _b : 150);
      fy += pull.y * ((_c = z.attack.zone.pullStrength) != null ? _c : 150);
    }
    this.player.x = clamp(this.player.x + fx * dt, GAME.BOUNDS.left, GAME.BOUNDS.right);
    this.player.y = clamp(this.player.y + fy * dt, GAME.BOUNDS.top, GAME.BOUNDS.bottom);
  }
  updateBoss(dt) {
    const b = GAME.BOSS.BOUNDS;
    const targetX = clamp(this.player.x, b.left + 30, b.right - 30);
    const targetY = clamp(260 + Math.sin(this.elapsed * 0.72) * 120, b.top, b.bottom);
    const dir = normalize(targetX - this.boss.x, targetY - this.boss.y);
    this.boss.x = clamp(this.boss.x + dir.x * GAME.BOSS.SPEED * dt, b.left, b.right);
    this.boss.y = clamp(this.boss.y + dir.y * GAME.BOSS.SPEED * dt, b.top, b.bottom);
  }
  /** 导师自身近身压迫圈：解锁后贴脸持续施压，逼迫玩家拉开距离 */
  updateBodyAura(dt) {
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
    this.applyDamage(aura.damage, "aura");
  }
  heal(amount) {
    const tier = setTier(this.skillLevels, "vitality");
    const mult = tier === 4 ? 1.6 : tier >= 2 ? 1.25 : 1;
    const actual = Math.min(this.maxSpirit - this.spirit, amount * mult);
    this.spirit = Math.min(this.maxSpirit, this.spirit + amount * mult);
    return actual;
  }
  updateSkills(dt) {
    var _a, _b, _c;
    for (const [id, remain] of this.cooldowns) {
      if (remain > 0) this.cooldowns.set(id, Math.max(0, remain - dt));
    }
    const reportLv = levelOf(this.skillLevels, "auto_report");
    if (reportLv > 0) {
      const next = ((_a = this.cooldowns.get("auto_report")) != null ? _a : 0) - dt;
      if (next <= 0) {
        const cd = tableAt(SKILL_EFFECT.reportCooldown, reportLv);
        this.cooldowns.set("auto_report", cd);
        this.clearBulletsInRadius(this.player.x, this.player.y, tableAt(SKILL_EFFECT.reportRadius, reportLv));
      } else {
        this.cooldowns.set("auto_report", next);
      }
    }
    const coffeeLv = levelOf(this.skillLevels, "coffee");
    if (coffeeLv > 0) {
      const next = ((_b = this.cooldowns.get("coffee")) != null ? _b : 0) - dt;
      if (next <= 0) {
        this.cooldowns.set("coffee", 20);
        this.heal(tableAt(SKILL_EFFECT.coffeeHeal, coffeeLv));
        this.events.push({ type: "coffee", x: this.player.x, y: this.player.y });
      } else {
        this.cooldowns.set("coffee", next);
      }
    }
    const slackLv = levelOf(this.skillLevels, "slack_break");
    if (slackLv > 0) {
      const next = ((_c = this.cooldowns.get("slack_break")) != null ? _c : 0) - dt;
      if (next <= 0) {
        this.cooldowns.set("slack_break", 22);
        this.heal(tableAt(SKILL_EFFECT.slackHeal, slackLv));
        this.events.push({ type: "coffee", x: this.player.x, y: this.player.y });
      } else {
        this.cooldowns.set("slack_break", next);
      }
    }
    if (setTier(this.skillLevels, "intel") === 4) {
      this.intelClearTimer -= dt;
      if (this.intelClearTimer <= 0) {
        this.intelClearTimer = 12;
        this.clearBulletsInRadius(this.player.x, this.player.y, 200);
      }
    }
    if (setTier(this.skillLevels, "vitality") === 4) {
      this.vitalityRegenTimer -= dt;
      if (this.vitalityRegenTimer <= 0) {
        this.vitalityRegenTimer = 16;
        this.heal(8);
        this.events.push({ type: "coffee", x: this.player.x, y: this.player.y });
      }
    }
  }
  clearBulletsInRadius(x, y, radius) {
    let removed = 0;
    this.projectiles = this.projectiles.filter((p) => {
      const hit = circleCircle(x, y, radius, p.x, p.y, p.radius);
      if (hit) removed++;
      return !hit;
    });
    if (removed > 0) {
      this.cleared += removed;
      this.events.push({ type: "clear", count: removed, x, y, radius });
    }
    return removed;
  }
  hasActiveArea() {
    return this.zones.length > 0 || this.telegraphs.some((t) => t.attack.kind === "zone") || this.pendingActions.some((a) => a.kind === "zone_chain");
  }
  updateAttackSchedule() {
    if (this.elapsed < this.nextAttackAt) return;
    const jitter = this.rng.range(0.92, 1.08);
    this.nextAttackAt = this.elapsed + attackIntervalAt(this.elapsed) * jitter;
    const eff = effectiveTime(this.elapsed);
    const candidates = ATTACKS.filter((a) => a.unlockAt <= eff);
    const safe = candidates.filter(
      (a) => a.kind !== "zone" || !this.hasActiveArea() && this.elapsed - this.lastAreaEnd >= DIFFICULTY.AREA_MIN_GAP
    );
    const fallback = safe.length > 0 ? safe : candidates.filter((a) => a.kind !== "zone");
    const lastTwo = this.recentAttacks.slice(-2);
    const fresh = fallback.filter((a) => !lastTwo.includes(a.id));
    const pool = fresh.length > 0 ? fresh : fallback;
    const chosen = this.rng.pick(pool.length > 0 ? pool : [ATTACKS[0]]);
    this.rememberAttack(chosen.id);
    this.scheduleAttack(chosen, false);
    if (this.elapsed >= DIFFICULTY.COMBO_AFTER && chosen.kind !== "zone" && !this.hasActiveArea() && this.rng.next() < 0.35) {
      const others = fallback.filter((a) => a.kind !== "zone" && a.id !== chosen.id);
      if (others.length > 0) {
        const extra = this.rng.pick(others);
        this.rememberAttack(extra.id);
        this.scheduleAttack(extra, true);
      }
    }
  }
  rememberAttack(id) {
    this.recentAttacks.push(id);
    if (this.recentAttacks.length > 3) this.recentAttacks.shift();
  }
  wallGapCenter(spanStart, spanEnd, gapWidth, avoid) {
    const margin = gapWidth / 2 + 16;
    let value = this.rng.range(spanStart + margin, spanEnd - margin);
    if (avoid !== void 0 && Math.abs(value - avoid) < gapWidth + 60) {
      value = avoid + (avoid > (spanStart + spanEnd) / 2 ? -(gapWidth + 90) : gapWidth + 90);
    }
    return clamp(value, spanStart + margin, spanEnd - margin);
  }
  /** 调度一次带预警的攻击（仅供测试/调试直接调用） */
  scheduleAttack(attack, combo) {
    var _a, _b, _c, _d;
    let duration = attack.telegraph;
    if (attack.kind === "zone") {
      duration += tableAt(SKILL_EFFECT.zoneTelegraphBonus, levelOf(this.skillLevels, "intel_network"));
    }
    const intelTier = setTier(this.skillLevels, "intel");
    if (intelTier >= 2) duration += 0.15;
    if (intelTier === 4) duration += 0.35;
    if (combo) duration += 0.35;
    const aimAngle = angleTo(this.boss, this.player);
    let edge;
    let gapCenter;
    let gapWidth;
    if (((_a = attack.projectile) == null ? void 0 : _a.pattern) === "edge_wall") {
      edge = this.rng.pick(["top", "bottom", "left", "right"]);
      gapWidth = (_b = attack.projectile.gapWidth) != null ? _b : 96;
      const horizontal = edge === "top" || edge === "bottom";
      gapCenter = this.wallGapCenter(
        horizontal ? GAME.BOUNDS.left : GAME.BOUNDS.top,
        horizontal ? GAME.BOUNDS.right : GAME.BOUNDS.bottom,
        gapWidth
      );
    } else if (((_c = attack.projectile) == null ? void 0 : _c.pattern) === "gap_wall") {
      gapWidth = (_d = attack.projectile.gapWidth) != null ? _d : 120;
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
      gapWidth
    });
    const quote = this.rng.pick(BOSS_QUOTES[attack.id]);
    this.activeQuote = {
      attackId: attack.id,
      name: attack.name,
      shortWord: attack.shortWord,
      icon: attack.icon,
      text: quote,
      remain: duration + 0.35
    };
    this.events.push({ type: "telegraph", attack, quote });
  }
  updateTelegraphs(dt) {
    for (const t of this.telegraphs) t.remain -= dt;
    const fired = this.telegraphs.filter((t) => t.remain <= 0);
    this.telegraphs = this.telegraphs.filter((t) => t.remain > 0);
    for (const t of fired) this.fire(t);
  }
  fire(t) {
    var _a, _b, _c, _d, _e, _f;
    const attack = t.attack;
    this.events.push({ type: "fire", attack, x: this.boss.x, y: this.boss.y });
    if (((_a = this.activeQuote) == null ? void 0 : _a.attackId) === attack.id) {
      this.activeQuote.remain = Math.max(this.activeQuote.remain, 0.45);
    }
    if (attack.projectile) {
      this.spawnWave(attack, t.aimAngle, 0, t.edge, t.gapCenter);
      const cfg = attack.projectile;
      const waves = (_b = cfg.waves) != null ? _b : 1;
      for (let wave = 1; wave < waves; wave++) {
        this.pendingActions.push({
          kind: "projectile_wave",
          at: this.elapsed + ((_c = cfg.waveGap) != null ? _c : 0.3) * wave,
          attack,
          aimAngle: t.aimAngle,
          wave,
          reaim: cfg.reaim,
          edge: t.edge,
          gapCenter: t.gapCenter
        });
      }
      return;
    }
    if (!attack.zone) return;
    const groupId = this.nextId++;
    if (attack.zone.shape === "circle") {
      const radius = (_d = attack.zone.radius) != null ? _d : 55;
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
            kind: "zone_chain",
            at: this.elapsed + chain.gap * i,
            attack,
            x: bx,
            y: by,
            radius: radius * Math.pow(chain.radiusScale, i),
            groupId,
            index: i
          });
        }
      }
    } else {
      const w = (_e = attack.zone.width) != null ? _e : 150;
      const h = (_f = attack.zone.height) != null ? _f : 96;
      const x = clamp(t.targetX - w / 2, GAME.BOUNDS.left, GAME.BOUNDS.right - w);
      const y = clamp(t.targetY - h / 2, GAME.BOUNDS.top, GAME.BOUNDS.bottom - h);
      this.zones.push({
        id: this.nextId++,
        groupId,
        attack,
        shape: "rect",
        x,
        y,
        rect: { x, y, w, h },
        remain: attack.zone.activeDuration,
        activeDuration: attack.zone.activeDuration
      });
    }
  }
  updatePendingActions() {
    var _a;
    const due = this.pendingActions.filter((a) => a.at <= this.elapsed);
    if (due.length === 0) return;
    this.pendingActions = this.pendingActions.filter((a) => a.at > this.elapsed);
    for (const action of due) {
      if (action.kind === "projectile_wave") {
        const cfg = action.attack.projectile;
        if (!cfg) continue;
        let gapCenter = action.gapCenter;
        if (cfg.pattern === "gap_wall" && action.wave > 0 && gapCenter !== void 0) {
          gapCenter = this.wallGapCenter(
            GAME.BOUNDS.left,
            GAME.BOUNDS.right,
            (_a = cfg.gapWidth) != null ? _a : 120,
            gapCenter
          );
        }
        const aim = action.reaim ? angleTo(this.boss, this.player) : action.aimAngle;
        this.spawnWave(action.attack, aim, action.wave, action.edge, gapCenter);
      } else {
        this.spawnCircleBurst(action.attack, action.x, action.y, action.radius, action.groupId);
      }
    }
  }
  spawnCircleBurst(attack, cx, cy, radius, groupId) {
    var _a, _b, _c, _d;
    const existing = this.zones.find((z) => z.groupId === groupId);
    const activeDuration = (_b = (_a = attack.zone) == null ? void 0 : _a.activeDuration) != null ? _b : 0.35;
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
        shape: "circle",
        x: cx,
        y: cy,
        radius,
        remain: activeDuration,
        activeDuration
      });
    }
    if (((_d = (_c = attack.zone) == null ? void 0 : _c.effect) != null ? _d : "damage") === "damage" && circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, cx, cy, radius)) {
      this.applyDamage(GAME.PLAYER.HIT_DAMAGE, attack.id);
    }
  }
  spawnWave(attack, aimAngle, wave, edge, gapCenter) {
    var _a, _b, _c, _d, _e, _f, _g;
    const cfg = attack.projectile;
    if (!cfg) return;
    const base = cfg.speed * this.speedMultiplier;
    const spin = ((_a = cfg.spinDeg) != null ? _a : 0) * wave * Math.PI / 180;
    const common = {
      radius: cfg.radius,
      ttl: GAME.PROJECTILE.TTL,
      attackId: attack.id,
      icon: attack.icon,
      shortWord: attack.shortWord,
      pattern: cfg.pattern
    };
    const push = (x, y, angle, extras) => {
      if (this.projectiles.length >= GAME.PROJECTILE.MAX) return;
      this.projectiles.push({
        id: this.nextId++,
        x,
        y,
        baseVx: Math.cos(angle) * base,
        baseVy: Math.sin(angle) * base,
        angle,
        ...common,
        ...extras
      });
    };
    if (cfg.pattern === "edge_wall" && edge !== void 0 && gapCenter !== void 0) {
      const horizontal = edge === "top" || edge === "bottom";
      const gapWidth = (_b = cfg.gapWidth) != null ? _b : 96;
      const gaps = (_c = cfg.gaps) != null ? _c : 2;
      const centers = [];
      for (let g = 0; g < gaps; g++) {
        const offset = gaps === 1 ? 0 : (g - (gaps - 1) / 2) * 150;
        centers.push(gapCenter + offset);
      }
      const start = horizontal ? GAME.BOUNDS.left + 14 : GAME.BOUNDS.top + 14;
      const end = horizontal ? GAME.BOUNDS.right - 14 : GAME.BOUNDS.bottom - 14;
      const angle = edge === "top" ? Math.PI / 2 : edge === "bottom" ? -Math.PI / 2 : edge === "left" ? 0 : Math.PI;
      for (let i = 0; i < cfg.count; i++) {
        const pos = start + (end - start) * i / Math.max(1, cfg.count - 1);
        if (centers.some((gc) => Math.abs(pos - gc) < gapWidth / 2 + cfg.radius)) continue;
        const x = horizontal ? pos : edge === "left" ? GAME.BOUNDS.left - 10 : GAME.BOUNDS.right + 10;
        const y = horizontal ? edge === "top" ? GAME.BOUNDS.top - 10 : GAME.BOUNDS.bottom + 10 : pos;
        push(x, y, angle);
      }
      return;
    }
    if (cfg.pattern === "gap_wall" && gapCenter !== void 0) {
      const gapWidth = (_d = cfg.gapWidth) != null ? _d : 120;
      const start = GAME.BOUNDS.left + 14;
      const end = GAME.BOUNDS.right - 14;
      for (let i = 0; i < cfg.count; i++) {
        const x = start + (end - start) * i / Math.max(1, cfg.count - 1);
        if (Math.abs(x - gapCenter) < gapWidth / 2 + cfg.radius) continue;
        push(x, GAME.BOUNDS.top - 10, Math.PI / 2);
      }
      return;
    }
    for (let i = 0; i < cfg.count; i++) {
      if (this.projectiles.length >= GAME.PROJECTILE.MAX) break;
      let angle;
      if (cfg.spreadDeg >= 360) {
        angle = aimAngle + spin + i / cfg.count * Math.PI * 2;
      } else if (cfg.count === 1) {
        angle = aimAngle + spin;
      } else {
        const spread = cfg.spreadDeg * Math.PI / 180;
        angle = aimAngle + spin - spread / 2 + spread / (cfg.count - 1) * i;
      }
      push(
        this.boss.x,
        this.boss.y,
        angle,
        cfg.pattern === "homing" ? { homing: { turnRate: (_e = cfg.homingTurn) != null ? _e : 1, remain: (_f = cfg.homingDuration) != null ? _f : 2.8 } } : cfg.pattern === "boomerang" ? { boomerang: { turnAt: (_g = cfg.turnAt) != null ? _g : 0.95, elapsed: 0, returning: false } } : void 0
      );
    }
  }
  updateZones(dt) {
    var _a, _b, _c, _d, _e, _f, _g;
    const hadZones = this.zones.length > 0;
    for (const z of this.zones) z.remain -= dt;
    this.zones = this.zones.filter((z) => z.remain > 0);
    if (hadZones && this.zones.length === 0 && !this.hasActiveArea()) this.lastAreaEnd = this.elapsed;
    const activeIds = /* @__PURE__ */ new Set();
    for (const z of this.zones) {
      activeIds.add(z.id);
      const effect = (_b = (_a = z.attack.zone) == null ? void 0 : _a.effect) != null ? _b : "damage";
      const hit = z.shape === "circle" && z.radius !== void 0 ? circleCircle(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.x, z.y, z.radius) : z.rect !== void 0 ? circleRect(this.player.x, this.player.y, GAME.PLAYER.HIT_RADIUS, z.rect) : false;
      if (!hit) continue;
      if (effect === "slow") {
        this.zoneSlowTimer = 0.12;
      } else if (effect === "burn") {
        const tick = (_d = (_c = z.attack.zone) == null ? void 0 : _c.burnTick) != null ? _d : 0.55;
        const next = ((_e = this.burnTickTimers.get(z.id)) != null ? _e : tick) - dt;
        if (next <= 0) {
          this.burnTickTimers.set(z.id, tick);
          this.applyDamage((_g = (_f = z.attack.zone) == null ? void 0 : _f.burnDamage) != null ? _g : 5, z.attack.id);
          this.events.push({ type: "burn", x: this.player.x, y: this.player.y });
        } else {
          this.burnTickTimers.set(z.id, next);
        }
      } else if (effect === "pull") {
      } else if (z.attack.id !== "call") {
        this.applyDamage(GAME.PLAYER.HIT_DAMAGE, z.attack.id);
      }
    }
    for (const id of this.burnTickTimers.keys()) {
      if (!activeIds.has(id)) this.burnTickTimers.delete(id);
    }
  }
  updateProjectiles(dt) {
    const mult = this.speedMultiplier;
    const kept = [];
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
  updatePickups(dt) {
    const max = GAME.PICKUP.MAX + tableAt(SKILL_EFFECT.pickupMaxBonus, levelOf(this.skillLevels, "radar_pickup"));
    for (const p of this.pickups) p.remain -= dt;
    this.pickups = this.pickups.filter((p) => p.remain > 0);
    if (this.elapsed >= this.nextPickupAt && this.pickups.length < max) {
      const spot = this.findPickupSpot();
      if (spot) {
        const totalWeight = PICKUPS.reduce((sum, p) => sum + p.weight, 0);
        let roll = this.rng.next() * totalWeight;
        let kind = "spirit";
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
          lifetime: GAME.PICKUP.LIFETIME
        });
      }
      const reduction = tableAt(SKILL_EFFECT.pickupIntervalReduction, levelOf(this.skillLevels, "radar_pickup"));
      this.nextPickupAt = this.elapsed + clamp(
        this.rng.range(GAME.PICKUP.INTERVAL_MIN, GAME.PICKUP.INTERVAL_MAX) - reduction,
        4,
        20
      );
    }
    const kept = [];
    for (const p of this.pickups) {
      if (circleCircle(this.player.x, this.player.y, this.pickupReach, p.x, p.y, 0)) {
        let value = 0;
        if (p.kind === "spirit") {
          value = Math.round(this.heal(
            GAME.PICKUP.SPIRIT_RESTORE + tableAt(SKILL_EFFECT.thermosRestore, levelOf(this.skillLevels, "thermos"))
          ));
          if (value === 0) value = GAME.PICKUP.SPIRIT_RESTORE;
        } else if (p.kind === "calm") {
          const radius = GAME.PICKUP.CALM_RADIUS + tableAt(SKILL_EFFECT.thermosCalmRadius, levelOf(this.skillLevels, "thermos"));
          value = this.clearBulletsInRadius(this.player.x, this.player.y, radius);
          this.invuln = Math.max(this.invuln, GAME.PICKUP.CALM_INVULN);
        } else if (p.kind === "barrier") {
          this.barrierTimer = GAME.PICKUP.BARRIER_DURATION;
          value = GAME.PICKUP.BARRIER_DURATION;
          this.events.push({ type: "barrier", x: p.x, y: p.y });
        } else if (p.kind === "haste") {
          this.hastePickupTimer = GAME.PICKUP.HASTE_DURATION;
          value = GAME.PICKUP.HASTE_DURATION;
        } else {
          this.bulletSlowTimer = GAME.PICKUP.BULLET_SLOW_DURATION;
          value = GAME.PICKUP.BULLET_SLOW_DURATION;
        }
        this.events.push({ type: "pickup", kind: p.kind, x: p.x, y: p.y, value });
        this.sayPickup(p.kind);
      } else {
        kept.push(p);
      }
    }
    this.pickups = kept;
  }
  findPickupSpot() {
    const pad = 48;
    for (let attempt = 0; attempt < 16; attempt++) {
      const x = this.rng.range(GAME.BOUNDS.left + pad, GAME.BOUNDS.right - pad);
      const y = this.rng.range(GAME.BOUNDS.top + pad, GAME.BOUNDS.bottom - pad);
      if (Math.hypot(x - this.player.x, y - this.player.y) < 70) continue;
      if (Math.hypot(x - this.boss.x, y - this.boss.y) < 60) continue;
      const inDanger = this.zones.some(
        (z) => z.shape === "circle" && z.radius !== void 0 ? Math.hypot(x - z.x, y - z.y) < z.radius + 24 : z.rect !== void 0 && x > z.rect.x - 20 && x < z.rect.x + z.rect.w + 20 && y > z.rect.y - 20 && y < z.rect.y + z.rect.h + 20
      );
      if (inDanger) continue;
      if (this.pickups.some((p) => Math.hypot(x - p.x, y - p.y) < 60)) continue;
      return { x, y };
    }
    return void 0;
  }
  /** 学生吃补给的吐槽 / 导师受击命中时的补刀台词，均与来源 id 严格对应 */
  sayReaction(reaction) {
    this.activeReaction = { ...reaction, remain: REACTION_DURATION };
    this.events.push({ type: "reaction", reaction: { ...this.activeReaction } });
  }
  sayPickup(kind) {
    const cfg = PICKUP_BY_ID[kind];
    this.sayReaction({
      speaker: "student",
      source: kind,
      label: cfg.name,
      icon: cfg.icon,
      color: cfg.color,
      text: this.rng.pick(PICKUP_QUOTES[kind])
    });
  }
  sayHit(source) {
    var _a;
    const id = (_a = source != null ? source : this.recentAttacks[this.recentAttacks.length - 1]) != null ? _a : "result";
    const attack = ATTACK_BY_ID[id];
    this.sayReaction({
      speaker: "boss",
      source: id,
      label: attack.name,
      icon: attack.icon,
      color: attack.color,
      text: this.rng.pick(HIT_QUOTES[id])
    });
  }
  applyDamage(amount = GAME.PLAYER.HIT_DAMAGE, source) {
    if (this.barrierTimer > 0 || this.invuln > 0 || this.dead) return;
    if (this.shieldReady) {
      this.cooldowns.set("loss_shield", this.shieldCooldown);
      this.invuln = 0.5;
      this.events.push({ type: "shield_block", x: this.player.x, y: this.player.y });
      return;
    }
    const damage = Math.max(2, amount - tableAt(SKILL_EFFECT.damageReduction, levelOf(this.skillLevels, "steady_hand")));
    this.spirit -= damage;
    this.hits++;
    const slackTier = setTier(this.skillLevels, "slack");
    this.invuln = GAME.PLAYER.INVULNERABLE + tableAt(SKILL_EFFECT.extraInvuln, levelOf(this.skillLevels, "desk_shift")) + (slackTier === 4 ? 0.35 : 0);
    if (slackTier === 4) this.hasteTimer = 1.2;
    this.events.push({ type: "hit", x: this.player.x, y: this.player.y });
    this.sayHit(source);
    if (this.spirit <= 0) {
      this.spirit = 0;
      if (this.allowRevive && this.reviveLeft > 0) {
        this.reviveOffer = true;
        this.events.push({ type: "revive_offer" });
      } else {
        this.dead = true;
        this.events.push({ type: "death" });
      }
    }
  }
  checkUpgrade() {
    if (this.elapsed < this.nextUpgradeAt) return;
    this.nextUpgradeAt += GAME.UPGRADE_INTERVAL;
    const remaining = SKILLS.filter((s) => levelOf(this.skillLevels, s.id) < SKILL_MAX_LEVEL).map((s) => s.id);
    if (remaining.length === 0) {
      this.heal(10);
      this.events.push({ type: "pool_empty" });
      return;
    }
    const shuffled = this.rng.shuffle(remaining);
    const chosen = [];
    const usedSets = /* @__PURE__ */ new Set();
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
    this.events.push({ type: "upgrade_offer", choices: [...chosen] });
  }
  static unlockedAttacks(elapsed) {
    const eff = effectiveTime(elapsed);
    return ATTACKS.filter((a) => a.unlockAt <= eff).map((a) => a.id);
  }
  static attackById(id) {
    return ATTACK_BY_ID[id];
  }
};

// src/config/controls.ts
var CONTROL_MODES = [
  { id: "floating", label: "\u6D3B\u52A8\u6447\u6746", hint: "\u70B9\u6309\u5C4F\u5E55\u4EFB\u610F\u4F4D\u7F6E\uFF0C\u6447\u6746\u8DDF\u968F\u62C7\u6307\u51FA\u73B0" },
  { id: "fixed", label: "\u56FA\u5B9A\u6447\u6746", hint: "\u5DE6\u4E0B\u89D2\u56FA\u5B9A\u4F4D\u7F6E\uFF0C\u9002\u5408\u4E60\u60EF\u624B\u67C4\u5E03\u5C40" },
  { id: "dpad", label: "\u56DB\u6309\u952E", hint: "\u5DE6\u4E0B\u89D2\u56DB\u65B9\u5411\u952E\uFF0C\u70B9\u6309\u5373\u79FB\u52A8" }
];
var JOYSTICK_SIZES = [
  { id: "small", label: "\u5C0F", scale: 0.78 },
  { id: "medium", label: "\u4E2D", scale: 1 },
  { id: "large", label: "\u5927", scale: 1.28 }
];
var CONTROL_DEFAULTS = {
  controlMode: "floating",
  joystickSize: "medium"
};
function isControlMode(v) {
  return v === "floating" || v === "fixed" || v === "dpad";
}
function isJoystickSize(v) {
  return v === "small" || v === "medium" || v === "large";
}
function clamp2(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function controlSizing(shortCss, size) {
  var _a, _b;
  const k = (_b = (_a = JOYSTICK_SIZES.find((s) => s.id === size)) == null ? void 0 : _a.scale) != null ? _b : 1;
  const base = clamp2((Number(shortCss) || 390) * 0.145, 44, 68);
  const radiusCss = clamp2(base * k, 34, 88);
  return {
    radiusCss,
    travelCss: radiusCss * 0.68,
    knobCss: radiusCss * 0.36,
    deadCss: 11,
    dpadCss: clamp2((Number(shortCss) || 390) * 0.13 * k, 44, 84),
    gapCss: 6,
    marginCss: 24
  };
}
function controlGeometry(opts) {
  const u = Math.max(0.05, Number(opts.cssPerUnit) || 1);
  const size = {
    ...controlSizing(opts.shortCss, opts.size),
    mode: opts.mode,
    size: opts.size,
    cssPerUnit: u,
    radius: 0,
    travel: 0,
    knob: 0,
    dead: 0,
    dpad: 0,
    gap: 0,
    fixed: { cx: 0, cy: 0, r: 0, grabR: 0 },
    dpadButtons: []
  };
  const S = (css) => css / u;
  size.radius = S(size.radiusCss);
  size.travel = S(size.travelCss);
  size.knob = S(size.knobCss);
  size.dead = S(size.deadCss);
  size.dpad = S(size.dpadCss);
  size.gap = S(size.gapCss);
  const margin = S(size.marginCss);
  const anchor = opts.mode === "dpad" ? size.dpad * 1.5 + size.gap : size.radius;
  const cx = anchor + margin;
  const cy = opts.worldHeight - anchor - margin;
  size.fixed = { cx, cy, r: size.radius, grabR: size.radius * 1.35 };
  const btn = size.dpad;
  const gap = size.gap;
  size.dpadButtons = [
    { dir: "up", x: cx - btn / 2, y: cy - btn * 1.5 - gap, w: btn, h: btn, ax: 0, ay: -1 },
    { dir: "down", x: cx - btn / 2, y: cy + btn * 0.5 + gap, w: btn, h: btn, ax: 0, ay: 1 },
    { dir: "left", x: cx - btn * 1.5 - gap, y: cy - btn / 2, w: btn, h: btn, ax: -1, ay: 0 },
    { dir: "right", x: cx + btn * 0.5 + gap, y: cy - btn / 2, w: btn, h: btn, ax: 1, ay: 0 }
  ];
  return size;
}
function hitDpadButton(g, x, y) {
  const pad = 6 / g.cssPerUnit;
  for (const b of g.dpadButtons) {
    if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) return b;
  }
  return null;
}

// src/config/assets.ts
var TEXTURES = {
  playerWalk: "player_walk",
  playerIdle: "player_idle",
  bossP1: "boss_p1",
  bossP2: "boss_p2",
  bossP3: "boss_p3",
  bulletQuestion: "bullet_question",
  bulletPhone: "bullet_phone",
  bulletMeeting: "bullet_meeting",
  bulletRing: "bullet_ring",
  bulletClock: "bullet_clock",
  bulletWhy: "bullet_why",
  bulletPaper: "bullet_paper",
  bulletReturn: "bullet_return",
  bulletAt: "bullet_at",
  bulletReview: "bullet_review",
  bulletSlow: "bullet_slow",
  bulletBurn: "bullet_burn",
  bulletAura: "bullet_aura",
  bulletPull: "bullet_pull",
  pickupCocoa: "pickup_cocoa",
  pickupCalm: "pickup_calm",
  pickupBarrier: "pickup_barrier",
  pickupHaste: "pickup_haste",
  pickupSlow: "pickup_slow",
  skillShield: "skill_shield",
  skillReport: "skill_report",
  skillRadar: "skill_radar",
  skillCoffee: "skill_coffee",
  skillShoes: "skill_shoes",
  skillRead: "skill_read",
  skillShift: "skill_shift",
  skillBreak: "skill_break",
  skillRadar2: "skill_radar2",
  skillCap: "skill_cap",
  skillSteady: "skill_steady",
  skillThermos: "skill_thermos",
  fxHit: "fx_hit",
  fxShield: "fx_shield",
  fxClear: "fx_clear",
  fxCoffee: "fx_coffee",
  uiPanel: "ui_panel",
  uiPanelCream: "ui_panel_cream",
  uiCard: "ui_card",
  tiles: [
    "tile_floor_a",
    "tile_floor_b",
    "tile_wall",
    "tile_wall_top",
    "tile_wall_corner",
    "tile_door",
    "tile_window",
    "tile_desk",
    "tile_desk_side",
    "tile_chair",
    "tile_monitor",
    "tile_keyboard",
    "tile_server",
    "tile_ac",
    "tile_outlet",
    "tile_trash",
    "tile_plant",
    "tile_box",
    "tile_whiteboard",
    "tile_cabinet"
  ]
};
var BULLET_TEXTURES = [
  TEXTURES.bulletQuestion,
  TEXTURES.bulletClock,
  TEXTURES.bulletWhy,
  TEXTURES.bulletPaper,
  TEXTURES.bulletPhone,
  TEXTURES.bulletReturn,
  TEXTURES.bulletMeeting,
  TEXTURES.bulletAt,
  TEXTURES.bulletRing,
  TEXTURES.bulletReview,
  TEXTURES.bulletSlow,
  TEXTURES.bulletBurn,
  TEXTURES.bulletAura,
  TEXTURES.bulletPull
];
var SKILL_TEXTURES = [
  TEXTURES.skillShield,
  TEXTURES.skillReport,
  TEXTURES.skillRadar,
  TEXTURES.skillCoffee,
  TEXTURES.skillShoes,
  TEXTURES.skillRead,
  TEXTURES.skillShift,
  TEXTURES.skillBreak,
  TEXTURES.skillRadar2,
  TEXTURES.skillCap,
  TEXTURES.skillSteady,
  TEXTURES.skillThermos
];
var PICKUP_TEXTURES = [
  TEXTURES.pickupCocoa,
  TEXTURES.pickupCalm,
  TEXTURES.pickupBarrier,
  TEXTURES.pickupHaste,
  TEXTURES.pickupSlow
];
var SHEET_FRAMES = {
  /** 角色 4方向×4帧，单元格 32×32（32×32 源像素 1× 最近邻，与碰撞半径 7 匹配） */
  playerWalk: { frameWidth: 32, frameHeight: 32 },
  playerIdle: { frameWidth: 32, frameHeight: 32 },
  bossP1: { frameWidth: 32, frameHeight: 32 },
  bossP2: { frameWidth: 32, frameHeight: 32 },
  /** 阶段三六臂完全体 48×48 源像素 1×（比阶段一二大 1.5 倍，形态差异明显） */
  bossP3: { frameWidth: 48, frameHeight: 48 },
  /** 特效 4帧，单元格 96×96（48×48 源像素 2×） */
  fx: { frameWidth: 96, frameHeight: 96 }
};
