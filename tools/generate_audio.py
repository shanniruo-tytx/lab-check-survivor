"""《查岗幸存者》原创 8-bit 短音效合成器（零依赖、无版权旋律、无削波）。

输出 22050Hz / 16bit / 单声道 WAV 至 public/assets/sfx_*.wav。
"""
from __future__ import annotations

import math
import os
import random
import struct
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets')
RATE = 22050


def env(t: float, dur: float, attack: float = 0.005, release: float = 0.04) -> float:
    if t < attack:
        return t / attack
    if t > dur - release:
        return max(0.0, (dur - t) / release)
    return 1.0


def square(freq: float, t: float) -> float:
    return 1.0 if math.sin(2 * math.pi * freq * t) >= 0 else -1.0


def triangle(freq: float, t: float) -> float:
    return 2.0 * abs(2.0 * (freq * t % 1.0) - 1.0) - 1.0


def sine(freq: float, t: float) -> float:
    return math.sin(2 * math.pi * freq * t)


def render(dur: float, fn) -> bytes:
    n = int(RATE * dur)
    samples = []
    rng = random.Random(20261226)
    for i in range(n):
        t = i / RATE
        v = fn(t, dur, rng)
        v = max(-1.0, min(1.0, v))
        samples.append(v)
    peak = max(1e-6, max(abs(s) for s in samples))
    scale = 0.72 / peak  # 统一响度且避免削波
    pcm = bytearray()
    for s in samples:
        pcm.extend(struct.pack('<h', int(s * scale * 32767)))
    return bytes(pcm)


def save(name: str, dur: float, fn) -> None:
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f'sfx_{name}.wav')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(render(dur, fn))
    print('wrote', path, f'{dur:.2f}s')


def step(t, dur, rng):
    # 轻巧脚步：低频方波短促下坠 + 微弱噪声
    f = 170 - 70 * (t / dur)
    return env(t, dur, 0.002, 0.05) * (0.55 * square(f, t) + 0.12 * rng.uniform(-1, 1))


def telegraph(t, dur, rng):
    # 预警：两声上扬八位提示音
    f = 520 + 360 * (t / dur)
    gate = 1.0 if (t % 0.12) < 0.075 else 0.0
    return env(t, dur, 0.003, 0.05) * gate * 0.7 * square(f, t)


def phone(t, dur, rng):
    # 电话振动：双音振铃 + 抖动
    f = 440 if (t % 0.16) < 0.08 else 480
    vib = 1.0 + 0.02 * math.sin(2 * math.pi * 18 * t)
    gate = 1.0 if (t % 0.20) < 0.13 else 0.0
    return env(t, dur, 0.005, 0.06) * gate * (0.45 * square(f * vib, t) + 0.25 * triangle(2 * f, t))


def hit(t, dur, rng):
    # 受击：噪声冲击 + 下坠方波
    f = 300 - 220 * (t / dur)
    return env(t, dur, 0.001, 0.08) * (0.45 * rng.uniform(-1, 1) + 0.55 * square(f, t))


def upgrade(t, dur, rng):
    # 升级：三音上行琶音（原创音型）
    notes = (523.25, 659.25, 783.99)
    idx = min(2, int(t / 0.18))
    f = notes[idx]
    local = t - idx * 0.18
    return env(local, 0.20, 0.003, 0.06) * (0.55 * square(f, local) + 0.35 * triangle(2 * f, local))


def gameover(t, dur, rng):
    # 失败：四音下行，轻松而非恐怖
    notes = (392.0, 349.23, 293.66, 220.0)
    idx = min(3, int(t / 0.19))
    f = notes[idx]
    local = t - idx * 0.19
    return env(local, 0.22, 0.004, 0.09) * (0.65 * triangle(f, local) + 0.2 * square(f / 2, local))


def clear(t, dur, rng):
    # 清弹幕：明亮上升扫频
    f = 380 + 900 * (t / dur)
    return env(t, dur, 0.003, 0.09) * (0.5 * triangle(f, t) + 0.2 * sine(2 * f, t))


def shield(t, dur, rng):
    # 护盾抵挡：清脆双音碰撞
    f = 880 if t < 0.12 else 1174.66
    return env(t, dur, 0.002, 0.07) * (0.6 * triangle(f, t) + 0.25 * square(f / 2, t))


def fire(t, dur, rng):
    # 发射瞬间：低频冲击 + 高频爆裂噪声，明确提示攻击发生
    f = 220 - 110 * (t / dur)
    return env(t, dur, 0.001, 0.06) * (0.45 * square(f, t) + 0.40 * rng.uniform(-1, 1) + 0.15 * triangle(2 * f, t))


def main() -> None:
    for name, dur, fn in (
        ('step', 0.12, step),
        ('telegraph', 0.30, telegraph),
        ('phone', 0.50, phone),
        ('hit', 0.20, hit),
        ('upgrade', 0.60, upgrade),
        ('gameover', 0.80, gameover),
        ('clear', 0.35, clear),
        ('shield', 0.30, shield),
        ('fire', 0.18, fire),
    ):
        save(name, dur, fn)


if __name__ == '__main__':
    main()
