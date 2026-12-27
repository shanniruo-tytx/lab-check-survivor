/** 运行时生成分享图：仅记录真实本局统计，玩笑字段明确标注 */
import { TAGLINE, type RunSummary } from '../config/quotes';
import { SKILL_BY_ID } from '../config/skills';
import { FONT } from '../ui/PixelUI';

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createShareCanvas(summary: RunSummary, title: string, bestSeconds: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1D2830';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // 像素网格底纹
  ctx.fillStyle = '#26343D';
  for (let x = 0; x < canvas.width; x += 24) {
    for (let y = 0; y < canvas.height; y += 24) {
      if (((x + y) / 24) % 2 === 0) ctx.fillRect(x, y, 24, 24);
    }
  }
  ctx.strokeStyle = '#75C9A5';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.strokeStyle = '#E8DFCD';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);

  ctx.textAlign = 'center';
  ctx.font = `bold 46px ${FONT}`;
  ctx.fillStyle = '#F5B942';
  ctx.fillText('查岗幸存者', 480, 96);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = '#E8DFCD';
  ctx.fillText(TAGLINE, 480, 132);

  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = '#E85D4A';
  ctx.fillText(`称号：${title}`, 480, 192);

  ctx.fillStyle = '#2B3A43';
  ctx.fillRect(120, 220, 720, 124);
  ctx.strokeStyle = '#75C9A5';
  ctx.lineWidth = 3;
  ctx.strokeRect(120, 220, 720, 124);

  ctx.font = `bold 48px ${FONT}`;
  ctx.fillStyle = '#75C9A5';
  ctx.fillText(`生存 ${formatTime(summary.seconds)}`, 480, 278);
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#E8DFCD';
  ctx.fillText(`受击 ${summary.hits} 次   ·   清除弹幕 ${summary.cleared} 发   ·   历史最高 ${formatTime(bestSeconds)}`, 480, 318);

  const entries = summary.skillLevels ?? summary.skills.map((id) => [id, 1] as const);
  const names = entries.map(([id, lv]) => `${SKILL_BY_ID[id]?.name ?? id}${lv > 1 ? `Lv${lv}` : ''}`);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = '#F5B942';
  const sets = (summary.sets ?? []).length ? `  ·  套组 ${(summary.sets ?? []).length}` : '';
  ctx.fillText(names.length ? `本局能力：${names.join(' / ')}${sets}` : '本局能力：无（裸奔到底）', 480, 382);

  ctx.fillStyle = '#713D58';
  ctx.fillRect(170, 410, 620, 52);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = '#E8DFCD';
  ctx.fillText('【玩笑字段 · 纯属虚构，非真实统计】导师查岗次数：∞', 480, 443);

  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#A69A89';
  ctx.fillText('单地图 · 单Boss · 只求活下去 | 原创网页小游戏', 480, 495);
  return canvas;
}

export function downloadShareCard(canvas: HTMLCanvasElement, seconds: number): void {
  const link = document.createElement('a');
  link.download = `查岗幸存者_${formatTime(seconds).replace(':', '分')}秒.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
