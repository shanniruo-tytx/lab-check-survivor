/** H5 通用菜单浮层：暂停、操作设置、玩法说明、关于与隐私（纯本地，无外链依赖） */
import Phaser from 'phaser';
import { CONTROL_MODES, JOYSTICK_SIZES, controlSizing } from '../config/controls';
import { GAME } from '../config/game';
import { formatTime } from '../systems/ShareCard';
import { StorageService, type LeaderEntry, type SaveData } from '../systems/StorageService';
import { createPanel, drawPixelFrame, PALETTE, textStyle } from './PixelUI';

export interface OverlayHandle {
  destroy(): void;
}

type SceneWithSettings = Phaser.Scene & {
  applyControlSettings?: (data: SaveData) => void;
};

function createLayer(scene: Phaser.Scene, depth = 110): Phaser.GameObjects.Container {
  const layer = scene.add.container(0, 0).setDepth(depth);
  const dim = scene.add.graphics();
  dim.fillStyle(0x11181d, 0.84);
  dim.fillRect(0, 0, GAME.WIDTH, GAME.HEIGHT);
  layer.add(dim);
  return layer;
}

function addText(
  scene: Phaser.Scene, layer: Phaser.GameObjects.Container,
  x: number, y: number, text: string, size: number, color: string,
  opts: { origin?: number; align?: string; wrap?: number; stroke?: boolean } = {},
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, text, textStyle(size, color, {
    resolution: 3,
    ...(opts.wrap ? { wordWrap: { width: opts.wrap }, align: (opts.align as 'left' | 'center' | 'right') ?? 'left' } : {}),
    ...(opts.stroke ? { stroke: '#1D2830', strokeThickness: 3 } : {}),
  })).setOrigin(opts.origin ?? 0.5);
  layer.add(t);
  return t;
}

interface ButtonHandle {
  setActive(active: boolean): void;
  setLabel(text: string): void;
}

function addButton(
  scene: Phaser.Scene, layer: Phaser.GameObjects.Container,
  opts: {
    x: number; y: number; w: number; h: number; label: string;
    color?: number; active?: boolean; fontSize?: number; onClick: () => void;
  },
): ButtonHandle {
  const color = opts.color ?? PALETTE.teal;
  let active = Boolean(opts.active);
  const panel = createPanel(scene, opts.x, opts.y, opts.w, opts.h, 'ui_panel',
    active ? PALETTE.amber : color);
  const label = scene.add.text(opts.x, opts.y, opts.label,
    textStyle(opts.fontSize ?? 19, '#FFF4E0', { resolution: 3 })).setOrigin(0.5);
  layer.add([panel, label]);
  const hit = scene.add.zone(opts.x, opts.y, opts.w, opts.h)
    .setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => panel.setTintFill(active ? PALETTE.amber : color));
  hit.on('pointerout', () => panel.setTint(active ? PALETTE.amber : color));
  hit.on('pointerdown', opts.onClick);
  layer.add(hit);
  return {
    setActive(next: boolean) {
      active = next;
      panel.setTint(active ? PALETTE.amber : color);
    },
    setLabel(text: string) { label.setText(text); },
  };
}

function panelShell(
  scene: Phaser.Scene, layer: Phaser.GameObjects.Container,
  w: number, h: number, accent: number = PALETTE.teal,
): void {
  const cx = GAME.WIDTH / 2;
  const cy = GAME.HEIGHT / 2;
  layer.add(createPanel(scene, cx, cy, w, h, TEXTURE_CREAM, 0xffffff, 0.98));
  const g = scene.add.graphics();
  drawPixelFrame(g, cx - w / 2, cy - h / 2, w, h, accent, 4);
  layer.add(g);
}

const TEXTURE_CREAM = 'ui_panel_cream';

