#!/usr/bin/env python3
"""Draw the Purpose app icons. Full-bleed sage, so home-screen masks stay clean."""

import math
import struct
import zlib
from pathlib import Path

SAGE = (31, 92, 69, 255)
CREAM = (247, 241, 232, 255)
CLAY = (196, 107, 74, 255)


def sample(x: float, y: float, size: float) -> tuple[int, int, int, int]:
    cx, cy = size * 0.50, size * 0.56
    dx, dy = x - cx, y - cy
    radius = math.hypot(dx, dy)
    angle = math.atan2(dy, dx)
    outer, inner = size * 0.30, size * 0.22
    on_arc = inner <= radius <= outer and 0.02 * math.pi <= angle <= 0.98 * math.pi
    cap_r = (outer - inner) / 2
    cap_c = (outer + inner) / 2
    for cap_angle in (0.02 * math.pi, 0.98 * math.pi):
        px = cx + math.cos(cap_angle) * cap_c
        py = cy + math.sin(cap_angle) * cap_c
        if math.hypot(x - px, y - py) <= cap_r:
            on_arc = True
    if math.hypot(x - size * 0.50, y - size * 0.34) <= size * 0.055:
        return CLAY
    if on_arc:
        return CREAM
    return SAGE


def pixel(px: int, py: int, size: int, samples: int = 4) -> tuple[int, int, int, int]:
    acc = [0, 0, 0, 0]
    for sy in range(samples):
        for sx in range(samples):
            color = sample(px + (sx + 0.5) / samples, py + (sy + 0.5) / samples, size)
            for i in range(4):
                acc[i] += color[i]
    n = samples * samples
    return tuple(int(v / n) for v in acc)  # type: ignore[return-value]


def write_png(path: Path, size: int) -> None:
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            raw.extend(pixel(x, y, size))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    path.write_bytes(png)


def main() -> None:
    out = Path(__file__).resolve().parents[1] / "public"
    out.mkdir(parents=True, exist_ok=True)
    write_png(out / "icon-192.png", 192)
    write_png(out / "icon-512.png", 512)
    write_png(out / "apple-touch-icon.png", 180)
    print(f"wrote icons to {out}")


if __name__ == "__main__":
    main()
