/** 小程序工程静态与运行时冒烟校验（无需微信开发者工具） */
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mp = resolve(root, 'miniprogram');
const require = createRequire(import.meta.url);

const json = (p) => JSON.parse(readFileSync(join(mp, p), 'utf8'));
const app = json('app.json');
if (!Array.isArray(app.pages) || app.pages.length === 0) throw new Error('app.json.pages 为空');
if (app.lazyCodeLoading !== 'requiredComponents') throw new Error('app.json 缺少 lazyCodeLoading');
if (!app.window || app.window.navigationStyle !== 'custom') throw new Error('app.json 未启用自定义导航栏');
if (json('pages/index/index.json').navigationStyle !== 'custom') throw new Error('页面未启用自定义导航栏');
for (const page of app.pages) {
  for (const ext of ['js', 'wxml', 'wxss', 'json']) {
    if (!existsSync(join(mp, `${page}.${ext}`))) {
      throw new Error(`缺少页面文件 ${page}.${ext}`);
    }
  }
}

// 模拟微信运行时
const storageMap = new Map();
const drawCalls = [];
const noopCtx = new Proxy({}, {
  get: (_, key) => {
    if (key === 'measureText') return () => ({ width: 120 });
    if (key === 'drawImage') return (...args) => { drawCalls.push(args); };
    return () => {};
  },
  set: () => true,
});
function pngSize(path) {
  const buf = readFileSync(path);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
globalThis.wx = {
  getStorageSync: (k) => storageMap.get(k) || '',
  setStorageSync: (k, v) => storageMap.set(k, v),
  createInnerAudioContext: () => ({ play() {}, stop() {}, destroy() {}, volume: 1, src: '' }),
  createOffscreenCanvas: undefined,
  getWindowInfo: () => ({ windowWidth: 844, windowHeight: 390, pixelRatio: 2 }),
  onWindowResize: () => {},
};

const SIM = require(join(mp, 'game/sim.js'));
const { createRenderer, UI, viewUI, hitControl, controlGeometry, formatTime, SIZE_LABELS } = require(join(mp, 'game/renderer.js'));
const storage = require(join(mp, 'game/storage.js'));
const ads = require(join(mp, 'game/ads.js'));
const leaderboard = require(join(mp, 'game/leaderboard.js'));

// 模拟层 30 秒完整推进
const sim = new SIM.Simulation();
let events = 0;
for (let i = 0; i < 30 * 60; i++) {
  sim.step(SIM.GAME.FIXED_DT, { dx: Math.sin(i / 30), dy: Math.cos(i / 40) });
  events += sim.drainEvents().length;
  if (sim.paused) sim.chooseSkill(sim.pendingChoices[0]);
  if (sim.dead) { sim.reset(); sim.invuln = 10; }
}
if (events < 10) throw new Error('模拟层事件异常');

// 纹理完整性
const keys = Array.from(new Set([
  SIM.TEXTURES.playerIdle, SIM.TEXTURES.playerWalk, SIM.TEXTURES.bossP1, SIM.TEXTURES.bossP2,
  SIM.TEXTURES.bossP3, ...SIM.TEXTURES.tiles, ...SIM.BULLET_TEXTURES,
  ...SIM.SKILL_TEXTURES, ...SIM.PICKUP_TEXTURES, SIM.TEXTURES.fxHit, SIM.TEXTURES.fxShield,
  SIM.TEXTURES.fxClear, SIM.TEXTURES.fxCoffee, SIM.TEXTURES.uiPanel,
  SIM.TEXTURES.uiPanelCream, SIM.TEXTURES.uiCard,
]));
for (const key of keys) {
  if (!existsSync(join(mp, 'assets', `${key}.png`))) throw new Error(`缺少纹理 ${key}.png`);
}
for (const key of Object.keys(SIM.TEXTURES)) {
  if (key === 'tiles') continue;
  const v = SIM.TEXTURES[key];
  if (typeof v === 'string' && !existsSync(join(mp, 'assets', `${v}.png`))) {
    throw new Error(`纹理清单缺图 ${v}.png`);
  }
}

// 四态渲染 + 宽视口 + 命中区域校验
const images = {};
for (const key of keys) images[key] = Object.assign(pngSize(join(mp, 'assets', `${key}.png`)), { _key: key });
const renderer = createRenderer(noopCtx, images);
const base = {
  ratio: 1, stageScale: 0.6, viewW: SIM.GAME.WIDTH, controlMode: 'floating',
  snapshot: sim.snapshot(), save: storage.load(), muted: false,
  summary: sim.summary(), isNewBest: false, newAchievements: [],
  input: { dx: 0, dy: 0 }, dir: 0, moving: false,
  joystick: { active: false, ox: 0, oy: 0, dx: 0, dy: 0 },
  cooldowns: sim.cooldowns, fxList: [], floatTexts: [], clearRings: [],
  fireFlash: 0, fireColor: 0xe85d4a, fireX: 0, fireY: 0, banner: '', bannerRemain: 0,
  adDemo: true, leaderboard: { list: [], source: 'local' },
};
for (const viewW of [SIM.GAME.WIDTH, 1320]) {
  for (const screen of ['menu', 'play', 'upgrade', 'result', 'revive', 'leaderboard', 'pause', 'settings', 'help']) {
    renderer.draw(Object.assign({}, base, { screen, viewW }));
  }
}
if (renderer.hitTest(UI.start.x + 10, UI.start.y + 10, 'menu') !== 'start') throw new Error('开始按钮命中错误');
if (renderer.hitTest(UI.card[1].x + 10, UI.card[1].y + 10, 'upgrade') !== 'card:1') throw new Error('卡片命中错误');
const wide = { viewW: 1320 };
const uWide = viewUI(1320);
if (renderer.hitTest(uWide.start.x + 10, uWide.start.y + 10, 'menu', wide) !== 'start') throw new Error('宽视口开始按钮命中错误');
if (renderer.hitTest(uWide.controlMenu.x + 10, uWide.controlMenu.y + 10, 'menu', wide) !== 'control') throw new Error('菜单操作切换按钮命中错误');
if (renderer.hitTest(uWide.controlPlay.x + 10, uWide.controlPlay.y + 10, 'play', wide) !== 'control') throw new Error('战斗操作切换按钮命中错误');
if (renderer.hitTest(UI.rankMenu.x + 10, UI.rankMenu.y + 10, 'menu') !== 'leaderboard') throw new Error('排行榜入口命中错误');
if (renderer.hitTest(UI.refreshPlay.x + 10, UI.refreshPlay.y + 10, 'play') !== 'refresh') throw new Error('刷新补给按钮命中错误');
if (renderer.hitTest(UI.reviveAd.x + 10, UI.reviveAd.y + 10, 'revive') !== 'revive_ad') throw new Error('复活广告按钮命中错误');
if (renderer.hitTest(UI.reviveGiveUp.x + 10, UI.reviveGiveUp.y + 10, 'revive') !== 'revive_giveup') throw new Error('放弃复活按钮命中错误');
if (renderer.hitTest(UI.rankBack.x + 10, UI.rankBack.y + 10, 'leaderboard') !== 'menu') throw new Error('排行榜返回按钮命中错误');

// 角色精灵表帧坐标：4 方向均须落在图内，player_idle 单列 sx 必须为 0
drawCalls.length = 0;
for (let dir = 0; dir < 4; dir++) {
  for (let f = 0; f < 4; f++) {
    const snapshot = sim.snapshot();
    snapshot.elapsed = f * 0.12; // frameIdx = floor(elapsed*9)%4
    renderer.draw(Object.assign({}, base, { screen: 'play', dir, moving: true, snapshot }));
  }
}
const sheetCalls = drawCalls.filter((a) => a[0] && a[0]._key === 'player_walk');
if (sheetCalls.length < 4) throw new Error('角色精灵表未绘制');
for (const a of sheetCalls) {
  const img = a[0];
  if (a[1] < 0 || a[2] < 0 || a[1] + a[3] > img.width || a[2] + a[4] > img.height) {
    throw new Error(`角色帧越界: ${img._key} sx=${a[1]} sy=${a[2]}`);
  }
}
const frameSet = new Set(sheetCalls.map((a) => `${a[1]},${a[2]}`));
if (frameSet.size !== 16) throw new Error(`角色四方向四帧未覆盖: ${sheetCalls.length} calls, ${[...frameSet].join(' ')}`);
drawCalls.length = 0;
for (let dir = 0; dir < 4; dir++) renderer.draw(Object.assign({}, base, { screen: 'play', dir, moving: false }));
const idleCalls = drawCalls.filter((a) => a[0] && a[0]._key === 'player_idle');
if (idleCalls.length !== 4 || idleCalls.some((a) => a[1] !== 0)) throw new Error('player_idle 单列帧坐标错误');

// 三种操作控件命中 + 按短边自适应与三档大小
const fixedState = Object.assign({}, base, {
  screen: 'play', stageScale: 390 / 648, shortSide: 390, controlMode: 'fixed', joystickSize: 'medium',
});
const fg = controlGeometry(fixedState);
if (hitControl(fg.fixed.cx, fg.fixed.cy, fixedState) !== 'stick') throw new Error('固定摇杆中心未命中');
if (hitControl(500, 300, fixedState) !== null) throw new Error('固定摇杆范围过大');
if (fg.radiusCss < 44 || fg.radiusCss > 68) throw new Error(`390px 手机中档摇杆半径应合理自适应，实际 ${fg.radiusCss}`);
if (fg.knobCss < 15 || fg.travelCss <= fg.deadCss) throw new Error('摇杆头/行程尺寸异常');
const smallG = controlGeometry(Object.assign({}, fixedState, { joystickSize: 'small' }));
const largeG = controlGeometry(Object.assign({}, fixedState, { joystickSize: 'large' }));
if (!(smallG.radiusCss < fg.radiusCss && fg.radiusCss < largeG.radiusCss)) throw new Error('摇杆大小三档未生效');
const tabletG = controlGeometry(Object.assign({}, fixedState, { shortSide: 768 }));
if (!(tabletG.radiusCss > fg.radiusCss && tabletG.radiusCss <= 68)) throw new Error('大屏短边自适应或上限异常');
const dpadState = Object.assign({}, base, { screen: 'play', stageScale: 0.6, controlMode: 'dpad' });
const dg = controlGeometry(dpadState);
if (dg.btnCss < 44) throw new Error('四按键物理尺寸偏小');
for (const b of dg.dpad) {
  if (hitControl(b.x + b.w / 2, b.y + b.h / 2, dpadState) !== b.dir) throw new Error(`四按键 ${b.dir} 命中错误`);
  if (b.x < 0 || b.y < 0 || b.x + b.w > SIM.GAME.WIDTH || b.y + b.h > SIM.GAME.HEIGHT) {
    throw new Error(`四按键 ${b.dir} 越界`);
  }
}
if (hitControl(600, 300, Object.assign({}, base, { controlMode: 'floating' })) !== 'floating') throw new Error('活动摇杆命中错误');

// 暂停 / 设置 / 帮助界面与按钮命中
if (renderer.hitTest(UI.pausePlay.x + 10, UI.pausePlay.y + 10, 'play') !== 'pause') throw new Error('战斗暂停按钮命中错误');
if (renderer.hitTest(UI.pauseResume.x + 10, UI.pauseResume.y + 10, 'pause') !== 'resume') throw new Error('继续游戏按钮命中错误');
if (renderer.hitTest(UI.pauseSettings.x + 10, UI.pauseSettings.y + 10, 'pause') !== 'settings') throw new Error('暂停设置按钮命中错误');
if (renderer.hitTest(UI.setMode[2].x + 10, UI.setMode[2].y + 10, 'settings') !== 'mode:dpad') throw new Error('设置操作模式按钮命中错误');
if (renderer.hitTest(UI.setSize[0].x + 10, UI.setSize[0].y + 10, 'settings') !== 'size:small') throw new Error('设置摇杆大小按钮命中错误');
if (renderer.hitTest(UI.helpBack.x + 10, UI.helpBack.y + 10, 'help') !== 'help_back') throw new Error('帮助返回按钮命中错误');
if (Object.keys(SIZE_LABELS).length !== 3) throw new Error('摇杆大小档位标签缺失');
storage.setJoystickSize('large');
if (storage.load().joystickSize !== 'large') throw new Error('摇杆大小存档失败');
storage.setJoystickSize('medium');

// 反应气泡台词：补给吐槽 / 受击补刀与来源 id 严格对应，且小程序渲染层确实绘出气泡图标
for (const p of SIM.PICKUPS) {
  if (!SIM.PICKUP_QUOTES[p.id] || SIM.PICKUP_QUOTES[p.id].length < 3) {
    throw new Error(`补给 ${p.id} 缺少吐槽台词`);
  }
}
for (const a of SIM.ATTACKS) {
  if (!SIM.HIT_QUOTES[a.id] || SIM.HIT_QUOTES[a.id].length < 3) {
    throw new Error(`招式 ${a.id} 缺少补刀台词`);
  }
}
const reactSim = new SIM.Simulation(77);
reactSim.pickups.push({
  id: 99001, kind: 'haste', x: reactSim.player.x + 5, y: reactSim.player.y,
  remain: SIM.GAME.PICKUP.LIFETIME, lifetime: SIM.GAME.PICKUP.LIFETIME,
});
reactSim.step(SIM.GAME.FIXED_DT, { dx: 0, dy: 0 });
const pickupReaction = reactSim.snapshot().activeReaction;
if (!pickupReaction || pickupReaction.speaker !== 'student' || pickupReaction.source !== 'haste') {
  throw new Error('吃补给未生成对应学生吐槽');
}
if (!SIM.PICKUP_QUOTES.haste.includes(pickupReaction.text)) throw new Error('补给吐槽与道具不对应');
drawCalls.length = 0;
renderer.draw(Object.assign({}, base, {
  screen: 'play', snapshot: Object.assign(reactSim.snapshot(), { activeReaction: pickupReaction }),
}));
if (!drawCalls.some((a) => a[0] && a[0]._key === pickupReaction.icon)) throw new Error('小程序未绘制补给气泡图标');

reactSim.invuln = 0;
reactSim.barrierTimer = 0;
reactSim.cooldowns.set('loss_shield', 99);
reactSim.projectiles.push({
  id: 99002, x: reactSim.player.x, y: reactSim.player.y, baseVx: 0, baseVy: 0,
  radius: 8, ttl: 6, attackId: 'deadline', icon: SIM.ATTACK_BY_ID.deadline.icon,
  shortWord: SIM.ATTACK_BY_ID.deadline.shortWord, angle: 0,
});
reactSim.step(SIM.GAME.FIXED_DT, { dx: 0, dy: 0 });
const hitReaction = reactSim.snapshot().activeReaction;
if (!hitReaction || hitReaction.speaker !== 'boss' || hitReaction.source !== 'deadline') {
  throw new Error('受击未生成对应导师补刀');
}
if (!SIM.HIT_QUOTES.deadline.includes(hitReaction.text)) throw new Error('补刀台词与招式不对应');

if (formatTime(95) !== '01:35') throw new Error('formatTime 错误');

// 存档读写
const rec = storage.recordRun(sim.summary(), ['survive_60']);
if (!rec.data.achievements.includes('survive_60')) throw new Error('存档写入失败');
storage.setControlMode('dpad');
if (storage.load().controlMode !== 'dpad') throw new Error('操作模式存档失败');

// 激励视频广告：未配置广告位时明确降级为免费体验，配置后可走真实 isEnded 回调
const demoAd = await ads.requestReward('revive');
if (!demoAd.ok || !demoAd.demo) throw new Error('未开通流量主时广告降级失败');
let closedWith = null;
const fakeWx = Object.assign({}, globalThis.wx, {
  createRewardedVideoAd: () => ({
    onClose(fn) { closedWith = fn; }, offClose() {}, onError() {}, offError() {},
    load() { return Promise.resolve(); },
    show() { return Promise.resolve().then(() => closedWith && closedWith({ isEnded: true })); },
  }),
});
ads.setAdUnitIds({ revive: 'adunit-revive-test' });
if (!ads.isRealAdConfigured('revive', fakeWx)) throw new Error('广告位配置未生效');
const realAd = await ads.requestReward('revive', fakeWx);
if (!realAd.ok || realAd.demo) throw new Error('真实激励视频回调未生效');
ads.setAdUnitIds({ revive: '', refresh: '' });

// 本机排行榜排序与写入
const low = leaderboard.submit({ seconds: 100, hits: 3, cleared: 20 }, '实验室钉子户');
const high = leaderboard.submit({ seconds: 200, hits: 1, cleared: 40 }, '摸鱼大师');
if (low.rank !== 1 || high.rank !== 1 || high.list.length !== 2 ||
    high.list[0].seconds !== 200 || high.list[1].seconds !== 100 || high.source !== 'local') {
  throw new Error('排行榜写入或排序错误');
}

console.log(`miniprogram validation ok: ${keys.length} textures, ${events} sim events, 9 render states, 3 control modes, 3 joystick sizes, pause/settings, pickup/hit quotes, ads/leaderboard`);
