"""《查岗幸存者》原创像素美术生成器（零第三方依赖）。

规则：源网格严格 16x16 / 32x32 / 48x48；透明背景、无文字、无水印、硬边像素、
左上光源、同一脚底锚点。源图保存至 assets/source/，按整数最近邻放大后输出至 public/assets/。
运行：python tools/generate_assets.py
"""
from __future__ import annotations

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from pixel import Canvas, P, c  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'source')
OUT = os.path.join(ROOT, 'public', 'assets')
MANIFEST: list[tuple[str, str, int, str]] = []


def emit(name: str, canvas: Canvas, scale: int, note: str) -> None:
    canvas.save(os.path.join(SRC, f'{name}.png'), 1)
    canvas.save(os.path.join(OUT, f'{name}.png'), scale)
    MANIFEST.append((f'{name}.png', f'{canvas.w}x{canvas.h}', scale, note))


# ============================================================
# 角色：32x32 Q版研究生（蓝绿卫衣、黑眼圈、工牌）
# ============================================================
STRIDE = (0, -1, 0, 1)


def draw_student(direction: str, frame: int) -> Canvas:
    g = Canvas(32, 32)
    s = STRIDE[frame % 4]
    bob = -1 if frame in (1, 3) else 0
    # 腿与鞋（脚底锚点固定在 y=30）
    lx = 11 + s
    rx = 17 - s
    g.rect(lx - 1, 25, 4, 4, 'dark')
    g.rect(rx - 1, 25, 4, 4, 'dark')
    g.rect(lx, 26, 2, 3, 'navy')
    g.rect(rx, 26, 2, 3, 'navy')
    g.rect(lx - 1, 29, 4, 2, 'black')
    g.rect(rx - 1, 29, 4, 2, 'black')
    g.px(lx, 29, 'grey_hi')
    g.px(rx, 29, 'grey_hi')

    # 卫衣轮廓与填充
    y0 = 15 + bob
    g.rect(8, y0, 16, 12, 'dark')
    g.rect(9, y0 + 1, 14, 10, 'teal')
    g.rect(9, y0 + 1, 3, 9, 'teal_hi')       # 左上光源
    g.rect(21, y0 + 2, 2, 8, 'teal_d')
    g.rect(9, y0 + 10, 14, 1, 'teal_d')
    # 兜帽领口
    g.rect(12, y0, 8, 3, 'teal_d')
    g.rect(13, y0, 6, 2, 'teal_hi')
    # 抽绳
    g.rect(14, y0 + 3, 1, 4, 'cream')
    g.rect(17, y0 + 3, 1, 4, 'cream')
    # 胸前工牌（三方向可见）
    if direction != 'up':
        bx = 18 if direction in ('down', 'right') else 11
        g.rect(bx, y0 + 5, 4, 5, 'dark')
        g.rect(bx + 1, y0 + 6, 2, 3, 'white')
        g.px(bx + 1, y0 + 7, 'teal')
        g.px(bx + 1, y0 + 8, 'danger')

    # 手臂与手
    ay = y0 + 2 + (1 if frame in (0, 2) else 0)
    for ax in (6, 23):
        g.rect(ax, ay, 3, 7, 'dark')
        g.rect(ax + 1, ay + 1, 1, 5, 'teal_hi' if ax == 6 else 'teal')
        g.rect(ax + 1, ay + 6, 2, 2, 'skin')
        g.px(ax + 1, ay + 7, 'skin_sh')

    # 头部轮廓与头发
    hy = 3 + bob
    g.rect(8, hy + 1, 16, 13, 'dark')
    g.rect(9, hy + 2, 14, 11, 'skin')
    g.rect(9, hy + 11, 14, 2, 'skin_sh')
    g.rect(7, hy + 6, 2, 3, 'skin')
    g.rect(23, hy + 6, 2, 3, 'skin_sh')
    # 头发（蓬松短发 + 呆毛）
    g.rect(8, hy, 16, 6, 'dark')
    g.rect(9, hy + 1, 14, 4, 'hair')
    g.rect(10, hy + 1, 5, 2, 'hair_hi')
    g.px(13, hy - 1, 'dark')
    g.px(14, hy - 1, 'hair')
    if direction == 'up':
        g.rect(9, hy + 5, 14, 8, 'hair')
        g.rect(10, hy + 6, 4, 4, 'hair_hi')
        g.rect(12, hy + 10, 8, 2, 'teal_d')   # 兜帽后缘
        return g
    # 刘海
    for bx, by in ((9, 6), (11, 7), (13, 6), (16, 7), (19, 6), (21, 7)):
        g.rect(bx, hy + by, 2, 2, 'hair')
    g.px(10, hy + 5, 'hair_hi')
    g.px(18, hy + 5, 'hair_hi')

    # 疲惫黑眼圈与五官
    if direction == 'down':
        g.rect(11, hy + 9, 4, 2, 'purple_d')   # 黑眼圈
        g.rect(18, hy + 9, 4, 2, 'purple_d')
        g.rect(12, hy + 8, 2, 2, 'black')
        g.rect(19, hy + 8, 2, 2, 'black')
        g.px(12, hy + 8, 'white')              # 高光
        g.px(19, hy + 8, 'white')
        g.rect(15, hy + 11, 3, 1, 'dark')      # 疲惫嘴
        g.px(23, hy + 7, 'glass_hi')           # 汗滴
    elif direction == 'left':
        g.rect(10, hy + 9, 4, 2, 'purple_d')
        g.rect(11, hy + 8, 2, 2, 'black')
        g.px(11, hy + 8, 'white')
        g.px(9, hy + 10, 'skin_sh')
        g.rect(12, hy + 11, 2, 1, 'dark')
    else:  # right
        g.rect(19, hy + 9, 4, 2, 'purple_d')
        g.rect(20, hy + 8, 2, 2, 'black')
        g.px(20, hy + 8, 'white')
        g.px(23, hy + 10, 'skin_sh')
        g.rect(18, hy + 11, 2, 1, 'dark')
    return g


