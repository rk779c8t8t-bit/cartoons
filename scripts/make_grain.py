#!/usr/bin/env python3
"""Генерирует тайл плёночного зерна public/images/grain.png (RGBA, 512x512)."""
import os, struct, zlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(42)
n = 512
g = rng.normal(128, 48, (n, n)).clip(0, 255).astype(np.uint8)
a = np.full((n, n), 255, np.uint8)
rgba = np.dstack([g, g, g, a])
raw = b"".join(b"\x00" + rgba[y].tobytes() for y in range(n))

def chunk(tag, data):
    c = struct.pack(">I", len(data)) + tag + data
    return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", n, n, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
open(os.path.join(ROOT, "public/images/grain.png"), "wb").write(png)
print("grain.png written")
