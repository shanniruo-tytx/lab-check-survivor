import Phaser from 'phaser';
import { ATTACK_BY_ID, type AttackId } from '../config/attacks';
import {
  controlGeometry, hitDpadButton,
  type ControlGeometry, type ControlMode, type JoystickSize,
} from '../config/controls';
import { PICKUP_BY_ID, type PickupKind } from '../config/pickups';
import { TEXTURES } from '../config/assets';
import { DIFFICULTY } from '../config/difficulty';
import { GAME } from '../config/game';
import { SET_BY_ID, SKILL_BY_ID, SKILL_SETS, SKILLS, setCount, type SkillId } from '../config/skills';
import { Simulation, type SimEvent, type Snapshot, type Telegraph } from '../systems/Simulation';
import { isRealAdConfigured, requestReward } from '../systems/AdProvider';
import { formatTime } from '../systems/ShareCard';
import { SoundSystem } from '../systems/SoundSystem';
import { StorageService, type SaveData } from '../systems/StorageService';
import {
  showHelpOverlay, showPauseOverlay, showSettingsOverlay,
  type OverlayHandle,
} from '../ui/OverlayMenus';
import { createPanel, drawPixelFrame, PALETTE, textStyle } from '../ui/PixelUI';

interface BulletSlot {
  image: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  word: string;
}

type Dir = 'down' | 'left' | 'right' | 'up';

const HUD_HEIGHT = 100;
const SET_ROW_Y = 68;
const SET_CAPSULE_W = 366;
const SET_CAPSULE_H = 28;

export class PlayScene extends Phaser.Scene {
  private sim = new Simulation();
  private sfx!: SoundSystem;
  private accumulator = 0;
  private stepSoundTimer = 0;
  private transitioning = false;

  private playerSprite!: Phaser.GameObjects.Sprite;
  private bossSprite!: Phaser.GameObjects.Sprite;
  private telegraphGfx!: Phaser.GameObjects.Graphics;
  private zoneGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;
  private setGfx!: Phaser.GameObjects.Graphics;
  private setLabels: Phaser.GameObjects.Text[] = [];
  private spiritText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private phaseText!: Phaser.GameObjects.Text;
  private quoteText!: Phaser.GameObjects.Text;
  private quoteIcon!: Phaser.GameObjects.Image;
  private quoteBg!: Phaser.GameObjects.Graphics;
  private reactionText!: Phaser.GameObjects.Text;
  private reactionIcon!: Phaser.GameObjects.Image;
  private reactionBg!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private warnText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private bannerTimer = 0;
  /** 发射瞬间的冲击波与屏幕边缘闪光，明确提示攻击发生 */
  private fireFlash = 0;
  private fireColor = 0xe85d4a;
  private fireX = 0;
  private fireY = 0;
  /** 清弹冲击环：按实际清除半径扩散，直观呈现覆盖范围 */
  private clearRings: Array<{ x: number; y: number; radius: number; remain: number }> = [];
  private floatTexts: Phaser.GameObjects.Text[] = [];

  private bulletSlots: BulletSlot[] = [];
  private pickupSlots: Phaser.GameObjects.Image[] = [];
  private skillIcons = new Map<SkillId, Phaser.GameObjects.Image>();
  private skillCds = new Map<SkillId, Phaser.GameObjects.Text>();
  private skillLevels = new Map<SkillId, Phaser.GameObjects.Text>();
  private upgradeOverlay?: Phaser.GameObjects.Container;
  private reviveOverlay?: Phaser.GameObjects.Container;
  private refreshBtnText!: Phaser.GameObjects.Text;
  private pauseBtn!: Phaser.GameObjects.Text;
  private pauseOverlay?: OverlayHandle;
  private settingsOverlay?: OverlayHandle;
  private helpOverlay?: OverlayHandle;
  private manualPause = false;
  private adPending = false;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  /** 触屏虚拟控件：活动跟随 / 固定摇杆 / 四按键，尺寸按机型短边与用户档位自适应 */
  private settings!: SaveData;
  private controlMode: ControlMode = 'floating';
  private joystickSize: JoystickSize = 'medium';
  private joystickGfx!: Phaser.GameObjects.Graphics;
  private touchPointerId: number | null = null;
  private touchOrigin = { x: 0, y: 0 };
  private touchVec = { dx: 0, dy: 0 };
  private dpadPtrs = new Map<number, string>();

  constructor() {
    super('Play');
  }

  init(data: { seed?: number; muted?: boolean }): void {
    this.accumulator = 0;
    this.stepSoundTimer = 0;
    this.transitioning = false;
    this.bannerTimer = 0;
    this.fireFlash = 0;
    this.clearRings = [];
    this.upgradeOverlay = undefined;
    this.reviveOverlay = undefined;
    this.pauseOverlay?.destroy();
    this.settingsOverlay?.destroy();
    this.helpOverlay?.destroy();
    this.pauseOverlay = undefined;
    this.settingsOverlay = undefined;
    this.helpOverlay = undefined;
    this.manualPause = false;
    this.adPending = false;
    this.settings = new StorageService().load();
    this.controlMode = this.settings.controlMode;
    this.joystickSize = this.settings.joystickSize;
    this.dpadPtrs.clear();
    // Phaser 复用 Scene 实例：必须清空对象池引用，避免持有上一局已销毁的 GameObject
    this.bulletSlots = [];
    this.pickupSlots = [];
    this.skillIcons.clear();
    this.skillCds.clear();
    this.skillLevels.clear();
    this.setLabels = [];
    this.floatTexts = [];
    this.touchPointerId = null;
    this.touchVec = { dx: 0, dy: 0 };
    this.sim.reset(data.seed);
    this.sim.allowRevive = true;
  }

  create(): void {
    const data = this.scene.settings.data as { muted?: boolean } | undefined;
    this.sfx = new SoundSystem(this);
    this.sfx.setMuted(Boolean(data?.muted ?? this.settings.muted));

    this.drawLab();
    this.telegraphGfx = this.add.graphics().setDepth(15);
    this.zoneGfx = this.add.graphics().setDepth(16);

    const hasPlayer = this.textures.exists(TEXTURES.playerIdle);
    this.playerSprite = this.add.sprite(this.sim.player.x, this.sim.player.y,
      hasPlayer ? TEXTURES.playerIdle : TEXTURES.uiPanelCream)
      .setOrigin(0.5, 0.78).setDepth(25);
    if (!hasPlayer) this.playerSprite.setTint(PALETTE.teal).setDisplaySize(20, 28);

    const initialBoss = DIFFICULTY.PHASES[0].bossTexture;
    this.bossSprite = this.add.sprite(this.sim.boss.x, this.sim.boss.y,
      this.textures.exists(initialBoss) ? initialBoss : TEXTURES.uiPanelCream)
      .setOrigin(0.5, 0.78).setDepth(24);
    if (!this.textures.exists(initialBoss)) this.bossSprite.setTint(PALETTE.purple).setDisplaySize(26, 34);

    for (let i = 0; i < GAME.PROJECTILE.MAX; i++) {
      const hasBullet = this.textures.exists(TEXTURES.bulletQuestion);
      const image = this.add.image(0, 0, hasBullet ? TEXTURES.bulletQuestion : TEXTURES.uiPanelCream)
        .setDisplaySize(hasBullet ? 32 : 18, hasBullet ? 32 : 18)
        .setTint(hasBullet ? 0xffffff : PALETTE.danger)
        .setDepth(30).setVisible(false);
      const label = this.add.text(0, 0, '', textStyle(13, '#2B1210', {
        resolution: 3,
      })).setOrigin(0.5).setDepth(31).setVisible(false);
      this.bulletSlots.push({ image, label, word: '' });
    }

    // 补给对象池（含雷达加成最多 5 个）
    for (let i = 0; i < GAME.PICKUP.MAX + 2; i++) {
      const img = this.add.image(0, 0, TEXTURES.pickupCocoa)
        .setDisplaySize(30, 30).setDepth(22).setVisible(false);
      this.pickupSlots.push(img);
    }

    this.createHud();
    this.bindInput();
    this.syncSprites();
    this.drawOverlays();
    this.renderHud();
  }

  update(_time: number, delta: number): void {
    if (this.transitioning) return;
    const frameDt = Math.min(delta / 1000, GAME.MAX_FRAME_DELTA);
    if (this.adPending || this.manualPause) this.accumulator = 0;
    else this.accumulator += frameDt;
    const input = this.readInput();
    while (this.accumulator >= GAME.FIXED_DT) {
      this.accumulator -= GAME.FIXED_DT;
      this.sim.step(GAME.FIXED_DT, input);
    }
    if (input.dx !== 0 || input.dy !== 0) {
      this.stepSoundTimer -= frameDt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = 0.34;
        this.sfx.play('step');
      }
    } else {
      this.stepSoundTimer = 0;
    }