# ============================================================
# 导师 Boss：32x32 阶段一/二 + 48x48 阶段三六臂完全体
# ============================================================
def draw_boss(phase: int, direction: str, frame: int) -> Canvas:
    g = Canvas(32, 32)
    s = STRIDE[frame % 4]
    bob = -1 if frame in (1, 3) else 0
    cast = frame == 2
    # 裤脚与皮鞋
    g.rect(10 + s, 25, 4, 4, 'dark')
    g.rect(17 - s, 25, 4, 4, 'dark')
    g.rect(11 + s, 26, 2, 3, 'navy')
    g.rect(18 - s, 26, 2, 3, 'navy')
    g.rect(10 + s, 29, 4, 2, 'black')
    g.rect(17 - s, 29, 4, 2, 'black')

    y0 = 15 + bob
    # 紫红针织外套
    g.rect(8, y0, 16, 12, 'dark')
    g.rect(9, y0 + 1, 14, 10, 'purple')
    g.rect(9, y0 + 1, 3, 9, 'purple_hi')
    g.rect(21, y0 + 2, 2, 8, 'purple_d')
    # 白衬衫与琥珀领带
    if direction != 'up':
        g.poly([(14, y0), (18, y0), (16, y0 + 6)], 'white')
        g.rect(16, y0 + 3, 1, 5, 'amber')
        g.px(15, y0 + 6, 'amber_d')
    # 针织纹理点
    for tx, ty in ((10, 19), (20, 21), (11, 23), (20, 18)):
        g.px(tx, ty + bob, 'purple_hi' if tx < 16 else 'purple_d')

    # 双臂：施法帧抬起，手持茶杯或双手机
    arm_l = y0 + 2 - (2 if cast else 0)
    arm_r = y0 + 2 - (2 if cast else 0)
    for ax, ay in ((6, arm_l), (23, arm_r)):
        g.rect(ax, ay, 3, 7, 'dark')
        g.rect(ax + 1, ay + 1, 1, 5, 'purple_hi' if ax == 6 else 'purple')
        g.rect(ax + 1, ay + 6, 2, 2, 'skin')
    if phase == 1:
        # 右手茶杯（杯口茶水 + 杯耳）
        cx, cy = 23, arm_r - 1
        g.rect(cx, cy, 4, 4, 'dark')
        g.rect(cx + 1, cy + 1, 2, 2, 'white')
        g.px(cx + 1, cy + 1, 'amber_d')
        g.px(cx + 4, cy + 1, 'white')
        g.px(cx + 4, cy + 2, 'dark')
    else:
        # 阶段二：双持手机
        for px, py in ((6, arm_l - 2), (23, arm_r - 2)):
            g.rect(px, py, 3, 5, 'dark')
            g.rect(px + 1, py + 1, 1, 3, 'mint')
            if cast:
                g.px(px + 1, py - 1, 'danger_hi')

    # 头部
    hy = 3 + bob
    g.rect(8, hy + 1, 16, 13, 'dark')
    g.rect(9, hy + 2, 14, 11, 'skin')
    g.rect(9, hy + 11, 14, 2, 'skin_sh')
    g.rect(7, hy + 6, 2, 3, 'skin')
    g.rect(23, hy + 6, 2, 3, 'skin_sh')
    # 稀疏灰黑头发 + 发际线
    g.rect(8, hy, 16, 5, 'dark')
    g.rect(9, hy + 1, 14, 3, 'hair')
    g.rect(9, hy + 4, 2, 4, 'hair_hi')
    g.rect(21, hy + 4, 2, 4, 'hair_hi')
    g.px(12, hy + 4, 'hair')
    g.px(19, hy + 4, 'hair')
    if direction == 'up':
        g.rect(9, hy + 5, 14, 7, 'hair')
        g.rect(12, hy + 6, 8, 2, 'grey_hi')
        return g
    # 圆眼镜（虚构角色特征）
    if direction == 'down':
        for gx in (10, 18):
            g.rect(gx, hy + 7, 5, 5, 'dark')
            g.rect(gx + 1, hy + 8, 3, 3, 'glass_hi')
            g.px(gx + 2, hy + 9, 'black')
            g.px(gx + 1, hy + 8, 'white')
        g.rect(15, hy + 8, 3, 1, 'dark')        # 鼻梁
        g.rect(12, hy + 6, 3, 1, 'hair')        # 严肃眉毛
        g.rect(18, hy + 6, 3, 1, 'hair')
        if cast:
            g.rect(14, hy + 12, 4, 2, 'dark')   # 张嘴发问
            g.px(15, hy + 12, 'danger')
        else:
            g.rect(14, hy + 12, 4, 1, 'dark')
    else:
        gx = 10 if direction == 'left' else 18
        g.rect(gx, hy + 7, 5, 5, 'dark')
        g.rect(gx + 1, hy + 8, 3, 3, 'glass_hi')
        g.px(gx + 2, hy + 9, 'black')
        g.rect(gx, hy + 6, 4, 1, 'hair')
        g.rect(14 if direction == 'left' else 17, hy + 12, 3, 1, 'dark')
    if cast:
        g.px(4, hy + 4, 'amber_hi')
        g.px(27, hy + 3, 'danger_hi')
    return g


def draw_boss_phase3(frame: int) -> Canvas:
    """48x48 六臂查岗完全体：手机、茶杯、进度表，4帧施法"""
    g = Canvas(48, 48)
    s = STRIDE[frame % 4]
    lift = (0, -2, -4, -1)[frame % 4]
    # 裤子与鞋（脚底锚点 46）
    g.rect(16 + s, 39, 6, 6, 'dark')
    g.rect(26 - s, 39, 6, 6, 'dark')
    g.rect(17 + s, 40, 4, 5, 'navy')
    g.rect(27 - s, 40, 4, 5, 'navy')
    g.rect(15 + s, 45, 7, 2, 'black')
    g.rect(25 - s, 45, 7, 2, 'black')

    # 宽大紫红外套
    g.rect(12, 24, 24, 17, 'dark')
    g.rect(13, 25, 22, 15, 'purple')
    g.rect(13, 25, 5, 14, 'purple_hi')
    g.rect(32, 26, 3, 13, 'purple_d')
    g.poly([(20, 24), (28, 24), (24, 33)], 'white')
    g.rect(23, 28, 2, 7, 'amber')
    for tx, ty in ((15, 30), (16, 35), (32, 31), (31, 36)):
        g.px(tx, ty, 'purple_hi' if tx < 24 else 'purple_d')

    # 六条手臂（每侧 3 条），分别持手机 / 进度表 / 茶杯
    for side in (-1, 1):
        for arm in range(3):
            ay = 26 + arm * 4 + lift + (arm - 1) * (1 if frame % 2 else -1)
            if side == -1:
                g.rect(4, ay, 9, 3, 'dark')
                g.rect(5, ay + 1, 7, 1, 'purple_hi' if arm == 0 else 'purple')
                g.rect(3, ay, 3, 3, 'skin')
                hx, hy = 1, ay - 3
            else:
                g.rect(35, ay, 9, 3, 'dark')
                g.rect(36, ay + 1, 7, 1, 'purple')
                g.rect(42, ay, 3, 3, 'skin')
                hx, hy = 43, ay - 3
            if arm == 0:  # 手机
                g.rect(hx + 1, hy, 4, 6, 'dark')
                g.rect(hx + 2, hy + 1, 2, 4, 'mint')
                g.px(hx + 2, hy + 1, 'white')
            elif arm == 1:  # 进度表
                g.rect(hx, hy + 1, 5, 5, 'dark')
                g.rect(hx + 1, hy + 2, 3, 3, 'white')
                g.px(hx + 1, hy + 3, 'danger')
                g.px(hx + 2, hy + 4, 'navy')
            else:  # 茶杯
                g.rect(hx + 1, hy + 1, 4, 4, 'dark')
                g.rect(hx + 2, hy + 2, 2, 2, 'cream')
                g.px(hx + 2, hy + 2, 'amber_d')
                g.px(hx + 5, hy + 2, 'white')

    # 大头 + 圆眼镜 + 狂躁头发
    g.rect(12, 5, 24, 20, 'dark')
    g.rect(13, 6, 22, 18, 'skin')
    g.rect(13, 21, 22, 3, 'skin_sh')
    g.rect(11, 11, 2, 4, 'skin')
    g.rect(35, 11, 2, 4, 'skin_sh')
    g.rect(12, 3, 24, 7, 'dark')
    g.rect(13, 4, 22, 5, 'hair')
    g.rect(14, 4, 8, 2, 'grey_hi')
    # 竖起的呆毛
    g.px(20, 1, 'dark')
    g.px(21, 1, 'hair')
    g.px(27, 2, 'dark')
    g.px(28, 2, 'hair')
    for gx in (15, 26):
        g.rect(gx, 12, 7, 6, 'dark')
        g.rect(gx + 1, 13, 5, 4, 'amber_hi' if frame in (1, 2) else 'glass_hi')
        g.px(gx + 3, 15, 'black')
        g.px(gx + 1, 13, 'white')
    g.rect(22, 14, 4, 1, 'dark')
    g.rect(17, 10, 5, 1, 'hair')
    g.rect(26, 10, 5, 1, 'hair')
    g.rect(20, 20, 8, 3 if frame in (1, 2) else 1, 'dark')
    g.px(22, 20, 'danger')
    # 漂浮问号气泡装饰（纯几何，无文字）
    for fx, fy in ((4, 4 + frame), (41, 6 - frame % 2)):
        g.rect(fx, fy, 4, 3, 'danger')
        g.px(fx + 1, fy + 1, 'white')
        g.px(fx, fy + 3, 'danger')
    return g


