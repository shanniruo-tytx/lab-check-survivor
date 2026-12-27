"""生成素材总览预览图，用于人工视觉核查（不进入游戏运行资源）。"""
from __future__ import annotations

import os
import struct
import sys
import zlib

sys.path.insert(0, os.path.dirname(__file__))
from pixel import Canvas  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets')


def load_png(path: str) -> Canvas:
    with open(path, 'rb') as f:
        data = f.read()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    pos = 8
    w = h = 0
    idat = bytearray()
    while pos < len(data):
        length = struct.unpack('>I', data[pos:pos + 4])[0]
        tag = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        if tag == b'IHDR':
            w, h = struct.unpack('>II', chunk[:8])
        elif tag == b'IDAT':
            idat.extend(chunk)
        pos += 12 + length
    raw = zlib.decompress(bytes(idat))
    g = Canvas(w, h)
    stride = w * 4
    for y in range(h):
        off = y * (stride + 1)
        assert raw[off] == 0
        g.buf[y * stride:(y + 1) * stride] = raw[off + 1:off + 1 + stride]
    return g


def paste_sheet(canvas: Canvas, name: str, x: int, y: int, scale: int = 1) -> None:
    src = load_png(os.path.join(OUT, f'{name}.png')).scale_nearest(scale)
    # 深灰棋盘背景便于看透明边缘
    for yy in range(src.h):
        for xx in range(src.w):
            i = (yy * src.w + xx) * 4
            if src.buf[i + 3] < 250:
                bg = (48, 56, 62, 255) if ((xx + yy) // 8) % 2 == 0 else (38, 46, 52, 255)
                src.buf[i:i + 4] = bytes(bg)
    canvas.blit(src, x, y)


def main() -> None:
    sheet = Canvas(1280, 900)
    sheet.rect(0, 0, 1280, 900, (26, 35, 42, 255))
    # 角色行（1x 实际尺寸，预览 2x 放大便于核查像素细节）
    paste_sheet(sheet, 'player_walk', 10, 10, 2)
    paste_sheet(sheet, 'player_idle', 280, 10, 2)
    paste_sheet(sheet, 'boss_p1', 380, 10, 2)
    paste_sheet(sheet, 'boss_p2', 650, 10, 2)
    paste_sheet(sheet, 'boss_p3', 920, 10, 2)
    # 地砖 20 枚，10x2
    tiles = ['tile_floor_a', 'tile_floor_b', 'tile_wall', 'tile_wall_top', 'tile_door',
             'tile_window', 'tile_desk', 'tile_desk_side', 'tile_chair', 'tile_monitor',
             'tile_keyboard', 'tile_server', 'tile_ac', 'tile_outlet', 'tile_trash',
             'tile_plant', 'tile_box', 'tile_whiteboard', 'tile_cabinet', 'ui_panel_cream']
    for i, t in enumerate(tiles):
        paste_sheet(sheet, t, 420 + (i % 10) * 84, 270 + (i // 10) * 84, 1)
    # 14 种弹幕图标 + 5 种补给图标
    bullets = ['bullet_question', 'bullet_clock', 'bullet_why', 'bullet_paper', 'bullet_phone',
               'bullet_return', 'bullet_meeting', 'bullet_at', 'bullet_ring', 'bullet_review',
               'bullet_slow', 'bullet_burn', 'bullet_aura', 'bullet_pull']
    for i, n in enumerate(bullets):
        paste_sheet(sheet, n, 10 + i * 56, 470, 1)
    for i, n in enumerate(['pickup_cocoa', 'pickup_calm', 'pickup_barrier', 'pickup_haste', 'pickup_slow']):
        paste_sheet(sheet, n, 10 + i * 56, 520, 1)
    # 12 项技能图标，两行 6 列
    skills = ['skill_shield', 'skill_report', 'skill_radar', 'skill_coffee', 'skill_shoes', 'skill_read',
              'skill_shift', 'skill_break', 'skill_radar2', 'skill_cap', 'skill_steady', 'skill_thermos']
    for i, n in enumerate(skills):
        paste_sheet(sheet, n, 340 + (i % 6) * 72, 510 + (i // 6) * 72, 1)
    # 特效
    for i, n in enumerate(['fx_hit', 'fx_shield', 'fx_clear', 'fx_coffee']):
        paste_sheet(sheet, n, 10 + i * 400, 680, 1)
    path = os.path.join(ROOT, 'asset_preview.png')
    sheet.save(path, 1)
    print('preview:', path)


if __name__ == '__main__':
    main()
