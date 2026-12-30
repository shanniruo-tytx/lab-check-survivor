/** 查岗幸存者 · 原生微信小程序主页面：复用 Simulation 纯逻辑，Canvas 2D 全屏渲染 */
const SIM = require('../../game/sim');
const { createRenderer, hitControl, controlGeometry, CONTROL_LABELS } = require('../../game/renderer');
const { createAudio } = require('../../game/audio');
const storage = require('../../game/storage');
const ads = require('../../game/ads');
const leaderboard = require('../../game/leaderboard');

const { GAME, TEXTURES, PICKUP_BY_ID, achievementsFor, titleFor } = SIM;

const ALL_TEXTURES = Array.from(new Set([
  TEXTURES.playerIdle, TEXTURES.playerWalk, TEXTURES.bossP1, TEXTURES.bossP2, TEXTURES.bossP3,
  ...TEXTURES.tiles, ...SIM.BULLET_TEXTURES, ...SIM.SKILL_TEXTURES, ...SIM.PICKUP_TEXTURES,
  TEXTURES.fxHit, TEXTURES.fxShield, TEXTURES.fxClear, TEXTURES.fxCoffee,
  TEXTURES.uiPanel, TEXTURES.uiPanelCream, TEXTURES.uiCard,
]));

const MODES = ['floating', 'fixed', 'dpad'];
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