# ============================================================
# 实验室地砖与家具 16x16
# ============================================================
def tile_floor(a: bool) -> Canvas:
    g = Canvas(16, 16)
    g.rect(0, 0, 16, 16, 'cream' if a else 'cream_sh')
    g.rect(0, 15, 16, 1, 'warm')
    g.rect(15, 0, 1, 16, 'warm')
    pts = ((3, 4), (11, 2), (6, 11), (13, 12)) if a else ((2, 10), (9, 5), (13, 8), (5, 2))
    for x, y in pts:
        g.px(x, y, 'warm')
    g.line(0, 0, 1, 0, 'cream_hi')
    return g


def tile_wall(top: bool = False) -> Canvas:
    g = Canvas(16, 16)
    g.rect(0, 0, 16, 16, 'navy')
    g.rect(0, 0, 16, 2 if top else 1, 'navy_hi')
    g.rect(0, 14, 16, 2, 'dark')
    g.rect(0, 7, 16, 1, 'dark')
    g.rect(7, 0, 1, 7, 'dark')
    g.rect(12, 8, 1, 6, 'dark')
    g.px(3, 3, 'navy_hi')
    g.px(10, 10, 'navy_hi')
    return g


def tile_door() -> Canvas:
    g = Canvas(16, 16)
    g.rect(0, 0, 16, 16, 'dark')
    g.rect(1, 1, 14, 15, 'grey')
    g.rect(2, 2, 12, 14, 'metal' if 'metal' in P else 'grey_hi')
    g.rect(3, 3, 10, 5, 'glass')
    g.rect(4, 4, 4, 2, 'glass_hi')
    g.rect(3, 10, 10, 5, 'grey')
    g.rect(11, 10, 2, 2, 'amber')
    g.rect(0, 0, 16, 1, 'cream_sh')
    return g


def tile_window() -> Canvas:
    g = Canvas(16, 16)
    g.rect(0, 0, 16, 16, 'navy')
    g.rect(2, 2, 12, 11, 'dark')
    g.rect(3, 3, 10, 9, 'glass')
    g.rect(3, 3, 4, 4, 'glass_hi')
    g.rect(8, 3, 1, 9, 'navy')
    g.rect(3, 7, 10, 1, 'navy')
    g.rect(2, 13, 12, 2, 'navy_hi')
    return g


def tile_desk() -> Canvas:
    g = Canvas(16, 16)
    g.rect(1, 3, 14, 8, 'dark')
    g.rect(2, 4, 12, 6, 'wood_hi')
    g.rect(2, 8, 12, 2, 'wood')
    g.rect(2, 11, 2, 4, 'wood_d')
    g.rect(12, 11, 2, 4, 'wood_d')
    g.rect(4, 5, 4, 3, 'white')     # 纸张
    g.px(5, 6, 'teal')
    g.px(6, 7, 'navy')
    g.rect(10, 5, 2, 3, 'cream')    # 茶杯
    g.px(10, 5, 'amber_d')
    return g


def tile_desk_side() -> Canvas:
    g = Canvas(16, 16)
    g.rect(1, 2, 14, 12, 'dark')
    g.rect(2, 3, 12, 10, 'wood')
    g.rect(2, 3, 12, 2, 'wood_hi')
    for y in (6, 10):
        g.rect(3, y, 10, 3, 'wood_d')
        g.rect(7, y + 1, 2, 1, 'amber')
    return g


def tile_chair() -> Canvas:
    g = Canvas(16, 16)
    g.rect(4, 2, 8, 6, 'dark')
    g.rect(5, 3, 6, 4, 'navy_hi')
    g.rect(5, 4, 6, 1, 'teal_d')
    g.rect(3, 8, 10, 4, 'dark')
    g.rect(4, 9, 8, 2, 'navy')
    g.rect(7, 12, 2, 2, 'grey')
    g.rect(4, 14, 8, 1, 'dark')
    return g


def tile_monitor() -> Canvas:
    g = Canvas(16, 16)
    g.rect(2, 1, 12, 9, 'dark')
    g.rect(3, 2, 10, 7, 'navy')
    g.rect(4, 3, 8, 5, 'glass')
    g.px(4, 3, 'glass_hi')
    g.line(5, 7, 7, 5, 'mint')
    g.line(7, 5, 10, 4, 'amber')
    g.rect(7, 10, 2, 3, 'grey')
    g.rect(4, 13, 8, 2, 'dark')
    return g


def tile_keyboard() -> Canvas:
    g = Canvas(16, 16)
    g.rect(1, 5, 14, 7, 'dark')
    g.rect(2, 6, 12, 5, 'grey')
    for y in (7, 9):
        for x in (3, 5, 7, 9, 11):
            g.px(x, y, 'cream')
    g.rect(5, 11, 6, 1, 'grey_hi')
    return g


def tile_server() -> Canvas:
    g = Canvas(16, 16)
    g.rect(1, 0, 14, 16, 'dark')
    g.rect(2, 1, 12, 14, 'navy')
    g.rect(2, 1, 2, 14, 'navy_hi')
    for y in (2, 6, 10):
        g.rect(4, y, 8, 3, 'dark')
        g.rect(5, y + 1, 3, 1, 'grey')
        g.px(10, y + 1, 'mint')
        g.px(11, y + 1, 'amber' if y == 6 else 'danger')
    return g


def tile_ac() -> Canvas:
    g = Canvas(16, 16)
    g.rect(1, 3, 14, 10, 'dark')
    g.rect(2, 4, 12, 8, 'cream')
    g.rect(2, 4, 12, 1, 'white')
    for x in (4, 6, 8, 10):
        g.rect(x, 9, 1, 2, 'navy')
    g.rect(11, 6, 2, 2, 'mint')
    return g


def tile_outlet() -> Canvas:
    g = Canvas(16, 16)
    g.rect(4, 4, 8, 8, 'dark')
    g.rect(5, 5, 6, 6, 'cream')
    g.rect(6, 6, 1, 2, 'navy')
    g.rect(9, 6, 1, 2, 'navy')
    g.px(7, 9, 'navy')
    g.px(8, 9, 'navy')
    return g