/** 操作设置：模式三选 + 摇杆大小三选 + 实时预览 + 音效 */
export function showSettingsOverlay(scene: Phaser.Scene, onClose: () => void): OverlayHandle {
  const storage = new StorageService();
  let save = storage.load();
  const layer = createLayer(scene);
  // 按钮只创建一次、选择时仅更新高亮与预览：避免重建输入命中表导致快速连点漏触
  panelShell(scene, layer, 800, 540, PALETTE.mint);
  addText(scene, layer, GAME.WIDTH / 2, 96, '操作设置', 32, '#34434B');
  addText(scene, layer, GAME.WIDTH / 2, 144, '操作方式（触屏与键盘可同时使用）', 17, '#713D58');
  const modeBtns = CONTROL_MODES.map((m, i) => addButton(scene, layer, {
    x: 340 + i * 236, y: 186, w: 212, h: 46, label: m.label,
    color: PALETTE.teal, active: save.controlMode === m.id,
    onClick: () => {
      save = storage.setControls(m.id, save.joystickSize);
      (scene as SceneWithSettings).applyControlSettings?.(save);
      refresh();
    },
  }));
  const modeHint = addText(scene, layer, GAME.WIDTH / 2, 228, '', 15, '#438A9A');
  addText(scene, layer, GAME.WIDTH / 2, 272, '摇杆 / 方向键大小（按机型自动适配后再缩放）', 17, '#713D58');
  const sizeBtns = JOYSTICK_SIZES.map((z, i) => addButton(scene, layer, {
    x: 438 + i * 138, y: 314, w: 118, h: 44, label: z.label,
    color: PALETTE.navy, active: save.joystickSize === z.id,
    onClick: () => {
      save = storage.setControls(save.controlMode, z.id);
      (scene as SceneWithSettings).applyControlSettings?.(save);
      refresh();
    },
  }));
  const preview = scene.add.graphics();
  layer.add(preview);
  const sizeHint = addText(scene, layer, GAME.WIDTH / 2, 492, '', 15, '#34434B');
  const muteBtn = addButton(scene, layer, {
    x: 440, y: 548, w: 180, h: 42, label: '',
    color: PALETTE.teal, onClick: () => {
      save = storage.setMuted(!save.muted);
      (scene as SceneWithSettings).applyControlSettings?.(save);
      refresh();
    },
  });
  addButton(scene, layer, {
    x: 712, y: 548, w: 180, h: 42, label: '完成返回',
    color: PALETTE.danger, onClick: onClose,
  });

  const refresh = () => {
    modeBtns.forEach((b, i) => b.setActive(CONTROL_MODES[i].id === save.controlMode));
    sizeBtns.forEach((b, i) => b.setActive(JOYSTICK_SIZES[i].id === save.joystickSize));
    muteBtn.setLabel(save.muted ? '音效：关' : '音效：开');
    modeHint.setText((CONTROL_MODES.find((m) => m.id === save.controlMode) ?? CONTROL_MODES[0]).hint);
    const shortCss = Math.min(scene.scale.displaySize.width, scene.scale.displaySize.height) || 390;
    const sizing = controlSizing(shortCss, save.joystickSize);
    const previewR = Math.min(62, sizing.radiusCss * 0.72);
    const px = GAME.WIDTH / 2;
    const py = 414;
    preview.clear();
    preview.fillStyle(0x0f171c, 0.55);
    preview.lineStyle(2.5, PALETTE.mint, 0.95);
    preview.fillCircle(px, py, previewR);
    preview.strokeCircle(px, py, previewR);
    preview.lineStyle(1, PALETTE.mint, 0.3);
    preview.lineBetween(px - previewR * 0.65, py, px + previewR * 0.65, py);
    preview.lineBetween(px, py - previewR * 0.65, px, py + previewR * 0.65);
    preview.fillStyle(PALETTE.mint, 0.95);
    preview.fillCircle(px + previewR * 0.4, py - previewR * 0.2, previewR * 0.36);
    sizeHint.setText(`底盘直径约 ${Math.round(sizing.radiusCss * 2)} CSS px · 当前屏幕短边 ${Math.round(shortCss)} px`);
  };
  refresh();
  return { destroy: () => layer.destroy(true) };
}

