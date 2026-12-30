/** 微信小程序构建入口：只导出纯模拟层与配置，不含任何 Phaser / DOM 依赖 */
export { Simulation } from '../src/systems/Simulation';
export { GAME } from '../src/config/game';
export {
  CONTROL_MODES, JOYSTICK_SIZES, CONTROL_DEFAULTS,
  isControlMode, isJoystickSize, controlSizing, controlGeometry, hitDpadButton,
} from '../src/config/controls';
export { ATTACKS, ATTACK_BY_ID } from '../src/config/attacks';
export { PICKUPS, PICKUP_BY_ID } from '../src/config/pickups';
export {
  TEXTURES, BULLET_TEXTURES, SKILL_TEXTURES, PICKUP_TEXTURES, SHEET_FRAMES,
} from '../src/config/assets';
export { DIFFICULTY } from '../src/config/difficulty';
export {
  SKILLS, SKILL_BY_ID, SKILL_SETS, SET_BY_ID, SKILL_MAX_LEVEL, setCount,
} from '../src/config/skills';
export {
  BOSS_QUOTES, PICKUP_QUOTES, HIT_QUOTES, REACTION_DURATION,
  TITLES, ACHIEVEMENTS, TAGLINE, titleFor, achievementsFor,
} from '../src/config/quotes';