def tile_trash() -> Canvas:
    g = Canvas(16, 16)
    g.rect(4, 3, 8, 12, 'dark')
    g.rect(5, 4, 6, 10, 'navy_hi')
    g.rect(3, 2, 10, 2, 'grey_hi')
    g.rect(6, 6, 1, 6, 'navy')
    g.rect(9, 6, 1, 6, 'navy')
    g.px(7, 3, 'cream')
    return g


def tile_plant() -> Canvas:
    g = Canvas(16, 16)
    g.rect(5, 11, 6, 4, 'dark')
    g.rect(6, 12, 4, 2, 'wood')
    g.rect(7, 6, 2, 6, 'leaf_d')
    for x, y in ((3, 6), (11, 5), (5, 3), (10, 8), (2, 9), (12, 2)):
        g.rect(x, y, 3, 2, 'leaf')
        g.px(x, y, 'leaf_hi')
    g.px(8, 4, 'leaf_hi')
    return g


def tile_box() -> Canvas:
    g = Canvas(16, 16)
    g.rect(2, 5, 12, 10, 'dark')
    g.rect(3, 6, 10, 8, 'wood_hi')
    g.rect(3, 6, 10, 1, 'cream')
    g.rect(7, 6, 2, 8, 'wood')
    g.rect(2, 5, 12, 2, 'wood')
    g.px(4, 8, 'wood_d')
    g.px(11, 12, 'wood_d')
    return g


def tile_whiteboard() -> Canvas:
    g = Canvas(16, 16)
    g.rect(1, 2, 14, 11, 'dark')
    g.rect(2, 3, 12, 9, 'white')
    g.line(3, 10, 6, 7, 'danger')
    g.line(6, 7, 9, 8, 'teal')
    g.line(9, 8, 12, 4, 'amber')
    g.rect(3, 4, 4, 1, 'navy')
    g.rect(6, 13, 4, 2, 'grey')
    return g


def tile_cabinet() -> Canvas:
    g = Canvas(16, 16)
    g.rect(2, 1, 12, 14, 'dark')
    g.rect(3, 2, 10, 12, 'grey')
    g.rect(3, 2, 2, 12, 'grey_hi')
    for y in (3, 7, 11):
        g.rect(5, y, 7, 3, 'navy_hi')
        g.rect(7, y + 1, 3, 1, 'cream')
    return g


# ============================================================
# 弹幕图标 32x32（可见核心约16px，碰撞半径8，无中文文字）
# 中央统一留净空浅色底板，供运行时清晰渲染短词
# ============================================================
def bullet_badge(g: Canvas) -> None:
    """中央净空浅色底板：让运行时叠加的中文短词在任何弹幕图形上都保持高对比"""
    g.rect(4, 8, 24, 16, 'dark')
    g.rect(5, 9, 22, 14, 'cream_hi')
    g.rect(5, 9, 22, 1, 'white')
    g.rect(5, 22, 22, 1, 'cream_sh')


def bullet_question() -> Canvas:
    g = Canvas(32, 32)
    # 红边白色对话气泡（中央留空供运行时叠加短词）
    g.rect(7, 6, 18, 15, 'danger_d')
    g.rect(8, 5, 16, 17, 'danger_d')
    g.rect(8, 7, 16, 13, 'danger')
    g.rect(9, 8, 14, 11, 'white')
    g.rect(9, 8, 5, 2, 'cream_hi')
    g.poly([(11, 20), (16, 20), (12, 26)], 'danger_d')
    g.poly([(12, 20), (15, 20), (12, 24)], 'danger')
    for x in (12, 15, 18):
        g.px(x, 17, 'danger')
    g.rect(8, 5, 6, 2, 'danger_hi')
    bullet_badge(g)
    return g


def bullet_phone() -> Canvas:
    g = Canvas(32, 32)
    # 橙色复古电话听筒 + 振动波纹
    g.poly([(7, 10), (12, 7), (15, 11), (12, 14), (20, 14), (17, 11), (20, 7), (25, 10),
            (25, 16), (22, 19), (10, 19), (7, 16)], 'danger_d')
    g.rect(8, 9, 4, 7, 'danger_hi')
    g.rect(20, 9, 4, 7, 'danger_hi')
    g.line(11, 15, 21, 15, 'amber_hi')
    g.rect(12, 17, 8, 3, 'danger')
    g.px(14, 18, 'white')
    g.px(18, 18, 'white')
    g.line(4, 6, 6, 8, 'amber')
    g.line(28, 6, 26, 8, 'amber')
    g.line(4, 22, 6, 20, 'amber')
    g.line(28, 22, 26, 20, 'amber')
    bullet_badge(g)
    return g


def bullet_meeting() -> Canvas:
    g = Canvas(32, 32)
    # 红色组会通知单（中央留空供运行时叠加短词）
    g.rect(8, 6, 16, 20, 'danger_d')
    g.rect(9, 7, 14, 18, 'white')
    g.rect(9, 7, 14, 4, 'danger')
    g.rect(11, 4, 2, 4, 'dark')
    g.rect(19, 4, 2, 4, 'dark')
    g.rect(11, 13, 10, 1, 'danger')
    g.rect(11, 16, 10, 1, 'warm')
    g.rect(11, 19, 7, 1, 'warm')
    g.px(9, 7, 'danger_hi')
    bullet_badge(g)
    return g


def bullet_ring() -> Canvas:
    g = Canvas(32, 32)
    # 橙红冲击核心 + 8 道像素芒刺
    g.circle(16, 16, 9, 'danger_d')
    g.circle(16, 16, 7.5, 'danger')
    g.circle(16, 16, 4.5, 'amber')
    g.px(15, 15, 'amber_hi')
    for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
        g.line(16 + dx * 8, 16 + dy * 8, 16 + dx * 13, 16 + dy * 13, 'danger_hi')
        g.px(16 + dx * 13, 16 + dy * 13, 'amber_hi')
    for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        g.line(16 + dx * 7, 16 + dy * 7, 16 + dx * 10, 16 + dy * 10, 'danger')
    bullet_badge(g)
    return g


def bullet_clock() -> Canvas:
    g = Canvas(32, 32)
    # DDL 倒计时：橙红闹钟表盘与指针
    g.rect(13, 4, 6, 3, 'danger_d')
    g.rect(14, 2, 4, 2, 'amber')
    g.circle(16, 17, 11, 'danger_d')
    g.circle(16, 17, 9.5, 'danger')
    g.circle(16, 17, 7.5, 'white')
    g.circle(16, 17, 6.5, 'cream_hi')
    g.line(16, 17, 16, 12, 'danger_d')
    g.line(16, 17, 20, 19, 'danger_d')
    g.px(16, 17, 'amber')
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        g.px(16 + dx * 6, 17 + dy * 6, 'danger_d')
    g.rect(5, 25, 4, 4, 'amber')
    g.rect(23, 25, 4, 4, 'amber')
    bullet_badge(g)
    return g


