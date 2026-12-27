/** 统一像素风 UI 构建：9-slice 面板/按钮 + 中文运行时文本 */
import Phaser from 'phaser';

export const PALETTE = {
  cream: 0xe8dfcd,
  warmGrey: 0xa69a89,
  navy: 0x34434b,
  darkNavy: 0x1d2830,
  teal: 0x438a9a,
  purple: 0x713d58,
  danger: 0xe85d4a,
  amber: 0xf5b942,
  mint: 0x75c9a5,
} as const;

export const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';

export function textStyle(size: number, color = '#E8DFCD', extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    fontStyle: 'bold' as const,
    // 以 2x 分辨率绘制文字纹理：pixelArt 最近邻放大时保留完整字形细节，避免小号中文发糊
    resolution: 2,
    ...extra,
  };
}

export interface ButtonOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color?: number;
  onClick: () => void;
}

/** 创建 9-slice 面板；x/y 为面板中心 */
export function createPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  texture = 'ui_panel_cream',
  tint = 0xffffff,
  alpha = 1,
): Phaser.GameObjects.NineSlice {
  return scene.add.nineslice(x, y, texture, undefined, w, h, 18, 18, 18, 18)
    .setOrigin(0.5)
    .setTint(tint)
    .setAlpha(alpha);
}

export function createButton(scene: Phaser.Scene, opts: ButtonOptions): Phaser.GameObjects.Container {
  const color = opts.color ?? PALETTE.teal;
  const panel = createPanel(scene, 0, 0, opts.w, opts.h, 'ui_panel', color);
  const label = scene.add.text(0, 0, opts.label, textStyle(20, '#F6F0E2'))
    .setOrigin(0.5);
  const container = scene.add.container(opts.x, opts.y, [panel, label]);
  container.setSize(opts.w, opts.h);
  container.setInteractive({ useHandCursor: true });
  container.on('pointerover', () => {
    panel.setTintFill(color);
    label.setScale(1.05);
  });
  container.on('pointerout', () => {
    panel.setTint(color);
    label.setScale(1);
  });
  container.on('pointerdown', () => {
    label.setScale(0.96);
    opts.onClick();
  });
  container.on('pointerup', () => label.setScale(1.05));
  return container;
}

export function drawPixelFrame(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number, thickness = 3): void {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, thickness);
  g.fillRect(x, y + h - thickness, w, thickness);
  g.fillRect(x, y, thickness, h);
  g.fillRect(x + w - thickness, y, thickness, h);
}