/** 玩法说明 */
export function showHelpOverlay(scene: Phaser.Scene, onClose: () => void): OverlayHandle {
  const layer = createLayer(scene);
  panelShell(scene, layer, 860, 520, PALETTE.amber);
  addText(scene, layer, GAME.WIDTH / 2, 96, '玩法说明', 32, '#34434B');
  const lines = [
    ['目标', '在实验室里躲开导师的查岗弹幕，尽量活得更久。精神值归零即结束。'],
    ['移动', 'WASD / 方向键；触屏可在「操作设置」选择活动摇杆、固定摇杆或四按键。'],
    ['补给', '拾取青绿补给回精神、清弹或获得护身 / 免打扰 / 加速 / 缓弹效果。'],
    ['成长', '每 30 秒三选一能力，可升到 Lv3；凑齐同套 2 / 4 件激活主题协同。'],
    ['抢救', '精神归零时每局可看广告（未开通时免费体验）复活一次；右下角可刷新补给。'],
    ['暂停', '右上角「‖ 暂停」或 Esc / P 键；切出页面会自动暂停，回来继续即可。'],
  ];
  lines.forEach(([k, v], i) => {
    const y = 152 + i * 55;
    addText(scene, layer, 200, y, k, 17, '#E85D4A', { origin: 0 });
    addText(scene, layer, 250, y, v, 16, '#34434B', { origin: 0, wrap: 660 });
  });
  addButton(scene, layer, {
    x: GAME.WIDTH / 2, y: 528, w: 220, h: 44, label: '明白了',
    color: PALETTE.danger, onClick: onClose,
  });
  return { destroy: () => layer.destroy(true) };
}

/** 关于与合规信息：适龄提示、健康游戏忠告、隐私说明 */
export function showAboutOverlay(scene: Phaser.Scene, onClose: () => void): OverlayHandle {
  const layer = createLayer(scene);
  panelShell(scene, layer, 860, 520, PALETTE.navy);
  addText(scene, layer, GAME.WIDTH / 2, 96, '关于与隐私', 32, '#34434B');
  addText(scene, layer, 200, 150, '适龄提示', 17, '#E85D4A', { origin: 0 });
  addText(scene, layer, 326, 150, '8+ · 轻松恶搞向弹幕生存，无付费、无抽卡、无联网对战', 15, '#34434B', { origin: 0 });
  addText(scene, layer, 200, 196, '健康游戏忠告', 17, '#E85D4A', { origin: 0 });
  addText(scene, layer, 326, 196,
    '抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。\n适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。',
    15, '#34434B', { origin: 0, wrap: 580 });
  addText(scene, layer, 200, 274, '隐私说明', 17, '#E85D4A', { origin: 0 });
  addText(scene, layer, 326, 274,
    '本游戏为纯本地单机作品，不注册账号、不收集地理位置或通讯录，\n最高纪录、成就与操作设置仅保存在本机浏览器存储中，不上传服务器。\n激励视频广告位在开发者未配置时不会发起任何广告请求。',
    15, '#34434B', { origin: 0, wrap: 580 });
  addText(scene, layer, 200, 386, '版本信息', 17, '#E85D4A', { origin: 0 });
  addText(scene, layer, 326, 386, '查岗幸存者 V1.0 · Lab Check Survivor · 原创像素风独立小游戏',
    15, '#34434B', { origin: 0 });
  addButton(scene, layer, {
    x: GAME.WIDTH / 2, y: 528, w: 220, h: 44, label: '关闭',
    color: PALETTE.teal, onClick: onClose,
  });
  return { destroy: () => layer.destroy(true) };
}

