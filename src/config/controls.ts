/** 三端共享操作控件配置：按机型短边自适应 + 用户可调模式与大小 */
export type ControlMode = 'floating' | 'fixed' | 'dpad';
export type JoystickSize = 'small' | 'medium' | 'large';

export const CONTROL_MODES: ReadonlyArray<{ id: ControlMode; label: string; hint: string }> = [
  { id: 'floating', label: '活动摇杆', hint: '点按屏幕任意位置，摇杆跟随拇指出现' },
  { id: 'fixed', label: '固定摇杆', hint: '左下角固定位置，适合习惯手柄布局' },
  { id: 'dpad', label: '四按键', hint: '左下角四方向键，点按即移动' },
];

export const JOYSTICK_SIZES: ReadonlyArray<{ id: JoystickSize; label: string; scale: number }> = [
  { id: 'small', label: '小', scale: 0.78 },
  { id: 'medium', label: '中', scale: 1 },
  { id: 'large', label: '大', scale: 1.28 },
];

export const CONTROL_DEFAULTS = {
  controlMode: 'floating' as ControlMode,
  joystickSize: 'medium' as JoystickSize,
};

export function isControlMode(v: unknown): v is ControlMode {
  return v === 'floating' || v === 'fixed' || v === 'dpad';
}

export function isJoystickSize(v: unknown): v is JoystickSize {
  return v === 'small' || v === 'medium' || v === 'large';
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export interface ControlSizing {
  /** 底盘半径，CSS px */
  radiusCss: number;
  travelCss: number;
  knobCss: number;
  deadCss: number;
  /** 四按键边长，CSS px */
  dpadCss: number;
  gapCss: number;
  marginCss: number;
}

/**
 * 按屏幕短边（CSS px）与用户档位计算控件物理尺寸。
 * 基准：短边 390px 横屏手机 → 半径 56.5px（直径 113px）；
 * 平板/桌面短边 ≥469px 时封顶 68px（直径 136px），不会无限膨胀。
 */
export function controlSizing(shortCss: number, size: JoystickSize): ControlSizing {
  const k = JOYSTICK_SIZES.find((s) => s.id === size)?.scale ?? 1;
  const base = clamp((Number(shortCss) || 390) * 0.145, 44, 68);
  const radiusCss = clamp(base * k, 34, 88);
  return {
    radiusCss,
    travelCss: radiusCss * 0.68,
    knobCss: radiusCss * 0.36,
    deadCss: 11,
    dpadCss: clamp((Number(shortCss) || 390) * 0.13 * k, 44, 84),
    gapCss: 6,
    marginCss: 24,
  };
}

export interface DpadButton {
  dir: 'up' | 'down' | 'left' | 'right';
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

export interface ControlGeometry extends ControlSizing {
  mode: ControlMode;
  size: JoystickSize;
  /** 1 逻辑单位对应的 CSS 像素数（H5: canvasBounds/baseSize；小程序: stageScale） */
  cssPerUnit: number;
  /** 以下均为逻辑坐标/尺寸 */
  radius: number;
  travel: number;
  knob: number;
  dead: number;
  dpad: number;
  gap: number;
  fixed: { cx: number; cy: number; r: number; grabR: number };
  dpadButtons: DpadButton[];
}

export function controlGeometry(opts: {
  shortCss: number;
  cssPerUnit: number;
  mode: ControlMode;
  size: JoystickSize;
  worldHeight: number;
}): ControlGeometry {
  const u = Math.max(0.05, Number(opts.cssPerUnit) || 1);
  const size: ControlGeometry = {
    ...controlSizing(opts.shortCss, opts.size),
    mode: opts.mode,
    size: opts.size,
    cssPerUnit: u,
    radius: 0,
    travel: 0,
    knob: 0,
    dead: 0,
    dpad: 0,
    gap: 0,
    fixed: { cx: 0, cy: 0, r: 0, grabR: 0 },
    dpadButtons: [],
  };
  const S = (css: number) => css / u;
  size.radius = S(size.radiusCss);
  size.travel = S(size.travelCss);
  size.knob = S(size.knobCss);
  size.dead = S(size.deadCss);
  size.dpad = S(size.dpadCss);
  size.gap = S(size.gapCss);
  const margin = S(size.marginCss);
  // 四按键整体跨度大于摇杆直径，须按自身尺寸单独定锚点，避免贴边/越界
  const anchor = opts.mode === 'dpad' ? size.dpad * 1.5 + size.gap : size.radius;
  const cx = anchor + margin;
  const cy = opts.worldHeight - anchor - margin;
  size.fixed = { cx, cy, r: size.radius, grabR: size.radius * 1.35 };
  const btn = size.dpad;
  const gap = size.gap;
  size.dpadButtons = [
    { dir: 'up', x: cx - btn / 2, y: cy - btn * 1.5 - gap, w: btn, h: btn, ax: 0, ay: -1 },
    { dir: 'down', x: cx - btn / 2, y: cy + btn * 0.5 + gap, w: btn, h: btn, ax: 0, ay: 1 },
    { dir: 'left', x: cx - btn * 1.5 - gap, y: cy - btn / 2, w: btn, h: btn, ax: -1, ay: 0 },
    { dir: 'right', x: cx + btn * 0.5 + gap, y: cy - btn / 2, w: btn, h: btn, ax: 1, ay: 0 },
  ];
  return size;
}

export function hitDpadButton(g: ControlGeometry, x: number, y: number): DpadButton | null {
  const pad = 6 / g.cssPerUnit;
  for (const b of g.dpadButtons) {
    if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) return b;
  }
  return null;
}