    this.handleEvents(this.sim.drainEvents());
    this.syncSprites();
    this.drawOverlays();
    this.renderHud();
    this.drawControls();
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      kb.removeAllListeners();
      this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
      const onChoice = (idx: number) => {
        const choices = this.sim.pendingChoices;
        if (this.sim.paused && choices[idx]) this.selectSkill(choices[idx]);
      };
      kb.on('keydown-ONE', () => onChoice(0));
      kb.on('keydown-TWO', () => onChoice(1));
      kb.on('keydown-THREE', () => onChoice(2));
      kb.on('keydown-R', () => this.requestRefresh());
      kb.on('keydown-ESC', () => this.togglePause());
      kb.on('keydown-P', () => this.togglePause());
    }

    // 多点触控：主指针控制虚拟摇杆/方向键，其余指针可点击升级卡片与 HUD 按钮
    this.input.addPointer(2);
    this.joystickGfx = this.add.graphics().setDepth(90);
    const onDown = (p: Phaser.Input.Pointer) => {
      if (this.manualPause || this.sim.paused || this.sim.dead || this.sim.reviveOffer
        || this.transitioning || this.adPending) return;
      // 排除 HUD（含暂停）与右下角刷新补给按钮，避免点按钮同时起摇杆
      if (p.y <= HUD_HEIGHT + 8) return;
      if (p.x >= GAME.WIDTH - 180 && p.y >= GAME.HEIGHT - 92) return;
      const g = this.controlGeom();
      if (this.controlMode === 'dpad') {
        const b = hitDpadButton(g, p.x, p.y);
        if (b) this.dpadPtrs.set(p.id, b.dir);
        return;
      }
      if (this.controlMode === 'fixed') {
        if (Math.hypot(p.x - g.fixed.cx, p.y - g.fixed.cy) > g.fixed.grabR) return;
        this.touchPointerId = p.id;
        this.touchOrigin = { x: g.fixed.cx, y: g.fixed.cy };
        this.touchVec = { dx: 0, dy: 0 };
        return;
      }
      if (this.touchPointerId !== null) return;
      this.touchPointerId = p.id;
      this.touchOrigin = { x: p.x, y: p.y };
      this.touchVec = { dx: 0, dy: 0 };
    };
    const onMove = (p: Phaser.Input.Pointer) => {
      if (this.controlMode === 'dpad' && this.dpadPtrs.has(p.id)) {
        const b = hitDpadButton(this.controlGeom(), p.x, p.y);
        if (b) this.dpadPtrs.set(p.id, b.dir);
        else this.dpadPtrs.delete(p.id);
        return;
      }
      if (p.id !== this.touchPointerId) return;
      const ox = p.x - this.touchOrigin.x;
      const oy = p.y - this.touchOrigin.y;
      const len = Math.hypot(ox, oy);
      const m = this.controlGeom();
      if (len <= m.dead) {
        this.touchVec = { dx: 0, dy: 0 };
      } else {
        const mag = Math.min(1, (len - m.dead) / (m.travel - m.dead));
        this.touchVec = { dx: (ox / len) * mag, dy: (oy / len) * mag };
      }
    };
    const onUp = (p: Phaser.Input.Pointer) => {
      this.dpadPtrs.delete(p.id);
      if (p.id !== this.touchPointerId) return;
      this.touchPointerId = null;
      this.touchVec = { dx: 0, dy: 0 };
    };
    const onVisibility = () => {
      if (document.hidden) this.pauseGame(true);
    };
    document.addEventListener('visibilitychange', onVisibility);

    this.input.on('pointerdown', onDown);
    this.input.on('pointermove', onMove);
    this.input.on('pointerup', onUp);
    this.input.on('pointerupoutside', onUp);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      kb?.removeAllListeners();
      document.removeEventListener('visibilitychange', onVisibility);
      this.input.off('pointerdown', onDown);
      this.input.off('pointermove', onMove);
      this.input.off('pointerup', onUp);
      this.input.off('pointerupoutside', onUp);
    });
  }

  private readInput(): { dx: number; dy: number } {
    if (!this.keys || this.manualPause || this.sim.paused || this.sim.dead || this.sim.reviveOffer) {
      return { dx: 0, dy: 0 };
    }
    const k = this.keys;
    const kdx = (k.D?.isDown || k.RIGHT?.isDown ? 1 : 0) - (k.A?.isDown || k.LEFT?.isDown ? 1 : 0);
    const kdy = (k.S?.isDown || k.DOWN?.isDown ? 1 : 0) - (k.W?.isDown || k.UP?.isDown ? 1 : 0);
    if (kdx !== 0 || kdy !== 0) return { dx: kdx, dy: kdy };
    let dx = this.touchVec.dx;
    let dy = this.touchVec.dy;
    if (this.dpadPtrs.size > 0) {
      dx = 0;
      dy = 0;
      for (const dir of this.dpadPtrs.values()) {
        if (dir === 'left') dx -= 1;
        if (dir === 'right') dx += 1;
        if (dir === 'up') dy -= 1;
        if (dir === 'down') dy += 1;
      }
      const len = Math.hypot(dx, dy);
      if (len > 1) return { dx: dx / len, dy: dy / len };
    }
    return { dx, dy };
  }

  /** Phaser displayScale = baseSize / canvasBounds，故 1 逻辑单位对应 1/displayScale CSS px */
  private joystickScale(): number {
    return Math.max(0.2, Math.min(4, this.scale.displayScale.x || 1));
  }

  private controlGeom(): ControlGeometry {
    const shortCss = Math.min(this.scale.displaySize.width, this.scale.displaySize.height) || 390;
    return controlGeometry({
      shortCss,
      cssPerUnit: 1 / this.joystickScale(),
      mode: this.controlMode,
      size: this.joystickSize,
      worldHeight: GAME.HEIGHT,
    });
  }

  private clearTouchInput(): void {
    this.touchPointerId = null;
    this.touchVec = { dx: 0, dy: 0 };
    this.dpadPtrs.clear();
    this.joystickGfx?.clear();
  }

  /** 设置面板实时回调：立即应用新模式/尺寸/静音，不打断当前对局 */
  applyControlSettings(data: SaveData): void {
    this.settings = data;
    this.controlMode = data.controlMode;
    this.joystickSize = data.joystickSize;
    this.sfx?.setMuted(data.muted);
    this.clearTouchInput();
  }

  private drawControls(): void {
    const g = this.joystickGfx;
    g.clear();
    if (this.manualPause || this.sim.paused || this.sim.dead || this.sim.reviveOffer) return;
    const c = this.controlGeom();
    const s = this.joystickScale();
    const drawStick = (x: number, y: number, active: boolean) => {
      g.fillStyle(0x0f171c, active ? 0.55 : 0.36);
      g.lineStyle(2.5 * s, 0x4fd1a5, active ? 0.95 : 0.6);
      g.fillCircle(x, y, c.radius);
      g.strokeCircle(x, y, c.radius);
      g.lineStyle(1.2 * s, 0x4fd1a5, 0.25);
      g.lineBetween(x - c.radius * 0.65, y, x + c.radius * 0.65, y);
      g.lineBetween(x, y - c.radius * 0.65, x, y + c.radius * 0.65);
      const kx = active ? this.touchVec.dx : 0;
      const ky = active ? this.touchVec.dy : 0;
      g.fillStyle(0x4fd1a5, active ? 0.95 : 0.5);
      g.lineStyle(1.5 * s, 0xe8dfcd, 0.55);
      g.fillCircle(x + kx * c.travel, y + ky * c.travel, c.knob);
      g.strokeCircle(x + kx * c.travel, y + ky * c.travel, c.knob);
    };
    if (c.mode === 'floating') {
      if (this.touchPointerId !== null) drawStick(this.touchOrigin.x, this.touchOrigin.y, true);
      return;
    }
    if (c.mode === 'fixed') {
      drawStick(c.fixed.cx, c.fixed.cy, this.touchPointerId !== null);
      return;
    }
    const activeDirs = new Set(this.dpadPtrs.values());
    for (const b of c.dpadButtons) {
      const on = activeDirs.has(b.dir);
      g.fillStyle(0x0f171c, on ? 0.8 : 0.42);
      g.lineStyle(2 * s, 0x4fd1a5, on ? 1 : 0.7);
      g.fillRect(b.x, b.y, b.w, b.h);
      g.strokeRect(b.x, b.y, b.w, b.h);
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const k = b.w * 0.22;
      g.fillStyle(on ? 0xfff4e0 : 0x4fd1a5, 0.95);
      g.fillTriangle(
        cx + b.ax * k, cy + b.ay * k,
        cx + (b.ax - b.ay) * k * 0.65, cy + (b.ay + b.ax) * k * 0.65,
        cx + (b.ax + b.ay) * k * 0.65, cy + (b.ay - b.ax) * k * 0.65,
      );
    }
  }

  private pauseGame(auto = false): void {
    if (this.manualPause || this.sim.paused || this.sim.dead || this.sim.reviveOffer
      || this.transitioning || this.adPending) return;
    this.manualPause = true;
    this.clearTouchInput();
    this.showPauseMenu(auto);
  }

  private resumeGame(): void {
    this.manualPause = false;
    this.pauseOverlay?.destroy();
    this.pauseOverlay = undefined;
    this.settingsOverlay?.destroy();
    this.settingsOverlay = undefined;
    this.helpOverlay?.destroy();
    this.helpOverlay = undefined;
    this.accumulator = 0;
  }

  private togglePause(): void {
    if (this.manualPause) this.resumeGame();
    else this.pauseGame(false);
  }

  private showPauseMenu(auto = false): void {
    this.pauseOverlay?.destroy();
    const s = this.sim.snapshot();
    const backToPause = () => {
      this.settingsOverlay?.destroy();
      this.settingsOverlay = undefined;
      this.helpOverlay?.destroy();
      this.helpOverlay = undefined;
      this.showPauseMenu(false);
    };
    this.pauseOverlay = showPauseOverlay(this, {
      onResume: () => this.resumeGame(),
      onSettings: () => {
        this.pauseOverlay?.destroy();
        this.pauseOverlay = undefined;
        this.settingsOverlay = showSettingsOverlay(this, backToPause);
      },
      onHelp: () => {
        this.pauseOverlay?.destroy();
        this.pauseOverlay = undefined;
        this.helpOverlay = showHelpOverlay(this, backToPause);
      },
      onRestart: () => {
        this.resumeGame();
        this.scene.restart({ muted: this.settings.muted });
      },
      onMenu: () => {
        this.resumeGame();
        this.scene.start('Menu');
      },
      elapsed: s.elapsed,
      spirit: s.spirit,
      maxSpirit: s.maxSpirit,
      auto,
    });
  }

  private drawLab(): void {
    const lab = this.add.renderTexture(0, 0, GAME.WIDTH, GAME.HEIGHT).setOrigin(0).setDepth(0);
    const tileSize = 48;
    const cols = Math.ceil(GAME.WIDTH / tileSize);
    const rows = Math.ceil(GAME.HEIGHT / tileSize);
    const has = (key: string) => this.textures.exists(key);
    const put = (key: string, col: number, row: number) => {
      if (has(key)) lab.draw(key, col * tileSize, row * tileSize);
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const border = r === 0 || c === 0 || c === cols - 1 || r === rows - 1;
        if (border) {
          put(r === 0 ? 'tile_wall_top' : 'tile_wall', c, r);
        } else {
          put((c + r) % 2 === 0 ? 'tile_floor_a' : 'tile_floor_b', c, r);
        }
      }
    }

    const deskSpots: Array<[number, number, string]> = [
      [1, 2, 'tile_desk'], [2, 2, 'tile_monitor'], [3, 2, 'tile_desk'], [4, 2, 'tile_chair'],
      [6, 2, 'tile_whiteboard'], [7, 2, 'tile_whiteboard'],
      [10, 2, 'tile_whiteboard'], [11, 2, 'tile_whiteboard'], [13, 2, 'tile_desk'], [14, 2, 'tile_monitor'],
      [16, 2, 'tile_desk'], [17, 2, 'tile_monitor'], [18, 2, 'tile_desk'],
      [20, 2, 'tile_server'], [21, 2, 'tile_server'], [20, 3, 'tile_server'], [21, 3, 'tile_server'],
      [20, 4, 'tile_cabinet'], [21, 4, 'tile_cabinet'], [20, 5, 'tile_server'], [21, 5, 'tile_server'],
      [1, 4, 'tile_cabinet'], [1, 5, 'tile_whiteboard'], [1, 7, 'tile_plant'], [1, 8, 'tile_trash'],
      [21, 7, 'tile_plant'], [21, 8, 'tile_box'],
      [1, 11, 'tile_desk'], [2, 11, 'tile_monitor'], [3, 11, 'tile_keyboard'], [4, 11, 'tile_chair'],
      [6, 12, 'tile_desk'], [7, 12, 'tile_monitor'], [8, 12, 'tile_chair'],
      [10, 12, 'tile_chair'], [11, 12, 'tile_desk'], [12, 12, 'tile_monitor'],
      [14, 12, 'tile_box'], [15, 12, 'tile_desk'], [16, 12, 'tile_monitor'],
      [18, 12, 'tile_desk'], [19, 12, 'tile_monitor'], [20, 12, 'tile_chair'],
      [11, 0, 'tile_door'], [12, 0, 'tile_window'], [13, 0, 'tile_ac'], [14, 0, 'tile_ac'],
      [1, 3, 'tile_outlet'], [21, 6, 'tile_outlet'],
    ];
    for (const [c, r, key] of deskSpots) put(key, c, r);

    const g = this.add.graphics().setDepth(1);
    g.lineStyle(2, PALETTE.warmGrey, 0.5);
    g.strokeRect(GAME.BOUNDS.left, GAME.BOUNDS.top,
      GAME.BOUNDS.right - GAME.BOUNDS.left, GAME.BOUNDS.bottom - GAME.BOUNDS.top);
  }

  private createHud(): void {
    this.hudGfx = this.add.graphics().setDepth(80);
    this.setGfx = this.add.graphics().setDepth(83);
    this.hudGfx.fillStyle(PALETTE.darkNavy, 0.94);
    this.hudGfx.fillRect(0, 0, GAME.WIDTH, HUD_HEIGHT);
    this.hudGfx.fillStyle(PALETTE.mint, 1);
    this.hudGfx.fillRect(0, HUD_HEIGHT - 2, GAME.WIDTH, 2);

    // 套组协同独立占 HUD 第二行，不覆盖地图
    this.hudGfx.fillStyle(0x151e24, 0.85);
    this.hudGfx.fillRect(0, 64, GAME.WIDTH, HUD_HEIGHT - 64);

    this.spiritText = this.add.text(18, 18, '精神值', textStyle(15, '#E8DFCD')).setDepth(82);
    this.timerText = this.add.text(452, 12, '00:00', textStyle(28, '#F5B942')).setDepth(82);
    this.phaseText = this.add.text(568, 22, DIFFICULTY.PHASES[0].name, textStyle(16, '#75C9A5')).setDepth(82);
    this.statusText = this.add.text(712, 22, '', textStyle(13, '#F6D35C', {
      resolution: 3,
    })).setDepth(82);

    this.warnText = this.add.text(0, 0, '', textStyle(14, '#FFF4E0', {
      stroke: '#1D2830',
      strokeThickness: 3,
      resolution: 3,
      backgroundColor: '#1D2830',
      padding: { x: 6, y: 2 },
    })).setOrigin(0.5).setDepth(77).setVisible(false);

    this.quoteBg = this.add.graphics().setDepth(78);
    this.quoteIcon = this.add.image(0, 0, TEXTURES.bulletQuestion)
      .setDisplaySize(24, 24).setDepth(80).setVisible(false);
    this.quoteText = this.add.text(0, 0, '', textStyle(18, '#FFF4E0', {
      stroke: '#1D2830',
      strokeThickness: 2,
    })).setOrigin(0.5).setDepth(79).setVisible(false);

    // 反应气泡：吃补给（学生吐槽）/ 受击（导师补刀），跟随玩家短暂弹出
    this.reactionBg = this.add.graphics().setDepth(72);
    this.reactionIcon = this.add.image(0, 0, TEXTURES.bulletQuestion)
      .setDisplaySize(20, 20).setDepth(74).setVisible(false);
    this.reactionText = this.add.text(0, 0, '', textStyle(15, '#FFF4E0', {
      stroke: '#1D2830',
      strokeThickness: 3,
      resolution: 3,
    })).setOrigin(0.5).setDepth(73).setVisible(false);

    this.hintText = this.add.text(GAME.WIDTH / 2, GAME.HEIGHT - 20,
      'WASD / 方向键移动 · 拾取青绿补给 · 躲开橙红弹幕 · 每30秒三选一',
      textStyle(16, '#34434B', {
        backgroundColor: '#E8DFCD',
        padding: { x: 12, y: 5 },
      })).setOrigin(0.5).setDepth(77);

    this.bannerText = this.add.text(GAME.WIDTH / 2, GAME.HEIGHT - 92, '', textStyle(32, '#E85D4A', {
      stroke: '#1D2830',
      strokeThickness: 5,
    })).setOrigin(0.5).setDepth(90).setVisible(false);

    // 三个套组主题色胶囊（位置固定在 HUD 内，与地图分离）
    for (let i = 0; i < SKILL_SETS.length; i++) {
      this.setLabels.push(this.add.text(14 + i * (SET_CAPSULE_W + 14) + 26, SET_ROW_Y + SET_CAPSULE_H / 2,
        '', textStyle(13, '#C5D3D6', { resolution: 3 })).setOrigin(0, 0.5).setDepth(84));
    }

    // 右下角广告刷新补给按钮（每局限 2 次，键盘 R 也可触发）
    this.refreshBtnText = this.add.text(GAME.WIDTH - 90, GAME.HEIGHT - 46, '',
      textStyle(15, '#FFF4E0', {
        backgroundColor: '#E85D4A',
        stroke: '#1D2830',
        strokeThickness: 2,
        padding: { x: 10, y: 6 },
        resolution: 3,
      })).setOrigin(0.5).setDepth(86).setInteractive({ useHandCursor: true });
    this.refreshBtnText.on('pointerdown', () => this.requestRefresh());

    this.pauseBtn = this.add.text(GAME.WIDTH - 10, 24, '‖ 暂停', textStyle(15, '#FFF4E0', {
      backgroundColor: '#34434B',
      stroke: '#75C9A5',
      strokeThickness: 2,
      padding: { x: 8, y: 6 },
      resolution: 3,
    })).setOrigin(1, 0.5).setDepth(86).setInteractive({ useHandCursor: true });
    this.pauseBtn.on('pointerdown', () => this.togglePause());
  }

  private syncSprites(): void {
    const s = this.sim.snapshot();
    const input = this.readInput();
    const moving = input.dx !== 0 || input.dy !== 0;
    let dir: Dir = 'down';
    if (input.dx > 0) dir = 'right';
    else if (input.dx < 0) dir = 'left';
    else if (input.dy < 0) dir = 'up';
    else if (input.dy > 0) dir = 'down';

    this.playerSprite.setPosition(s.player.x, s.player.y);
    if (this.textures.exists(TEXTURES.playerWalk)) {
      const key = moving ? `player_walk_${dir}` : `player_idle_${dir}`;
      if (this.playerSprite.anims.currentAnim?.key !== key) this.playerSprite.play(key, true);
      if (!moving && !this.playerSprite.anims.isPlaying) this.playerSprite.play(key, true);
    }
    this.playerSprite.setAlpha(s.invuln > 0 ? (Math.floor(s.invuln * 16) % 2 === 0 ? 0.35 : 1) : 1);

    const phase = DIFFICULTY.PHASES[s.phaseIndex];
    const bossTex = phase.bossTexture;
    if (this.textures.exists(bossTex)) {
      if (this.bossSprite.texture.key !== bossTex) this.bossSprite.setTexture(bossTex);
      if (bossTex === 'boss_p3') {
        if (this.bossSprite.anims.currentAnim?.key !== 'boss_p3_cast') this.bossSprite.play('boss_p3_cast', true);
      } else {
        const cast = s.telegraphs.length > 0;
        const key = `${bossTex}_${cast ? 'right' : 'down'}`;
        if (this.bossSprite.anims.currentAnim?.key !== key) this.bossSprite.play(key, true);
      }
    }
    this.bossSprite.setPosition(s.boss.x, s.boss.y);
    this.bossSprite.setTint(s.telegraphs.length > 0 ? 0xffd0c4 : 0xffffff);

    // 弹幕对象池：全部纹理已在 BootScene 预加载，按当前序列占用槽位
    this.bulletSlots.forEach((slot, idx) => {
      const p = s.projectiles[idx];
      if (!p) {
        slot.image.setVisible(false);
        slot.label.setVisible(false);
        return;
      }
      const tex = this.textures.exists(p.icon) ? p.icon : TEXTURES.bulletQuestion;
      if (slot.image.texture.key !== tex) {
        slot.image.setTexture(tex);
        const real = this.textures.exists(tex);
        slot.image.setDisplaySize(real ? 36 : 18, real ? 36 : 18)
          .setTint(real ? 0xffffff : PALETTE.danger);
      }
      if (slot.word !== p.shortWord) {
        slot.word = p.shortWord;
        const size = p.shortWord.length <= 1 ? 14 : p.shortWord.length === 2 ? 12 : 11;
        slot.label.setFontSize(size);
      }
      slot.image.setPosition(p.x, p.y).setVisible(true);
      slot.image.setRotation(p.icon === 'bullet_ring' || p.icon === 'bullet_return' ? p.angle : 0);
      slot.label.setText(p.shortWord).setPosition(p.x, p.y).setVisible(true);
    });

    // 补给对象池：轻微上下浮动提示可拾取
    const bob = Math.sin(s.elapsed * 5) * 2.5;
    this.pickupSlots.forEach((img, idx) => {
      const p = s.pickups[idx];
      if (!p) {
        img.setVisible(false);
        return;
      }
      const tex = `pickup_${p.kind}`;
      if (img.texture.key !== tex && this.textures.exists(tex)) img.setTexture(tex);
      img.setPosition(p.x, p.y + bob).setVisible(true)
        .setAlpha(p.remain < 2 ? 0.45 + 0.55 * Math.abs(Math.sin(s.elapsed * 10)) : 1);
    });
  }

  private drawProjectileTelegraph(s: Snapshot, t: Telegraph, progress: number, flash: number): void {
    const g = this.telegraphGfx;
    const cfg = t.attack.projectile;
    if (!cfg) return;
    const border = t.attack.color;
    const alpha = 0.5 + 0.45 * progress * flash;

    if (cfg.pattern === 'edge_wall' && t.edge && t.gapCenter !== undefined) {
      const thick = 26;
      const horizontal = t.edge === 'top' || t.edge === 'bottom';
      const bx = horizontal ? GAME.BOUNDS.left : (t.edge === 'left' ? GAME.BOUNDS.left : GAME.BOUNDS.right - thick);
      const by = horizontal ? (t.edge === 'top' ? GAME.BOUNDS.top : GAME.BOUNDS.bottom - thick) : GAME.BOUNDS.top;
      const bw = horizontal ? GAME.BOUNDS.right - GAME.BOUNDS.left : thick;
      const bh = horizontal ? thick : GAME.BOUNDS.bottom - GAME.BOUNDS.top;
      const gaps = cfg.gaps ?? 2;
      const gapWidth = cfg.gapWidth ?? 96;
      g.fillStyle(border, 0.14 + 0.26 * progress);
      g.fillRect(bx, by, bw, bh);
      // 沿推进方向流动的扫描条纹，让预警动态可读
      g.fillStyle(border, 0.22 + 0.25 * flash);
      for (let i = 0; i < 10; i++) {
        const phase = ((s.elapsed * 2 + i * 0.1) % 1);
        if (horizontal) g.fillRect(bx + phase * bw, by, 8, bh);
        else g.fillRect(bx, by + phase * bh, bw, 8);
      }
      g.lineStyle(2, border, alpha);
      g.strokeRect(bx, by, bw, bh);
      for (let i = 0; i < gaps; i++) {
        const offset = gaps === 1 ? 0 : (i - (gaps - 1) / 2) * 150;
        const gc = t.gapCenter + offset;
        g.fillStyle(PALETTE.mint, 0.35 + 0.3 * flash);
        if (horizontal) {
          g.fillRect(gc - gapWidth / 2, by, gapWidth, thick);
          g.lineStyle(2, PALETTE.mint, 0.9);
          g.lineBetween(gc - gapWidth / 2, by - 4, gc - gapWidth / 2, by + thick + 4);
          g.lineBetween(gc + gapWidth / 2, by - 4, gc + gapWidth / 2, by + thick + 4);
        } else {
          g.fillRect(bx, gc - gapWidth / 2, thick, gapWidth);
          g.lineStyle(2, PALETTE.mint, 0.9);
          g.lineBetween(bx - 4, gc - gapWidth / 2, bx + thick + 4, gc - gapWidth / 2);
          g.lineBetween(bx - 4, gc + gapWidth / 2, bx + thick + 4, gc + gapWidth / 2);
        }
      }
      return;
    }

    if (cfg.pattern === 'gap_wall' && t.gapCenter !== undefined) {
      const gapWidth = cfg.gapWidth ?? 120;
      const y = GAME.BOUNDS.top;
      g.fillStyle(border, 0.14 + 0.26 * progress);
      g.fillRect(GAME.BOUNDS.left, y, GAME.BOUNDS.right - GAME.BOUNDS.left, 24);
      g.fillStyle(PALETTE.mint, 0.4 + 0.3 * flash);
      g.fillRect(t.gapCenter - gapWidth / 2, y, gapWidth, 24);
      g.lineStyle(2, border, alpha);
      g.lineBetween(GAME.BOUNDS.left, y + 24, t.gapCenter - gapWidth / 2, y + 24);
      g.lineBetween(t.gapCenter + gapWidth / 2, y + 24, GAME.BOUNDS.right, y + 24);
      for (let x = GAME.BOUNDS.left; x < GAME.BOUNDS.right; x += 28) {
        if (Math.abs(x - t.gapCenter) < gapWidth / 2) continue;
        g.fillStyle(border, 0.35 + 0.3 * flash);
        g.fillRect(x, y + 4, 12, 4);
      }
      return;
    }

    if (cfg.pattern === 'ring' || cfg.pattern === 'spiral' || cfg.pattern === 'aura_pulse') {
      // 从导师向外扩张的蓄力圆环，临近发射时收缩为实体冲击圈
      const r = 24 + progress * 104;
      const inner = Math.max(12, 96 - progress * 70);
      g.lineStyle(3, border, alpha);
      g.strokeCircle(s.boss.x, s.boss.y, r);
      g.lineStyle(2, border, 0.35 + 0.35 * flash);
      g.strokeCircle(s.boss.x, s.boss.y, inner);
      g.lineStyle(2, PALETTE.amber, 0.5 + 0.4 * flash);
      for (let i = 0; i < 8; i++) {
        const a = t.aimAngle + (i / 8) * Math.PI * 2;
        g.lineBetween(
          s.boss.x + Math.cos(a) * (r - 10), s.boss.y + Math.sin(a) * (r - 10),
          s.boss.x + Math.cos(a) * (r + 8), s.boss.y + Math.sin(a) * (r + 8),
        );
      }
      return;
    }

    const spread = (cfg.spreadDeg * Math.PI) / 180;
    const angles = cfg.pattern === 'fan' ? [-spread / 2, 0, spread / 2] : [0];
    const snipe = cfg.pattern === 'snipe';
    g.lineStyle(snipe ? 5 : 3, border, snipe ? 0.45 + 0.5 * progress : alpha);
    const len = 1200;
    for (const offset of angles) {
      const a = t.aimAngle + offset;
      for (let d = 24, n = 0; d < len; d += 26, n++) {
        if (n % 2 !== 0) continue;
        g.lineBetween(
          s.boss.x + Math.cos(a) * d, s.boss.y + Math.sin(a) * d,
          s.boss.x + Math.cos(a) * Math.min(len, d + 14), s.boss.y + Math.sin(a) * Math.min(len, d + 14),
        );
      }
      // 沿锁定线向前推进的能量脉冲，明确瞄准方向
      const pulse = 40 + ((s.elapsed * 520) % 520);
      g.fillStyle(0xfff4e0, 0.35 + 0.55 * progress);
      g.fillCircle(s.boss.x + Math.cos(a) * pulse, s.boss.y + Math.sin(a) * pulse, snipe ? 5 : 3);
    }
    g.lineStyle(snipe ? 3 : 2, border, 0.55 + 0.4 * flash);
    if (cfg.pattern === 'boomerang') {
      const dist = (cfg.speed ?? 180) * (cfg.turnAt ?? 0.95);
      const tx = s.boss.x + Math.cos(t.aimAngle) * dist;
      const ty = s.boss.y + Math.sin(t.aimAngle) * dist;
      g.strokeCircle(tx, ty, 12 + (1 - progress) * 10);
      g.lineBetween(tx - 10, ty, tx + 10, ty);
      g.lineBetween(tx, ty - 10, tx, ty + 10);
    } else {
      const tx = t.targetX;
      const ty = t.targetY;
      const lockR = (snipe ? 22 : 10) + (1 - progress) * 14;
      g.strokeCircle(tx, ty, lockR);
      g.strokeCircle(tx, ty, Math.max(4, lockR * progress));
      g.lineBetween(tx - 14, ty, tx + 14, ty);
      g.lineBetween(tx, ty - 14, tx, ty + 14);
      if (cfg.pattern === 'homing') {
        g.lineStyle(2, border, 0.45 + 0.4 * flash);
        g.strokeCircle(t.targetX, t.targetY, 22 + progress * 10);
        g.strokeCircle(t.targetX, t.targetY, 34 + progress * 12);
      }
    }
  }

  private drawOverlays(): void {
    const s = this.sim.snapshot();
    this.telegraphGfx.clear();
    this.zoneGfx.clear();
    const flash = 0.55 + 0.45 * Math.sin(s.elapsed * 22);

    // 最新预警：Boss 脚下收缩蓄力环 + 进度弧 + 招式名标签，让「即将发生什么」一眼可见
    const latest = s.telegraphs[s.telegraphs.length - 1];
    if (latest) {
      const p = 1 - latest.remain / latest.duration;
      const col = latest.attack.color;
      this.warnText.setText(`蓄力 · ${latest.attack.name}`)
        .setColor(latest.attack.colorHex)
        .setPosition(s.boss.x, s.boss.y + 26)
        .setVisible(true);
      const r = 14 + (1 - p) * 22;
      this.telegraphGfx.lineStyle(3, col, 0.55 + 0.4 * flash);
      this.telegraphGfx.strokeCircle(s.boss.x, s.boss.y, r);
      this.telegraphGfx.lineStyle(3, 0xfff4e0, 0.9);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.arc(s.boss.x, s.boss.y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      this.telegraphGfx.strokePath();
    } else {
      this.warnText.setVisible(false);
    }

    // 导师自身近身压迫圈（解锁后常驻脉动）
    if (s.auraActive) {
      const aura = 38;
      const pulse = Math.sin(s.elapsed * 9) * 3;
      this.zoneGfx.fillStyle(0xd95fa8, 0.12 + 0.06 * flash);
      this.zoneGfx.fillCircle(s.boss.x, s.boss.y, aura + pulse);
      this.zoneGfx.lineStyle(2, 0xd95fa8, 0.55 + 0.3 * flash);
      this.zoneGfx.strokeCircle(s.boss.x, s.boss.y, aura + pulse);
    }

    for (const t of s.telegraphs) {
      const progress = 1 - t.remain / t.duration;
      const border = t.attack.color;
      if (t.attack.kind === 'projectile') {
        this.drawProjectileTelegraph(s, t, progress, flash);
      } else if (t.attack.zone?.shape === 'circle') {
        const radius = t.attack.zone.radius ?? 55;
        const cx = Phaser.Math.Clamp(t.targetX, GAME.BOUNDS.left + radius, GAME.BOUNDS.right - radius);
        const cy = Phaser.Math.Clamp(t.targetY, GAME.BOUNDS.top + radius, GAME.BOUNDS.bottom - radius);
        const effect = t.attack.zone.effect ?? 'damage';
        this.telegraphGfx.fillStyle(border, 0.1 + 0.24 * progress);
        this.telegraphGfx.fillCircle(cx, cy, radius);
        this.telegraphGfx.lineStyle(3, border, 0.6 + 0.4 * flash);
        this.telegraphGfx.strokeCircle(cx, cy, radius);
        // 填充圆随蓄力进度扩张，外圈同步旋转刻线
        this.telegraphGfx.fillStyle(border, 0.3);
        this.telegraphGfx.fillCircle(cx, cy, radius * progress);
        for (let i = 0; i < 8; i++) {
          const a = s.elapsed * 1.6 + (i / 8) * Math.PI * 2;
          this.telegraphGfx.lineStyle(2, border, 0.45 + 0.4 * flash);
          this.telegraphGfx.lineBetween(
            cx + Math.cos(a) * (radius - 10), cy + Math.sin(a) * (radius - 10),
            cx + Math.cos(a) * (radius + 6), cy + Math.sin(a) * (radius + 6),
          );
        }
        if (effect === 'pull') {
          // 牵引预警：指向导师的箭头
          const a = Math.atan2(s.boss.y - cy, s.boss.x - cx);
          this.telegraphGfx.lineStyle(4, 0xfff4e0, 0.5 + 0.4 * flash);
          this.telegraphGfx.lineBetween(cx, cy, cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
        }
        const chain = t.attack.zone.chain;
        if (chain) {
          const len = Math.hypot(cx - s.boss.x, cy - s.boss.y) || 1;
          const dx = (cx - s.boss.x) / len;
          const dy = (cy - s.boss.y) / len;
          for (let i = 1; i < chain.count; i++) {
            const offset = (i % 2 === 1 ? 1 : -1) * 34 * Math.ceil(i / 2);
            const bx = Phaser.Math.Clamp(cx + dx * offset, GAME.BOUNDS.left + radius, GAME.BOUNDS.right - radius);
            const by = Phaser.Math.Clamp(cy + dy * offset, GAME.BOUNDS.top + radius, GAME.BOUNDS.bottom - radius);
            const br = radius * Math.pow(chain.radiusScale, i);
            this.telegraphGfx.lineStyle(2, border, 0.4 + 0.4 * flash);
            this.telegraphGfx.strokeCircle(bx, by, br);
          }
        }
      } else if (t.attack.zone?.shape === 'rect') {
        const w = t.attack.zone.width ?? 150;
        const h = t.attack.zone.height ?? 96;
        const x = Phaser.Math.Clamp(t.targetX - w / 2, GAME.BOUNDS.left, GAME.BOUNDS.right - w);
        const y = Phaser.Math.Clamp(t.targetY - h / 2, GAME.BOUNDS.top, GAME.BOUNDS.bottom - h);
        this.telegraphGfx.fillStyle(border, 0.1 + 0.24 * progress);
        this.telegraphGfx.fillRect(x, y, w, h);
        // 从左向右推进的蓄力填充条 + 斜向扫描线
        this.telegraphGfx.fillStyle(border, 0.32);
        this.telegraphGfx.fillRect(x, y, w * progress, h);
        this.telegraphGfx.lineStyle(2, border, 0.35 + 0.35 * flash);
        for (let sx = x - h; sx < x + w; sx += 26) {
          const shift = (s.elapsed * 40) % 26;
          this.telegraphGfx.lineBetween(sx + shift, y + h, sx + shift + h, y);
        }
        this.telegraphGfx.fillStyle(border, 0.4 + 0.3 * flash);
        this.telegraphGfx.fillRect(x, y, w, 6);
        this.telegraphGfx.lineStyle(3, border, 0.6 + 0.4 * flash);
        this.telegraphGfx.strokeRect(x, y, w, h);
      }
      this.telegraphGfx.fillStyle(border, 0.95);
      this.telegraphGfx.fillTriangle(s.boss.x - 9, s.boss.y - 30, s.boss.x + 9, s.boss.y - 30, s.boss.x, s.boss.y - 14);
      this.telegraphGfx.fillStyle(0x1d2830, 1);
      this.telegraphGfx.fillRect(s.boss.x - 2, s.boss.y - 27, 4, 8);
      this.telegraphGfx.fillRect(s.boss.x - 2, s.boss.y - 17, 4, 3);
    }

    for (const z of s.zones) {
      const effect = z.attack.zone?.effect ?? 'damage';
      const col = z.attack.color;
      const k = 1 - z.remain / z.activeDuration;
      if (z.shape === 'circle' && z.radius !== undefined) {
        this.zoneGfx.fillStyle(col, (effect === 'damage' ? 0.5 : 0.34) * (1 - k * 0.45));
        this.zoneGfx.fillCircle(z.x, z.y, z.radius);
        this.zoneGfx.lineStyle(4, col, 1 - k * 0.6);
        this.zoneGfx.strokeCircle(z.x, z.y, z.radius);
        if (effect === 'slow') {
          // 减速场：静态蓝紫网格 + 漂浮冰晶
          this.zoneGfx.lineStyle(1, 0xbfd0ff, 0.45);
          for (let d = -z.radius; d <= z.radius; d += 22) {
            const half = Math.sqrt(Math.max(0, z.radius * z.radius - d * d));
            this.zoneGfx.lineBetween(z.x - half, z.y + d, z.x + half, z.y + d);
            this.zoneGfx.lineBetween(z.x + d, z.y - half, z.x + d, z.y + half);
          }
          for (let i = 0; i < 8; i++) {
            const a = i * 0.8 + s.elapsed * 0.6;
            const rr = (z.radius * 0.75) * ((i + 0.5) / 8);
            this.zoneGfx.fillStyle(0xffffff, 0.5 + 0.3 * flash);
            this.zoneGfx.fillRect(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, 3, 3);
          }
        } else if (effect === 'pull') {
          // 牵引区：旋转漩涡弧 + 指向导师的箭头
          for (let i = 0; i < 4; i++) {
            const r = z.radius * (0.25 + i * 0.2);
            const a = s.elapsed * 3 + i * 1.5;
            this.zoneGfx.lineStyle(3, 0x9ff0f8, 0.7);
            this.zoneGfx.beginPath();
            this.zoneGfx.arc(z.x, z.y, r, a, a + 1.6);
            this.zoneGfx.strokePath();
          }
          const a = Math.atan2(s.boss.y - z.y, s.boss.x - z.x);
          this.zoneGfx.lineStyle(4, 0xffffff, 0.75);
          this.zoneGfx.lineBetween(z.x, z.y, z.x + Math.cos(a) * 52, z.y + Math.sin(a) * 52);
        } else if (effect === 'damage') {
          this.zoneGfx.fillStyle(0xe85d4a, 0.5 * (1 - k));
          this.zoneGfx.fillCircle(z.x, z.y, z.radius * (0.5 + 0.8 * k));
          this.zoneGfx.lineStyle(4, 0xf5b942, 1 - k);
          this.zoneGfx.strokeCircle(z.x, z.y, z.radius);
        }
      } else if (z.rect) {
        const { x, y, w, h } = z.rect;
        this.zoneGfx.fillStyle(col, (effect === 'burn' ? 0.38 : 0.42) * (0.7 + 0.3 * flash));
        this.zoneGfx.fillRect(x, y, w, h);
        if (effect === 'burn') {
          // 燃烧区：上蹿火焰条 + 飘散火星
          for (let sx = x + 6; sx < x + w - 6; sx += 18) {
            const fh = 12 + Math.abs(Math.sin(s.elapsed * 11 + sx * 0.13)) * 22;
            this.zoneGfx.fillStyle(0xffe082, 0.45 + 0.35 * flash);
            this.zoneGfx.fillRect(sx, y + h - fh, 7, fh);
            this.zoneGfx.fillStyle(0xff7043, 0.55);
            this.zoneGfx.fillRect(sx + 2, y + h - fh + 6, 3, fh - 6);
          }
          for (let i = 0; i < 10; i++) {
            const px = x + ((i * 37 + s.elapsed * 24) % Math.max(1, w));
            const py = y + h - ((s.elapsed * 60 + i * 29) % Math.max(1, h));
            this.zoneGfx.fillStyle(0xfff4e0, 0.7);
            this.zoneGfx.fillRect(px, py, 2, 2);
          }
        } else {
          this.zoneGfx.fillStyle(0xf5b942, 0.25);
          for (let sx = x - h; sx < x + w; sx += 22) {
            this.zoneGfx.fillRect(sx, y + h - 6, 10, 6);
          }
        }
        this.zoneGfx.lineStyle(4, col, 0.9);
        this.zoneGfx.strokeRect(x, y, w, h);
      }
    }

    // 发射瞬间：冲击波扩散 + 屏幕边缘机制色闪光（每帧递减，E2E 可核验）
    if (this.fireFlash > 0) {
      const k = 1 - this.fireFlash / 0.28;
      this.zoneGfx.lineStyle(5 * (1 - k) + 1, this.fireColor, 0.9 * (1 - k));
      this.zoneGfx.strokeCircle(this.fireX, this.fireY, 14 + k * 150);
      this.zoneGfx.lineStyle(10, this.fireColor, 0.3 * (1 - k));
      this.zoneGfx.strokeRect(5, 5, GAME.WIDTH - 10, GAME.HEIGHT - 10);
      this.fireFlash = Math.max(0, this.fireFlash - GAME.FIXED_DT);
    }

    // 补给光环按类型着色
    for (const p of s.pickups) {
      const col = PICKUP_BY_ID[p.kind].color;
      this.zoneGfx.lineStyle(2, col, 0.45 + 0.3 * Math.sin(s.elapsed * 6 + p.id));
      this.zoneGfx.strokeCircle(p.x, p.y, 18 + Math.sin(s.elapsed * 5 + p.id) * 2);
    }

    // 护盾就绪光环（与 1x 角色尺寸匹配）
    if (s.shieldReady) {
      this.zoneGfx.lineStyle(3, PALETTE.mint, 0.55 + 0.35 * Math.sin(s.elapsed * 8));
      this.zoneGfx.strokeCircle(s.player.x, s.player.y, 15);
    }
    // 免打扰牌无敌光环
    if (s.barrierTimer > 0) {
      this.zoneGfx.lineStyle(3, 0x7a9bff, 0.6 + 0.35 * Math.sin(s.elapsed * 12));
      this.zoneGfx.strokeCircle(s.player.x, s.player.y, 17);
    }

    // 清弹冲击环：按实际清除半径扩散，范围一目了然
    for (const r of this.clearRings) {
      const k = 1 - r.remain / 0.36;
      const radius = r.radius * (0.35 + 0.65 * k);
      this.zoneGfx.fillStyle(0x438a9a, 0.14 * (1 - k));
      this.zoneGfx.fillCircle(r.x, r.y, radius);
      this.zoneGfx.lineStyle(3, 0x8fe3ee, 0.9 * (1 - k));
      this.zoneGfx.strokeCircle(r.x, r.y, radius);
      r.remain -= GAME.FIXED_DT;
    }
    this.clearRings = this.clearRings.filter((r) => r.remain > 0);
  }

  private renderHud(): void {
    const s = this.sim.snapshot();
    this.hudGfx.clear();
    this.hudGfx.fillStyle(PALETTE.darkNavy, 0.94);
    this.hudGfx.fillRect(0, 0, GAME.WIDTH, 64);
    this.hudGfx.fillStyle(PALETTE.mint, 1);
    this.hudGfx.fillRect(0, 62, GAME.WIDTH, 2);
    this.hudGfx.fillStyle(0x151e24, 0.85);
    this.hudGfx.fillRect(0, 64, GAME.WIDTH, HUD_HEIGHT - 64);
    this.hudGfx.fillStyle(PALETTE.mint, 0.35);
    this.hudGfx.fillRect(0, HUD_HEIGHT - 2, GAME.WIDTH, 2);

    // 精神值 10 格（按最大精神等比）
    const filled = Math.ceil((s.spirit / s.maxSpirit) * 10);
    for (let i = 0; i < 10; i++) {
      const x = 132 + i * 21;
      this.hudGfx.fillStyle(i < filled ? (filled <= 3 ? PALETTE.danger : PALETTE.mint) : 0x34434b, 1);
      this.hudGfx.fillRect(x, 23, 16, 16);
      this.hudGfx.lineStyle(1, PALETTE.cream, 0.6);
      this.hudGfx.strokeRect(x, 23, 16, 16);
    }
    this.spiritText.setText(`精神值 ${s.spirit}/${s.maxSpirit}`);
    this.timerText.setText(formatTime(s.elapsed));
    this.phaseText.setText(DIFFICULTY.PHASES[s.phaseIndex].name);
    const statuses: string[] = [];
    if (s.barrierTimer > 0) statuses.push(`免打扰 ${s.barrierTimer.toFixed(1)}s`);
    if (s.hastePickupTimer > 0) statuses.push(`加速 ${s.hastePickupTimer.toFixed(1)}s`);
    if (s.bulletSlowTimer > 0) statuses.push(`缓弹 ${s.bulletSlowTimer.toFixed(1)}s`);
    if (s.zoneSlowTimer > 0) statuses.push('减速中');
    this.statusText.setText(statuses.join(' · '));

    // 12 项能力：两行六列 + 等级角标 + 冷却（右上角留出暂停按钮空间）
    SKILLS.forEach((skill, i) => {
      const x = 838 + (i % 6) * 40;
      const y = 18 + Math.floor(i / 6) * 30;
      const lv = s.skillLevels[skill.id];
      let icon = this.skillIcons.get(skill.id);
      let cd = this.skillCds.get(skill.id);
      let badge = this.skillLevels.get(skill.id);
      if (!icon) {
        icon = this.add.image(x, y, skill.icon).setDisplaySize(24, 24).setDepth(82).setVisible(false);
        this.skillIcons.set(skill.id, icon);
      }
      if (!cd) {
        cd = this.add.text(x + 9, y + 9, '', textStyle(12, '#FFF4E0', { stroke: '#1D2830', strokeThickness: 2, resolution: 3 }))
          .setOrigin(0.5).setDepth(84);
        this.skillCds.set(skill.id, cd);
      }
      if (!badge) {
        badge = this.add.text(x + 13, y + 13, '', textStyle(12, '#F5B942', { stroke: '#1D2830', strokeThickness: 2, resolution: 3 }))
          .setOrigin(0.5).setDepth(83);
        this.skillLevels.set(skill.id, badge);
      }
      icon.setVisible(lv > 0).setAlpha(lv > 0 ? 1 : 0.2);
      const remain = this.sim.cooldowns.get(skill.id) ?? 0;
      cd.setText(skill.cooldown[lv - 1] > 0 && remain > 0 && lv > 0 ? `${Math.ceil(remain)}` : '');
      badge.setText(lv >= 2 ? `${lv}` : '');
      if (skill.id === 'loss_shield' && lv > 0) {
        this.hudGfx.lineStyle(2, s.shieldReady ? PALETTE.mint : PALETTE.warmGrey, 1);
        this.hudGfx.strokeRect(x - 14, y - 14, 28, 28);
      }
    });

    // 套组协同栏：三套主题色胶囊全部位于 HUD 第二行（y=68..96），不占用地图
    this.setGfx.clear();
    SKILL_SETS.forEach((set, i) => {
      const count = setCount(new Map(Object.entries(s.skillLevels) as [SkillId, number][]), set.id);
      const tier = s.setTiers[set.id];
      const label = this.setLabels[i];
      const x = 14 + i * (SET_CAPSULE_W + 14);
      const y = SET_ROW_Y;
      const text = tier >= 4 ? `${set.name} 4/4 · ${set.bonus4Short}` :
        tier >= 2 ? `${set.name} ${count}/4 · ${set.bonus2Short}` :
          count > 0 ? `${set.name} ${count}/4 · 凑齐 2/4 件激活` : `${set.name} 0/4 · 未激活`;
      label.setText(text).setColor(tier >= 2 ? set.colorHex : '#8FA2A8').setVisible(true);
      const bgAlpha = tier >= 4 ? 0.95 : tier >= 2 ? 0.82 : 0.55;
      this.setGfx.fillStyle(0x1d2830, bgAlpha);
      this.setGfx.fillRect(x, y, SET_CAPSULE_W, SET_CAPSULE_H);
      this.setGfx.fillStyle(set.color, tier >= 2 ? 1 : 0.45);
      this.setGfx.fillRect(x, y, 6, SET_CAPSULE_H);
      this.setGfx.lineStyle(tier >= 4 ? 3 : 2, set.color, tier >= 2 ? 1 : 0.35);
      this.setGfx.strokeRect(x, y, SET_CAPSULE_W, SET_CAPSULE_H);
      for (let d = 0; d < 4; d++) {
        this.setGfx.fillStyle(set.color, d < count ? 1 : 0.18);
        this.setGfx.fillRect(x + SET_CAPSULE_W - 58 + d * 12, y + 10, 8, 8);
      }
    });

    // 导师语录（运行时渲染）：直接读取模拟层 activeQuote，与当前预警/发射招式严格同步
    const q = s.activeQuote;
    if (q) {
      const label = `【${q.name}】「${q.text}」`;
      if (this.quoteText.text !== label) this.quoteText.setText(label);
      if (this.quoteIcon.texture.key !== q.icon && this.textures.exists(q.icon)) {
        this.quoteIcon.setTexture(q.icon);
      }
      const alpha = Math.min(1, q.remain / 0.25);
      this.quoteText.setVisible(true).setAlpha(alpha);
      this.quoteIcon.setVisible(this.textures.exists(q.icon)).setAlpha(alpha);
      const w = this.quoteText.width + 52;
      const x = Phaser.Math.Clamp(s.boss.x - w / 2, 8, GAME.WIDTH - w - 8);
      const y = Math.max(HUD_HEIGHT + 8, s.boss.y - 118);
      this.quoteBg.clear();
      this.quoteBg.fillStyle(PALETTE.darkNavy, 0.92 * alpha);
      this.quoteBg.fillRect(x, y, w, 34);
      drawPixelFrame(this.quoteBg, x, y, w, 34, ATTACK_BY_ID[q.attackId].color, 2);
      this.quoteIcon.setPosition(x + 18, y + 17);
      this.quoteText.setPosition(x + 36 + this.quoteText.width / 2, y + 17);
    } else {
      this.quoteText.setVisible(false);
      this.quoteIcon.setVisible(false);
      this.quoteBg.clear();
    }

    this.drawReaction(s);

    const refreshLeft = s.refreshLeft;
    this.refreshBtnText.setText(
      isRealAdConfigured() ? `刷新补给 ×${refreshLeft} [R]` : `免费刷新 ×${refreshLeft} [R]`,
    ).setAlpha(refreshLeft > 0 && !this.adPending ? 1 : 0.5);

    if (s.elapsed > 10) this.hintText.setAlpha(Math.max(0, 1 - (s.elapsed - 10) / 2));
    if (this.bannerTimer > 0) {
      this.bannerTimer -= GAME.FIXED_DT;
      this.bannerText.setVisible(true).setAlpha(Math.min(1, this.bannerTimer));
    } else {
      this.bannerText.setVisible(false);
    }
  }

  /** 反应气泡：与道具 / 致伤招式一一对应，跟随玩家短暂弹出 */
  private drawReaction(s: Snapshot): void {
    const r = s.activeReaction;
    if (!r) {
      this.reactionText.setVisible(false);
      this.reactionIcon.setVisible(false);
      this.reactionBg.clear();
      return;
    }
    const who = r.speaker === 'student' ? '我' : '导师';
    const label = `${who} · ${r.label}：「${r.text}」`;
    if (this.reactionText.text !== label) this.reactionText.setText(label);
    if (this.reactionIcon.texture.key !== r.icon && this.textures.exists(r.icon)) {
      this.reactionIcon.setTexture(r.icon);
    }
    const alpha = Math.min(1, r.remain / 0.3);
    const w = Math.min(GAME.WIDTH - 24, this.reactionText.width + 52);
    const x = Phaser.Math.Clamp(s.player.x - w / 2, 8, GAME.WIDTH - w - 8);
    const y = Phaser.Math.Clamp(s.player.y - 66, HUD_HEIGHT + 38, GAME.HEIGHT - 46);
    this.reactionBg.clear();
    this.reactionBg.fillStyle(PALETTE.darkNavy, 0.92 * alpha);
    this.reactionBg.fillRect(x, y, w, 30);
    drawPixelFrame(this.reactionBg, x, y, w, 30, r.color, 2);
    this.reactionIcon.setVisible(this.textures.exists(r.icon)).setAlpha(alpha).setPosition(x + 16, y + 15);
    this.reactionText.setVisible(true).setAlpha(alpha)
      .setPosition(x + 30 + this.reactionText.width / 2, y + 15);
  }

  private handleEvents(events: SimEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'telegraph':
          this.sfx.play(ev.attack.sound);
          break;
        case 'pickup': {
          this.playFx('fx_coffee', ev.x, ev.y);
          this.sfx.play(ev.kind === 'spirit' ? 'upgrade' : ev.kind === 'calm' ? 'clear' : 'shield');
          const words: Record<PickupKind, string> = {
            spirit: `+${ev.value} 精神`,
            calm: `清除 ${ev.value} 发 · 护身`,
            barrier: `免打扰 ${ev.value}s`,
            haste: `加速 ${ev.value}s`,
            slow: `缓弹 ${ev.value}s`,
          };
          this.spawnFloat(ev.x, ev.y - 18, words[ev.kind], PICKUP_BY_ID[ev.kind].color);
          break;
        }
        case 'barrier':
          this.playFx('fx_shield', ev.x, ev.y);
          this.sfx.play('shield');
          break;
        case 'burn':
          this.playFx('fx_hit', ev.x, ev.y);
          break;
        case 'hit':
          this.playFx('fx_hit', ev.x, ev.y);
          this.sfx.play('hit');
          this.cameras.main.shake(140, 0.006);
          break;
        case 'shield_block':
          this.playFx('fx_shield', ev.x, ev.y);
          this.sfx.play('shield');
          break;
        case 'clear':
          this.playFx('fx_clear', ev.x, ev.y);
          this.clearRings.push({ x: ev.x, y: ev.y, radius: ev.radius, remain: 0.36 });
          this.sfx.play('clear');
          break;
        case 'coffee':
          this.playFx('fx_coffee', ev.x, ev.y);
          this.sfx.play('upgrade');
          break;
        case 'phase':
          this.bannerText.setText(`阶段 ${ev.index + 1} · ${ev.name}`);
          this.bannerTimer = 2.2;
          break;
        case 'upgrade_offer':
          this.sfx.play('upgrade');
          this.showUpgradeOverlay(ev.choices);
          break;
        case 'upgrade_picked':
          this.closeUpgradeOverlay();
          break;
        case 'pool_empty':
          this.bannerText.setText('能力已全部满级 · 精神 +10');
          this.bannerTimer = 1.8;
          break;
        case 'revive_offer':
          this.sfx.play('gameover');
          this.showReviveOverlay();
          break;
        case 'supply_refresh':
          this.bannerText.setText(`补给已刷新 · 新增 ${ev.count} 个`);
          this.bannerTimer = 1.4;
          break;
        case 'death':
          this.finishRun();
          break;
        case 'fire':
          this.fireFlash = 0.28;
          this.fireColor = ev.attack.color;
          this.fireX = ev.x;
          this.fireY = ev.y;
          this.sfx.play('fire');
          this.cameras.main.shake(80, 0.0035);
          break;
      }
    }
  }

  private spawnFloat(x: number, y: number, text: string, color: number): void {
    const label = this.add.text(x, y, text, textStyle(15, `#${color.toString(16).padStart(6, '0')}`, {
      stroke: '#1D2830',
      strokeThickness: 3,
    })).setOrigin(0.5).setDepth(70);
    this.floatTexts.push(label);
    this.tweens.add({
      targets: label,
      y: y - 26,
      alpha: 0,
      duration: 850,
      onComplete: () => {
        label.destroy();
        this.floatTexts = this.floatTexts.filter((t) => t !== label);
      },
    });
  }

  private playFx(key: string, x: number, y: number): void {
    if (!this.textures.exists(key)) return;
    const fx = this.add.sprite(x, y, key).setDepth(60);
    fx.play(key);
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
  }

  private showUpgradeOverlay(choices: SkillId[]): void {
    this.closeUpgradeOverlay();
    this.touchPointerId = null;
    this.touchVec = { dx: 0, dy: 0 };
    this.clearTouchInput();
    const layer = this.add.container(0, 0).setDepth(100);
    const dim = this.add.graphics();
    dim.fillStyle(0x11181d, 0.82);
    dim.fillRect(0, 0, GAME.WIDTH, GAME.HEIGHT);
    layer.add(dim);

    const cx0 = GAME.WIDTH / 2;
    layer.add(this.add.text(cx0, 68, '每 30 秒 · 能力三选一（可升级至 Lv3）', textStyle(36, '#F5B942', {
      stroke: '#1D2830',
      strokeThickness: 5,
    })).setOrigin(0.5));
    layer.add(this.add.text(cx0, 118, '同套 2 / 4 件激活强力协同 · 点击卡片或按 1 / 2 / 3', textStyle(18, '#E8DFCD'))
      .setOrigin(0.5));

    const levels = new Map<SkillId, number>(
      Object.entries(this.sim.snapshot().skillLevels) as [SkillId, number][],
    );

    choices.forEach((id, i) => {
      const skill = SKILL_BY_ID[id];
      const set = SET_BY_ID[skill.set];
      const nextLevel = (levels.get(id) ?? 0) + 1;
      const cx = cx0 + (i - 1) * 300;
      const cy = 360;
      const card = createPanel(this, cx, cy, 264, 340, TEXTURES.uiPanelCream);
      const border = this.add.graphics();
      drawPixelFrame(border, cx - 132, cy - 170, 264, 340, set.color, 5);
      // 卡片顶部主题色横条，强化套组归属识别
      border.fillStyle(set.color, 0.95);
      border.fillRect(cx - 132, cy - 170, 264, 10);
      const icon = this.add.image(cx, cy - 92, skill.icon).setDisplaySize(68, 68);
      const setTag = this.add.text(cx, cy - 40, `${set.name} · ${setCount(levels, skill.set)}/4`,
        textStyle(15, set.colorHex, {
          backgroundColor: '#1D2830',
          padding: { x: 10, y: 4 },
        })).setOrigin(0.5);
      const title = this.add.text(cx, cy + 2, `${skill.name}  ${nextLevel === 1 ? 'NEW' : `Lv${nextLevel - 1}→Lv${nextLevel}`}`,
        textStyle(22, '#34434B')).setOrigin(0.5);
      const desc = this.add.text(cx, cy + 32, skill.descriptions[nextLevel - 1], textStyle(16, '#713D58', {
        wordWrap: { width: 232 },
        align: 'center',
      })).setOrigin(0.5, 0);
      const bonusLine = this.add.text(cx, cy + 86,
        `2件：${set.bonus2Short}\n4件：${set.bonus4Short}`,
        textStyle(13, set.colorHex, {
          backgroundColor: '#1D2830',
          wordWrap: { width: 236 },
          align: 'center',
          padding: { x: 6, y: 5 },
        })).setOrigin(0.5, 0);
      const hint = this.add.text(cx, cy + 152, `[ ${i + 1} ] 选择`, textStyle(17, '#438A9A')).setOrigin(0.5);
      layer.add([card, border, icon, setTag, title, desc, bonusLine, hint]);

      const hit = this.add.zone(cx, cy, 264, 340).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => border.setAlpha(0.45));
      hit.on('pointerout', () => border.setAlpha(1));
      hit.on('pointerdown', () => this.selectSkill(id));
      layer.add(hit);
    });

    this.upgradeOverlay = layer;
  }

  private selectSkill(id: SkillId): void {
    if (!this.sim.chooseSkill(id)) return;
    this.closeUpgradeOverlay();
  }

  private closeUpgradeOverlay(): void {
    if (this.upgradeOverlay) {
      this.upgradeOverlay.destroy(true);
      this.upgradeOverlay = undefined;
    }
  }

  private showReviveOverlay(): void {
    this.closeReviveOverlay();
    this.touchPointerId = null;
    this.touchVec = { dx: 0, dy: 0 };
    this.clearTouchInput();
    const layer = this.add.container(0, 0).setDepth(100);
    const dim = this.add.graphics();
    dim.fillStyle(0x11181d, 0.78);
    dim.fillRect(0, 0, GAME.WIDTH, GAME.HEIGHT);
    layer.add(dim);
    const cx = GAME.WIDTH / 2;
    const panel = createPanel(this, cx, 356, 600, 330, TEXTURES.uiPanelCream);
    const frame = this.add.graphics();
    drawPixelFrame(frame, cx - 300, 191, 600, 330, PALETTE.danger, 4);
    layer.add([panel, frame]);
    layer.add(this.add.text(cx, 244, '精神值归零 · 要抢救一下吗？', textStyle(32, '#E85D4A', {
      stroke: '#1D2830',
      strokeThickness: 2,
    })).setOrigin(0.5));
    layer.add(this.add.text(cx, 304, '回 60% 精神 · 全屏清弹 · 2.5s 护身 · 难度不回退',
      textStyle(18, '#34434B')).setOrigin(0.5));
    const demo = !isRealAdConfigured();
    layer.add(this.add.text(cx, 344,
      demo ? '当前未开通广告：免费体验复活（每局 1 次）' : '观看激励视频后复活（每局 1 次）',
      textStyle(15, '#713D58')).setOrigin(0.5));
    layer.add(this.add.text(cx, 382, `本局已坚持 ${formatTime(this.sim.elapsed)}`,
      textStyle(20, '#438A9A')).setOrigin(0.5));
    const mkBtn = (x: number, text: string, color: string, fn: () => void) => {
      const b = this.add.text(x, 463, text, textStyle(22, '#FFF4E0', {
        backgroundColor: color,
        stroke: '#1D2830',
        strokeThickness: 2,
        padding: { x: 18, y: 10 },
      })).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerdown', fn);
      layer.add(b);
    };
    mkBtn(cx - 140, demo ? '免费体验复活' : '看广告复活', '#E85D4A', () => this.requestRevive());
    mkBtn(cx + 140, '放弃，查看结算', '#34434B', () => {
      this.closeReviveOverlay();
      this.sim.declineRevive();
      this.handleEvents(this.sim.drainEvents());
    });
    this.reviveOverlay = layer;
  }

  private closeReviveOverlay(): void {
    if (this.reviveOverlay) {
      this.reviveOverlay.destroy(true);
      this.reviveOverlay = undefined;
    }
  }

  private requestRevive(): void {
    if (!this.sim.reviveOffer || this.adPending) return;
    this.adPending = true;
    requestReward('revive').then((res) => {
      this.adPending = false;
      if (res.ok && this.sim.revive()) {
        this.closeReviveOverlay();
        this.sfx.play('upgrade');
        this.bannerText.setText('抢救成功 · 继续搬砖');
        this.bannerTimer = 1.6;
        this.handleEvents(this.sim.drainEvents());
      }
    });
  }

  private requestRefresh(): void {
    if (this.adPending || this.sim.paused || this.sim.dead || this.sim.reviveOffer) return;
    this.adPending = true;
    requestReward('refresh').then((res) => {
      this.adPending = false;
      if (res.ok && this.sim.refreshSupplies()) {
        this.sfx.play('clear');
        this.handleEvents(this.sim.drainEvents());
      }
    });
  }

  private finishRun(): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.closeUpgradeOverlay();
    this.closeReviveOverlay();
    this.touchPointerId = null;
    this.touchVec = { dx: 0, dy: 0 };
    this.clearTouchInput();
    this.floatTexts.forEach((t) => t.destroy());
    this.floatTexts = [];
    this.sfx.play('gameover');
    this.cameras.main.shake(260, 0.01);
    this.time.delayedCall(650, () => {
      this.scene.start('Result', { summary: this.sim.summary() });
    });
  }

  /** 供 E2E / 调试读取当前运行状态 */
  get debugState() {
    return this.sim.snapshot();
  }

  /** 供 E2E 核验控制模式、摇杆尺寸与暂停状态 */
  get debugControls() {
    const c = this.controlGeom();
    return {
      mode: this.controlMode,
      size: this.joystickSize,
      manualPause: this.manualPause,
      radiusCss: c.radiusCss,
      travelCss: c.travelCss,
      knobCss: c.knobCss,
      dpadCss: c.dpadCss,
      pauseVisible: this.pauseBtn?.visible ?? false,
      pauseOverlay: Boolean(this.pauseOverlay),
      settingsOverlay: Boolean(this.settingsOverlay),
    };
  }

  /** 供 E2E 核验画面台词与当前招式一致 */
  get debugQuoteText(): string {
    return this.quoteText.visible ? this.quoteText.text : '';
  }

  /** 供 E2E 核验吃补给 / 受击时的反应气泡 */
  get debugReactionText(): string {
    return this.reactionText?.visible ? this.reactionText.text : '';
  }

  /** 供 E2E 核验 HUD 套组栏位置、主题色与文本渲染分辨率 */
  get debugHud() {
    const resolutions: number[] = [];
    const collect = (list: Phaser.GameObjects.GameObject[]) => {
      for (const obj of list) {
        if (obj instanceof Phaser.GameObjects.Text) resolutions.push(obj.style.resolution ?? 1);
        if (obj instanceof Phaser.GameObjects.Container) collect(obj.list);
      }
    };
    collect(this.children.list);
    return {
      hudHeight: HUD_HEIGHT,
      boundsTop: GAME.BOUNDS.top,
      capsuleTop: SET_ROW_Y,
      capsuleBottom: SET_ROW_Y + SET_CAPSULE_H,
      setColors: SKILL_SETS.map((s) => s.colorHex),
      setLabels: this.setLabels.map((t) => ({
        text: t.text, color: t.style.color, y: t.y, visible: t.visible,
      })),
      minTextResolution: Math.min(...resolutions),
      textCount: resolutions.length,
      fireFlash: this.fireFlash,
      warnText: this.warnText.visible ? this.warnText.text : '',
      hitRadius: GAME.PLAYER.HIT_RADIUS,
      playerDisplayWidth: this.playerSprite.displayWidth,
    };
  }

  /** 仅开发环境用于自动化测试快进模拟，生产构建不可用 */
  debugAdvance(seconds: number): void {
    if (!import.meta.env.DEV) return;
    const steps = Math.round(seconds / GAME.FIXED_DT);
    for (let i = 0; i < steps; i++) {
      if (this.sim.paused || this.sim.dead) break;
      this.sim.invuln = 1;
      this.sim.step(GAME.FIXED_DT, { dx: 0, dy: 0 });
    }
    this.handleEvents(this.sim.drainEvents());
    this.syncSprites();
    this.drawOverlays();
    this.renderHud();
  }

  /** 仅开发环境：设定精神值用于补给回复验收 */
  debugSetSpirit(value: number): void {
    if (!import.meta.env.DEV) return;
    this.sim.spirit = value;
  }

  /** 仅开发环境：强制调度指定招式，用于预警动画与机制验收 */
  debugForceAttack(id: AttackId): void {
    if (!import.meta.env.DEV) return;
    this.sim.scheduleAttack(ATTACK_BY_ID[id], false);
    this.handleEvents(this.sim.drainEvents());
    this.syncSprites();
    this.drawOverlays();
    this.renderHud();
  }

  /** 仅开发环境：在玩家位置放置一枚补给，用于拾取交互验收 */
  debugSpawnPickup(kind: PickupKind): void {
    if (!import.meta.env.DEV) return;
    this.sim.pickups.push({
      id: 990000 + this.sim.pickups.length,
      kind,
      x: this.sim.player.x,
      y: this.sim.player.y,
      remain: GAME.PICKUP.LIFETIME,
      lifetime: GAME.PICKUP.LIFETIME,
    });
    this.sim.step(GAME.FIXED_DT, { dx: 0, dy: 0 });
    this.handleEvents(this.sim.drainEvents());
    this.syncSprites();
    this.drawOverlays();
    this.renderHud();
  }

  /** 仅开发环境：指定三选一卡片，用于升级/套组验收 */
  debugOffer(choices: SkillId[]): void {
    if (!import.meta.env.DEV) return;
    this.sim.pendingChoices = choices;
    this.sim.paused = true;
    this.showUpgradeOverlay(choices);
  }

  /** 仅开发环境：通过真实受击路径触发死亡（跳过复活），用于结算/重开测试 */
  debugForceDeath(): void {
    if (!import.meta.env.DEV) return;
    this.sim.reviveLeft = 0;
    this.sim.spirit = GAME.PLAYER.HIT_DAMAGE;
    this.sim.invuln = 0;
    this.sim.projectiles.push({
      id: 999999, x: this.sim.player.x, y: this.sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      attackId: 'result', icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    this.sim.step(GAME.FIXED_DT, { dx: 0, dy: 0 });
    this.handleEvents(this.sim.drainEvents());
  }

  /** 仅开发环境：以指定招式弹幕命中玩家，用于受击台词验收 */
  debugForceHit(id: AttackId): void {
    if (!import.meta.env.DEV) return;
    const attack = ATTACK_BY_ID[id];
    this.sim.invuln = 0;
    this.sim.barrierTimer = 0;
    this.sim.projectiles.push({
      id: 999998, x: this.sim.player.x, y: this.sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      attackId: id, icon: attack.icon, shortWord: attack.shortWord, angle: 0,
    });
    this.sim.step(GAME.FIXED_DT, { dx: 0, dy: 0 });
    this.handleEvents(this.sim.drainEvents());
    this.syncSprites();
    this.drawOverlays();
    this.renderHud();
  }

  /** 仅开发环境：走真实受击路径触发复活弹窗，用于商业化交互验收 */
  debugForceReviveOffer(): void {
    if (!import.meta.env.DEV) return;
    this.sim.reviveLeft = 1;
    this.sim.spirit = GAME.PLAYER.HIT_DAMAGE;
    this.sim.invuln = 0;
    this.sim.barrierTimer = 0;
    this.sim.cooldowns.set('loss_shield', 99);
    this.sim.projectiles.push({
      id: 999997, x: this.sim.player.x, y: this.sim.player.y,
      baseVx: 0, baseVy: 0, radius: 8, ttl: 6,
      attackId: 'result', icon: 'bullet_question', shortWord: '?', angle: 0,
    });
    this.sim.step(GAME.FIXED_DT, { dx: 0, dy: 0 });
    this.handleEvents(this.sim.drainEvents());
  }

  /** 仅开发环境：直接触发刷新补给 */
  debugForceRefresh(): void {
    if (!import.meta.env.DEV) return;
    this.sim.refreshSupplies();
    this.handleEvents(this.sim.drainEvents());
  }
}
