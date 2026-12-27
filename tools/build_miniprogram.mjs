/** 将 H5 纯模拟层与像素/音频素材同步到原生小程序工程 */
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mp = resolve(root, 'miniprogram');

mkdirSync(resolve(mp, 'game'), { recursive: true });

await build({
  entryPoints: [resolve(root, 'tools/mp-entry.ts')],
  bundle: true,
  platform: 'neutral',
  format: 'cjs',
  target: ['es2019'],
  outfile: resolve(mp, 'game/sim.js'),
  logLevel: 'warning',
});

// Windows 中文路径下 Node 22 的 fs.cpSync 会触发本地崩溃，改用逐文件复制
function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) copyDir(from, to);
    else copyFileSync(from, to);
  }
}
copyDir(resolve(root, 'public/assets'), resolve(mp, 'assets'));

console.log('miniprogram: sim.js + assets synced');
