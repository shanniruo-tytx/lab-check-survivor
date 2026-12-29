/** 生成软件著作权申报用「源程序」文档：按每页 50 行、前 30 页 + 后 30 页排版 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'douyin/submit');
mkdirSync(outDir, { recursive: true });

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}

const sources = [
  ...walk(resolve(root, 'src')).sort(),
  resolve(root, 'tools/mp-entry.ts'),
  resolve(root, 'miniprogram/game/renderer.js'),
  resolve(root, 'douyin/game.js'),
  ...['adapter', 'ads', 'audio', 'compliance', 'leaderboard', 'storage']
    .map((n) => resolve(root, `douyin/game/${n}.js`)),
];

/** 与 tools/gen_copyright_pdfs.py 保持一致的显示宽度折行（ASCII 1 单位、中文 2 单位，上限 76） */
function wrapCode(line, maxUnits) {
  const out = [];
  let cur = '', units = 0;
  for (const ch of line) {
    const u = ch.codePointAt(0) < 128 ? 1 : 2;
    if (units + u > maxUnits && cur) { out.push(cur); cur = ''; units = 0; }
    cur += ch;
    units += u;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}

const LINES_PER_PAGE = 50;
const lines = [];
for (const file of sources) {
  const rel = file.slice(root.length + 1).replace(/\\/g, '/');
  lines.push(`// ===== 源文件：${rel} =====`);
  for (const raw of readFileSync(file, 'utf8').replace(/\r?\n$/, '').split(/\r?\n/)) {
    lines.push(...wrapCode(raw.replace(/\t/g, '  '), 76));
  }
}

const totalPages = Math.ceil(lines.length / LINES_PER_PAGE);
const pageIndices = totalPages <= 60
  ? Array.from({ length: totalPages }, (_, i) => i)
  : [...Array.from({ length: 30 }, (_, i) => i), ...Array.from({ length: 30 }, (_, i) => totalPages - 30 + i)];

const chunks = [];
chunks.push('查岗幸存者游戏软件 V1.0 — 源程序');
chunks.push(`著作权人：__________________（填写与抖音主体一致的姓名或企业名称）`);
chunks.push(`源文件总数：${sources.length} 个；总行数：${lines.length}；总页数：${totalPages}`);
chunks.push(totalPages <= 60 ? '提交方式：不足 60 页，提交全部源程序。' : '提交方式：前 30 页 + 后 30 页，共 60 页。');
chunks.push('');
for (const p of pageIndices) {
  chunks.push(`--- 第 ${p + 1} / ${totalPages} 页 ---`);
  for (let i = p * LINES_PER_PAGE; i < Math.min((p + 1) * LINES_PER_PAGE, lines.length); i++) {
    chunks.push(lines[i]);
  }
}

const out = join(outDir, '软著_源程序.txt');
writeFileSync(out, chunks.join('\n') + '\n', 'utf8');
console.log(`copyright source: ${sources.length} files, ${lines.length} lines, ${totalPages} pages -> ${out}`);
