/** 原生小程序 Canvas 2D 渲染器：复用 H5 模拟层快照与同一套像素素材 */
const C = require('./sim');
const {
  GAME, ATTACK_BY_ID, PICKUP_BY_ID, SKILLS, SKILL_BY_ID, SKILL_SETS, SET_BY_ID,
  setCount, DIFFICULTY, ACHIEVEMENTS, TAGLINE,
} = C;

const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const P = {
  cream: '#E8DFCD', warmGrey: '#A69A89', navy: '#34434B', darkNavy: '#1D2830',
  teal: '#438A9A', purple: '#713D58', danger: '#E85D4A', amber: '#F5B942', mint: '#75C9A5',
};
const HUD_HEIGHT = 100;
const SET_ROW_Y = 68;
const SET_CAPSULE_W = 366;
const SET_CAPSULE_H = 28;

function hex(n) { return `#${(`000000${n.toString(16)}`).slice(-6)}`; }
function rgba(n, a) {
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function clamped(v, a, b) { return Math.max(a, Math.min(b, v)); }

function label(ctx, str, x, y, size, color, align = 'left', strokeColor = null, strokeWidth = 0) {
  ctx.save();
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (strokeColor && strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function rect(ctx, x, y, w, h, fill, stroke = null, lw = 1) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
}

function circle(ctx, x, y, r, fill, stroke = null, lw = 1) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function line(ctx, x1, y1, x2, y2, color, lw = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function frame(ctx, x, y, w, h, color, lw = 3) {
  rect(ctx, x, y, w, h, null, color, lw);
  rect(ctx, x + 5, y + 5, w - 10, h - 10, null, rgba(0x1d2830, 0.35), 1);
}

function drawImage(ctx, images, key, x, y, w = 32, h = 32, alpha = 1) {
  const img = images[key];
  if (!img) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  ctx.restore();
}

/** 精灵表为「每行 4 帧、每列 1 方向」：row=方向(0..3)，frameIdx=帧(0..3) */
function drawSheet(ctx, images, key, row, frameIdx, x, y, cell, alpha = 1) {
  const img = images[key];
  if (!img || !img.width || !img.height) return;
  const cols = Math.max(1, Math.floor(img.width / cell));
  const sx = (frameIdx % cols) * cell;
  const sy = row * cell;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, sx, sy, cell, cell, x - cell / 2, y - cell * 0.78, cell, cell);
  ctx.restore();
}

function button(ctx, b, text, color, enabled = true, size = 22) {
  ctx.save();
  ctx.globalAlpha = enabled ? 1 : 0.55;
  rect(ctx, b.x, b.y, b.w, b.h, rgba(color, 0.92), P.cream, 3);
  rect(ctx, b.x + 4, b.y + 4, b.w - 8, 5, rgba(0xffffff, 0.22));
  label(ctx, text, b.x + b.w / 2, b.y + b.h / 2, size, '#FFF4E0', 'center');
  ctx.restore();
}

/** UI 命中区域（与绘制严格共用；按实际逻辑视口宽度 viewW 对齐） */
function viewUI(viewW) {
  const V = viewW || GAME.WIDTH;
  const cx = V / 2;
  return {
    start: { x: cx - 180, y: 240, w: 360, h: 60 },
    muteMenu: { x: cx - 180, y: 308, w: 360, h: 40 },
    controlMenu: { x: cx - 180, y: 356, w: 360, h: 40 },
    rankMenu: { x: cx - 180, y: 404, w: 360, h: 40 },
    pausePlay: { x: V - 76, y: 12, w: 66, h: 34 },
    mutePlay: { x: V - 148, y: 12, w: 66, h: 34 },
    controlPlay: { x: V - 220, y: 12, w: 66, h: 34 },
    refreshPlay: { x: V - 310, y: 12, w: 84, h: 34 },
    reviveAd: { x: cx - 264, y: 432, w: 248, h: 62 },
    reviveGiveUp: { x: cx + 16, y: 432, w: 248, h: 62 },
    rankBack: { x: cx - 120, y: 548, w: 240, h: 56 },
    card: [0, 1, 2].map((i) => ({ x: cx + (i - 1) * 300 - 132, y: 190, w: 264, h: 340 })),
    retry: { x: cx - 336, y: 520, w: 240, h: 62 },
    backMenu: { x: cx + 96, y: 520, w: 240, h: 62 },
    // 暂停菜单
    pauseResume: { x: cx - 270, y: 236, w: 240, h: 54 },
    pauseSettings: { x: cx + 30, y: 236, w: 240, h: 54 },
    pauseRestart: { x: cx - 270, y: 308, w: 240, h: 50 },
    pauseHelp: { x: cx + 30, y: 308, w: 240, h: 50 },
    pauseMenu: { x: cx - 120, y: 382, w: 240, h: 48 },
    // 设置 / 帮助面板
    setMode: [0, 1, 2].map((i) => ({ x: cx - 310 + i * 210, y: 188, w: 196, h: 48 })),
    setSize: [0, 1, 2].map((i) => ({ x: cx - 210 + i * 144, y: 302, w: 128, h: 46 })),
    setMute: { x: cx - 230, y: 508, w: 200, h: 46 },
    setBack: { x: cx + 30, y: 508, w: 200, h: 46 },
    helpBack: { x: cx - 120, y: 520, w: 240, h: 52 },
  };
}
const UI = viewUI(GAME.WIDTH);

const CONTROL_LABELS = { floating: '活动摇杆', fixed: '固定摇杆', dpad: '四按键' };
const SIZE_LABELS = { small: '小', medium: '中', large: '大' };

/** 操作控件几何：复用三端共享配置，按屏幕短边与用户档位自适应 */
function controlGeometry(st) {
  const s = st.stageScale || 1;
  const g = C.controlGeometry({
    shortCss: Number(st.shortSide) || GAME.HEIGHT * s,
    cssPerUnit: s,
    mode: st.controlMode || 'floating',
    size: st.joystickSize || 'medium',
    worldHeight: GAME.HEIGHT,
  });
  return {
    mode: g.mode, size: g.size, s,
    radiusCss: g.radiusCss, btnCss: g.dpadCss,
    knobCss: g.knobCss, travelCss: g.travelCss, deadCss: g.deadCss,
    fixed: g.fixed,
    dpad: g.dpadButtons,
  };
}

function hitControl(x, y, st) {
  const g = controlGeometry(st);
  if (g.mode === 'fixed') {
    const d = Math.hypot(x - g.fixed.cx, y - g.fixed.cy);
    return d <= g.fixed.grabR ? 'stick' : null;
  }
  if (g.mode === 'dpad') {
    const b = C.hitDpadButton({ cssPerUnit: g.s, dpadButtons: g.dpad }, x, y);
    return b ? b.dir : null;
  }
  return 'floating';
}

function hit(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

const DESK_SPOTS = [
  [1, 2, 'tile_desk'], [2, 2, 'tile_monitor'], [3, 2, 'tile_desk'], [4, 2, 'tile_chair'],
  [6, 2, 'tile_whiteboard'], [7, 2, 'tile_whiteboard'],
  [10, 2, 'tile_whiteboard'], [11, 2, 'tile_whiteboard'], [13, 2, 'tile_desk'], [14, 2, 'tile_monitor'],
  [16, 2, 'tile_desk'], [17, 2, 'tile_monitor'], [18, 2, 'tile_desk'],
  [20, 2, 'tile_server'], [21, 2, 'tile_server'], [20, 3, 'tile_server'], [21, 3, 'tile_server'],
  [20, 4, 'tile_cabinet'], [21, 4, 'tile_cabinet'], [20, 5, 'tile_server'], [21, 5, 'tile_server'],
  [1, 4, 'tile_cabinet'], [1, 5, 'tile_whiteboard'], [1, 7, 'tile_plant'], [1, 8, 'tile_trash'],
  [21, 7, 'tile_plant'], [21, 8, 'tile_box'],
  [1, 11, 'tile_desk'], [2, 11, 'tile_monitor'], [3, 11, 'tile_keyboard'], [4, 11, 'tile_chair'],
  [6, 12, 'tile_desk'], [7, 12, 'tile_monitor'], [8, 12, 'tile_chair'],
  [10, 12, 'tile_chair'], [11, 12, 'tile_desk'], [12, 12, 'tile_monitor'],
  [14, 12, 'tile_box'], [15, 12, 'tile_desk'], [16, 12, 'tile_monitor'],
  [18, 12, 'tile_desk'], [19, 12, 'tile_monitor'], [20, 12, 'tile_chair'],
  [11, 0, 'tile_door'], [12, 0, 'tile_window'], [13, 0, 'tile_ac'], [14, 0, 'tile_ac'],
  [1, 3, 'tile_outlet'], [21, 6, 'tile_outlet'],
];

let cachedMap = null;
let cachedMapW = 0;
function getLabMap(images, viewW) {
  const W = viewW || GAME.WIDTH;
  if (cachedMap && cachedMapW === W) return cachedMap;
  if (typeof wx.createOffscreenCanvas !== 'function') return null;
  try {
    const offscreen = wx.createOffscreenCanvas({ type: '2d', width: W, height: GAME.HEIGHT });
    const g = offscreen.getContext('2d');
    g.imageSmoothingEnabled = false;
    const tile = 48;
    const cols = Math.ceil(W / tile);
    const rows = Math.ceil(GAME.HEIGHT / tile);
    const baseCols = Math.ceil(GAME.WIDTH / tile);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const border = r === 0 || c === 0 || c === cols - 1 || r === rows - 1;
        const key = border ? (r === 0 ? 'tile_wall_top' : 'tile_wall')
          : ((c + r) % 2 === 0 ? 'tile_floor_a' : 'tile_floor_b');
        if (images[key]) g.drawImage(images[key], c * tile, r * tile, tile, tile);
      }
    }
    for (const [c, r, key] of DESK_SPOTS) {
      if (images[key]) g.drawImage(images[key], c * tile, r * tile, tile, tile);
      // 扩展出的右侧区域镜像部分家具，避免大片空地板
      const mc = cols - 1 - c;
      if (mc >= baseCols && c >= 1 && c <= 10 && images[key]) {
        g.drawImage(images[key], mc * tile, r * tile, tile, tile);
      }
    }
    rect(g, GAME.BOUNDS.left, GAME.BOUNDS.top,
      W - 72, GAME.BOUNDS.bottom - GAME.BOUNDS.top,
      null, rgba(0xa69a89, 0.5), 2);
    cachedMap = offscreen;
    cachedMapW = W;
    return offscreen;
  } catch (_) {
    return null;
  }
}

function createRenderer(ctx, images) {
  ctx.imageSmoothingEnabled = false;

  function drawProjectileTelegraph(s, t, progress, flash) {
    const cfg = t.attack.projectile;
    if (!cfg) return;
    const border = t.attack.color;
    const alpha = 0.5 + 0.45 * progress * flash;
    const B = GAME.BOUNDS;

    if (cfg.pattern === 'edge_wall' && t.edge && t.gapCenter !== undefined) {
      const thick = 26;
      const horizontal = t.edge === 'top' || t.edge === 'bottom';
      const bx = horizontal ? B.left : (t.edge === 'left' ? B.left : B.right - thick);
      const by = horizontal ? (t.edge === 'top' ? B.top : B.bottom - thick) : B.top;
      const bw = horizontal ? B.right - B.left : thick;
      const bh = horizontal ? thick : B.bottom - B.top;
      const gaps = cfg.gaps || 2;
      const gapWidth = cfg.gapWidth || 96;
      rect(ctx, bx, by, bw, bh, rgba(border, 0.14 + 0.26 * progress), rgba(border, alpha), 2);
      for (let i = 0; i < 10; i++) {
        const phase = (s.elapsed * 2 + i * 0.1) % 1;
        rect(ctx, horizontal ? bx + phase * bw : bx, horizontal ? by : by + phase * bh,
          horizontal ? 8 : bw, horizontal ? bh : 8, rgba(border, 0.22 + 0.25 * flash));
      }
      for (let i = 0; i < gaps; i++) {
        const gc = t.gapCenter + (gaps === 1 ? 0 : (i - (gaps - 1) / 2) * 150);
        if (horizontal) {
          rect(ctx, gc - gapWidth / 2, by, gapWidth, thick, rgba(0x75c9a5, 0.35 + 0.3 * flash));
          line(ctx, gc - gapWidth / 2, by - 4, gc - gapWidth / 2, by + thick + 4, rgba(0x75c9a5, 0.9), 2);
          line(ctx, gc + gapWidth / 2, by - 4, gc + gapWidth / 2, by + thick + 4, rgba(0x75c9a5, 0.9), 2);
        } else {
          rect(ctx, bx, gc - gapWidth / 2, thick, gapWidth, rgba(0x75c9a5, 0.35 + 0.3 * flash));
          line(ctx, bx - 4, gc - gapWidth / 2, bx + thick + 4, gc - gapWidth / 2, rgba(0x75c9a5, 0.9), 2);
          line(ctx, bx - 4, gc + gapWidth / 2, bx + thick + 4, gc + gapWidth / 2, rgba(0x75c9a5, 0.9), 2);
        }
      }
      return;
    }
    if (cfg.pattern === 'gap_wall' && t.gapCenter !== undefined) {
      const gapWidth = cfg.gapWidth || 120;
      rect(ctx, B.left, B.top, B.right - B.left, 24, rgba(border, 0.14 + 0.26 * progress));
      rect(ctx, t.gapCenter - gapWidth / 2, B.top, gapWidth, 24, rgba(0x75c9a5, 0.4 + 0.3 * flash));
      line(ctx, B.left, B.top + 24, t.gapCenter - gapWidth / 2, B.top + 24, rgba(border, alpha), 2);
      line(ctx, t.gapCenter + gapWidth / 2, B.top + 24, B.right, B.top + 24, rgba(border, alpha), 2);
      for (let x = B.left; x < B.right; x += 28) {
        if (Math.abs(x - t.gapCenter) < gapWidth / 2) continue;
        rect(ctx, x, B.top + 4, 12, 4, rgba(border, 0.35 + 0.3 * flash));
      }
      return;
    }
    if (cfg.pattern === 'ring' || cfg.pattern === 'spiral' || cfg.pattern === 'aura_pulse') {
      const r = 24 + progress * 104;
      const inner = Math.max(12, 96 - progress * 70);
      circle(ctx, s.boss.x, s.boss.y, r, null, rgba(border, alpha), 3);
      circle(ctx, s.boss.x, s.boss.y, inner, null, rgba(border, 0.35 + 0.35 * flash), 2);
      for (let i = 0; i < 8; i++) {
        const a = t.aimAngle + (i / 8) * Math.PI * 2;
        line(ctx, s.boss.x + Math.cos(a) * (r - 10), s.boss.y + Math.sin(a) * (r - 10),
          s.boss.x + Math.cos(a) * (r + 8), s.boss.y + Math.sin(a) * (r + 8), rgba(P.amber, 0.5 + 0.4 * flash), 2);
      }
      return;
    }

    const spread = (cfg.spreadDeg * Math.PI) / 180;
    const angles = cfg.pattern === 'fan' ? [-spread / 2, 0, spread / 2] : [0];
    const snipe = cfg.pattern === 'snipe';
    for (const offset of angles) {
      const a = t.aimAngle + offset;
      ctx.save();
      ctx.setLineDash([14, 12]);
      line(ctx, s.boss.x + Math.cos(a) * 24, s.boss.y + Math.sin(a) * 24,
        s.boss.x + Math.cos(a) * 1200, s.boss.y + Math.sin(a) * 1200,
        rgba(border, snipe ? 0.45 + 0.5 * progress : alpha), snipe ? 5 : 3);
      ctx.restore();
      const pulse = 40 + ((s.elapsed * 520) % 520);
      circle(ctx, s.boss.x + Math.cos(a) * pulse, s.boss.y + Math.sin(a) * pulse,
        snipe ? 5 : 3, rgba('#FFF4E0', 0.35 + 0.55 * progress));
    }
    if (cfg.pattern === 'boomerang') {
      const dist = (cfg.speed || 180) * (cfg.turnAt || 0.95);
      const tx = s.boss.x + Math.cos(t.aimAngle) * dist;
      const ty = s.boss.y + Math.sin(t.aimAngle) * dist;
      circle(ctx, tx, ty, 12 + (1 - progress) * 10, null, rgba(border, 0.55 + 0.4 * flash), 2);
      line(ctx, tx - 10, ty, tx + 10, ty, rgba(border, 0.8), 2);
      line(ctx, tx, ty - 10, tx, ty + 10, rgba(border, 0.8), 2);
    } else {
      const lockR = (snipe ? 22 : 10) + (1 - progress) * 14;
      circle(ctx, t.targetX, t.targetY, lockR, null, rgba(border, 0.55 + 0.4 * flash), snipe ? 3 : 2);
      circle(ctx, t.targetX, t.targetY, Math.max(4, lockR * progress), null, rgba(border, 0.8), 2);
      line(ctx, t.targetX - 14, t.targetY, t.targetX + 14, t.targetY, rgba(border, 0.8), 2);
      line(ctx, t.targetX, t.targetY - 14, t.targetX, t.targetY + 14, rgba(border, 0.8), 2);
      if (cfg.pattern === 'homing') {
        circle(ctx, t.targetX, t.targetY, 22 + progress * 10, null, rgba(border, 0.45 + 0.4 * flash), 2);
        circle(ctx, t.targetX, t.targetY, 34 + progress * 12, null, rgba(border, 0.35 + 0.4 * flash), 2);
      }
    }
  }

  function drawPlay(st) {
    const s = st.snapshot;
    const V = st.viewW || GAME.WIDTH;
    const flash = 0.55 + 0.45 * Math.sin(s.elapsed * 22);

    const labMap = getLabMap(images, V);
    if (labMap) {
      ctx.drawImage(labMap, 0, 0);
    } else {
      const tile = 48;
      const cols = Math.ceil(V / tile);
      const rows = Math.ceil(GAME.HEIGHT / tile);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const border = r === 0 || c === 0 || c === cols - 1 || r === rows - 1;
          const key = border ? (r === 0 ? 'tile_wall_top' : 'tile_wall')
            : ((c + r) % 2 === 0 ? 'tile_floor_a' : 'tile_floor_b');
          if (images[key]) ctx.drawImage(images[key], c * tile, r * tile, tile, tile);
        }
      }
      for (const [c, r, key] of DESK_SPOTS) {
        if (images[key]) ctx.drawImage(images[key], c * tile, r * tile, tile, tile);
      }
      rect(ctx, GAME.BOUNDS.left, GAME.BOUNDS.top,
        GAME.BOUNDS.right - GAME.BOUNDS.left, GAME.BOUNDS.bottom - GAME.BOUNDS.top,
        null, rgba(0xa69a89, 0.5), 2);
    }

    // 预警：Boss 脚下收缩蓄力环 + 进度弧 + 招式名
    const latest = s.telegraphs[s.telegraphs.length - 1];
    if (latest) {
      const p = 1 - latest.remain / latest.duration;
      const col = latest.attack.color;
      const r = 14 + (1 - p) * 22;
      circle(ctx, s.boss.x, s.boss.y, r, null, rgba(col, 0.55 + 0.4 * flash), 3);
      ctx.beginPath();
      ctx.arc(s.boss.x, s.boss.y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.strokeStyle = '#FFF4E0';
      ctx.lineWidth = 3;
      ctx.stroke();
      label(ctx, `蓄力 · ${latest.attack.name}`, s.boss.x, s.boss.y + 28, 16,
        latest.attack.colorHex, 'center', P.darkNavy, 4);
    }

    // 导师自身近身压迫圈
    if (s.auraActive) {
      const pulse = Math.sin(s.elapsed * 9) * 3;
      circle(ctx, s.boss.x, s.boss.y, 38 + pulse,
        rgba(0xd95fa8, 0.12 + 0.06 * flash), rgba(0xd95fa8, 0.55 + 0.3 * flash), 2);
    }

    for (const t of s.telegraphs) {
      const progress = 1 - t.remain / t.duration;
      const border = t.attack.color;
      if (t.attack.kind === 'projectile') {
        drawProjectileTelegraph(s, t, progress, flash);
      } else if (t.attack.zone && t.attack.zone.shape === 'circle') {
        const radius = t.attack.zone.radius || 55;
        const cx = clamped(t.targetX, GAME.BOUNDS.left + radius, GAME.BOUNDS.right - radius);
        const cy = clamped(t.targetY, GAME.BOUNDS.top + radius, GAME.BOUNDS.bottom - radius);
        circle(ctx, cx, cy, radius, rgba(border, 0.1 + 0.24 * progress), rgba(border, 0.6 + 0.4 * flash), 3);
        circle(ctx, cx, cy, radius * progress, rgba(border, 0.3));
        for (let i = 0; i < 8; i++) {
          const a = s.elapsed * 1.6 + (i / 8) * Math.PI * 2;
          line(ctx, cx + Math.cos(a) * (radius - 10), cy + Math.sin(a) * (radius - 10),
            cx + Math.cos(a) * (radius + 6), cy + Math.sin(a) * (radius + 6),
            rgba(border, 0.45 + 0.4 * flash), 2);
        }
        if ((t.attack.zone.effect || 'damage') === 'pull') {
          const a = Math.atan2(s.boss.y - cy, s.boss.x - cx);
          line(ctx, cx, cy, cx + Math.cos(a) * 42, cy + Math.sin(a) * 42, rgba('#FFF4E0', 0.5 + 0.4 * flash), 4);
        }
        const chain = t.attack.zone.chain;
        if (chain) {
          const len = Math.hypot(cx - s.boss.x, cy - s.boss.y) || 1;
          const dx = (cx - s.boss.x) / len;
          const dy = (cy - s.boss.y) / len;
          for (let i = 1; i < chain.count; i++) {
            const offset = (i % 2 === 1 ? 1 : -1) * 34 * Math.ceil(i / 2);
            const bx = clamped(cx + dx * offset, GAME.BOUNDS.left + radius, GAME.BOUNDS.right - radius);
            const by = clamped(cy + dy * offset, GAME.BOUNDS.top + radius, GAME.BOUNDS.bottom - radius);
            circle(ctx, bx, by, radius * Math.pow(chain.radiusScale, i), null, rgba(border, 0.4 + 0.4 * flash), 2);
          }
        }
      } else if (t.attack.zone && t.attack.zone.shape === 'rect') {
        const w = t.attack.zone.width || 150;
        const h = t.attack.zone.height || 96;
        const x = clamped(t.targetX - w / 2, GAME.BOUNDS.left, GAME.BOUNDS.right - w);
        const y = clamped(t.targetY - h / 2, GAME.BOUNDS.top, GAME.BOUNDS.bottom - h);
        rect(ctx, x, y, w, h, rgba(border, 0.1 + 0.24 * progress));
        rect(ctx, x, y, w * progress, h, rgba(border, 0.32));
        for (let sx = x - h; sx < x + w; sx += 26) {
          const shift = (s.elapsed * 40) % 26;
          line(ctx, sx + shift, y + h, sx + shift + h, y, rgba(border, 0.35 + 0.35 * flash), 2);
        }
        rect(ctx, x, y, w, 6, rgba(border, 0.4 + 0.3 * flash));
        rect(ctx, x, y, w, h, null, rgba(border, 0.6 + 0.4 * flash), 3);
      }
      // 施法感叹标
      ctx.beginPath();
      ctx.moveTo(s.boss.x - 9, s.boss.y - 30);
      ctx.lineTo(s.boss.x + 9, s.boss.y - 30);
      ctx.lineTo(s.boss.x, s.boss.y - 14);
      ctx.closePath();
      ctx.fillStyle = rgba(border, 0.95);
      ctx.fill();
      rect(ctx, s.boss.x - 2, s.boss.y - 27, 4, 8, P.darkNavy);
      rect(ctx, s.boss.x - 2, s.boss.y - 17, 4, 3, P.darkNavy);
    }

    for (const z of s.zones) {
      const effect = (z.attack.zone && z.attack.zone.effect) || 'damage';
      const col = z.attack.color;
      const k = 1 - z.remain / z.activeDuration;
      if (z.shape === 'circle' && z.radius !== undefined) {
        circle(ctx, z.x, z.y, z.radius,
          rgba(col, (effect === 'damage' ? 0.5 : 0.34) * (1 - k * 0.45)), rgba(col, 1 - k * 0.6), 4);
        if (effect === 'slow') {
          for (let d = -z.radius; d <= z.radius; d += 22) {
            const half = Math.sqrt(Math.max(0, z.radius * z.radius - d * d));
            line(ctx, z.x - half, z.y + d, z.x + half, z.y + d, rgba(0xbfd0ff, 0.45), 1);
            line(ctx, z.x + d, z.y - half, z.x + d, z.y + half, rgba(0xbfd0ff, 0.45), 1);
          }
          for (let i = 0; i < 8; i++) {
            const a = i * 0.8 + s.elapsed * 0.6;
            const rr = z.radius * 0.75 * ((i + 0.5) / 8);
            rect(ctx, z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, 3, 3, rgba(0xffffff, 0.5 + 0.3 * flash));
          }
        } else if (effect === 'pull') {
          for (let i = 0; i < 4; i++) {
            const r = z.radius * (0.25 + i * 0.2);
            const a = s.elapsed * 3 + i * 1.5;
            ctx.beginPath();
            ctx.arc(z.x, z.y, r, a, a + 1.6);
            ctx.strokeStyle = rgba(0x9ff0f8, 0.7);
            ctx.lineWidth = 3;
            ctx.stroke();
          }
          const a = Math.atan2(s.boss.y - z.y, s.boss.x - z.x);
          line(ctx, z.x, z.y, z.x + Math.cos(a) * 52, z.y + Math.sin(a) * 52, rgba(0xffffff, 0.75), 4);
        } else if (effect === 'damage') {
          circle(ctx, z.x, z.y, z.radius * (0.5 + 0.8 * k), rgba(0xe85d4a, 0.5 * (1 - k)));
          circle(ctx, z.x, z.y, z.radius, null, rgba(0xf5b942, 1 - k), 4);
        }
      } else if (z.rect) {
        const { x, y, w, h } = z.rect;
        rect(ctx, x, y, w, h, rgba(col, (effect === 'burn' ? 0.38 : 0.42) * (0.7 + 0.3 * flash)), rgba(col, 0.9), 4);
        if (effect === 'burn') {
          for (let sx = x + 6; sx < x + w - 6; sx += 18) {
            const fh = 12 + Math.abs(Math.sin(s.elapsed * 11 + sx * 0.13)) * 22;
            rect(ctx, sx, y + h - fh, 7, fh, rgba(0xffe082, 0.45 + 0.35 * flash));
            rect(ctx, sx + 2, y + h - fh + 6, 3, fh - 6, rgba(0xff7043, 0.55));
          }
          for (let i = 0; i < 10; i++) {
            const px = x + ((i * 37 + s.elapsed * 24) % Math.max(1, w));
            const py = y + h - ((s.elapsed * 60 + i * 29) % Math.max(1, h));
            rect(ctx, px, py, 2, 2, rgba('#FFF4E0', 0.7));
          }
        } else {
          for (let sx = x - h; sx < x + w; sx += 22) rect(ctx, sx, y + h - 6, 10, 6, rgba(0xf5b942, 0.25));
        }
      }
    }

    // 发射冲击波与屏幕边缘闪光
    if (st.fireFlash > 0) {
      const k = 1 - st.fireFlash / 0.28;
      circle(ctx, st.fireX, st.fireY, 14 + k * 150, null, rgba(st.fireColor, 0.9 * (1 - k)), 5 * (1 - k) + 1);
      rect(ctx, 5, 5, GAME.WIDTH - 10, GAME.HEIGHT - 10, null, rgba(st.fireColor, 0.3 * (1 - k)), 10);
    }

    // 补给光环
    for (const p of s.pickups) {
      const col = PICKUP_BY_ID[p.kind].color;
      circle(ctx, p.x, p.y, 18 + Math.sin(s.elapsed * 5 + p.id) * 2,
        null, rgba(col, 0.45 + 0.3 * Math.sin(s.elapsed * 6 + p.id)), 2);
    }
    if (s.shieldReady) circle(ctx, s.player.x, s.player.y, 15, null, rgba(0x75c9a5, 0.55 + 0.35 * Math.sin(s.elapsed * 8)), 3);
    if (s.barrierTimer > 0) circle(ctx, s.player.x, s.player.y, 17, null, rgba(0x7a9bff, 0.6 + 0.35 * Math.sin(s.elapsed * 12)), 3);

    // 角色与导师（精灵表：行=方向 0..3，列=帧 0..3；st.dir 为数字索引）
    const dir = clamped(Math.floor(Number(st.dir) || 0), 0, 3);
    const frameIdx = Math.floor(s.elapsed * 9) % 4;
    const playerAlpha = s.invuln > 0 ? (Math.floor(s.invuln * 16) % 2 === 0 ? 0.35 : 1) : 1;
    drawSheet(ctx, images, st.moving ? 'player_walk' : 'player_idle',
      dir, st.moving ? frameIdx : 0, s.player.x, s.player.y, 32, playerAlpha);
    const phase = DIFFICULTY.PHASES[s.phaseIndex];
    const bossFrames = Math.floor(s.elapsed * 7) % 4;
    const bossRow = s.telegraphs.length > 0 ? 2 : 0;
    const bossAlpha = s.telegraphs.length > 0 ? 0.85 : 1;
    if (phase.bossTexture === 'boss_p3') {
      drawSheet(ctx, images, 'boss_p3', 0, Math.floor(s.elapsed * 8) % 4,
        s.boss.x, s.boss.y, 48, bossAlpha);
    } else {
      drawSheet(ctx, images, phase.bossTexture, bossRow, bossFrames,
        s.boss.x, s.boss.y, 32, bossAlpha);
    }

    // 弹幕：像素图标 + 中央净空文字
    for (const p of s.projectiles) {
      const tex = images[p.icon] ? p.icon : 'bullet_question';
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.icon === 'bullet_ring' || p.icon === 'bullet_return') ctx.rotate(p.angle);
      ctx.drawImage(images[tex], -18, -18, 36, 36);
      ctx.restore();
      const size = p.shortWord.length <= 1 ? 14 : p.shortWord.length === 2 ? 12 : 11;
      label(ctx, p.shortWord, p.x, p.y, size, '#2B1210', 'center');
    }

    // 补给
    const bob = Math.sin(s.elapsed * 5) * 2.5;
    for (const p of s.pickups) {
      const img = images[`pickup_${p.kind}`];
      if (img) {
        ctx.save();
        ctx.globalAlpha = p.remain < 2 ? 0.45 + 0.55 * Math.abs(Math.sin(s.elapsed * 10)) : 1;
        ctx.drawImage(img, p.x - 15, p.y + bob - 15, 30, 30);
        ctx.restore();
      }
    }

    // 清弹冲击环：按实际清除半径扩散
    for (const r of st.clearRings || []) {
      const k = 1 - r.remain / 0.36;
      const radius = r.radius * (0.35 + 0.65 * k);
      ctx.save();
      ctx.globalAlpha = 0.14 * (1 - k);
      ctx.fillStyle = '#438a9a';
      ctx.beginPath(); ctx.arc(r.x, r.y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9 * (1 - k);
      ctx.strokeStyle = '#8fe3ee'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r.x, r.y, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 特效与飘字
    for (const fx of st.fxList) {
      const frameIdx = 3 - Math.min(3, Math.floor(fx.remain * 12));
      drawSheet(ctx, images, fx.key, 0, frameIdx, fx.x, fx.y, 96, Math.min(1, fx.remain * 3));
    }
    for (const ft of st.floatTexts) {
      label(ctx, ft.text, ft.x, ft.y, 16, ft.color, 'center', P.darkNavy, 3);
    }

    // 导师语录（与当前预警/发射招式强绑定）
    const q = s.activeQuote;
    if (q) {
      const qColor = ATTACK_BY_ID[q.attackId].color;
      const str = `【${q.name}】「${q.text}」`;
      ctx.font = `bold 16px ${FONT}`;
      const w = Math.min(GAME.WIDTH - 32, ctx.measureText(str).width + 58);
      const x = clamped(s.boss.x - w / 2, 8, GAME.WIDTH - w - 8);
      const y = Math.max(HUD_HEIGHT + 8, s.boss.y - 118);
      ctx.save();
      ctx.globalAlpha = Math.min(1, q.remain / 0.25);
      rect(ctx, x, y, w, 34, rgba(0x1d2830, 0.92));
      frame(ctx, x, y, w, 34, qColor, 2);
      drawImage(ctx, images, q.icon, x + 18, y + 17, 24, 24);
      label(ctx, str, x + 34, y + 17, 16, P.cream, 'left');
      ctx.restore();
    }

    // 反应气泡：吃补给（学生吐槽）/ 受击（导师补刀），由 snapshot.activeReaction 驱动
    const r = s.activeReaction;
    if (r) {
      const who = r.speaker === 'student' ? '我' : '导师';
      const rStr = `${who} · ${r.label}：「${r.text}」`;
      ctx.font = `bold 15px ${FONT}`;
      const rw = Math.min(GAME.WIDTH - 24, ctx.measureText(rStr).width + 48);
      const rx = clamped(s.player.x - rw / 2, 8, GAME.WIDTH - rw - 8);
      const ry = clamped(s.player.y - 64, HUD_HEIGHT + 36, GAME.HEIGHT - 44);
      ctx.save();
      ctx.globalAlpha = Math.min(1, r.remain / 0.3);
      rect(ctx, rx, ry, rw, 30, rgba(0x1d2830, 0.92));
      frame(ctx, rx, ry, rw, 30, r.color, 2);
      drawImage(ctx, images, r.icon, rx + 15, ry + 15, 20, 20);
      label(ctx, rStr, rx + 29, ry + 15, 15, P.cream, 'left');
      ctx.restore();
    }

    drawHud(st);

    drawControls(st);
  }

  function drawControls(st) {
    const g = controlGeometry(st);
    const joy = st.joystick || { active: false, dx: 0, dy: 0 };
    const knobR = g.knobCss / g.s;
    const travel = g.travelCss / g.s;
    if (g.mode === 'floating') {
      if (joy.active) {
        const { ox, oy } = joy;
        circle(ctx, ox, oy, g.fixed.r, rgba(0x0f171c, 0.55), rgba(0x4fd1a5, 0.9), 3 / g.s);
        line(ctx, ox - g.fixed.r * 0.65, oy, ox + g.fixed.r * 0.65, oy, rgba(0x4fd1a5, 0.28), 1.5 / g.s);
        line(ctx, ox, oy - g.fixed.r * 0.65, ox, oy + g.fixed.r * 0.65, rgba(0x4fd1a5, 0.28), 1.5 / g.s);
        circle(ctx, ox + joy.dx * travel, oy + joy.dy * travel, knobR,
          rgba(0x4fd1a5, 0.95), rgba(0xe8dfcd, 0.6), 1.5 / g.s);
      }
      return;
    }
    if (g.mode === 'fixed') {
      const active = joy.active && joy.mode === 'fixed';
      const { cx, cy, r } = g.fixed;
      circle(ctx, cx, cy, r, rgba(0x0f171c, active ? 0.6 : 0.4), rgba(0x4fd1a5, active ? 0.95 : 0.65), 3 / g.s);
      line(ctx, cx - r * 0.7, cy, cx + r * 0.7, cy, rgba(0x4fd1a5, 0.3), 1.5 / g.s);
      line(ctx, cx, cy - r * 0.7, cx, cy + r * 0.7, rgba(0x4fd1a5, 0.3), 1.5 / g.s);
      const kx = active ? joy.dx : 0;
      const ky = active ? joy.dy : 0;
      circle(ctx, cx + kx * travel, cy + ky * travel, knobR,
        rgba(0x4fd1a5, active ? 0.95 : 0.55), rgba(0xe8dfcd, 0.6), 1.5 / g.s);
      return;
    }
    const activeDirs = st.dpadDirs || [];
    for (const b of g.dpad) {
      const on = activeDirs.indexOf(b.dir) >= 0;
      rect(ctx, b.x, b.y, b.w, b.h, rgba(0x0f171c, on ? 0.82 : 0.46),
        rgba(0x4fd1a5, on ? 1 : 0.75), 2.5 / g.s);
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const k = b.w * 0.22;
      ctx.beginPath();
      if (b.dir === 'up') {
        ctx.moveTo(cx, cy - k); ctx.lineTo(cx - k, cy + k * 0.65); ctx.lineTo(cx + k, cy + k * 0.65);
      } else if (b.dir === 'down') {
        ctx.moveTo(cx, cy + k); ctx.lineTo(cx - k, cy - k * 0.65); ctx.lineTo(cx + k, cy - k * 0.65);
      } else if (b.dir === 'left') {
        ctx.moveTo(cx - k, cy); ctx.lineTo(cx + k * 0.65, cy - k); ctx.lineTo(cx + k * 0.65, cy + k);
      } else {
        ctx.moveTo(cx + k, cy); ctx.lineTo(cx - k * 0.65, cy - k); ctx.lineTo(cx - k * 0.65, cy + k);
      }
      ctx.closePath();
      ctx.fillStyle = on ? '#FFF4E0' : rgba(0x4fd1a5, 0.9);
      ctx.fill();
    }
  }

  function drawHud(st) {
    const s = st.snapshot;
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    // 第一行
    rect(ctx, 0, 0, V, 64, rgba(0x1d2830, 0.94));
    rect(ctx, 0, 62, V, 2, P.mint);
    // 第二行：套组协同栏，不占地图
    rect(ctx, 0, 64, V, 36, rgba(0x151e24, 0.85));
    rect(ctx, 0, HUD_HEIGHT - 2, V, 2, rgba(0x75c9a5, 0.35));

    label(ctx, `精神值 ${s.spirit}/${s.maxSpirit}`, 18, 20, 15, P.cream);
    const filled = Math.ceil((s.spirit / s.maxSpirit) * 10);
    for (let i = 0; i < 10; i++) {
      rect(ctx, 132 + i * 21, 23, 16, 16, i < filled ? (filled <= 3 ? P.danger : P.mint) : '#34434B', rgba(0xe8dfcd, 0.6), 1);
    }
    label(ctx, formatTime(s.elapsed), 452, 22, 28, P.amber, 'center');
    label(ctx, DIFFICULTY.PHASES[s.phaseIndex].name, 452, 50, 13, P.warmGrey, 'center');
    const statuses = [];
    if (s.barrierTimer > 0) statuses.push(`免打扰 ${s.barrierTimer.toFixed(1)}s`);
    if (s.hastePickupTimer > 0) statuses.push(`加速 ${s.hastePickupTimer.toFixed(1)}s`);
    if (s.bulletSlowTimer > 0) statuses.push(`缓弹 ${s.bulletSlowTimer.toFixed(1)}s`);
    if (s.zoneSlowTimer > 0) statuses.push('减速中');
    if (statuses.length) label(ctx, statuses.join(' · '), 18, 48, 13, P.amber);

    const skillLeft = Math.min(858, Math.max(600, V - 560));
    SKILLS.forEach((skill, i) => {
      const x = skillLeft + (i % 6) * 40;
      const y = 18 + Math.floor(i / 6) * 30;
      const lv = s.skillLevels[skill.id] || 0;
      const img = images[skill.icon];
      if (img) {
        ctx.save();
        ctx.globalAlpha = lv > 0 ? 1 : 0.2;
        ctx.drawImage(img, x - 12, y - 12, 24, 24);
        ctx.restore();
      }
      const remain = st.cooldowns && st.cooldowns[skill.id] ? st.cooldowns[skill.id] : 0;
      if (lv > 0 && skill.cooldown[lv - 1] > 0 && remain > 0) {
        label(ctx, `${Math.ceil(remain)}`, x + 9, y + 9, 12, '#FFF4E0', 'center', P.darkNavy, 2);
      }
      if (lv >= 2) label(ctx, `${lv}`, x + 13, y + 13, 12, P.amber, 'center', P.darkNavy, 2);
      if (skill.id === 'loss_shield' && lv > 0) {
        rect(ctx, x - 14, y - 14, 28, 28, null, s.shieldReady ? P.mint : P.warmGrey, 2);
      }
    });

    const setRowLeft = (V - (SKILL_SETS.length * SET_CAPSULE_W + (SKILL_SETS.length - 1) * 14)) / 2;
    SKILL_SETS.forEach((set, i) => {
      const count = setCount(new Map(Object.entries(s.skillLevels)), set.id);
      const tier = s.setTiers[set.id];
      const x = setRowLeft + i * (SET_CAPSULE_W + 14);
      const y = SET_ROW_Y;
      const text = tier >= 4 ? `${set.name} 4/4 · ${set.bonus4Short}`
        : tier >= 2 ? `${set.name} ${count}/4 · ${set.bonus2Short}`
          : count > 0 ? `${set.name} ${count}/4 · 凑齐 2/4 件激活` : `${set.name} 0/4 · 未激活`;
      rect(ctx, x, y, SET_CAPSULE_W, SET_CAPSULE_H,
        rgba(0x1d2830, tier >= 4 ? 0.95 : tier >= 2 ? 0.82 : 0.55), rgba(set.color, tier >= 2 ? 1 : 0.35), 2);
      rect(ctx, x, y, 6, SET_CAPSULE_H, rgba(set.color, tier >= 2 ? 1 : 0.45));
      for (let d = 0; d < 4; d++) {
        rect(ctx, x + SET_CAPSULE_W - 58 + d * 12, y + 10, 8, 8, rgba(set.color, d < count ? 1 : 0.18));
      }
      label(ctx, text, x + 26, y + SET_CAPSULE_H / 2, 13, tier >= 2 ? set.colorHex : '#8FA2A8');
    });

    // 刷新补给、操作设置、静音与暂停按钮
    const refreshLeft = s.refreshLeft === undefined ? 2 : s.refreshLeft;
    button(ctx, u.refreshPlay, `刷新×${refreshLeft}`, P.danger, refreshLeft > 0, 13);
    button(ctx, u.controlPlay, '设置', P.purple, true, 13);
    button(ctx, u.mutePlay, st.muted ? '静音' : '音效', st.muted ? P.navy : P.teal, true, 13);
    button(ctx, u.pausePlay, '‖暂停', P.amber, true, 13);
    // 开局操作提示
    if (s.elapsed < 12) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - (s.elapsed - 10) / 2);
      const tip = st.controlMode === 'fixed' ? '左下摇杆移动 · 拾取补给 · 每 30 秒三选一'
        : st.controlMode === 'dpad' ? '左下方向键移动 · 拾取补给 · 每 30 秒三选一'
          : '拖动屏幕任意位置移动 · 拾取补给 · 每 30 秒三选一';
      label(ctx, tip, V / 2, 590, 16, P.cream, 'center', P.darkNavy, 3);
      ctx.restore();
    }
    if (st.banner && st.bannerRemain > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, st.bannerRemain);
      label(ctx, st.banner, V / 2, 160, 28, P.amber, 'center', P.darkNavy, 5);
      ctx.restore();
    }
  }

  function drawMenu(st) {
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    ctx.fillStyle = '#26343D';
    ctx.fillRect(0, 0, V, GAME.HEIGHT);
    for (let x = 0; x < V; x += 48) {
      for (let y = 0; y < GAME.HEIGHT; y += 48) {
        if (((x / 48 + y / 48) % 2) === 0) rect(ctx, x, y, 48, 48, rgba(0xe8dfcd, 0.16));
      }
    }
    for (let x = 0; x < V; x += 192) {
      rect(ctx, x + 12, 18, 120, 36, rgba(0x34434b, 0.55));
      rect(ctx, x + 30, 10, 52, 28, rgba(0x34434b, 0.55));
      rect(ctx, x + 12, GAME.HEIGHT - 54, 120, 36, rgba(0x34434b, 0.55));
    }
    drawImage(ctx, images, 'tile_plant', 60, GAME.HEIGHT - 80, 48, 48, 0.5);
    drawImage(ctx, images, 'tile_plant', V - 60, GAME.HEIGHT - 80, 48, 48, 0.5);

    label(ctx, '查岗幸存者', V / 2, 96, 72, P.amber, 'center', P.darkNavy, 8);
    label(ctx, 'LAB CHECK SURVIVOR', V / 2, 148, 18, P.mint, 'center');
    label(ctx, TAGLINE, V / 2, 190, 20, P.cream, 'center');
    button(ctx, u.start, '开始游戏', P.danger);
    const save = st.save;
    button(ctx, u.muteMenu, save.muted ? '音效：关（点击开启）' : '音效：开（点击关闭）', P.teal, true, 18);
    const mode = st.controlMode || 'floating';
    const size = st.joystickSize || 'medium';
    button(ctx, u.controlMenu,
      `操作设置：${CONTROL_LABELS[mode] || '活动摇杆'} · ${SIZE_LABELS[size] || '中'}`, P.purple, true, 18);
    button(ctx, u.rankMenu, '排行榜 / 本机纪录（查看）', P.navy, true, 18);

    const panelX = (V - 760) / 2;
    rect(ctx, panelX, 478, 760, 150, rgba(0xe8dfcd, 0.96), P.navy, 3);
    label(ctx, `最高纪录：${formatTime(save.bestSeconds)}`, panelX + 32, 506, 22, P.navy);
    label(ctx, `最佳称号：${save.bestTitle}`, panelX + 32, 538, 18, P.purple);
    label(ctx, `成就：${save.achievements.length} / ${ACHIEVEMENTS.length}`, panelX + 32, 568, 16, P.navy);
    label(ctx, '拾取补给 · 每30秒三选一 · 只求活下去', panelX + 32, 598, 14, P.navy);
    label(ctx, '成就一览', panelX + 728, 506, 18, P.navy, 'right');
    ACHIEVEMENTS.forEach((a, i) => {
      label(ctx, `${save.achievements.includes(a.id) ? '★' : '☆'} ${a.name}`, panelX + 728, 536 + i * 20, 15, P.purple, 'right');
    });
  }

  function drawUpgrade(st) {
    drawPlay(st);
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    rect(ctx, 0, 0, V, GAME.HEIGHT, rgba(0x11181d, 0.82));
    label(ctx, '每 30 秒 · 能力三选一（可升级至 Lv3）', V / 2, 82, 36, P.amber, 'center', P.darkNavy, 5);
    label(ctx, '同套 2 / 4 件激活强力协同 · 点击卡片选择', V / 2, 132, 18, P.cream, 'center');
    const s = st.snapshot;
    const levels = new Map(Object.entries(s.skillLevels));
    const choices = s.pendingChoices || [];
    choices.forEach((id, i) => {
      const skill = SKILL_BY_ID[id];
      if (!skill) return;
      const set = SET_BY_ID[skill.set];
      const nextLevel = (levels.get(id) || 0) + 1;
      const b = u.card[i];
      rect(ctx, b.x, b.y, b.w, b.h, rgba(0xf5efe2, 0.98), P.navy, 3);
      rect(ctx, b.x, b.y, b.w, 10, hex(set.color));
      frame(ctx, b.x, b.y, b.w, b.h, hex(set.color), 5);
      const cx = b.x + b.w / 2;
      drawImage(ctx, images, skill.icon, cx, b.y + 78, 68, 68);
      rect(ctx, cx - 76, b.y + 122, 152, 26, P.darkNavy);
      label(ctx, `${set.name} · ${setCount(levels, skill.set)}/4`, cx, b.y + 135, 15, set.colorHex, 'center');
      label(ctx, `${skill.name}  ${nextLevel === 1 ? 'NEW' : `Lv${nextLevel - 1}→Lv${nextLevel}`}`,
        cx, b.y + 178, 21, P.navy, 'center');
      label(ctx, skill.descriptions[nextLevel - 1], cx, b.y + 212, 15, P.purple, 'center');
      rect(ctx, b.x + 14, b.y + 252, b.w - 28, 62, P.darkNavy);
      label(ctx, `2件：${set.bonus2Short}`, cx, b.y + 270, 12, set.colorHex, 'center');
      label(ctx, `4件：${set.bonus4Short}`, cx, b.y + 294, 12, set.colorHex, 'center');
      label(ctx, `[ ${i + 1} ] 点击选择`, cx, b.y + 324, 16, P.teal, 'center');
    });
  }

  function drawResult(st) {
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    const panelX = (V - 808) / 2;
    ctx.fillStyle = '#1D2830';
    ctx.fillRect(0, 0, V, GAME.HEIGHT);
    for (let x = 0; x < V; x += 48) {
      for (let y = 0; y < GAME.HEIGHT; y += 48) {
        if (((x + y) / 48) % 2 === 0) rect(ctx, x, y, 48, 48, rgba(0x34434b, 0.35));
      }
    }
    rect(ctx, panelX, 66, 808, 540, rgba(0xf5efe2, 0.98), P.navy, 4);
    const title = C.titleFor(st.summary);
    label(ctx, st.isNewBest ? '新纪录！查岗仍在继续' : '精神值归零',
      V / 2, 124, 42, st.isNewBest ? P.danger : P.purple, 'center', P.darkNavy, 3);
    label(ctx, `称号：${title}`, V / 2, 182, 26, P.purple, 'center');
    label(ctx, formatTime(st.summary.seconds), V / 2, 252, 68, P.teal, 'center');
    label(ctx, '生存时间', V / 2, 298, 15, P.navy, 'center');
    label(ctx, `受击 ${st.summary.hits} 次`, panelX + 138, 344, 20, P.navy, 'center');
    label(ctx, `清除弹幕 ${st.summary.cleared} 发`, V / 2, 344, 20, P.navy, 'center');
    label(ctx, `最高纪录 ${formatTime(st.save.bestSeconds)}`, panelX + 670, 344, 20, P.navy, 'center');

    const entries = st.summary.skillLevels || st.summary.skills.map((id) => [id, 1]);
    const names = entries.map(([id, lv]) => `${(SKILL_BY_ID[id] && SKILL_BY_ID[id].name) || id}${lv > 1 ? ` Lv${lv}` : ''}`);
    label(ctx, `本局能力：${names.length ? names.join(' / ') : '无'}`, V / 2, 390, 15, P.purple, 'center');
    const sets = (st.summary.sets || []).map((id) => (SET_BY_ID[id] && SET_BY_ID[id].name) || id);
    label(ctx, sets.length ? `激活套组：${sets.join(' / ')}` : '凑齐同套 2 / 4 件可激活套组协同',
      V / 2, 420, 15, P.teal, 'center');
    const unlocked = (st.newAchievements || [])
      .map((id) => (ACHIEVEMENTS.find((a) => a.id === id) || {}).name)
      .filter(Boolean);
    label(ctx, unlocked.length ? `本局解锁成就：${unlocked.join('、')}` : '继续坚持可解锁更多成就',
      V / 2, 452, 15, P.navy, 'center');
    button(ctx, u.retry, '立即重开', P.danger);
    button(ctx, u.backMenu, '主菜单', P.navy);
  }

  function drawRevive(st) {
    drawPlay(st);
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    rect(ctx, 0, 0, V, GAME.HEIGHT, rgba(0x11181d, 0.78));
    const px = V / 2 - 300;
    rect(ctx, px, 190, 600, 330, rgba(0xf5efe2, 0.98), P.danger, 4);
    label(ctx, '精神值归零 · 要抢救一下吗？', V / 2, 244, 32, P.danger, 'center', P.darkNavy, 2);
    label(ctx, '回 60% 精神 · 全屏清弹 · 2.5s 护身 · 难度不回退', V / 2, 304, 18, P.navy, 'center');
    label(ctx, st.adDemo ? '当前未开通流量主：免费体验复活（每局 1 次）'
      : '观看激励视频后复活（每局 1 次）', V / 2, 344, 15, P.purple, 'center');
    label(ctx, `本局已坚持 ${formatTime(st.snapshot.elapsed)}`, V / 2, 382, 20, P.teal, 'center');
    button(ctx, u.reviveAd, st.adDemo ? '免费体验复活' : '看广告复活', P.danger);
    button(ctx, u.reviveGiveUp, '放弃，查看结算', P.navy);
  }

  function drawLeaderboard(st) {
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    ctx.fillStyle = '#1D2830';
    ctx.fillRect(0, 0, V, GAME.HEIGHT);
    for (let x = 0; x < V; x += 48) {
      for (let y = 0; y < GAME.HEIGHT; y += 48) {
        if (((x + y) / 48) % 2 === 0) rect(ctx, x, y, 48, 48, rgba(0x34434b, 0.35));
      }
    }
    const px = V / 2 - 340;
    rect(ctx, px, 54, 680, 560, rgba(0xf5efe2, 0.98), P.navy, 4);
    const cloud = st.leaderboard && st.leaderboard.source === 'cloud';
    label(ctx, cloud ? '全服排行榜' : '本机排行榜', V / 2, 108, 36, P.amber, 'center', P.darkNavy, 3);
    label(ctx, cloud ? '所有玩家共享 · 实时更新'
      : '云端未开启 · 仅统计本机成绩，开通云服务后升级为全服榜', V / 2, 146, 14, P.purple, 'center');
    rect(ctx, px + 24, 168, 632, 34, P.darkNavy);
    label(ctx, '名次', px + 52, 190, 15, P.cream, 'center');
    label(ctx, '生存时间', px + 190, 190, 15, P.cream, 'center');
    label(ctx, '称号', px + 360, 190, 15, P.cream, 'center');
    label(ctx, '受击 / 清弹', px + 570, 190, 15, P.cream, 'center');
    const list = (st.leaderboard && st.leaderboard.list) || [];
    if (!list.length) {
      label(ctx, '暂无成绩，先活下来再说', V / 2, 300, 20, P.navy, 'center');
    } else {
      list.slice(0, 10).forEach((e, i) => {
        const y = 216 + i * 31;
        rect(ctx, px + 24, y, 632, 28, i % 2 === 0 ? rgba(0x34434b, 0.08) : rgba(0xffffff, 0.2));
        label(ctx, `#${i + 1}`, px + 52, y + 19, 16, i === 0 ? P.danger : P.navy, 'center');
        label(ctx, formatTime(e.seconds), px + 190, y + 19, 16, P.teal, 'center');
        label(ctx, e.title || '—', px + 360, y + 19, 14, P.purple, 'center');
        label(ctx, `${e.hits || 0} / ${e.cleared || 0}`, px + 570, y + 19, 14, P.navy, 'center');
      });
    }
    button(ctx, u.rankBack, '返回主菜单', P.navy);
  }

  function drawPause(st) {
    drawPlay(st);
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    rect(ctx, 0, 0, V, GAME.HEIGHT, rgba(0x11181d, 0.82));
    const px = V / 2 - 310;
    rect(ctx, px, 168, 620, 300, rgba(0xf5efe2, 0.98), P.navy, 4);
    label(ctx, st.autoPaused ? '已自动暂停' : '游戏暂停', V / 2, 206, 34, P.navy, 'center');
    label(ctx, `坚持 ${formatTime(st.snapshot.elapsed)} · 精神值 ${st.snapshot.spirit}/${st.snapshot.maxSpirit}`,
      V / 2, 250, 16, P.purple, 'center');
    button(ctx, u.pauseResume, '继续游戏', P.danger, true, 18);
    button(ctx, u.pauseSettings, '操作设置', P.teal, true, 18);
    button(ctx, u.pauseRestart, '重新开始', P.navy, true, 18);
    button(ctx, u.pauseHelp, '玩法说明', P.teal, true, 18);
    button(ctx, u.pauseMenu, '返回主菜单', P.navy, true, 18);
  }

  function drawSettings(st) {
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    rect(ctx, 0, 0, V, GAME.HEIGHT, rgba(0x11181d, 0.86));
    const px = V / 2 - 380;
    rect(ctx, px, 84, 760, 500, rgba(0xf5efe2, 0.98), P.mint, 4);
    label(ctx, '操作设置', V / 2, 126, 34, P.navy, 'center');
    label(ctx, '操作方式', V / 2, 160, 17, P.purple, 'center');
    ['floating', 'fixed', 'dpad'].forEach((id, i) => {
      button(ctx, u.setMode[i], CONTROL_LABELS[id], P.teal, st.controlMode === id, 17);
    });
    label(ctx, '摇杆 / 方向键大小（按机型自适应后再缩放）', V / 2, 274, 17, P.purple, 'center');
    ['small', 'medium', 'large'].forEach((id, i) => {
      button(ctx, u.setSize[i], SIZE_LABELS[id], P.navy, st.joystickSize === id, 17);
    });
    const sizing = C.controlSizing(st.shortSide || 390, st.joystickSize || 'medium');
    label(ctx, `底盘直径约 ${Math.round(sizing.radiusCss * 2)} CSS px · 当前屏幕短边 ${Math.round(st.shortSide || 390)} px`,
      V / 2, 396, 14, P.navy, 'center');
    button(ctx, u.setMute, st.muted ? '音效：关' : '音效：开', P.teal, true, 18);
    button(ctx, u.setBack, '完成返回', P.danger, true, 18);
  }

  function drawHelp(st) {
    const V = st.viewW || GAME.WIDTH;
    const u = viewUI(st.viewW);
    rect(ctx, 0, 0, V, GAME.HEIGHT, rgba(0x11181d, 0.86));
    const px = V / 2 - 400;
    rect(ctx, px, 60, 800, 540, rgba(0xf5efe2, 0.98), P.navy, 4);
    label(ctx, '玩法说明 · 关于与隐私', V / 2, 110, 32, P.navy, 'center');
    const lines = [
      '目标：躲开导师的查岗弹幕，撑得越久越好；精神值归零结束。',
      '移动：活动摇杆 / 固定摇杆 / 四按键，可在操作设置随时调整。',
      '补给：拾取青绿补给回精神、清弹或获得护身 / 免打扰 / 加速 / 缓弹。',
      '成长：每 30 秒三选一，可升至 Lv3；同套 2 / 4 件激活主题协同。',
      '暂停：右上角「‖暂停」，切出应用会自动暂停，回来继续即可。',
      '适龄提示 8+ · 健康游戏忠告：适度游戏益脑，沉迷游戏伤身。',
      '隐私：纯本地单机，纪录与设置仅存本机，不收集个人信息、不上传。',
    ];
    lines.forEach((s, i) => label(ctx, s, px + 36, 168 + i * 44, 15, P.navy));
    button(ctx, u.helpBack, '明白了', P.danger, true, 18);
  }

  function hitTest(x, y, screen, st) {
    const u = viewUI(st && st.viewW);
    if (screen === 'menu') {
      if (hit(u.start, x, y)) return 'start';
      if (hit(u.muteMenu, x, y)) return 'mute';
      if (hit(u.controlMenu, x, y)) return 'control';
      if (hit(u.rankMenu, x, y)) return 'leaderboard';
    } else if (screen === 'play') {
      if (hit(u.pausePlay, x, y)) return 'pause';
      if (hit(u.mutePlay, x, y)) return 'mute';
      if (hit(u.controlPlay, x, y)) return 'control';
      if (hit(u.refreshPlay, x, y)) return 'refresh';
    } else if (screen === 'pause') {
      if (hit(u.pauseResume, x, y)) return 'resume';
      if (hit(u.pauseSettings, x, y)) return 'settings';
      if (hit(u.pauseRestart, x, y)) return 'retry';
      if (hit(u.pauseHelp, x, y)) return 'help';
      if (hit(u.pauseMenu, x, y)) return 'menu';
    } else if (screen === 'settings') {
      for (let i = 0; i < 3; i++) {
        if (hit(u.setMode[i], x, y)) return `mode:${['floating', 'fixed', 'dpad'][i]}`;
        if (hit(u.setSize[i], x, y)) return `size:${['small', 'medium', 'large'][i]}`;
      }
      if (hit(u.setMute, x, y)) return 'mute';
      if (hit(u.setBack, x, y)) return 'settings_back';
    } else if (screen === 'help') {
      if (hit(u.helpBack, x, y)) return 'help_back';
    } else if (screen === 'upgrade') {
      for (let i = 0; i < u.card.length; i++) {
        if (hit(u.card[i], x, y)) return `card:${i}`;
      }
    } else if (screen === 'result') {
      if (hit(u.retry, x, y)) return 'retry';
      if (hit(u.backMenu, x, y)) return 'menu';
    } else if (screen === 'revive') {
      if (hit(u.reviveAd, x, y)) return 'revive_ad';
      if (hit(u.reviveGiveUp, x, y)) return 'revive_giveup';
    } else if (screen === 'leaderboard') {
      if (hit(u.rankBack, x, y)) return 'menu';
    }
    return null;
  }

  function draw(st) {
    ctx.save();
    ctx.setTransform(st.ratio, 0, 0, st.ratio, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (st.screen === 'menu') drawMenu(st);
    else if (st.screen === 'upgrade') drawUpgrade(st);
    else if (st.screen === 'result') drawResult(st);
    else if (st.screen === 'revive') drawRevive(st);
    else if (st.screen === 'leaderboard') drawLeaderboard(st);
    else if (st.screen === 'pause') drawPause(st);
    else if (st.screen === 'settings') drawSettings(st);
    else if (st.screen === 'help') drawHelp(st);
    else drawPlay(st);
    ctx.restore();
  }

  return { draw, hitTest, hitControl, controlGeometry, viewUI, UI, CONTROL_LABELS, SIZE_LABELS };
}

module.exports = { createRenderer, UI, viewUI, hitControl, controlGeometry, CONTROL_LABELS, SIZE_LABELS, formatTime, hex };
