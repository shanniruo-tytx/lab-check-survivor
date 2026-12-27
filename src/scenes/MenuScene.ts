import Phaser from 'phaser';
import { TEXTURES } from '../config/assets';
import { GAME } from '../config/game';
import { ACHIEVEMENTS, TAGLINE } from '../config/quotes';
import { StorageService } from '../systems/StorageService';
import { formatTime } from '../systems/ShareCard';
import { createButton, createPanel, PALETTE, textStyle } from '../ui/PixelUI';

const S = GAME.WIDTH / 960;
const sx = (v: number) => v * S;
const st = (size: number, color: string, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) =>
  textStyle(size * S, color, extra);

export class MenuScene extends Phaser.Scene {
  private storage = new StorageService();

  constructor() {
    super('Menu');
  }

  create(): void {
    const save = this.storage.load();
    this.cameras.main.setBackgroundColor('#26343D');
    this.drawBackdrop();

    this.add.text(sx(480), sx(96), '查岗幸存者', st(66, '#F5B942', {
      stroke: '#1D2830',
      strokeThickness: 8,
    })).setOrigin(0.5);
    this.add.text(sx(480), sx(146), 'LAB CHECK SURVIVOR', st(16, '#75C9A5', {
      letterSpacing: 4,
    })).setOrigin(0.5);
    this.add.text(sx(480), sx(186), TAGLINE, st(19, '#E8DFCD')).setOrigin(0.5);

    createButton(this, {
      x: sx(480), y: sx(268), w: sx(270), h: sx(62), label: '开始游戏',
      color: PALETTE.danger, onClick: () => this.startGame(),
    });
    createButton(this, {
      x: sx(480),
      y: sx(346),
      w: sx(200),
      h: sx(46),
      label: save.muted ? '音效：关' : '音效：开',
      color: PALETTE.teal,
      onClick: () => {
        const next = this.storage.setMuted(!save.muted);
        this.scene.restart();
        void next;
      },
    });

    createPanel(this, sx(480), sx(432), sx(760), sx(126), TEXTURES.uiPanelCream, 0xffffff, 0.96);
    this.add.text(sx(140), sx(386), `最高纪录：${formatTime(save.bestSeconds)}`, st(22, '#34434B'));
    this.add.text(sx(140), sx(420), `最佳称号：${save.bestTitle}`, st(18, '#713D58'));
    this.add.text(sx(140), sx(454), `成就：${save.achievements.length} / ${ACHIEVEMENTS.length}`, st(16, '#34434B'));
    this.add.text(sx(140), sx(480), 'WASD / 方向键移动 · 拾取补给 · 每30秒三选一 · 只求活下去', st(15, '#34434B'));

    const achNames = ACHIEVEMENTS.map((a) =>
      `${save.achievements.includes(a.id) ? '★' : '☆'} ${a.name}`,
    );
    this.add.text(sx(820), sx(386), '成就一览', st(18, '#34434B')).setOrigin(1, 0);
    this.add.text(sx(820), sx(416), achNames.join('\n'), st(15, '#713D58', {
      lineSpacing: 8,
      align: 'right',
    })).setOrigin(1, 0);

    this.add.text(sx(480), sx(522), '按 Enter / 空格立即开始', st(14, '#A69A89')).setOrigin(0.5);

    const enter = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    const space = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    enter?.on('down', () => this.startGame());
    space?.on('down', () => this.startGame());
  }

  private startGame(): void {
    const params = new URLSearchParams(window.location.search);
    const rawSeed = params.get('seed');
    const seed = rawSeed !== null && Number.isFinite(Number(rawSeed)) ? Number(rawSeed) : undefined;
    const muted = this.storage.load().muted;
    this.scene.start('Play', { seed, muted });
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    g.fillStyle(0xe8dfcd, 0.16);
    for (let x = 0; x < GAME.WIDTH; x += 48) {
      for (let y = 0; y < GAME.HEIGHT; y += 48) {
        if (((x / 48 + y / 48) % 2) === 0) g.fillRect(x, y, 48, 48);
      }
    }
    g.fillStyle(0x34434b, 0.55);
    for (let x = 0; x < GAME.WIDTH; x += 192) {
      g.fillRect(x + 12, 18, 120, 36);
      g.fillRect(x + 30, 10, 52, 28);
      g.fillRect(x + 12, GAME.HEIGHT - 54, 120, 36);
    }
    if (this.textures.exists('tile_plant')) {
      for (const x of [60, GAME.WIDTH - 60]) {
        this.add.image(x, GAME.HEIGHT - 80, 'tile_plant').setAlpha(0.5);
      }
    }
  }
}
