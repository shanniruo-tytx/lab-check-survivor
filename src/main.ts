import Phaser from 'phaser';
import { GAME } from './config/game';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { PlayScene } from './scenes/PlayScene';
import { ResultScene } from './scenes/ResultScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  backgroundColor: '#1D2830',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    pixelArt: true,
    antialias: false,
  },
  scene: [BootScene, MenuScene, PlayScene, ResultScene],
};

const game = new Phaser.Game(config);

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  webkitEnterFullscreen?: () => void;
};
type OrientationWithLock = ScreenOrientation & { lock?: (orientation: string) => Promise<void> };

/** 在用户手势中尝试全屏 + 锁定横屏并收起地址栏；微信/ios 不支持时静默降级 */
const requestImmersive = (): void => {
  const el = document.documentElement as FullscreenElement;
  const req = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
  if (req && !document.fullscreenElement) {
    try { void Promise.resolve(req()).catch(() => {}); } catch { /* 不支持则忽略 */ }
  } else if (el.webkitEnterFullscreen && !document.fullscreenElement) {
    try { el.webkitEnterFullscreen(); } catch { /* 不支持则忽略 */ }
  }
  const orientation = screen.orientation as OrientationWithLock | undefined;
  if (orientation?.lock) {
    try { void orientation.lock('landscape').catch(() => {}); } catch { /* 不支持则忽略 */ }
  }
  // 触发移动端浏览器收起地址栏，扩大可视区域
  window.scrollTo(0, 1);
  window.setTimeout(() => game.scale.refresh(), 120);
};

for (const id of ['fs-btn', 'rotate-fs-btn']) {
  document.getElementById(id)?.addEventListener('click', (e) => {
    e.stopPropagation();
    requestImmersive();
  });
}

// 触屏设备首次手势自动尝试一次全屏横屏；桌面端不打扰
const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
if (isCoarsePointer) {
  const autoImmersive = (): void => {
    window.removeEventListener('pointerdown', autoImmersive, true);
    requestImmersive();
  };
  window.addEventListener('pointerdown', autoImmersive, true);
}

// iOS Safari 需在用户手势中恢复 AudioContext，否则首次触屏无音效
const resumeAudioOnGesture = (): void => {
  const ctx = (game.sound as unknown as { context?: AudioContext }).context;
  if (ctx && ctx.state === 'suspended') void ctx.resume();
};
window.addEventListener('touchstart', resumeAudioOnGesture, { passive: true });
window.addEventListener('pointerdown', resumeAudioOnGesture, { passive: true });

// 地址栏收放、全屏切换与横竖屏切换后实时刷新画布边界，避免留白或指针偏移
const refreshScale = (): void => { game.scale.refresh(); };
window.addEventListener('resize', refreshScale);
window.visualViewport?.addEventListener('resize', refreshScale);
window.addEventListener('orientationchange', () => {
  window.setTimeout(refreshScale, 150);
});

// 供浏览器自动化测试读取当前场景与运行状态
(window as unknown as { __LAB_GAME__?: Phaser.Game }).__LAB_GAME__ = game;
