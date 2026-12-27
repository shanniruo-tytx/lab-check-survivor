"""零依赖像素画布：整数网格、硬边、透明背景、最近邻整数放大导出 PNG。"""
from __future__ import annotations

import math
import os
import struct
import zlib

# GDD 色板 + 同色系明暗阶（硬边像素，不使用渐变）
P = {
    'cream': (232, 223, 205),
    'cream_hi': (248, 242, 228),
    'cream_sh': (201, 190, 171),
    'warm': (166, 154, 137),
    'warm_d': (126, 115, 102),
    'navy': (52, 67, 75),
    'navy_hi': (76, 94, 104),
    'dark': (26, 35, 42),
    'teal': (67, 138, 154),
    'teal_hi': (98, 178, 188),
    'teal_d': (40, 94, 108),
    'purple': (113, 61, 88),
    'purple_hi': (149, 88, 120),
    'purple_d': (74, 37, 58),
    'danger': (232, 93, 74),
    'danger_hi': (255, 140, 102),
    'danger_d': (158, 48, 46),
    'amber': (245, 185, 66),
    'amber_hi': (255, 220, 128),
    'amber_d': (176, 118, 36),
    'mint': (117, 201, 165),
    'mint_hi': (172, 232, 200),
    'mint_d': (64, 142, 114),
    'skin': (246, 213, 180),
    'skin_sh': (214, 172, 140),
    'hair': (40, 42, 52),
    'hair_hi': (66, 70, 84),
    'grey': (122, 132, 138),
    'grey_hi': (166, 176, 182),
    'white': (252, 248, 238),
    'black': (20, 24, 30),
    'wood': (178, 132, 94),
    'wood_hi': (206, 160, 116),
    'wood_d': (126, 90, 62),
    'glass': (92, 152, 168),
    'glass_hi': (166, 214, 220),
    'leaf': (96, 168, 118),
    'leaf_hi': (138, 200, 142),
    'leaf_d': (56, 116, 80),
}
Color = tuple[int, int, int]


def c(name: str | Color) -> tuple[int, int, int, int]:
    rgb = P[name] if isinstance(name, str) else name
    return (rgb[0], rgb[1], rgb[2], 255)


TRANS = (0, 0, 0, 0)


class Canvas:
    def __init__(self, w: int, h: int):
        self.w = w
        self.h = h
        self.buf = bytearray(w * h * 4)

    def px(self, x: int, y: int, col: str | Color | tuple[int, int, int, int]) -> None:
        xi, yi = int(x), int(y)
        if 0 <= xi < self.w and 0 <= yi < self.h:
            v = c(col) if not (isinstance(col, tuple) and len(col) == 4) else col
            i = (yi * self.w + xi) * 4
            self.buf[i:i + 4] = bytes(v)

    def rect(self, x: int, y: int, w: int, h: int, col: str | Color) -> None:
        for yy in range(int(y), int(y) + int(h)):
            for xx in range(int(x), int(x) + int(w)):
                self.px(xx, yy, col)

    def frame(self, x: int, y: int, w: int, h: int, col: str | Color, t: int = 1) -> None:
        self.rect(x, y, w, t, col)
        self.rect(x, y + h - t, w, t, col)
        self.rect(x, y, t, h, col)
        self.rect(x + w - t, y, t, h, col)

    def line(self, x0: int, y0: int, x1: int, y1: int, col: str | Color) -> None:
        x0, y0, x1, y1 = map(int, (x0, y0, x1, y1))
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx - dy
        while True:
            self.px(x0, y0, col)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x0 += sx
            if e2 < dx:
                err += dx
                y0 += sy

    def circle(self, cx: float, cy: float, r: float, col: str | Color, fill: bool = True) -> None:
        r2 = r * r
        x0, x1 = int(cx - r - 1), int(cx + r + 1)
        y0, y1 = int(cy - r - 1), int(cy + r + 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                d = (x - cx) ** 2 + (y - cy) ** 2
                if fill:
                    if d <= r2:
                        self.px(x, y, col)
                elif (r - 1) ** 2 <= d <= r2:
                    self.px(x, y, col)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float, col: str | Color) -> None:
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    self.px(x, y, col)

    def poly(self, pts: list[tuple[int, int]], col: str | Color) -> None:
        if not pts:
            return
        ymin = max(0, min(p[1] for p in pts))
        ymax = min(self.h - 1, max(p[1] for p in pts))
        for y in range(ymin, ymax + 1):
            xs = []
            for i in range(len(pts)):
                x1, y1 = pts[i]
                x2, y2 = pts[(i + 1) % len(pts)]
                if (y1 <= y < y2) or (y2 <= y < y1):
                    xs.append(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
            xs.sort()
            for k in range(0, len(xs) - 1, 2):
                for x in range(int(math.ceil(xs[k])), int(math.floor(xs[k + 1])) + 1):
                    self.px(x, y, col)

    def blit(self, other: 'Canvas', dx: int = 0, dy: int = 0) -> None:
        for y in range(other.h):
            for x in range(other.w):
                i = (y * other.w + x) * 4
                a = other.buf[i + 3]
                if a:
                    self.px(dx + x, dy + y, tuple(other.buf[i:i + 4]))

    def scale_nearest(self, factor: int) -> 'Canvas':
        out = Canvas(self.w * factor, self.h * factor)
        for y in range(self.h):
            for x in range(self.w):
                i = (y * self.w + x) * 4
                px = tuple(self.buf[i:i + 4])
                if px[3] == 0:
                    continue
                yy, xx = y * factor, x * factor
                for oy in range(factor):
                    row = ((yy + oy) * out.w + xx) * 4
                    line_bytes = bytes(px) * factor
                    out.buf[row:row + factor * 4] = line_bytes
        return out

    def save(self, path: str, scale: int = 1) -> None:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        img = self.scale_nearest(scale) if scale > 1 else self
        raw = bytearray()
        stride = img.w * 4
        for y in range(img.h):
            raw.append(0)  # PNG filter none
            raw.extend(img.buf[y * stride:(y + 1) * stride])
        def chunk(tag: bytes, data: bytes) -> bytes:
            return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))
        png = b'\x89PNG\r\n\x1a\n'
        png += chunk(b'IHDR', struct.pack('>IIBBBBB', img.w, img.h, 8, 6, 0, 0, 0))
        png += chunk(b'IDAT', zlib.compress(bytes(raw), 9))
        png += chunk(b'IEND', b'')
        with open(path, 'wb') as f:
            f.write(png)