/** 本机排行榜（纯本地 Top10，不联网；与小程序端口径一致） */
export function showLeaderboardOverlay(
  scene: Phaser.Scene, entries: LeaderEntry[], onClose: () => void,
): OverlayHandle {
  const layer = createLayer(scene);
  panelShell(scene, layer, 760, 540, PALETTE.amber);
  const cx = GAME.WIDTH / 2;
  addText(scene, layer, cx, 104, '本机排行榜', 34, '#34434B');
  addText(scene, layer, cx, 146, '云端未开启 · 仅统计本机成绩，不上传联网', 15, '#713D58');
  const xs = [cx - 290, cx - 140, cx + 40, cx + 230];
  const head = scene.add.graphics();
  head.fillStyle(PALETTE.darkNavy, 1);
  head.fillRect(cx - 330, 172, 660, 36);
  layer.add(head);
  ['名次', '生存时间', '称号', '受击 / 清弹'].forEach((h, i) => addText(scene, layer, xs[i], 190, h, 15, '#FFF4E0'));
  if (!entries.length) {
    addText(scene, layer, cx, 320, '暂无成绩，先活下来再说', 20, '#34434B');
  } else {
    entries.slice(0, 10).forEach((e, i) => {
      const y = 224 + i * 29;
      const row = scene.add.graphics();
      row.fillStyle(i % 2 === 0 ? 0x34434b : 0xffffff, i % 2 === 0 ? 0.1 : 0.35);
      row.fillRect(cx - 330, y, 660, 27);
      layer.add(row);
      addText(scene, layer, xs[0], y + 14, `#${i + 1}`, 15, i === 0 ? '#E85D4A' : '#34434B');
      addText(scene, layer, xs[1], y + 14, formatTime(e.seconds), 15, '#438A9A');
      addText(scene, layer, xs[2], y + 14, e.title || '—', 14, '#713D58');
      addText(scene, layer, xs[3], y + 14, `${e.hits} / ${e.cleared}`, 14, '#34434B');
    });
  }
  addButton(scene, layer, {
    x: cx, y: 548, w: 220, h: 44, label: '返回主菜单',
    color: PALETTE.navy, onClick: onClose,
  });
  return { destroy: () => layer.destroy(true) };
}

export interface PauseCallbacks {
  onResume: () => void;
  onSettings: () => void;
  onHelp: () => void;
  onRestart: () => void;
  onMenu: () => void;
  elapsed: number;
  spirit: number;
  maxSpirit: number;
  auto?: boolean;
}

/** 暂停菜单：继续 / 设置 / 说明 / 重开 / 主菜单 */
export function showPauseOverlay(scene: Phaser.Scene, cb: PauseCallbacks): OverlayHandle {
  const layer = createLayer(scene, 105);
  panelShell(scene, layer, 620, 440, PALETTE.amber);
  addText(scene, layer, GAME.WIDTH / 2, 146, cb.auto ? '已自动暂停' : '游戏暂停', 34, '#34434B');
  addText(scene, layer, GAME.WIDTH / 2, 194,
    `坚持 ${formatTime(cb.elapsed)} · 精神值 ${cb.spirit}/${cb.maxSpirit}`, 17, '#713D58');
  addButton(scene, layer, {
    x: 430, y: 262, w: 220, h: 50, label: '继续游戏 (Esc)',
    color: PALETTE.danger, onClick: cb.onResume,
  });
  addButton(scene, layer, {
    x: 722, y: 262, w: 220, h: 50, label: '操作设置',
    color: PALETTE.teal, onClick: cb.onSettings,
  });
  addButton(scene, layer, {
    x: 430, y: 330, w: 220, h: 46, label: '重新开始',
    color: PALETTE.navy, onClick: cb.onRestart,
  });
  addButton(scene, layer, {
    x: 722, y: 330, w: 220, h: 46, label: '玩法说明',
    color: PALETTE.teal, onClick: cb.onHelp,
  });
  addButton(scene, layer, {
    x: GAME.WIDTH / 2, y: 404, w: 220, h: 44, label: '返回主菜单',
    color: PALETTE.navy, onClick: cb.onMenu,
  });
  return { destroy: () => layer.destroy(true) };
}
