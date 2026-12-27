import Phaser from 'phaser';
import { TEXTURES } from '../config/assets';
import { GAME } from '../config/game';
import { ACHIEVEMENTS, achievementsFor, titleFor, type RunSummary } from '../config/quotes';
import { SET_BY_ID, SKILL_BY_ID } from '../config/skills';
import { StorageService } from '../systems/StorageService';
import { createShareCanvas, downloadShareCard, formatTime } from '../systems/ShareCard';
import { createButton, createPanel, PALETTE, textStyle } from '../ui/PixelUI';

const S = GAME.WIDTH / 960;
const sx = (v: number) => v * S;
const st = (size: number, color: string, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) =>
  textStyle(size * S, color, extra);

export class ResultScene extends Phaser.Scene {
  private storage = new StorageService();

  constructor() {
    super('Result');
  }

  create(data: { summary: RunSummary }): void {
    const summary = data.summary;
    const title = titleFor(summary);
    const newAchievements = achievementsFor(summary);
    const { data: save, isNewBest } = this.storage.recordRun(summary, newAchievements);

    this.cameras.main.setBackgroundColor('#1D2830');
    const bg = this.add.graphics();
    bg.fillStyle(0x34434b, 0.35);
    for (let x = 0; x < GAME.WIDTH; x += 48) {
      for (let y = 0; y < GAME.HEIGHT; y += 48) {
        if (((x + y) / 48) % 2 === 0) bg.fillRect(x, y, 48, 48);
      }
    }

    createPanel(this, sx(480), sx(270), sx(820), sx(472), TEXTURES.uiPanelCream, 0xffffff, 0.98);

    this.add.text(sx(480), sx(86), isNewBest ? '新纪录！查岗仍在继续' : '精神值归零',
      st(38, isNewBest ? '#E85D4A' : '#713D58', { stroke: '#1D2830', strokeThickness: 3 }))
      .setOrigin(0.5);
    this.add.text(sx(480), sx(140), `称号：${title}`, st(26, '#713D58')).setOrigin(0.5);

    this.add.text(sx(480), sx(200), formatTime(summary.seconds), st(64, '#438A9A')).setOrigin(0.5);
    this.add.text(sx(480), sx(248), '生存时间', st(15, '#34434B')).setOrigin(0.5);

    this.add.text(sx(240), sx(300), `受击 ${summary.hits} 次`, st(20, '#34434B')).setOrigin(0.5);
    this.add.text(sx(480), sx(300), `清除弹幕 ${summary.cleared} 发`, st(20, '#34434B')).setOrigin(0.5);
    this.add.text(sx(720), sx(300), `最高纪录 ${formatTime(save.bestSeconds)}`, st(20, '#34434B')).setOrigin(0.5);

    const entries = summary.skillLevels ?? summary.skills.map((id) => [id, 1] as const);
    const names = entries.map(([id, lv]) => `${SKILL_BY_ID[id]?.name ?? id}${lv > 1 ? ` Lv${lv}` : ''}`);
    this.add.text(sx(480), sx(338), names.length ? `本局能力：${names.join(' / ')}` : '本局能力：无',
      st(16, '#713D58', { wordWrap: { width: sx(740) }, align: 'center' })).setOrigin(0.5, 0);

    const sets = (summary.sets ?? []).map((id) => SET_BY_ID[id]?.name ?? id);
    this.add.text(sx(480), sx(368), sets.length ? `激活套组：${sets.join(' / ')}` : '凑齐同套 2 / 4 件可激活套组协同',
      st(15, '#438A9A')).setOrigin(0.5);

    const unlocked = newAchievements
      .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name)
      .filter((n): n is string => Boolean(n));
    this.add.text(sx(480), sx(396), unlocked.length ? `本局解锁成就：${unlocked.join('、')}` : '继续坚持可解锁更多成就',
      st(15, '#34434B')).setOrigin(0.5);

    createButton(this, {
      x: sx(285), y: sx(446), w: sx(200), h: sx(52), label: '立即重开 (R)',
      color: PALETTE.danger, onClick: () => this.restart(),
    });
    createButton(this, {
      x: sx(520),
      y: sx(446),
      w: sx(200),
      h: sx(52),
      label: '保存分享图',
      color: PALETTE.teal,
      onClick: () => {
        const canvas = createShareCanvas(summary, title, save.bestSeconds);
        downloadShareCard(canvas, summary.seconds);
      },
    });
    createButton(this, {
      x: sx(755), y: sx(446), w: sx(150), h: sx(52), label: '主菜单',
      color: PALETTE.navy, onClick: () => this.scene.start('Menu'),
    });

    const r = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    const space = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    r?.on('down', () => this.restart());
    space?.on('down', () => this.restart());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.removeAllListeners();
    });
  }

  private restart(): void {
    const muted = this.storage.load().muted;
    this.scene.start('Play', { muted });
  }
}