def bullet_why() -> Canvas:
    g = Canvas(32, 32)
    # 双重追问气泡：后方的追问叠在左上方
    g.rect(5, 4, 13, 11, 'danger_d')
    g.rect(6, 5, 11, 9, 'amber')
    g.rect(6, 5, 5, 2, 'amber_hi')
    g.poly([(7, 14), (11, 14), (7, 18)], 'danger_d')
    g.rect(10, 7, 3, 2, 'danger_d')
    g.rect(11, 9, 2, 2, 'danger_d')
    g.px(11, 12, 'danger_d')
    # 前方主气泡
    g.rect(13, 11, 15, 14, 'danger_d')
    g.rect(14, 12, 13, 12, 'white')
    g.rect(14, 12, 5, 2, 'cream_hi')
    g.poly([(22, 24), (26, 24), (25, 28)], 'danger_d')
    g.rect(18, 15, 4, 2, 'danger')
    g.rect(20, 17, 2, 2, 'danger')
    g.px(20, 20, 'danger')
    bullet_badge(g)
    return g


def bullet_paper() -> Canvas:
    g = Canvas(32, 32)
    # 文献堆叠：三张倾斜错位纸页 + 引用横线
    g.rect(6, 7, 16, 18, 'danger_d')
    g.rect(7, 8, 14, 16, 'amber')
    g.rect(9, 5, 16, 18, 'danger_d')
    g.rect(10, 6, 14, 16, 'cream')
    g.rect(11, 6, 4, 2, 'cream_hi')
    for y in (10, 13, 16):
        g.rect(12, y, 10, 1, 'danger')
    g.rect(12, 18, 6, 1, 'warm')
    g.rect(10, 8, 3, 3, 'danger_hi')
    bullet_badge(g)
    return g


def bullet_return() -> Canvas:
    g = Canvas(32, 32)
    # 回旋箭头：U 形折返轨迹
    g.rect(7, 8, 3, 14, 'danger_d')
    g.rect(10, 20, 12, 3, 'danger_d')
    g.rect(20, 9, 3, 14, 'danger_d')
    g.rect(8, 9, 2, 12, 'danger')
    g.rect(10, 21, 10, 2, 'danger')
    g.rect(21, 10, 2, 12, 'danger_hi')
    g.poly([(4, 9), (11, 9), (8, 4)], 'danger_d')
    g.poly([(5, 9), (10, 9), (8, 6)], 'amber_hi')
    g.poly([(18, 4), (25, 4), (22, 9)], 'danger_d')
    g.poly([(19, 5), (24, 5), (22, 8)], 'amber_hi')
    g.px(8, 10, 'amber')
    bullet_badge(g)
    return g


def bullet_at() -> Canvas:
    g = Canvas(32, 32)
    # 群内 @：橙红 @ 字形像素点阵
    for x, y in ((9, 14), (10, 11), (11, 9), (13, 8), (18, 8), (21, 9),
                 (23, 11), (24, 14), (23, 19), (21, 22), (18, 23), (12, 23),
                 (9, 21), (8, 18)):
        g.rect(x, y, 3, 3, 'danger_d')
    g.rect(12, 11, 9, 2, 'danger')
    g.rect(11, 13, 2, 7, 'danger')
    g.rect(19, 13, 2, 7, 'danger_hi')
    g.rect(13, 19, 7, 2, 'danger')
    g.rect(14, 14, 5, 4, 'danger_hi')
    g.rect(15, 15, 3, 2, 'white')
    g.rect(21, 11, 4, 2, 'amber')
    g.rect(23, 13, 2, 8, 'amber')
    bullet_badge(g)
    return g


def bullet_review() -> Canvas:
    g = Canvas(32, 32)
    # 盲审意见单：批注纸 + 红笔修改标记
    g.rect(7, 5, 18, 22, 'danger_d')
    g.rect(8, 6, 16, 20, 'white')
    g.rect(8, 6, 16, 4, 'danger')
    g.rect(11, 4, 2, 4, 'dark')
    g.rect(19, 4, 2, 4, 'dark')
    for y in (12, 15, 18, 21):
        g.rect(11, y, 7, 1, 'warm')
    g.line(18, 12, 22, 16, 'danger_d')
    g.line(22, 12, 18, 16, 'danger_d')
    g.line(18, 18, 22, 22, 'danger_d')
    g.line(22, 18, 18, 22, 'danger_d')
    g.px(9, 7, 'amber_hi')
    bullet_badge(g)
    return g


def bullet_slow() -> Canvas:
    g = Canvas(32, 32)
    # 减速场：蓝紫冰晶外缘 + 中央净空底板
    for dx, dy in ((0, -13), (0, 13), (-13, 0), (13, 0), (-9, -9), (9, -9), (-9, 9), (9, 9)):
        g.rect(15 + dx, 15 + dy, 2, 2, 'navy_hi')
        g.line(16, 16, 16 + dx, 16 + dy, 'teal_hi')
    g.circle(16, 16, 11, 'teal', fill=False)
    g.circle(16, 16, 13, 'navy_hi', fill=False)
    bullet_badge(g)
    return g


def bullet_burn() -> Canvas:
    g = Canvas(32, 32)
    # 燃烧区：橙黄火焰尖角 + 中央净空底板
    for x in (4, 10, 16, 22, 27):
        g.poly([(x, 5), (x + 3, 12), (x + 1, 9)], 'danger')
        g.poly([(x + 1, 27), (x + 3, 20), (x + 5, 27)], 'amber')
    g.rect(3, 8, 26, 2, 'amber_d')
    g.rect(3, 22, 26, 2, 'amber_d')
    bullet_badge(g)
    return g


def bullet_aura() -> Canvas:
    g = Canvas(32, 32)
    # 导师近身压迫：紫红双环 + 放射脉冲
    g.circle(16, 16, 13, 'purple', fill=False)
    g.circle(16, 16, 10, 'purple_hi', fill=False)
    for a in range(0, 360, 45):
        r = math.cos(math.radians(a))
        s = math.sin(math.radians(a))
        g.line(16 + int(r * 11), 16 + int(s * 11), 16 + int(r * 14), 16 + int(s * 14), 'danger_hi')
    bullet_badge(g)
    return g


def bullet_pull() -> Canvas:
    g = Canvas(32, 32)
    # 强制牵引：青蓝漩涡弧
    g.circle(16, 16, 13, 'teal_d', fill=False)
    g.circle(16, 16, 10, 'teal_hi', fill=False)
    for x, y in ((4, 11), (6, 21), (25, 10), (27, 20)):
        g.px(x, y, 'mint_hi')
        g.px(x + 1, y, 'teal_hi')
    g.line(5, 16, 9, 16, 'mint_hi')
    g.line(23, 16, 27, 16, 'mint_hi')
    bullet_badge(g)
    return g


# ============================================================
# 六项技能图标 32x32（无文字，统一深色描边、左上光源）
# ============================================================
def icon_shield() -> Canvas:
    g = Canvas(32, 32)
    g.poly([(16, 3), (27, 7), (26, 18), (16, 28), (6, 18), (5, 7)], 'dark')
    g.poly([(16, 5), (25, 8), (24, 17), (16, 26), (8, 17), (7, 8)], 'mint')
    g.poly([(16, 7), (23, 9), (22, 16), (16, 23), (9, 16), (9, 9)], 'teal_d')
    # 下降 Loss 曲线
    g.line(9, 11, 13, 13, 'amber_hi')
    g.line(13, 13, 16, 12, 'amber_hi')
    g.line(16, 12, 20, 19, 'amber_hi')
    g.line(20, 19, 23, 20, 'amber_hi')
    g.px(9, 10, 'white')
    return g


