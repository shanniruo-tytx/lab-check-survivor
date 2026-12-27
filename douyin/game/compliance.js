/**
 * 抖音小游戏合规层（独立叠加，不侵入 renderer.js，便于按平台最新要求替换）。
 * 1) 《健康游戏忠告》标题、正文、语序、标点严格对齐抖音官方备案示例；
 * 2) 首次进入展示实名/防沉迷提示与隐私政策确认；
 * 3) 官方实名认证与防沉迷组件接入点集中于 ensurePlatformCompliance()，
 *    待开发者后台开通后按抖音最新文档在此接入，不虚构任何 tt API。
 */
const adapter = require('./adapter');

const CONSENT_KEY = 'lab_check_douyin_consent_v1';

// 抖音《小游戏备案高质量申请秘籍》示例原文（半角逗号与 ｡ 与官方示例一致）
const HEALTH_TITLE = '《健康游戏忠告》';
const HEALTH_BODY = '抵制不良游戏,拒绝盗版游戏｡注意自我保护,谨防受骗上当｡适度游戏益脑,沉迷游戏伤身｡合理安排时间,享受健康生活';
const AGE_RATING = '适龄提示：12+';

const CONSENT_TEXT = [
  '本游戏为纯广告休闲小游戏，不含内购与充值。',
  '按国家规定需完成实名认证并接入防沉迷系统，',
  '未成年人仅可在规定时段游玩。',
  '游戏仅在本机保存最高纪录与成就，不上传个人信息。',
];

const PRIVACY_TEXT = [
  '隐私政策（摘要）',
  '1. 本游戏不要求注册账号，不采集姓名、手机号、位置等个人敏感信息。',
  '2. 最高纪录、成就、静音与操作设置仅保存在本机缓存中。',
  '3. 激励视频广告由抖音平台提供，观看行为与奖励发放由平台广告组件处理。',
  '4. 实名认证与防沉迷按国家法规及抖音平台要求执行。',
  '5. 删除小程序即可清除本机游戏数据。',
];

const PANEL = { cream: '#F4EBD9', navy: '#23333E', teal: '#2E7D72', mint: '#4FD1A5', amber: '#F6D35C' };

function hasConsent() {
  try { return adapter.storageGet(CONSENT_KEY) === '1'; } catch (_) { return false; }
}

function grantConsent() {
  try { adapter.storageSet(CONSENT_KEY, '1'); } catch (_) {}
}

/** 平台实名/防沉迷组件统一接入点：后台开通后在此调用官方能力 */
function ensurePlatformCompliance() {
  return Promise.resolve({ ok: true, note: '待按抖音后台要求接入官方实名/防沉迷组件' });
}

function layout(viewW) {
  const V = viewW || 1152;
  const pw = Math.min(760, V - 80);
  const px = (V - pw) / 2;
  const py = 66;
  const ph = 510;
  return {
    px, py, pw, ph,
    agree: { x: px + 44, y: py + ph - 76, w: 300, h: 50 },
    privacy: { x: px + pw - 344, y: py + ph - 76, w: 300, h: 50 },
    back: { x: px + 44, y: py + ph - 76, w: 240, h: 50 },
  };
}

function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function hitTest(x, y, st) {
  const L = layout(st.viewW);
  if (st.complianceScreen === 'consent') {
    if (hit(L.agree, x, y)) return 'compliance_agree';
    if (hit(L.privacy, x, y)) return 'compliance_privacy';
  } else if (st.complianceScreen === 'privacy') {
    if (hit(L.back, x, y)) return 'compliance_back';
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPanel(ctx, L, viewW) {
  ctx.fillStyle = 'rgba(18, 28, 35, 0.82)';
  ctx.fillRect(0, 0, viewW || 1152, 648);
  roundRect(ctx, L.px, L.py, L.pw, L.ph, 12);
  ctx.fillStyle = PANEL.cream;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PANEL.navy;
  ctx.stroke();
}

function drawButton(ctx, r, text, bg) {
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PANEL.navy;
  ctx.stroke();
  ctx.fillStyle = PANEL.navy;
  ctx.font = 'bold 21px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}

function drawHealth(ctx, L, topY) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PANEL.navy;
  ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
  ctx.fillText(HEALTH_TITLE, L.px + L.pw / 2, topY);
  ctx.font = '17px "Microsoft YaHei", sans-serif';
  const lines = wrapText(ctx, HEALTH_BODY, L.pw - 80);
  lines.forEach((line, i) => ctx.fillText(line, L.px + L.pw / 2, topY + 32 + i * 26));
  ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = PANEL.teal;
  ctx.fillText(AGE_RATING, L.px + L.pw / 2, topY + 36 + lines.length * 26);
}

function drawOverlay(ctx, st) {
  if (!st.complianceScreen && st.screen !== 'menu') return;
  ctx.save();
  ctx.setTransform(st.ratio || 1, 0, 0, st.ratio || 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const L = layout(st.viewW);

  if (st.complianceScreen === 'consent') {
    drawPanel(ctx, L, st.viewW);
    ctx.textAlign = 'center';
    ctx.fillStyle = PANEL.navy;
    ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
    ctx.fillText('查岗幸存者 · 进入前须知', L.px + L.pw / 2, L.py + 56);
    drawHealth(ctx, L, L.py + 112);
    ctx.font = '17px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = PANEL.navy;
    CONSENT_TEXT.forEach((line, i) => {
      ctx.textAlign = 'center';
      ctx.fillText(line, L.px + L.pw / 2, L.py + 266 + i * 28);
    });
    drawButton(ctx, L.agree, '同意并继续', PANEL.mint);
    drawButton(ctx, L.privacy, '隐私政策', PANEL.amber);
  } else if (st.complianceScreen === 'privacy') {
    drawPanel(ctx, L, st.viewW);
    ctx.textAlign = 'left';
    ctx.fillStyle = PANEL.navy;
    PRIVACY_TEXT.forEach((line, i) => {
      ctx.font = i === 0 ? 'bold 26px "Microsoft YaHei", sans-serif' : '17px "Microsoft YaHei", sans-serif';
      const lines = wrapText(ctx, line, L.pw - 88);
      lines.forEach((part, j) => ctx.fillText(part, L.px + 44, L.py + 70 + i * 56 + j * 25));
    });
    drawButton(ctx, L.back, '返回', PANEL.mint);
  } else if (st.screen === 'menu') {
    // 菜单常驻角标，保证任何入口页面都能看到健康忠告与适龄提示
    const V = st.viewW || 1152;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(244, 235, 217, 0.86)';
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    ctx.fillText(`${HEALTH_TITLE} ${AGE_RATING}`, V - 18, 28);
  }
  ctx.restore();
}

module.exports = {
  HEALTH_TITLE, HEALTH_BODY, AGE_RATING, CONSENT_TEXT, PRIVACY_TEXT,
  hasConsent, grantConsent, ensurePlatformCompliance,
  layout, hitTest, drawOverlay,
};
