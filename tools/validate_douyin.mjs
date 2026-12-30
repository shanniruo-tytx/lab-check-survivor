/** 抖音小游戏交付校验：配置、资源、语法、平台隔离、合规文案、广告降级与冷启动冒烟 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dy = resolve(root, 'douyin');
let checks = 0;

function assert(cond, msg) {
  checks += 1;
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`  ok  ${msg}`);
}
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
function rel(p) { return p.slice(root.length + 1).replace(/\\/g, '/'); }

console.log('[douyin] 1. 工程结构与横屏配置');
for (const f of ['game.js', 'game.json', 'project.config.json', 'game/sim.js', 'game/renderer.js',
  'game/adapter.js', 'game/audio.js', 'game/storage.js', 'game/ads.js', 'game/leaderboard.js', 'game/compliance.js']) {
  assert(existsSync(join(dy, f)), `存在 ${f}`);
}
const cfg = JSON.parse(readFileSync(join(dy, 'game.json'), 'utf8'));
assert(cfg.deviceOrientation === 'landscape', 'game.json 为横屏 landscape');
const proj = JSON.parse(readFileSync(join(dy, 'project.config.json'), 'utf8'));
assert(proj.setting && proj.setting.es6 === true, 'project.config.json 开启 es6');

console.log('[douyin] 2. 原创素材与纹理引用');
const assets = walk(join(dy, 'assets'));
const png = assets.filter((f) => f.endsWith('.png'));
const wav = assets.filter((f) => f.endsWith('.wav'));
assert(png.length === 63, `63 张原创 PNG（实际 ${png.length}）`);
assert(wav.length === 9, `9 个原创 WAV（实际 ${wav.length}）`);
const simSrc = readFileSync(join(dy, 'game/sim.js'), 'utf8');
assert(simSrc.includes('SHEET_FRAMES') && simSrc.includes('16'), 'sim.js 包含 16 帧角色配置');
const rendererSrc = readFileSync(join(dy, 'game/renderer.js'), 'utf8');
const missingTextures = png
  .map((f) => f.slice(join(dy, 'assets').length + 1, -4))
  .filter((key) => !simSrc.includes(key) && !rendererSrc.includes(key));
assert(missingTextures.length === 0, `全部 63 个纹理均被逻辑或渲染器引用（缺失：${missingTextures.join(',') || '无'}）`);

console.log('[douyin] 3. JS 语法与平台隔离');
const jsFiles = ['game.js', ...walk(join(dy, 'game')).filter((f) => f.endsWith('.js'))];
const absJs = jsFiles.map((f) => (isAbsolute(f) ? f : join(dy, f)));
for (const f of absJs) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  assert(r.status === 0, `语法通过 ${rel(f)} ${r.stderr ? r.stderr.trim() : ''}`);
}
for (const f of absJs) {
  const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert(!/\bwx\./.test(text) && !/\bwindow\./.test(text) && !/\bdocument\./.test(text),
    `无微信/DOM 依赖 ${rel(f)}`);
}

console.log('[douyin] 4. 合规文案与广告降级');
const compliance = require(join(dy, 'game/compliance.js'));
assert(compliance.HEALTH_TITLE === '《健康游戏忠告》', '健康游戏忠告标题逐字一致');
assert(compliance.HEALTH_BODY === '抵制不良游戏,拒绝盗版游戏｡注意自我保护,谨防受骗上当｡适度游戏益脑,沉迷游戏伤身｡合理安排时间,享受健康生活',
  '健康游戏忠告正文与标点逐字对齐抖音官方示例');
assert(compliance.AGE_RATING === '适龄提示：12+', '包含适龄提示');
const ads = require(join(dy, 'game/ads.js'));
assert(!ads.isRealAdConfigured('revive') && !ads.isRealAdConfigured('refresh'), '未配置广告位时识别为试玩态');
const reward = await ads.requestReward('revive');
assert(reward.ok === true && reward.demo === true, '未开通流量主时免费体验降级（demo=true）');

console.log('[douyin] 5. 模拟 tt 环境冷启动冒烟');
const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 12 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
let canvasCount = 0;
function createCanvas() {
  canvasCount += 1;
  const c = { width: 1152, height: 648, getContext: () => ctx };
  return c;
}
function createImage() {
  const img = {};
  Object.defineProperty(img, 'src', {
    set(v) { img._src = v; if (typeof img.onload === 'function') queueMicrotask(() => img.onload()); },
    get() { return img._src; },
  });
  return img;
}
const store = {};
const tt = {
  createCanvas, createImage, getWindowInfo: () => ({ windowWidth: 1152, windowHeight: 648, pixelRatio: 1 }),
  createInnerAudioContext: () => ({ play() {}, stop() {}, destroy() {} }),
  getStorageSync: (k) => store[k] || '', setStorageSync: (k, v) => { store[k] = v; },
  onWindowResize() {}, onShow() {}, onHide() {}, onTouchStart() {}, onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {},
};
globalThis.tt = tt;
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};

const game = require(join(dy, 'game.js'));
await new Promise((r) => setTimeout(r, 60));
assert(game.ready === true, '63 张纹理加载完成并进入 ready');
assert(game.complianceScreen === 'consent', '首次启动显示合规确认层');
const L = compliance.layout(game.viewW);
game.onTouchStart({ changedTouches: [{ identifier: 1, clientX: L.agree.x + 10, clientY: L.agree.y + 10 }] });
assert(game.complianceScreen === null, '点击「同意并继续」进入菜单');
const { UI } = require(join(dy, 'game/renderer.js'));
const startBtn = UI.start;
game.onTouchStart({ changedTouches: [{ identifier: 2, clientX: startBtn.x + 10, clientY: startBtn.y + 10 }] });
assert(game.screen === 'play', '点击「开始游戏」进入战斗');
game.onTouchStart({ changedTouches: [{ identifier: 3, clientX: 160, clientY: 480 }] });
game.onTouchMove({ changedTouches: [{ identifier: 3, clientX: 210, clientY: 460 }] });
const x0 = game.sim.player.x;
for (let i = 0; i < 60; i++) {
  game.lastTime -= 50;
  game.frame();
}
assert(game.sim.elapsed > 0, `主循环与固定步长模拟正常推进（elapsed=${game.sim.elapsed.toFixed(2)}s）`);
assert(Math.abs(game.sim.player.x - x0) > 1, '摇杆输入驱动角色移动');
const joyG = game.renderer.controlGeometry(game.renderState());
assert(joyG.radiusCss >= 44 && joyG.radiusCss <= 68, `390px 手机中档摇杆半径合理自适应（实际 ${joyG.radiusCss.toFixed(1)}px）`);
const smallG = game.renderer.controlGeometry(Object.assign({}, game.renderState(), { joystickSize: 'small' }));
const largeG = game.renderer.controlGeometry(Object.assign({}, game.renderState(), { joystickSize: 'large' }));
assert(smallG.radiusCss < joyG.radiusCss && joyG.radiusCss < largeG.radiusCss, '摇杆大小三档生效');
const phoneG = game.renderer.controlGeometry({ stageScale: 390 / 648, shortSide: 390, controlMode: 'fixed' });
assert(Math.abs(phoneG.fixed.r * (390 / 648) - phoneG.radiusCss) < 0.01, '固定摇杆逻辑坐标与 CSS 尺寸换算一致');
// 暂停 → 设置 → 调大摇杆 → 继续
const u = game.renderer.viewUI ? game.renderer.viewUI(game.viewW) : null;
const pauseBox = u && u.pausePlay;
if (pauseBox) {
  game.onTouchStart({ changedTouches: [{ identifier: 9, clientX: pauseBox.x + 10, clientY: pauseBox.y + 10 }] });
  assert(game.screen === 'pause', '战斗右上角暂停按钮生效');
  game.onTouchStart({ changedTouches: [{ identifier: 10, clientX: u.pauseSettings.x + 10, clientY: u.pauseSettings.y + 10 }] });
  assert(game.screen === 'settings', '暂停菜单可进入操作设置');
  game.applySetting('size:large');
  assert(game.joystickSize === 'large', '设置面板调整摇杆大小并持久化');
  game.applySetting('size:medium');
  game.onTouchStart({ changedTouches: [{ identifier: 11, clientX: u.setBack.x + 10, clientY: u.setBack.y + 10 }] });
  assert(game.screen === 'pause', '设置返回暂停菜单');
  game.onTouchStart({ changedTouches: [{ identifier: 12, clientX: u.pauseResume.x + 10, clientY: u.pauseResume.y + 10 }] });
  assert(game.screen === 'play', '继续游戏恢复战斗');
}
game.onHide();
assert(game.screen === 'pause' && game.autoPaused, '切后台自动暂停');
game.stopLoop();
console.log(`\n[douyin] PASS：${checks} 项检查全部通过`);