def icon_report() -> Canvas:
    g = Canvas(32, 32)
    g.rect(7, 4, 18, 24, 'dark')
    g.rect(8, 5, 16, 22, 'cream')
    g.rect(8, 5, 16, 5, 'mint')
    g.rect(10, 6, 8, 1, 'mint_hi')
    for y in (13, 17, 21):
        g.rect(10, y, 8, 1, 'warm')
    # 大勾
    g.line(10, 19, 14, 23, 'mint_d')
    g.line(14, 23, 23, 13, 'mint_d')
    g.line(14, 22, 22, 13, 'mint')
    g.px(8, 5, 'mint_hi')
    return g


def icon_radar() -> Canvas:
    g = Canvas(32, 32)
    g.circle(16, 16, 12, 'dark')
    g.circle(16, 16, 10, 'teal_d')
    g.circle(16, 16, 7, 'teal')
    g.circle(16, 16, 3, 'teal_d')
    g.line(16, 16, 24, 8, 'mint')
    g.line(16, 16, 21, 11, 'mint_hi')
    g.rect(21, 11, 3, 3, 'amber')
    g.px(10, 20, 'mint_hi')
    g.px(16, 16, 'white')
    return g


def icon_coffee() -> Canvas:
    g = Canvas(32, 32)
    # 热气
    for x in (11, 16, 21):
        g.line(x, 4, x + 1, 7, 'cream_hi')
        g.line(x + 1, 7, x, 10, 'cream_hi')
    g.rect(7, 12, 16, 14, 'dark')
    g.rect(8, 13, 14, 12, 'cream')
    g.rect(8, 13, 14, 3, 'amber')
    g.px(9, 13, 'amber_hi')
    g.rect(23, 15, 3, 7, 'dark')
    g.rect(23, 16, 2, 5, 'cream')
    g.rect(6, 25, 19, 3, 'dark')
    g.rect(7, 25, 17, 2, 'wood')
    g.rect(10, 18, 8, 4, 'amber_d')
    g.px(12, 19, 'cream')
    return g


def icon_shoes() -> Canvas:
    g = Canvas(32, 32)
    # 跑鞋 + 速度线
    for y, x0 in ((12, 3), (16, 2), (20, 4)):
        g.rect(x0, y, 5, 1, 'amber_hi')
    g.poly([(10, 10), (17, 10), (19, 18), (27, 20), (28, 25), (9, 25), (8, 17)], 'dark')
    g.poly([(11, 11), (16, 11), (18, 19), (26, 21), (26, 23), (10, 23), (10, 17)], 'teal_hi')
    g.rect(9, 24, 19, 2, 'white')
    g.line(13, 12, 18, 17, 'white')
    g.line(15, 12, 20, 17, 'white')
    g.px(18, 12, 'mint')
    return g


def icon_read() -> Canvas:
    g = Canvas(32, 32)
    g.rect(4, 6, 24, 17, 'dark')
    g.rect(5, 7, 22, 15, 'mint_d')
    g.rect(6, 8, 20, 13, 'mint')
    g.poly([(9, 21), (15, 21), (10, 27)], 'dark')
    g.poly([(10, 21), (14, 21), (10, 25)], 'mint')
    # 双已读勾
    g.line(9, 14, 12, 17, 'white')
    g.line(12, 17, 17, 11, 'white')
    g.line(14, 14, 17, 17, 'cream')
    g.line(17, 17, 23, 11, 'cream')
    g.px(6, 8, 'mint_hi')
    return g


def icon_shift() -> Canvas:
    g = Canvas(32, 32)
    # 工位腾挪：双向闪避箭头
    g.poly([(3, 12), (12, 12), (12, 8), (19, 15), (12, 22), (12, 18), (3, 18)], 'dark')
    g.poly([(5, 13), (11, 13), (11, 11), (16, 15), (11, 19), (11, 17), (5, 17)], 'mint')
    g.poly([(29, 12), (20, 12), (20, 8), (13, 15), (20, 22), (20, 18), (29, 18)], 'dark')
    g.poly([(27, 13), (21, 13), (21, 11), (16, 15), (21, 19), (21, 17), (27, 17)], 'teal_hi')
    g.rect(14, 14, 4, 2, 'white')
    return g


def icon_break() -> Canvas:
    g = Canvas(32, 32)
    # 摸鱼间隙：小沙发与休息波形
    g.rect(5, 14, 22, 10, 'dark')
    g.rect(6, 15, 20, 8, 'mint_d')
    g.rect(7, 16, 18, 4, 'mint')
    g.rect(4, 10, 5, 10, 'dark')
    g.rect(5, 11, 3, 8, 'teal_hi')
    g.rect(23, 10, 5, 10, 'dark')
    g.rect(24, 11, 3, 8, 'teal_hi')
    g.rect(8, 24, 2, 3, 'dark')
    g.rect(22, 24, 2, 3, 'dark')
    for x in (12, 16, 20):
        g.rect(x, 6, 2, 3, 'amber_hi')
    return g


def icon_radar2() -> Canvas:
    g = Canvas(32, 32)
    # 群消息雷达：信号塔 + 扩散波
    g.rect(14, 14, 4, 13, 'dark')
    g.rect(15, 15, 2, 11, 'teal_hi')
    g.line(10, 27, 22, 27, 'dark')
    g.circle(16, 13, 3, 'amber')
    g.circle(16, 13, 7, 'mint', fill=False)
    g.circle(16, 13, 11, 'teal', fill=False)
    g.px(22, 6, 'mint_hi')
    g.px(9, 6, 'mint_hi')
    return g


def icon_cap() -> Canvas:
    g = Canvas(32, 32)
    # 心理建设：上限提升的爱心护罩
    g.poly([(16, 3), (27, 7), (26, 18), (16, 28), (6, 18), (5, 7)], 'dark')
    g.poly([(16, 5), (25, 8), (24, 17), (16, 26), (8, 17), (7, 8)], 'amber')
    g.poly([(16, 7), (23, 9), (22, 16), (16, 23), (9, 16), (9, 9)], 'cream_hi')
    g.rect(11, 14, 3, 3, 'danger')
    g.rect(18, 14, 3, 3, 'danger')
    g.rect(12, 17, 8, 3, 'danger')
    g.rect(14, 20, 4, 2, 'danger')
    g.px(15, 10, 'white')
    return g


def icon_steady() -> Canvas:
    g = Canvas(32, 32)
    # 稳住心态：锚与稳定波纹
    g.line(16, 5, 16, 25, 'dark')
    g.line(16, 6, 16, 24, 'grey_hi')
    g.rect(12, 5, 8, 3, 'dark')
    g.rect(13, 6, 6, 1, 'white')
    g.line(8, 12, 24, 12, 'dark')
    g.line(9, 12, 23, 12, 'amber_hi')
    g.poly([(6, 19), (10, 24), (22, 24), (26, 19)], 'dark')
    g.poly([(8, 20), (11, 22), (21, 22), (24, 20)], 'mint')
    g.px(16, 9, 'amber')
    return g