Page({
  data: {
    stageW: 0,
    stageH: 0,
    portrait: false,
    ready: false,
  },

  onLoad() {
    this.sim = new SIM.Simulation();
    this.sim.allowRevive = true;
    this.adPending = false;
    this.adDemo = !ads.isRealAdConfigured('revive');
    this.leaderboard = leaderboard.loadList();
    this.audio = createAudio();
    this.save = storage.load();
    this.audio.setMuted(this.save.muted);
    this.controlMode = MODES.includes(this.save.controlMode) ? this.save.controlMode : 'floating';
    this.joystickSize = ['small', 'medium', 'large'].includes(this.save.joystickSize) ? this.save.joystickSize : 'medium';
    this.settingsBack = 'menu';
    this.autoPaused = false;
    this.viewW = GAME.WIDTH;
    this.screen = 'menu';
    this.images = {};
    this.renderer = null;
    this.canvas = null;
    this.ctx = null;
    this.ratio = 1;
    this.stageScale = 1;
    this.canvasLeft = 0;
    this.canvasTop = 0;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.running = false;
    this.joystick = { active: false, id: null, mode: 'floating', ox: 0, oy: 0, dx: 0, dy: 0 };
    this.dpadPtrs = new Map();
    this.fxList = [];
    this.clearRings = [];
    this.floatTexts = [];
    this.fireFlash = 0;
    this.fireColor = 0xe85d4a;
    this.fireX = 0;
    this.fireY = 0;
    this.banner = '';
    this.bannerRemain = 0;
    this.summary = null;
    this.isNewBest = false;
    this.newAchievements = [];
    this.dir = 0;
    this.moving = false;
  },

  onReady() {
    this.setupCanvas();
  },

  onShow() {
    if (this.canvas && !this.running) this.startLoop();
  },

  onHide() {
    if (this.screen === 'play') {
      this.screen = 'pause';
      this.autoPaused = true;
      this.accumulator = 0;
    }
    this.stopLoop();
    this.resetJoystick();
  },

  onUnload() {
    this.stopLoop();
    if (this.audio) this.audio.destroy();
  },

  /** 按窗口实际宽高比扩展逻辑视口宽度：严格铺满屏幕，无导航栏与黑边 */
  applyViewport(win, pixelRatio) {
    const scale = win.windowHeight / GAME.HEIGHT;
    const viewW = Math.max(GAME.WIDTH, Math.ceil(win.windowWidth / scale));
    this.stageScale = scale;
    this.shortSide = Math.min(win.windowWidth, win.windowHeight);
    this.viewW = viewW;
    this.canvasLeft = 0;
    this.canvasTop = 0;
    this.ratio = clamp((pixelRatio || win.pixelRatio || 1) * scale, 1, 2);
    // 模拟层世界同步扩展，玩家与导师可使用完整画面宽度
    SIM.GAME.WIDTH = viewW;
    SIM.GAME.BOUNDS.right = viewW - 36;
    SIM.GAME.BOSS.BOUNDS.right = Math.max(1012, viewW - 140);
    if (this.canvas) {
      this.canvas.width = Math.round(viewW * this.ratio);
      this.canvas.height = Math.round(GAME.HEIGHT * this.ratio);
      if (this.ctx) this.ctx.imageSmoothingEnabled = false;
    }
    this.setData({
      stageW: Math.round(viewW * scale),
      stageH: Math.round(GAME.HEIGHT * scale),
      portrait: win.windowWidth < win.windowHeight,
    });
  },

  setupCanvas() {
    const win = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.applyViewport(win, win.pixelRatio);

    wx.createSelectorQuery().in(this).select('#gameCanvas').fields({ node: true, size: true, rect: true }).exec((res) => {
      const item = res && res[0];
      if (!item || !item.node) return;
      this.canvas = item.node;
      this.ctx = item.node.getContext('2d');
      this.canvas.width = Math.round(this.viewW * this.ratio);
      this.canvas.height = Math.round(GAME.HEIGHT * this.ratio);
      this.renderer = createRenderer(this.ctx, this.images);
      this.loadImages(() => {
        this.setData({ ready: true });
        this.startLoop();
      });
    });

    if (typeof wx.onWindowResize === 'function') {
      wx.onWindowResize((info) => this.applyViewport(info, info.pixelRatio || win.pixelRatio));
    }
  },

  loadImages(done) {
    let left = ALL_TEXTURES.length;
    if (!left) { done(); return; }
    for (const key of ALL_TEXTURES) {
      const img = this.canvas.createImage();
      img.onload = () => { left -= 1; if (left === 0) done(); };
      img.onerror = () => { left -= 1; if (left === 0) done(); };
      img.src = `/assets/${key}.png`;
      this.images[key] = img;
    }
  },

  startLoop() {
    if (this.running || !this.canvas) return;
    this.running = true;
    this.lastTime = Date.now();
    const tick = () => {
      if (!this.running) return;
      this.frame();
      const raf = this.canvas.requestAnimationFrame;
      if (typeof raf === 'function') {
        this.rafId = raf.call(this.canvas, tick);
      } else {
        this.rafId = setTimeout(tick, 16);
      }
    };
    tick();
  },

  stopLoop() {
    this.running = false;
    if (this.rafId !== null) {
      const cancel = this.canvas && this.canvas.cancelAnimationFrame;
      if (typeof cancel === 'function' && typeof this.rafId === 'number') cancel.call(this.canvas, this.rafId);
      else clearTimeout(this.rafId);
      this.rafId = null;
    }
  },

  renderState() {
    return {
      ratio: this.ratio,
      stageScale: this.stageScale,
      shortSide: this.shortSide,
      viewW: this.viewW,
      controlMode: this.controlMode,
      joystickSize: this.joystickSize,
      autoPaused: this.autoPaused,
      dpadDirs: Array.from(this.dpadPtrs.values()),
      screen: this.screen,
      snapshot: this.sim.snapshot(),
      save: this.save,
      muted: this.save.muted,
      summary: this.summary,
      isNewBest: this.isNewBest,
      newAchievements: this.newAchievements,
      joystick: this.joystick,
      dir: this.dir,
      moving: this.moving,
      cooldowns: this.sim.cooldowns,
      fxList: this.fxList,
      clearRings: this.clearRings,
      floatTexts: this.floatTexts,
      fireFlash: this.fireFlash,
      fireColor: this.fireColor,
      fireX: this.fireX,
      fireY: this.fireY,
      banner: this.banner,
      bannerRemain: this.bannerRemain,
      adDemo: this.adDemo,
      leaderboard: { list: this.leaderboard, source: 'local' },
    };
  },

  readInput() {
    if (this.controlMode === 'dpad') {
      let dx = 0;
      let dy = 0;
      for (const dir of this.dpadPtrs.values()) {
        if (dir === 'left') dx -= 1;
        if (dir === 'right') dx += 1;
        if (dir === 'up') dy -= 1;
        if (dir === 'down') dy += 1;
      }
      const len = Math.hypot(dx, dy);
      return len > 1 ? { dx: dx / len, dy: dy / len } : { dx, dy };
    }
    return {
      dx: this.joystick.active ? this.joystick.dx : 0,
      dy: this.joystick.active ? this.joystick.dy : 0,
    };
  },

  frame() {
    const now = Date.now();
    const dt = Math.min((now - this.lastTime) / 1000, GAME.MAX_FRAME_DELTA);
    this.lastTime = now;

    if (this.screen === 'play' && !this.adPending) {
      this.accumulator += dt;
      const input = this.readInput();
      this.moving = input.dx !== 0 || input.dy !== 0;
      if (this.moving) {
        if (Math.abs(input.dx) > Math.abs(input.dy)) this.dir = input.dx > 0 ? 2 : 1;
        else this.dir = input.dy < 0 ? 3 : 0;
      }
      while (this.accumulator >= GAME.FIXED_DT) {
        this.accumulator -= GAME.FIXED_DT;
        this.sim.step(GAME.FIXED_DT, input);
      }
      this.handleEvents(this.sim.drainEvents());
    } else {
      this.accumulator = 0;
    }

    this.fireFlash = Math.max(0, this.fireFlash - dt);
    this.bannerRemain = Math.max(0, this.bannerRemain - dt);
    this.fxList = this.fxList.filter((f) => { f.remain -= dt; return f.remain > 0; });
    this.clearRings = this.clearRings.filter((r) => { r.remain -= dt; return r.remain > 0; });
    this.floatTexts = this.floatTexts.filter((t) => { t.remain -= dt; t.y -= 26 * dt; return t.remain > 0; });

    if (this.renderer) this.renderer.draw(this.renderState());
  },

  handleEvents(events) {
    for (const ev of events) {
      switch (ev.type) {
        case 'telegraph':
          this.audio.play(ev.attack.sound);
          break;
        case 'fire':
          this.audio.play('fire');
          this.fireFlash = 0.28;
          this.fireColor = ev.attack.color;
          this.fireX = ev.x;
          this.fireY = ev.y;
          break;
        case 'pickup': {
          this.fxList.push({ key: 'fx_coffee', x: ev.x, y: ev.y, remain: 0.32 });
          this.audio.play(ev.kind === 'spirit' ? 'upgrade' : ev.kind === 'calm' ? 'clear' : 'shield');
          const words = {
            spirit: `+${ev.value} 精神`, calm: `清除 ${ev.value} 发 · 护身`, barrier: `免打扰 ${ev.value}s`,
            haste: `加速 ${ev.value}s`, slow: `缓弹 ${ev.value}s`,
          };
          this.floatTexts.push({ text: words[ev.kind], x: ev.x, y: ev.y - 18, color: PICKUP_BY_ID[ev.kind].colorHex, remain: 0.85 });
          break;
        }
        case 'barrier':
          this.fxList.push({ key: 'fx_shield', x: ev.x, y: ev.y, remain: 0.32 });
          this.audio.play('shield');
          break;
        case 'burn':
          this.fxList.push({ key: 'fx_hit', x: ev.x, y: ev.y, remain: 0.28 });
          break;
        case 'hit':
          this.fxList.push({ key: 'fx_hit', x: ev.x, y: ev.y, remain: 0.32 });
          this.audio.play('hit');
          break;
        case 'shield_block':
          this.fxList.push({ key: 'fx_shield', x: ev.x, y: ev.y, remain: 0.32 });
          this.audio.play('shield');
          break;
        case 'clear':
          this.fxList.push({ key: 'fx_clear', x: ev.x, y: ev.y, remain: 0.36 });
          this.clearRings.push({ x: ev.x, y: ev.y, radius: ev.radius, remain: 0.36 });
          this.audio.play('clear');
          break;
        case 'coffee':
          this.fxList.push({ key: 'fx_coffee', x: ev.x, y: ev.y, remain: 0.36 });
          break;
        case 'upgrade_offer':
          this.audio.play('upgrade');
          this.resetJoystick();
          this.screen = 'upgrade';
          break;
        case 'upgrade_picked':
          this.audio.play('upgrade');
          break;
        case 'phase':
          this.banner = ev.name;
          this.bannerRemain = 2.0;
          break;
        case 'revive_offer':
          this.audio.play('gameover');
          this.resetJoystick();
          this.adDemo = !ads.isRealAdConfigured('revive');
          this.screen = 'revive';
          break;
        case 'supply_refresh':
          this.banner = `补给已刷新 · 新增 ${ev.count} 个`;
          this.bannerRemain = 1.4;
          break;
        case 'death':
          this.audio.play('gameover');
          this.finishRun();
          break;
        default:
          break;
      }
    }
  },

  finishRun() {
    this.resetJoystick();
    this.summary = this.sim.summary();
    this.newAchievements = achievementsFor(this.summary);
    const rec = storage.recordRun(this.summary, this.newAchievements);
    this.save = rec.data;
    this.isNewBest = rec.isNewBest;
    this.leaderboard = leaderboard.submit(this.summary, titleFor(this.summary)).list;
    this.screen = 'result';
  },

  startRun() {
    this.sim.reset();
    this.sim.allowRevive = true;
    this.adPending = false;
    this.autoPaused = false;
    this.screen = 'play';
    this.accumulator = 0;
    this.fxList = [];
    this.clearRings = [];
    this.floatTexts = [];
    this.fireFlash = 0;
    this.banner = '';
    this.bannerRemain = 0;
    this.summary = null;
    this.resetJoystick();
  },

  toMenu() {
    this.screen = 'menu';
    this.autoPaused = false;
    this.resetJoystick();
  },

  pauseGame(auto) {
    if (this.screen !== 'play') return;
    this.screen = 'pause';
    this.autoPaused = Boolean(auto);
    this.accumulator = 0;
    this.resetJoystick();
  },

  resumeGame() {
    if (this.screen !== 'pause') return;
    this.screen = 'play';
    this.autoPaused = false;
    this.accumulator = 0;
    this.lastTime = Date.now();
  },

  openSettings(back) {
    this.settingsBack = back || 'menu';
    this.screen = 'settings';
    this.resetJoystick();
  },

  applySetting(action) {
    if (action.indexOf('mode:') === 0) {
      this.save = storage.setControlMode(action.slice(5));
      this.controlMode = this.save.controlMode;
    } else if (action.indexOf('size:') === 0) {
      this.save = storage.setJoystickSize(action.slice(5));
      this.joystickSize = this.save.joystickSize;
    } else if (action === 'mute') {
      this.save = storage.setMuted(!this.save.muted);
      this.audio.setMuted(this.save.muted);
    }
    this.resetJoystick();
  },

  toggleMute() {
    this.applySetting('mute');
  },

  toggleControlMode() {
    this.openSettings('menu');
  },

  requestRevive() {
    if (this.screen !== 'revive' || this.adPending) return;
    this.adPending = true;
    ads.requestReward('revive').then((res) => {
      this.adPending = false;
      if (res.ok && this.sim.revive()) {
        this.adDemo = res.demo;
        this.screen = 'play';
        this.audio.play('upgrade');
        this.banner = '抢救成功 · 继续搬砖';
        this.bannerRemain = 1.6;
        this.handleEvents(this.sim.drainEvents());
      }
    });
  },

  requestRefresh() {
    if (this.screen !== 'play' || this.adPending) return;
    this.adPending = true;
    ads.requestReward('refresh').then((res) => {
      this.adPending = false;
      if (res.ok && this.sim.refreshSupplies()) {
        this.audio.play('clear');
        this.handleEvents(this.sim.drainEvents());
      }
    });
  },

  toLogical(touch) {
    return {
      x: (touch.clientX - this.canvasLeft) / this.stageScale,
      y: (touch.clientY - this.canvasTop) / this.stageScale,
    };
  },

  resetJoystick() {
    this.joystick.active = false;
    this.joystick.id = null;
    this.joystick.mode = this.controlMode;
    this.joystick.ox = 0;
    this.joystick.oy = 0;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
    this.dpadPtrs.clear();
  },

  updateStick(p, st) {
    const s = st.s || this.stageScale || 1;
    const ox = st.mode === 'fixed' ? p.x - st.fixed.cx : p.x - this.joystick.ox;
    const oy = st.mode === 'fixed' ? p.y - st.fixed.cy : p.y - this.joystick.oy;
    const len = Math.hypot(ox, oy);
    // 摇杆按屏幕短边自适应，换算回逻辑坐标做触控判定
    const dead = st.deadCss / s;
    const max = st.travelCss / s;
    if (len <= dead) {
      this.joystick.dx = 0;
      this.joystick.dy = 0;
    } else {
      const mag = Math.min(1, (len - dead) / (max - dead));
      this.joystick.dx = (ox / len) * mag;
      this.joystick.dy = (oy / len) * mag;
    }
  },

  onTouchStart(e) {
    if (!this.renderer || !this.data.ready) return;
    const state = this.renderState();
    for (const t of e.changedTouches) {
      const p = this.toLogical(t);
      const action = this.renderer.hitTest(p.x, p.y, this.screen, state);
      if (action) {
        if (action === 'start' || action === 'retry') this.startRun();
        else if (action === 'mute' || action.indexOf('mode:') === 0 || action.indexOf('size:') === 0) this.applySetting(action);
        else if (action === 'control') this.toggleControlMode();
        else if (action === 'pause') this.pauseGame(false);
        else if (action === 'resume') this.resumeGame();
        else if (action === 'settings') this.openSettings('pause');
        else if (action === 'settings_back') this.screen = this.settingsBack;
        else if (action === 'help') this.screen = 'help';
        else if (action === 'help_back') this.screen = this.settingsBack === 'pause' ? 'pause' : 'menu';
        else if (action === 'menu') this.toMenu();
        else if (action === 'leaderboard') {
          this.leaderboard = leaderboard.loadList();
          this.screen = 'leaderboard';
        } else if (action === 'refresh') this.requestRefresh();
        else if (action === 'revive_ad') this.requestRevive();
        else if (action === 'revive_giveup') {
          this.sim.declineRevive();
          this.handleEvents(this.sim.drainEvents());
        } else if (action.indexOf('card:') === 0) {
          const idx = Number(action.slice(5));
          const id = this.sim.pendingChoices[idx];
          if (id && this.sim.chooseSkill(id)) {
            this.screen = 'play';
            this.audio.play('upgrade');
          }
        }
        continue;
      }
      if (this.screen !== 'play') continue;
      const ctrl = hitControl(p.x, p.y, state);
      if (this.controlMode === 'dpad') {
        if (ctrl && ctrl !== 'floating') this.dpadPtrs.set(t.identifier, ctrl);
      } else if (this.controlMode === 'fixed') {
        if (ctrl === 'stick' && this.joystick.id === null) {
          this.joystick.active = true;
          this.joystick.id = t.identifier;
          this.joystick.mode = 'fixed';
          this.joystick.dx = 0;
          this.joystick.dy = 0;
          this.updateStick(p, controlGeometry(state));
        }
      } else if (this.joystick.id === null) {
        this.joystick.active = true;
        this.joystick.id = t.identifier;
        this.joystick.mode = 'floating';
        this.joystick.ox = p.x;
        this.joystick.oy = p.y;
        this.joystick.dx = 0;
        this.joystick.dy = 0;
      }
    }
  },

  onTouchMove(e) {
    if (this.screen !== 'play') return;
    const state = this.renderState();
    for (const t of e.changedTouches) {
      const p = this.toLogical(t);
      if (this.controlMode === 'dpad') {
        if (this.dpadPtrs.has(t.identifier)) {
          const dir = hitControl(p.x, p.y, state);
          if (dir && dir !== 'floating') this.dpadPtrs.set(t.identifier, dir);
          else this.dpadPtrs.delete(t.identifier);
        }
      } else if (this.joystick.active && t.identifier === this.joystick.id) {
        this.updateStick(p, controlGeometry(state));
      }
    }
  },

  onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (this.dpadPtrs.has(t.identifier)) this.dpadPtrs.delete(t.identifier);
      if (this.joystick.active && t.identifier === this.joystick.id) {
        this.joystick.active = false;
        this.joystick.id = null;
        this.joystick.dx = 0;
        this.joystick.dy = 0;
      }
    }
  },
});
