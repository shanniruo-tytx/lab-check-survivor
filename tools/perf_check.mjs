/** 生产构建浏览器性能与可用性实测 */
import { chromium } from '@playwright/test';

const URL = process.env.PERF_URL || 'http://127.0.0.1:4173/?seed=123';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(URL);
await page.waitForFunction(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key === 'Menu');
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key === 'Play');
await page.waitForTimeout(3500); // 让弹幕与预警进入活跃状态

const fps = await page.evaluate(() => new Promise((resolve) => {
  let frames = 0;
  const start = performance.now();
  const tick = () => {
    frames++;
    const dt = performance.now() - start;
    if (dt >= 3000) resolve((frames * 1000) / dt);
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}));

const state = await page.evaluate(() => {
  const s = window.__LAB_GAME__.scene.getScene('Play');
  const canvas = document.querySelector('canvas');
  return { hasDebugAdvance: typeof s.debugAdvance === 'function', canvas: canvas ? [canvas.width, canvas.height] : null };
});
console.log(JSON.stringify({ url: URL, fps: Number(fps.toFixed(1)), state, errors }, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
