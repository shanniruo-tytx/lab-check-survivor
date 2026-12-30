/** 抖音小游戏本地存档：结构与 H5 / 微信小程序版兼容 */
const adapter = require('./adapter');
const { GAME, titleFor, CONTROL_DEFAULTS, isControlMode, isJoystickSize } = require('./sim');

const DEFAULT_SAVE = {
  version: 1, bestSeconds: 0, bestTitle: '暂无纪录',
  bestHits: 0, bestCleared: 0, runs: 0, achievements: [], muted: false,
  ...CONTROL_DEFAULTS,
};
const CONTROL_MODES = ['floating', 'fixed', 'dpad'];
const JOYSTICK_SIZES = ['small', 'medium', 'large'];

function load() {
  try {
    const raw = adapter.storageGet(GAME.STORAGE_KEY);
    if (!raw) return Object.assign({}, DEFAULT_SAVE, { achievements: [] });
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || parsed.version !== 1) return Object.assign({}, DEFAULT_SAVE, { achievements: [] });
    return Object.assign({}, DEFAULT_SAVE, parsed, {
      version: 1,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      controlMode: isControlMode(parsed.controlMode) ? parsed.controlMode : CONTROL_DEFAULTS.controlMode,
      joystickSize: isJoystickSize(parsed.joystickSize) ? parsed.joystickSize : CONTROL_DEFAULTS.joystickSize,
    });
  } catch (_) {
    return Object.assign({}, DEFAULT_SAVE, { achievements: [] });
  }
}

function save(data) {
  try {
    adapter.storageSet(GAME.STORAGE_KEY, JSON.stringify(data));
  } catch (_) {}
}

function setMuted(muted) {
  const data = load();
  data.muted = Boolean(muted);
  save(data);
  return data;
}

function setControlMode(mode) {
  const data = load();
  data.controlMode = CONTROL_MODES.includes(mode) ? mode : 'floating';
  save(data);
  return data;
}

function setJoystickSize(size) {
  const data = load();
  data.joystickSize = JOYSTICK_SIZES.includes(size) ? size : 'medium';
  save(data);
  return data;
}

function recordRun(summary, newAchievements) {
  const data = load();
  const isNewBest = summary.seconds > data.bestSeconds;
  data.runs += 1;
  if (isNewBest) {
    data.bestSeconds = summary.seconds;
    data.bestTitle = titleFor(summary);
    data.bestHits = summary.hits;
    data.bestCleared = summary.cleared;
  }
  data.achievements = Array.from(new Set([...data.achievements, ...newAchievements]));
  save(data);
  return { data, isNewBest };
}

module.exports = { load, save, setMuted, setControlMode, setJoystickSize, recordRun };
