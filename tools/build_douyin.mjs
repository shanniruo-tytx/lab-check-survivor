/** 将 H5 纯模拟层、Canvas 渲染器与原创素材同步到抖音小游戏工程 */
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dy = resolve(root, 'douyin');

mkdirSync(resolve(dy, 'game'), { recursive: true });
mkdirSync(resolve(dy, 'assets'), { recursive: true });

await build({
  entryPoints: [resolve(root, 'tools/mp-entry.ts')],
  bundle: true,
  platform: 'neutral',
  format: 'cjs',
  target: ['es2019'],
  outfile: resolve(dy, 'game/sim.js'),
  logLevel: 'warning',
});

// Windows 中文路径下 Node 22 的 fs.cpSync 会触发本地崩溃，沿用逐文件复制
function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) copyDir(from, to);
    else copyFileSync(from, to);
  }
}
copyDir(resolve(root, 'public/assets'), resolve(dy, 'assets'));

// 复用小程序 Canvas 渲染器，仅把离屏画布创建切换到抖音 tt 适配层
const srcRenderer = readFileSync(resolve(root, 'miniprogram/game/renderer.js'), 'utf8');
const needleHead = "if (typeof wx.createOffscreenCanvas !== 'function') return null;";
const needleCreate = "const offscreen = wx.createOffscreenCanvas({ type: '2d', width: W, height: GAME.HEIGHT });";
if (!srcRenderer.includes(needleHead) || !srcRenderer.includes(needleCreate)) {
  throw new Error('renderer.js 离屏画布锚点已变化，请手动核对抖音适配');
}
let outRenderer = "'use strict';\nconst ttAdapter = require('./adapter');\n" + srcRenderer
  .replace(needleHead, 'const offscreen = ttAdapter.createOffscreenCanvas(W, GAME.HEIGHT);\n  if (!offscreen) return null;')
  .replace(needleCreate, '');
if (outRenderer.includes('wx.')) throw new Error('renderer.js 仍残留 wx.* 调用');
writeFileSync(resolve(dy, 'game/renderer.js'), outRenderer, 'utf8');

console.log('douyin: sim.js + renderer.js + 63 PNG + 9 WAV synced');
