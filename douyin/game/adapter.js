/** 抖音小游戏 tt API 统一适配层：屏蔽基础库差异，避免直接散落 tt.* 调用 */
function api() {
  return typeof tt !== 'undefined' ? tt : null;
}

function getWindowInfo() {
  const t = api();
  if (t && typeof t.getWindowInfo === 'function') return t.getWindowInfo();
  if (t && typeof t.getSystemInfoSync === 'function') return t.getSystemInfoSync();
  return { windowWidth: 1152, windowHeight: 648, pixelRatio: 1, screenWidth: 1152, screenHeight: 648 };
}

function onWindowResize(cb) {
  const t = api();
  if (t && typeof t.onWindowResize === 'function') {
    t.onWindowResize(cb);
    return true;
  }
  return false;
}

function createImage(canvas) {
  const t = api();
  if (t && typeof t.createImage === 'function') return t.createImage();
  if (canvas && typeof canvas.createImage === 'function') return canvas.createImage();
  return null;
}

/** 主画布必须在游戏启动时先通过 createCanvas() 创建；此后调用返回离屏画布 */
function createOffscreenCanvas(width, height) {
  const t = api();
  if (!t) return null;
  let c = null;
  if (typeof t.createOffscreenCanvas === 'function') {
    c = t.createOffscreenCanvas({ type: '2d', width, height });
  } else if (typeof t.createCanvas === 'function') {
    c = t.createCanvas();
    c.width = width;
    c.height = height;
  }
  return c;
}

function createInnerAudioContext() {
  const t = api();
  return t && typeof t.createInnerAudioContext === 'function' ? t.createInnerAudioContext() : null;
}

function storageGet(key) {
  const t = api();
  if (!t || typeof t.getStorageSync !== 'function') return '';
  return t.getStorageSync(key);
}

function storageSet(key, value) {
  const t = api();
  if (t && typeof t.setStorageSync === 'function') t.setStorageSync(key, value);
}

module.exports = {
  api, getWindowInfo, onWindowResize, createImage,
  createOffscreenCanvas, createInnerAudioContext, storageGet, storageSet,
};
