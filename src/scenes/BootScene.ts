import Phaser from 'phaser';
import { BULLET_TEXTURES, PICKUP_TEXTURES, SFX, SHEET_FRAMES, SKILL_TEXTURES, TEXTURES } from '../config/assets';
import { GAME } from '../config/game';
import { FONT, PALETTE, textStyle } from '../ui/PixelUI';

/** 资源预加载与动画定义；缺图时降级为纯色占位，保证核心循环始终可运行 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const label = this.add.text(GAME.WIDTH / 2, GAME.HEIGHT / 2, '正在加载实验室...', textStyle(28, '#E8DFCD'))
      .setOrigin(0.5);
    this.load.on('progress', (p: number) => {
      label.setText(`正在加载实验室... ${Math.floor(p * 100)}%`);
    });

    const base = 'assets';
    this.load.spritesheet(TEXTURES.playerWalk, `${base}/player_walk.png`, SHEET_FRAMES.playerWalk);
    this.load.spritesheet(TEXTURES.playerIdle, `${base}/player_idle.png`, SHEET_FRAMES.playerIdle);
    this.load.spritesheet(TEXTURES.bossP1, `${base}/boss_p1.png`, SHEET_FRAMES.bossP1);
    this.load.spritesheet(TEXTURES.bossP2, `${base}/boss_p2.png`, SHEET_FRAMES.bossP2);
    this.load.spritesheet(TEXTURES.bossP3, `${base}/boss_p3.png`, SHEET_FRAMES.bossP3);

    for (const fx of ['fx_hit', 'fx_shield', 'fx_clear', 'fx_coffee']) {
      this.load.spritesheet(fx, `${base}/${fx}.png`, SHEET_FRAMES.fx);
    }

    for (const key of [
      ...BULLET_TEXTURES, ...PICKUP_TEXTURES, ...SKILL_TEXTURES,
      TEXTURES.uiPanel, TEXTURES.uiPanelCream, TEXTURES.uiCard,
      ...TEXTURES.tiles,
    ]) {
      this.load.image(key, `${base}/${key}.png`);
    }

    for (const sfx of SFX) {
      this.load.audio(sfx, `${base}/sfx_${sfx}.wav`);
    }
    this.load.on('loaderror', (file: { key: string }) => {
      console.warn('[资源缺失]', file.key);
    });
  }

  create(): void {
    this.defineAnimations();
    this.cameras.main.setBackgroundColor('#1D2830');
    if (!this.textures.exists(TEXTURES.uiPanelCream)) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(PALETTE.cream, 1);
      g.fillRect(0, 0, 54, 54);
      g.lineStyle(3, PALETTE.navy, 1);
      g.strokeRect(2, 2, 50, 50);
      g.generateTexture(TEXTURES.uiPanelCream, 54, 54);
      g.destroy();
    }
    this.scene.start('Menu');
  }

  private defineAnimations(): void {
    const dirs = ['down', 'left', 'right', 'up'];
    const makeDirAnims = (sheet: string, prefix: string, framesPerDir: number, frameRate: number, loop: boolean) => {
      if (!this.anims.exists(`${prefix}_${dirs[0]}`)) {
        dirs.forEach((dir, row) => {
          this.anims.create({
            key: `${prefix}_${dir}`,
            frames: this.anims.generateFrameNumbers(sheet, {
              start: row * framesPerDir,
              end: row * framesPerDir + framesPerDir - 1,
            }),
            frameRate,
            repeat: loop ? -1 : 0,
          });
        });
      }
    };
    makeDirAnims(TEXTURES.playerWalk, 'player_walk', 4, 9, true);
    makeDirAnims(TEXTURES.bossP1, 'boss_p1', 4, 6, true);
    makeDirAnims(TEXTURES.bossP2, 'boss_p2', 4, 7, true);
    if (!this.anims.exists('boss_p3_cast')) {
      this.anims.create({
        key: 'boss_p3_cast',
        frames: this.anims.generateFrameNumbers(TEXTURES.bossP3, { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    }
    for (const fx of ['fx_hit', 'fx_shield', 'fx_clear', 'fx_coffee']) {
      if (!this.anims.exists(fx)) {
        this.anims.create({
          key: fx,
          frames: this.anims.generateFrameNumbers(fx, { start: 0, end: 3 }),
          frameRate: 12,
          repeat: 0,
        });
      }
    }
  }
}

export function ensureFontLoaded(): void {
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.load(`bold 24px ${FONT}`).catch(() => undefined);
  }
}
