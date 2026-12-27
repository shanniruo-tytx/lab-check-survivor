"""资源技术美术质检：尺寸、RGBA透明、脚底锚点、色数、弹幕净空底板、WAV 无削波。"""
from __future__ import annotations

import os
import struct
import sys
import wave

sys.path.insert(0, os.path.dirname(__file__))
from preview_assets import load_png  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets')

EXPECTED = {
    'player_walk.png': (128, 128), 'player_idle.png': (32, 128),
    'boss_p1.png': (128, 128), 'boss_p2.png': (128, 128), 'boss_p3.png': (192, 48),
    'pickup_cocoa.png': (32, 32), 'pickup_calm.png': (32, 32),
    'pickup_barrier.png': (32, 32), 'pickup_haste.png': (32, 32), 'pickup_slow.png': (32, 32),
    'ui_panel.png': (54, 54), 'ui_panel_cream.png': (54, 54), 'ui_card.png': (54, 54),
}
for f in ('bullet_question', 'bullet_phone', 'bullet_meeting', 'bullet_ring',
          'bullet_clock', 'bullet_why', 'bullet_paper', 'bullet_return',
          'bullet_at', 'bullet_review', 'bullet_slow', 'bullet_burn',
          'bullet_aura', 'bullet_pull'):
    EXPECTED[f'{f}.png'] = (32, 32)
for f in ('fx_hit.png', 'fx_shield.png', 'fx_clear.png', 'fx_coffee.png'):
    EXPECTED[f] = (384, 96)
for f in ('skill_shield.png', 'skill_report.png', 'skill_radar.png',
          'skill_coffee.png', 'skill_shoes.png', 'skill_read.png',
          'skill_shift.png', 'skill_break.png', 'skill_radar2.png',
          'skill_cap.png', 'skill_steady.png', 'skill_thermos.png'):
    EXPECTED[f] = (64, 64)
TILES = ['tile_floor_a', 'tile_floor_b', 'tile_wall', 'tile_wall_top', 'tile_wall_corner',
         'tile_door', 'tile_window', 'tile_desk', 'tile_desk_side', 'tile_chair',
         'tile_monitor', 'tile_keyboard', 'tile_server', 'tile_ac', 'tile_outlet',
         'tile_trash', 'tile_plant', 'tile_box', 'tile_whiteboard', 'tile_cabinet']
for t in TILES:
    EXPECTED[f'{t}.png'] = (48, 48)


def check_png(name: str) -> list[str]:
    g = load_png(os.path.join(OUT, name))
    issues = []
    if (g.w, g.h) != EXPECTED[name]:
        issues.append(f'尺寸不符: {(g.w, g.h)} != {EXPECTED[name]}')
    colors = set()
    transparent = 0
    for i in range(0, len(g.buf), 4):
        a = g.buf[i + 3]
        if a == 0:
            transparent += 1
        elif a == 255:
            colors.add((g.buf[i], g.buf[i + 1], g.buf[i + 2]))
    # 像素风刻意限制调色板：角色精灵应 >=8 色，小尺寸 tile/图标 >=2 色且不允许纯色块
    min_colors = 8 if name.startswith(('player_', 'boss_')) else 2
    if len(colors) < min_colors:
        issues.append(f'色数过少({len(colors)} < {min_colors})，疑似色块占位')
    if not name.startswith('tile_') and not name.startswith('ui_'):
        if transparent == 0:
            issues.append('缺少透明背景')
        # 角色脚底锚点检查（每个单元格底部 6 行内应有不透明足部像素）
        if name.startswith(('player_', 'boss_')):
            cell = 48 if name == 'boss_p3.png' else 32
            for cy in range(0, g.h, cell):
                for cx in range(0, g.w, cell):
                    foot = sum(1 for y in range(cy + cell - 6, cy + cell)
                               for x in range(cx, cx + cell)
                               if g.buf[(y * g.w + x) * 4 + 3] > 0)
                    if foot < 3:
                        issues.append(f'锚点异常 cell=({cx},{cy}) foot={foot}')
    # 弹幕中央净空底板检查：确保运行时短词有高对比承载区（防止底板代码不可达）
    if name.startswith('bullet_'):
        cream = sum(1 for y in range(10, 22) for x in range(6, 26)
                    if g.buf[(y * g.w + x) * 4:(y * g.w + x) * 4 + 3] == bytes((248, 242, 228)))
        if cream < 140:
            issues.append(f'中央净空底板缺失 cream_px={cream}')
    return issues


def check_wav(name: str) -> list[str]:
    path = os.path.join(OUT, name)
    with wave.open(path, 'rb') as w:
        n = w.getnframes()
        rate = w.getframerate()
        data = w.readframes(n)
    vals = struct.unpack(f'<{n}h', data)
    peak = max(abs(v) for v in vals) / 32768
    issues = []
    if peak >= 0.99:
        issues.append(f'削波风险 peak={peak:.3f}')
    if n / rate > 1.0:
        issues.append('时长超过 1 秒')
    return issues


def main() -> None:
    files = sorted(os.listdir(OUT))
    pngs = [f for f in files if f.endswith('.png')]
    wavs = [f for f in files if f.endswith('.wav')]
    issues = {}
    for name in pngs:
        err = check_png(name)
        if err:
            issues[name] = err
    for name in wavs:
        err = check_wav(name)
        if err:
            issues[name] = err
    print(f'PNG: {len(pngs)} (expected {len(EXPECTED)}), WAV: {len(wavs)}')
    missing = sorted(set(EXPECTED) - set(pngs))
    if missing:
        print('MISSING:', missing)
    if issues:
        print('ISSUES:', issues)
        sys.exit(1)
    print('ALL ASSET CHECKS PASSED')


if __name__ == '__main__':
    main()
