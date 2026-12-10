"""Small ground dressing: reeds, grass tufts, pebbles, lily pads, flower patches.

These are what stop the world looking like bare tiles: they're scattered on the
map along banks, meadows and ponds (see world.py).
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, ell_m, line_m, poly_m, rect_m, shade_idx
from .palette import P


def _blades(sp, rng, cx, base_y, n, hmin, hmax, spread, ramp, wide=1):
    for i in range(n):
        a = (i / max(n - 1, 1) - 0.5) * spread + rng.uniform(-0.15, 0.15)
        L = rng.uniform(hmin, hmax)
        tx, ty = cx + np.sin(a) * L, base_y - np.cos(a) * L
        mx, my = cx + np.sin(a) * L * 0.5 + rng.uniform(-1, 1), base_y - np.cos(a) * L * 0.5
        pts = [(cx + (i - n / 2) * 0.8, base_y), (mx, my), (tx, ty)]
        sp.fill(line_m(sp.w, sp.h, pts, wide), ramp[1] if a > 0.15 else ramp[2])
        sp.fill(line_m(sp.w, sp.h, [(x - 1, y) for x, y in pts[1:]], 1), ramp[4] if a < 0 else ramp[3])
        sp.px(tx, ty, ramp[5])


def reeds(variant=0):
    rng = np.random.default_rng(300 + variant)
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 28, 11, 2.6, alpha=70)
    sp.fill(ell_m(32, 32, 16, 28, 9, 2.4), (70, 54, 52))             # wet mud at the root
    _blades(sp, rng, 16, 28, 9 + variant * 2, 12, 24, 1.5, P["leaf_willow"], 2)
    for k in range(2 + variant % 2):                                 # cattails
        x = 11 + k * 5 + rng.uniform(-1, 1)
        top = 6 + rng.uniform(0, 6)
        sp.fill(line_m(32, 32, [(x, 28), (x + rng.uniform(-1, 1), top)], 1), P["leaf_willow"][2])
        sp.fill(rect_m(32, 32, x - 1, top - 3, x + 1.5, top + 3), P["wood_dark"][2])
        sp.fill(rect_m(32, 32, x - 1, top - 3, x, top + 3), P["wood"][3])
    sp.outline(0.5)
    return sp


def tuft(variant=0, ramp="leaf_oak"):
    rng = np.random.default_rng(320 + variant)
    sp = Sprite(16, 16)
    sp.blob_shadow(9, 14, 5, 1.6, alpha=50)
    _blades(sp, rng, 8, 13, 5 + variant % 3, 5, 10, 1.7, P[ramp], 1)
    sp.outline(0.5)
    return sp


def tall_grass(variant=0, ramp="leaf_oak"):
    rng = np.random.default_rng(340 + variant)
    sp = Sprite(24, 24)
    sp.blob_shadow(13, 21, 8, 2, alpha=60)
    _blades(sp, rng, 12, 21, 8, 9, 18, 1.9, P[ramp], 1)
    sp.outline(0.5)
    return sp


def pebbles(variant=0):
    rng = np.random.default_rng(360 + variant)
    sp = Sprite(16, 16)
    sp.blob_shadow(9, 13, 6, 1.8, alpha=60)
    for _ in range(3 + variant % 2):
        x, y, r = rng.uniform(4, 12), rng.uniform(8, 12), rng.uniform(1.8, 3.2)
        m = ell_m(16, 16, x, y, r, r * 0.72)
        sp.shade(m, P["stone"], 0, 5, dome=0.8, dither=0, profile=0.8)
    sp.outline(0.42)
    return sp


def lily(variant=0):
    rng = np.random.default_rng(380 + variant)
    sp = Sprite(16, 16)
    pad = ell_m(16, 16, 8, 8, 6.5, 4.4)
    pad &= ~poly_m(16, 16, [(8, 8), (16, 5 + variant), (16, 9 + variant)])        # the notch
    sp.shade(pad, P["leaf_sprout"], 1, 4, dome=0.5, profile=0.9, dither=0)
    sp.fill(pad & ~ell_m(16, 16, 8, 8, 5.2, 3.3), P["leaf_sprout"][1])
    sp.px(5, 6, P["leaf_sprout"][5])
    if variant == 1:                                                              # blossom
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            sp.px(8 + dx, 8 + dy, (250, 170, 200))
        sp.px(8, 8, (255, 224, 120))
    sp.outline(0.5)
    return sp


def flower_patch(color="pink", variant=0):
    cols = {"pink": (244, 143, 178), "white": (244, 240, 228), "yellow": (248, 214, 92), "blue": (150, 172, 255)}
    rng = np.random.default_rng(400 + variant)
    sp = Sprite(24, 24)
    sp.blob_shadow(13, 21, 8, 2, alpha=50)
    _blades(sp, rng, 12, 20, 7, 4, 9, 2.0, P["leaf_oak"], 1)
    c = cols[color]
    for _ in range(6 + variant):
        x, y = rng.uniform(4, 20), rng.uniform(6, 16)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            sp.px(x + dx, y + dy, c)
        sp.px(x, y, (255, 214, 90))
    sp.outline(0.5)
    return sp