def icon_thermos() -> Canvas:
    g = Canvas(32, 32)
    # 保温杯：青绿杯身 + 加号
    g.rect(11, 3, 10, 4, 'dark')
    g.rect(12, 4, 8, 2, 'grey_hi')
    g.rect(9, 7, 14, 21, 'dark')
    g.rect(10, 8, 12, 19, 'teal')
    g.rect(11, 9, 3, 17, 'teal_hi')
    g.rect(20, 9, 1, 17, 'teal_d')
    g.rect(12, 15, 8, 2, 'cream_hi')
    g.rect(15, 12, 2, 8, 'cream_hi')
    g.rect(10, 25, 12, 2, 'dark')
    return g


# ============================================================
# 可拾取补给 32x32（青绿系，与橙红弹幕强对比，无文字）
# ============================================================
def pickup_cocoa() -> Canvas:
    g = Canvas(32, 32)
    # 青绿光晕 + 热可可杯 + 加号
    g.circle(16, 16, 14, 'mint_d', fill=False)
    g.circle(16, 16, 12, 'mint', fill=False)
    for x in (12, 16, 20):
        g.line(x, 3, x + 1, 6, 'cream_hi')
    g.rect(9, 9, 14, 17, 'dark')
    g.rect(10, 10, 12, 15, 'mint')
    g.rect(11, 11, 3, 13, 'mint_hi')
    g.rect(23, 12, 3, 7, 'dark')
    g.rect(23, 13, 2, 5, 'mint_hi')
    g.rect(14, 15, 4, 2, 'white')
    g.rect(15, 14, 2, 4, 'white')
    g.rect(8, 26, 16, 2, 'dark')
    return g


def pickup_calm() -> Canvas:
    g = Canvas(32, 32)
    # 冷静便签：青绿光晕 + 折叠便签 + 清屏十字
    g.circle(16, 16, 14, 'teal', fill=False)
    g.circle(16, 16, 12, 'mint_hi', fill=False)
    g.rect(7, 7, 18, 18, 'dark')
    g.rect(8, 8, 16, 16, 'cream_hi')
    g.poly([(18, 8), (24, 8), (24, 14)], 'mint_d')
    g.poly([(18, 8), (24, 14), (18, 14)], 'mint')
    for y in (12, 15, 18, 21):
        g.rect(10, y, 6, 1, 'teal')
    g.rect(16, 18, 5, 2, 'mint_d')
    g.rect(18, 16, 2, 6, 'mint_d')
    g.px(10, 10, 'white')
    return g


def pickup_barrier() -> Canvas:
    g = Canvas(32, 32)
    # 免打扰牌：蓝紫盾牌 + 静音斜杠
    g.circle(16, 16, 14, 'navy_hi', fill=False)
    g.circle(16, 16, 12, 'teal_hi', fill=False)
    g.poly([(16, 5), (25, 9), (24, 19), (16, 27), (8, 19), (7, 9)], 'dark')
    g.poly([(16, 7), (23, 10), (22, 18), (16, 25), (10, 18), (9, 10)], 'navy_hi')
    g.poly([(16, 8), (22, 11), (21, 17), (16, 23), (11, 17), (10, 11)], 'teal_hi')
    g.line(11, 20, 21, 10, 'white')
    g.line(12, 20, 21, 11, 'cream_hi')
    g.px(12, 11, 'white')
    return g


def pickup_haste() -> Canvas:
    g = Canvas(32, 32)
    # 冰美式：青蓝外圈 + 冰杯 + 闪电
    g.circle(16, 16, 14, 'teal_d', fill=False)
    g.circle(16, 16, 12, 'mint_hi', fill=False)
    g.poly([(9, 10), (23, 10), (21, 26), (11, 26)], 'dark')
    g.poly([(10, 11), (22, 11), (20, 25), (12, 25)], 'teal_hi')
    g.rect(11, 12, 10, 4, 'mint_hi')
    g.rect(8, 8, 16, 2, 'white')
    g.poly([(17, 13), (13, 19), (16, 19), (14, 24), (20, 17), (17, 17)], 'amber_hi')
    return g


def pickup_slow() -> Canvas:
    g = Canvas(32, 32)
    # 摸鱼缓速贴：暖金外圈 + 沙漏
    g.circle(16, 16, 14, 'amber_d', fill=False)
    g.circle(16, 16, 12, 'amber_hi', fill=False)
    g.rect(9, 6, 14, 2, 'dark')
    g.rect(9, 24, 14, 2, 'dark')
    g.rect(10, 8, 12, 2, 'cream_hi')
    g.rect(10, 22, 12, 2, 'cream_hi')
    g.poly([(11, 10), (21, 10), (16, 16)], 'amber')
    g.poly([(16, 16), (21, 22), (11, 22)], 'amber_hi')
    g.line(16, 16, 16, 20, 'dark')
    g.px(13, 12, 'white')
    return g


# ============================================================
# 特效 48x48 × 4帧
# ============================================================
def fx_hit(frame: int) -> Canvas:
    g = Canvas(48, 48)
    r = (4, 9, 14, 18)[frame]
    col = ('white', 'amber_hi', 'danger_hi', 'danger')[frame]
    for i in range(6):
        a = i * (3.14159 / 3) + frame * 0.2
        x1, y1 = 24 + int((r - 3) * __import__('math').cos(a)), 24 + int((r - 3) * __import__('math').sin(a))
        x2, y2 = 24 + int(r * __import__('math').cos(a)), 24 + int(r * __import__('math').sin(a))
        g.line(x1, y1, x2, y2, col)
        g.px(x2, y2, 'white' if frame < 2 else 'amber_hi')
    if frame < 3:
        g.circle(24, 24, 4 - frame, 'amber_hi')
    return g


def fx_shield(frame: int) -> Canvas:
    g = Canvas(48, 48)
    r = (11, 15, 19, 22)[frame]
    g.circle(24, 24, r, 'mint_d' if frame < 2 else 'mint', fill=False)
    g.circle(24, 24, r - 1, 'mint_hi', fill=False)
    for i in range(8):
        a = i * 0.785 + frame * 0.1
        x = 24 + int(r * __import__('math').cos(a))
        y = 24 + int(r * __import__('math').sin(a))
        g.rect(x, y, 2, 2, 'mint_hi' if frame < 3 else 'teal')
    return g


def fx_clear(frame: int) -> Canvas:
    g = Canvas(48, 48)
    r = (8, 16, 22, 26)[frame]
    g.circle(24, 24, r, 'teal', fill=False)
    g.circle(24, 24, r - 2, 'mint_hi', fill=False)
    for x, y in ((24, 24 - r), (24 + r, 24), (24, 24 + r), (24 - r, 24)):
        g.rect(x - 1, y - 1, 3, 3, 'white')
    if frame == 0:
        g.circle(24, 24, 4, 'mint')
    return g


def fx_coffee(frame: int) -> Canvas:
    g = Canvas(48, 48)
    base = 34 - frame * 5
    for x, dy in ((16, 0), (24, 4), (32, -2)):
        y = base + dy
        g.rect(x - 1, y - 1, 5, 5, 'mint_d')
        g.rect(x, y, 3, 3, 'mint_hi')
        g.rect(x + 1, y - 3, 1, 9, 'white')
        g.rect(x - 3, y + 1, 9, 1, 'white')
    g.px(20, 12 + frame, 'amber_hi')
    g.px(30, 16 + frame, 'amber_hi')
    return g


