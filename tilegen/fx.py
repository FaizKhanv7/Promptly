"""Fire and light effects. Everything takes a frame index f (0-3) so it animates.

Flames are drawn from 4 nested teardrops (red rim, orange, yellow, white core)
that sway and change height per frame. Glows are translucent dithered discs, so
they stay crisp pixel art (no smooth alpha gradients).
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, bayer, ell_m, line_m, poly_m, rect_m, shade_idx
from .palette import P

FIRE = [(168, 38, 62), (232, 84, 40), (252, 150, 50), (255, 206, 92), (255, 244, 190)]
GLOW_WARM = (255, 150, 60)
GLOW_COOL = (110, 220, 255)


# ------------------------------------------------------------------ core pieces
def soft_glow(sp, cx, cy, rx, ry, color, alpha=44, tiers=3):
    """Concentric dithered rings: bright core, fading edge. Never overwrites solids."""
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    d = np.sqrt(((xx + 0.5 - cx) / rx) ** 2 + ((yy + 0.5 - cy) / ry) ** 2)
    bay = bayer((sp.h, sp.w)) + 0.5
    free = sp.a[..., 3] == 0
    for k in range(tiers):
        lo, hi = k / tiers, (k + 1) / tiers
        a = int(alpha * (1 - k / (tiers + 0.5)))
        band = (d >= lo) & (d < hi)
        if k < tiers - 1:
            sel = band
        else:
            sel = band & (bay > (d - lo) / (hi - lo))          # dithered fade-out at the rim
        sp.a[sel & free] = (*color, a)


def flame_masks(w, h, cx, base_y, height, width, f, seed=0.0):
    yy, xx = np.mgrid[0:h, 0:w]
    t = (base_y - (yy + 0.5)) / height
    ph = f * 1.571 + seed
    tip = 1.0 + 0.14 * np.sin(ph * 2.0 + 1.0)
    sway = (np.sin(t * 3.2 + ph) * 0.20 + np.sin(t * 7.0 + ph * 1.7) * 0.06) * width * np.clip(t, 0, 1.2)
    out = []
    for wf, tf in ((1.0, 1.0), (0.68, 0.78), (0.42, 0.55), (0.22, 0.30)):
        u = np.clip(t / (tip * tf), 0, 1)
        hw = width / 2 * wf * (1 - u) ** 0.72 * (0.45 + 0.55 * np.clip(t / (0.22 * tip), 0, 1))
        out.append((t >= -0.02) & (t <= tip * tf) & (np.abs(xx + 0.5 - cx - sway) <= hw))
    return out


def paint_flame(sp, cx, base_y, height, width, f, seed=0.0, licks=True):
    for col, m in zip(FIRE[:1] + FIRE[1:4], flame_masks(sp.w, sp.h, cx, base_y, height, width, f, seed)):
        sp.fill(m, col)
    if licks and height >= 14:                                     # a thinner second tongue
        for dx, hs, sd in ((-width * 0.32, 0.62, 2.1), (width * 0.3, 0.5, 4.0)):
            m = flame_masks(sp.w, sp.h, cx + dx, base_y - 1, height * hs, width * 0.4, f, seed + sd)
            sp.fill(m[0], FIRE[1]); sp.fill(m[1], FIRE[2]); sp.fill(m[2], FIRE[3])


def sparks(sp, cx, base_y, height, width, f, seed=0, n=4):
    rng = np.random.default_rng(seed + 11)
    for k in range(n):
        life = ((f * 0.25 + rng.uniform(0, 1)) % 1.0)
        x = cx + np.sin(k * 2.3 + f * 0.8 + seed) * width * (0.5 + life * 0.5)
        y = base_y - height * (0.7 + life * 0.9)
        col = FIRE[3] if life < 0.5 else FIRE[2] if life < 0.8 else FIRE[1]
        sp.px(x, y, col)
        if life < 0.35:
            sp.px(x, y + 1, FIRE[2])


# ------------------------------------------------------------------ light sources
def lantern_post(f=0):
    """Hook-armed wooden post with a hanging iron lantern (32x64, game prop-lamp size)."""
    sp = Sprite(32, 64)
    wd, mt = P["wood_dark"], P["metal_dark"]
    soft_glow(sp, 24.5, 27, 16, 16, GLOW_WARM, 46)
    sp.blob_shadow(16, 60, 11, 3)
    slab = rect_m(32, 64, 6, 56, 26, 62)
    sp.shade(slab, P["stone"], 0, 3, dome=0.5, profile=1.0, dither=0)
    sp.fill(rect_m(32, 64, 6, 56, 26, 57), P["stone"][4])
    post = line_m(32, 64, [(14, 57), (14, 24), (15, 17), (19, 13), (25, 12)], 4)
    sp.paint(post, shade_idx(post, 0, 4, dome=1.0, profile=0.8, dither=0.1, gain=2.4), wd)
    sp.fill(rect_m(32, 64, 11, 51, 18, 57), wd[1])                  # collar
    sp.fill(rect_m(32, 64, 11, 51, 13, 57), wd[3])
    sp.fill(rect_m(32, 64, 12, 29, 17, 31), mt[2])                  # iron band
    sp.fill(rect_m(32, 64, 13, 29, 14, 31), mt[4])
    sp.fill(line_m(32, 64, [(24, 14), (24, 18)], 1), mt[3])         # chain
    sp.fill(poly_m(32, 64, [(20, 21), (24, 17), (28, 21)]), mt[1])  # cap
    sp.fill(line_m(32, 64, [(21, 20), (24, 17)], 1), mt[4])
    sp.fill(rect_m(32, 64, 20, 21, 29, 33), mt[0])                  # frame
    sp.fill(rect_m(32, 64, 21, 22, 28, 32), (236, 128, 52))         # glass glow
    sp.fill(rect_m(32, 64, 21, 22, 28, 25), (250, 170, 66))
    sp.fill(rect_m(32, 64, 24, 22, 25, 32), mt[0])                  # centre bar
    sp.fill(poly_m(32, 64, [(19, 33), (30, 33), (28, 35), (21, 35)]), mt[1])
    sp.outline(0.30)
    paint_flame(sp, 24.5, 32, 10, 6.5, f, 0.4, licks=False)
    return sp


def torch_stand(f=0):
    sp = Sprite(32, 64)
    soft_glow(sp, 16, 22, 15, 15, GLOW_WARM, 40)
    sp.blob_shadow(17, 60, 10, 3)
    pole = rect_m(32, 64, 14, 28, 19, 59)
    yy, xx = np.mgrid[0:64, 0:32]
    sp.paint(pole, np.where(xx < 15, 4, np.where(xx < 17, 3, 1)), P["wood"])
    for y in (40, 52):
        sp.fill(rect_m(32, 64, 13, y, 20, y + 2), P["metal_dark"][2])
    for sx in (-1, 1):                                              # splayed foot braces
        sp.fill(line_m(32, 64, [(16, 54), (16 + sx * 7, 60)], 2), P["wood_dark"][2])
    bowl = poly_m(32, 64, [(9, 24), (24, 24), (21, 32), (12, 32)])
    sp.shade(bowl, P["metal_dark"], 0, 4, dome=0.6, profile=0.9, dither=0)
    sp.fill(rect_m(32, 64, 9, 23, 24, 25), P["metal_dark"][4])
    sp.fill(rect_m(32, 64, 12, 24, 21, 26), (90, 34, 26))
    sp.outline(0.30)
    paint_flame(sp, 16.5, 25, 22, 12, f, 0.0)
    sparks(sp, 16.5, 25, 22, 12, f, 1, 4)
    return sp


def brazier(f=0):
    sp = Sprite(32, 48)
    soft_glow(sp, 16, 22, 15, 15, GLOW_WARM, 40)
    sp.blob_shadow(17, 44, 12, 3)
    for sx in (-1, 1):
        sp.fill(line_m(32, 48, [(16 + sx * 4, 30), (16 + sx * 9, 44)], 2), P["metal_dark"][2])
    sp.fill(line_m(32, 48, [(16, 30), (16, 44)], 2), P["metal_dark"][3])
    bowl = ell_m(32, 48, 16, 28, 12, 7) & (np.mgrid[0:48, 0:32][0] >= 26)
    sp.shade(bowl, P["metal_dark"], 0, 4, dome=0.7, profile=0.8, dither=0)
    sp.fill(ell_m(32, 48, 16, 26, 12, 3.4), P["metal_dark"][4])
    sp.fill(ell_m(32, 48, 16, 26, 10, 2.4), (96, 36, 28))
    for x in (11, 15, 20):
        sp.fill(ell_m(32, 48, x, 26, 2.2, 1.4), (255, 120, 50) if (x + f) % 2 else (220, 70, 40))
    sp.outline(0.30)
    paint_flame(sp, 16.5, 26, 18, 11, f, 0.7)
    sparks(sp, 16.5, 26, 18, 11, f, 2, 3)
    return sp


def campfire(f=0):
    sp = Sprite(48, 48)
    soft_glow(sp, 24, 28, 22, 16, GLOW_WARM, 42)
    sp.blob_shadow(25, 42, 17, 4)
    rng = np.random.default_rng(5)
    for k in range(9):                                              # stone ring
        a = k / 9 * 6.283
        x, y = 24 + np.cos(a) * 13, 36 + np.sin(a) * 5.6
        r = ell_m(48, 48, x, y, 3.6, 2.8)
        sp.shade(r, P["stone"], 0, 4, dome=0.8, dither=0, profile=0.8)
    for ang in (0.6, -0.6, 2.5):                                    # crossed logs
        x, y = np.cos(ang) * 10, np.sin(ang) * 3.2
        lg = line_m(48, 48, [(24 - x, 36 - y), (24 + x, 36 + y)], 4)
        sp.paint(lg, shade_idx(lg, 0, 4, dome=1.0, dither=0), P["wood_dark"])
    sp.fill(ell_m(48, 48, 24, 35, 6, 2.2), (86, 30, 28))
    sp.outline(0.30)
    paint_flame(sp, 24.5, 35, 26, 15, f, 1.3)
    sparks(sp, 24.5, 35, 26, 15, f, 3, 5)
    return sp


def glow_decal(kind="warm", f=0):
    """64x64 translucent light pool, drawn UNDER sprites on the ground."""
    sp = Sprite(64, 64)
    col = {"warm": GLOW_WARM, "cool": GLOW_COOL}[kind]
    soft_glow(sp, 32, 32, 30, 22 + (f % 2), col, 70, tiers=4)
    return sp


def lava_crack(variant=0):
    """Glowing fissure decal for Ember Reach ground."""
    rng = np.random.default_rng(40 + variant)
    sp = Sprite(32, 32)
    x, y = 3.0, rng.uniform(10, 22)
    pts = [(x, y)]
    for _ in range(6):
        x += rng.uniform(3, 6)
        y += rng.uniform(-4, 4)
        pts.append((x, min(max(y, 4), 28)))
    sp.fill(line_m(32, 32, pts, 4), (70, 24, 30))
    sp.fill(line_m(32, 32, pts, 2), FIRE[1])
    sp.fill(line_m(32, 32, pts, 1), FIRE[3])
    br = [pts[3], (pts[3][0] + 4, pts[3][1] + rng.choice([-7, 7]))]
    sp.fill(line_m(32, 32, br, 2), (70, 24, 30))
    sp.fill(line_m(32, 32, br, 1), FIRE[2])
    return sp


def embers(f=0):
    """Rising spark column for vents and burning ground (32x48)."""
    sp = Sprite(32, 48)
    rng = np.random.default_rng(9)
    for k in range(9):
        life = (f * 0.25 + rng.uniform(0, 1)) % 1.0
        x = 16 + np.sin(k * 1.9 + f * 0.6) * (3 + life * 7)
        y = 44 - life * 40
        col = FIRE[4] if life < 0.25 else FIRE[3] if life < 0.55 else FIRE[2] if life < 0.8 else FIRE[1]
        sp.px(x, y, col)
        if life < 0.3:
            sp.px(x + 1, y, FIRE[2])
    return sp


def smoke(f=0):
    sp = Sprite(32, 48)
    for k in range(4):
        life = (f * 0.25 + k * 0.25) % 1.0
        cy, r = 42 - life * 36, 3 + life * 6
        cx = 16 + np.sin(k * 2.0 + f * 0.9) * (2 + life * 5)
        m = ell_m(32, 48, cx, cy, r, r * 0.85)
        bay = bayer((48, 32)) + 0.5
        keep = m & (bay > life * 0.85)
        sp.a[keep] = (120, 116, 138, int(150 * (1 - life)))
    return sp


def fireflies(f=0):
    sp = Sprite(32, 32)
    rng = np.random.default_rng(3)
    for k in range(4):
        x = 5 + rng.uniform(0, 22) + np.sin(f * 1.57 + k) * 2
        y = 5 + rng.uniform(0, 22) + np.cos(f * 1.57 + k * 2) * 2
        on = (f + k) % 4 != 3
        if on:
            soft_glow(sp, x, y, 4, 4, (210, 255, 120), 56, tiers=2)
            sp.px(x, y, (250, 255, 190))
    return sp


def glint(f=0):
    """Crystal sparkle: 4-frame twinkle (16x16)."""
    sp = Sprite(16, 16)
    c, w = (200, 245, 255), (255, 255, 255)
    if f == 0:
        sp.px(8, 8, c)
    elif f in (1, 3):
        for d in (-1, 0, 1):
            sp.px(8 + d, 8, c); sp.px(8, 8 + d, c)
        sp.px(8, 8, w)
    else:
        for d in range(-3, 4):
            sp.px(8 + d, 8, c if abs(d) > 1 else w); sp.px(8, 8 + d, c if abs(d) > 1 else w)
        sp.px(7, 7, c); sp.px(9, 9, c); sp.px(9, 7, c); sp.px(7, 9, c)
    return sp


def flame_sprite(size="m", f=0):
    w, h, ht, wd = {"s": (16, 22, 14, 8), "m": (24, 32, 22, 12), "l": (32, 44, 32, 18)}[size]
    sp = Sprite(w, h)
    paint_flame(sp, w / 2, h - 3, ht, wd, f, 0.5)
    sparks(sp, w / 2, h - 3, ht, wd, f, 7, 3 if size != "s" else 2)
    return sp