# ============================================================
# UI 9-slice（源 18x18，3x 输出 54x54，切片边界 18px）
# ============================================================
def ui_panel(cream: bool) -> Canvas:
    g = Canvas(18, 18)
    bg = 'cream' if cream else 'white'
    hi = 'cream_hi' if cream else 'white'
    sh = 'cream_sh' if cream else 'grey_hi'
    border = 'navy' if cream else 'navy_hi'
    g.rect(0, 0, 18, 18, border)
    g.rect(1, 1, 16, 16, bg)
    g.rect(1, 1, 16, 2, hi)
    g.rect(1, 15, 16, 2, sh)
    g.rect(15, 1, 2, 16, sh)
    g.px(2, 2, 'white' if cream else 'white')
    g.px(15, 15, 'warm' if cream else 'grey')
    return g


def ui_card() -> Canvas:
    g = Canvas(18, 18)
    g.rect(0, 0, 18, 18, 'mint')
    g.rect(2, 2, 14, 14, 'navy')
    g.rect(3, 3, 12, 12, 'dark')
    g.rect(3, 3, 12, 1, 'navy_hi')
    g.px(1, 1, 'amber_hi')
    g.px(16, 1, 'amber_hi')
    g.px(1, 16, 'amber_hi')
    g.px(16, 16, 'amber_hi')
    return g


def build_sheet(cells: list[Canvas], cols: int) -> Canvas:
    rows = (len(cells) + cols - 1) // cols
    w, h = cells[0].w, cells[0].h
    sheet = Canvas(cols * w, rows * h)
    for i, cell in enumerate(cells):
        sheet.blit(cell, (i % cols) * w, (i // cols) * h)
    return sheet


def main() -> None:
    os.makedirs(SRC, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)

    # 角色：4方向×4帧行走，1x 输出 -> 32x32 单元格（与 HIT_RADIUS=7 对齐，弹幕缝隙更好穿）
    walk = [draw_student(d, f) for d in ('down', 'left', 'right', 'up') for f in range(4)]
    emit('player_walk', build_sheet(walk, 4), 1, '32x32 源格 4方向×4帧，脚底锚点 y=30，1x')
    idle = [draw_student(d, 0) for d in ('down', 'left', 'right', 'up')]
    emit('player_idle', build_sheet(idle, 1), 1, '32x32 源格 4方向待机，1x')

    for phase in (1, 2):
        cells = [draw_boss(phase, d, f) for d in ('down', 'left', 'right', 'up') for f in range(4)]
        emit(f'boss_p{phase}', build_sheet(cells, 4), 1, f'32x32 源格导师阶段{phase} 4方向×4帧，1x')
    p3 = [draw_boss_phase3(f) for f in range(4)]
    emit('boss_p3', build_sheet(p3, 4), 1, '48x48 源格六臂完全体 4帧施法，1x（较阶段一二大 1.5 倍）')

    tiles = {
        'tile_floor_a': tile_floor(True),
        'tile_floor_b': tile_floor(False),
        'tile_wall': tile_wall(False),
        'tile_wall_top': tile_wall(True),
        'tile_wall_corner': tile_wall(True),
        'tile_door': tile_door(),
        'tile_window': tile_window(),
        'tile_desk': tile_desk(),
        'tile_desk_side': tile_desk_side(),
        'tile_chair': tile_chair(),
        'tile_monitor': tile_monitor(),
        'tile_keyboard': tile_keyboard(),
        'tile_server': tile_server(),
        'tile_ac': tile_ac(),
        'tile_outlet': tile_outlet(),
        'tile_trash': tile_trash(),
        'tile_plant': tile_plant(),
        'tile_box': tile_box(),
        'tile_whiteboard': tile_whiteboard(),
        'tile_cabinet': tile_cabinet(),
    }
    for name, canvas in tiles.items():
        emit(name, canvas, 3, '16x16 实验室地砖/家具，3x')

    for name, fn in (
        ('bullet_question', bullet_question),
        ('bullet_phone', bullet_phone),
        ('bullet_meeting', bullet_meeting),
        ('bullet_ring', bullet_ring),
        ('bullet_clock', bullet_clock),
        ('bullet_why', bullet_why),
        ('bullet_paper', bullet_paper),
        ('bullet_return', bullet_return),
        ('bullet_at', bullet_at),
        ('bullet_review', bullet_review),
        ('bullet_slow', bullet_slow),
        ('bullet_burn', bullet_burn),
        ('bullet_aura', bullet_aura),
        ('bullet_pull', bullet_pull),
    ):
        emit(name, fn(), 1, '32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8')

    for name, fn in (
        ('pickup_cocoa', pickup_cocoa),
        ('pickup_calm', pickup_calm),
        ('pickup_barrier', pickup_barrier),
        ('pickup_haste', pickup_haste),
        ('pickup_slow', pickup_slow),
    ):
        emit(name, fn(), 1, '32x32 青绿/蓝紫系可拾取补给图标，无文字，1x')

    for name, fn in (
        ('skill_shield', icon_shield),
        ('skill_report', icon_report),
        ('skill_radar', icon_radar),
        ('skill_coffee', icon_coffee),
        ('skill_shoes', icon_shoes),
        ('skill_read', icon_read),
        ('skill_shift', icon_shift),
        ('skill_break', icon_break),
        ('skill_radar2', icon_radar2),
        ('skill_cap', icon_cap),
        ('skill_steady', icon_steady),
        ('skill_thermos', icon_thermos),
    ):
        emit(name, fn(), 2, '32x32 技能图标，无文字，2x')

    for name, fn in (
        ('fx_hit', fx_hit), ('fx_shield', fx_shield),
        ('fx_clear', fx_clear), ('fx_coffee', fx_coffee),
    ):
        emit(name, build_sheet([fn(f) for f in range(4)], 4), 2, '48x48 ×4帧特效，2x')

    emit('ui_panel', ui_panel(False), 3, '18x18 9-slice 可染色按钮底板（切片18px），3x')
    emit('ui_panel_cream', ui_panel(True), 3, '18x18 9-slice 暖灰面板（切片18px），3x')
    emit('ui_card', ui_card(), 3, '18x18 9-slice 卡片边框（切片18px），3x')

    # 生成来源清单
    lines = [
        '# 美术资源清单与来源记录',
        '',
        '全部素材由 `tools/generate_assets.py` 与 `tools/pixel.py` 逐像素原创生成，',
        '无外部商业素材、无 AI 生成图切片误差、无水印、无烘焙中文文字。',
        '授权：本项目原创，可自由用于本游戏及其发布物（CC0）。',
        '源网格保存在 `assets/source/`，游戏运行资源保存在 `public/assets/`。',
        '',
        '视觉依据：`input_docs/art_reference.png`（总览参考，非直接切片使用）。',
        '色板依据：`input_docs/GDD.md` 第5节。',
        '',
        '| 文件 | 源网格 | 输出倍数 | 说明 |',
        '|---|---|---|---|',
    ]
    for name, size, scale, note in MANIFEST:
        lines.append(f'| `{name}` | {size} | {scale}x | {note} |')
    with open(os.path.join(OUT, 'MANIFEST.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print(f'generated {len(MANIFEST)} textures -> {OUT}')


if __name__ == '__main__':
    main()
