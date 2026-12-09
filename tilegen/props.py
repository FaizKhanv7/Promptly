"""Props, buildings and interactables. Pixel sizes match the game's sprite files.

Every function returns a Sprite. Light is top-left; every object has a ground
shadow offset to the bottom-right and a selective (hue-shifted) outline.
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, bayer, ell_m, line_m, poly_m, rect_m, shade_idx, shift
from .palette import P
from .terrain import voronoi


# ------------------------------------------------------------------ helpers
def panel(sp, x0, y0, x1, y1, ramp, mid=2):
    m = rect_m(sp.w, sp.h, x0, y0, x1, y1)
    sp.fill(m, ramp[mid])
    sp.bevel(m, ramp[mid + 1], ramp[mid - 1])
    return m


def glow(sp, cx, cy, r, color, alpha=46):
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    d = np.hypot(xx + 0.5 - cx, yy + 0.5 - cy) / r
    ring = (d <= 1.0) & ((d < 0.55) | (bayer((sp.h, sp.w)) + 0.5 > (d - 0.55) / 0.45))
    sp.a[ring & (sp.a[..., 3] == 0)] = (*color, alpha)


def orb(sp, cx, cy, r, ramp, hi=None):
    m = ell_m(sp.w, sp.h, cx, cy, r, r)
    sp.shade(m, ramp, dome=1.0, profile=0.7, dither=0.1, gain=2.4)
    sp.px(cx - r * 0.35, cy - r * 0.4, ramp[ramp.n - 1])
    return m


def cyl(sp, x0, y0, x1, y1, ramp, lo=0, hi=None):
    m = rect_m(sp.w, sp.h, x0, y0, x1, y1)
    hi = ramp.n - 1 if hi is None else hi
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    u = (xx - x0 + 0.5) / max(x1 - x0, 1)
    idx = np.where(u < 0.3, hi, np.where(u < 0.62, (lo + hi + 1) // 2, np.where(u < 0.85, lo + 1, lo)))
    sp.paint(m, idx, ramp)
    return m


# ------------------------------------------------------------------ small props
def lamp():
    sp = Sprite(32, 64)
    sp.blob_shadow(18, 60, 10, 3)
    glow(sp, 16, 11, 15, P["gold"][3], 34)
    sp.fill(rect_m(32, 64, 10, 56, 22, 60), P["metal"][1])
    panel(sp, 10, 56, 22, 60, P["metal"], 2)
    cyl(sp, 14, 20, 18, 57, P["metal"], 0, 4)
    for y in (24, 50):
        cyl(sp, 12, y, 20, y + 2, P["metal"], 0, 4)
    cap = poly_m(32, 64, [(8, 9), (16, 2), (24, 9)])
    sp.shade(cap, P["metal_dark"], dome=0.6, dither=0)
    sp.fill(rect_m(32, 64, 10, 17, 22, 20), P["metal_dark"][3])
    orb(sp, 16, 12, 6, P["gold"])
    sp.fill(ell_m(32, 64, 15, 10, 2, 2), (255, 252, 226))
    sp.outline(0.32)
    return sp


def planter():
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 29, 11, 3)
    pot = poly_m(32, 32, [(8, 18), (24, 18), (22, 29), (10, 29)])
    sp.shade(pot, P["orange"], 0, 3, dome=0.5, profile=0.9, dither=0.1)
    rim = rect_m(32, 32, 7, 16, 25, 20)
    sp.shade(rim, P["orange"], 1, 4, dome=0.6, dither=0)
    sp.fill(rect_m(32, 32, 8, 17, 24, 18), P["orange"][4])
    rng = np.random.default_rng(4)
    for cx, cy, r in ((11, 12, 6), (21, 12, 6), (16, 8, 7)):
        m = ell_m(32, 32, cx, cy, r, r * 0.9)
        sp.shade(m, P["leaf_sprout"], 1, 5, dome=0.9, profile=0.85, dither=0.12)
    for _ in range(6):
        x, y = rng.integers(8, 25), rng.integers(4, 14)
        sp.px(x, y, (250, 128, 168))
        sp.px(x + 1, y, (255, 214, 232))
    sp.outline(0.32)
    return sp


def billboard():
    sp = Sprite(64, 64)
    sp.blob_shadow(34, 61, 26, 3)
    for x in (12, 48):
        cyl(sp, x, 38, x + 4, 62, P["metal"], 0, 3)
    panel(sp, 2, 5, 62, 40, P["metal_dark"], 2)
    scr = rect_m(64, 64, 5, 8, 59, 37)
    sp.fill(scr, P["ink"][1])
    yy = np.mgrid[0:64, 0:64][0]
    sp.fill(scr & (yy % 3 == 0), P["ink"][2])
    sp.fill(scr & (shift(scr, 0, 1) == False), P["crystal_teal"][3])          # noqa: E712
    sp.fill(scr & (yy == 8), P["crystal_teal"][3])
    sp.fill(rect_m(64, 64, 5, 8, 6, 37), P["crystal_teal"][2])
    sp.fill(rect_m(64, 64, 58, 8, 59, 37), P["crystal_teal"][1])
    sp.fill(rect_m(64, 64, 5, 36, 59, 37), P["crystal_teal"][1])
    for x, y in ((4, 6), (59, 6), (4, 39), (59, 39)):
        sp.px(x, y, P["gold"][3])
    sp.outline(0.32)
    return sp


def solar():
    sp = Sprite(96, 64)
    sp.blob_shadow(52, 59, 40, 4)
    for x in (22, 66):
        cyl(sp, x, 34, x + 4, 58, P["metal"], 0, 3)
    pan = poly_m(96, 64, [(6, 44), (22, 12), (92, 12), (76, 46)])
    sp.shade(pan, P["roof_blue"], 0, 4, dome=0.35, profile=1.0, gain=1.6, dither=0.2)
    # cell grid following the perspective of the panel
    for i in range(1, 6):
        f = i / 6
        x0, x1 = 22 + (92 - 22) * f, 6 + (76 - 6) * f
        sp.fill(line_m(96, 64, [(x0, 12), (x1, 44)]) & pan, P["roof_blue"][1])
    for j in (1, 2):
        f = j / 3
        y = 12 + 32 * f
        xa, xb = 22 - 16 * f, 92 - 16 * f
        sp.fill(line_m(96, 64, [(xa, y), (xb, y)]) & pan, P["roof_blue"][1])
    sp.fill(line_m(96, 64, [(10, 36), (26, 14), (60, 14)]) & pan, P["roof_blue"][4])    # glint
    edge = pan & ~(shift(pan, 1, 1) & shift(pan, 0, 1) & shift(pan, 1, 0))
    sp.fill(edge, P["metal"][3])
    sp.fill(line_m(96, 64, [(6, 44), (22, 12), (92, 12)]) & pan, P["metal"][4])
    sp.outline(0.32)
    return sp


def relay():
    sp = Sprite(32, 80)
    sp.blob_shadow(18, 76, 11, 3)
    glow(sp, 16, 8, 14, P["crystal_teal"][3], 30)
    panel(sp, 7, 70, 25, 76, P["metal"], 2)
    leg = P["metal"]
    for a, b in (((10, 70), (14, 20)), ((22, 70), (18, 20))):
        sp.fill(line_m(32, 80, [a, b], 2), leg[3])
        sp.fill(line_m(32, 80, [(a[0] - 1, a[1]), (b[0] - 1, b[1])], 1), leg[4])
    for y, (xa, xb) in zip(range(26, 68, 8), [(13, 19), (12, 20), (11, 21), (10, 22), (9, 23)]):
        sp.fill(line_m(32, 80, [(xa, y), (xb, y)], 1), leg[2])
        sp.fill(line_m(32, 80, [(xa, y), (xb + (1 if y % 16 else -1), y + 8)], 1), leg[1])
    panel(sp, 12, 18, 20, 22, P["metal"], 2)
    orb(sp, 16, 11, 5, P["crystal_teal"])
    sp.fill(line_m(32, 80, [(16, 6), (16, 1)], 1), P["metal"][3])
    sp.px(16, 0, P["gold"][4])
    sp.outline(0.32)
    return sp








# ------------------------------------------------------------------ interactables
def chest(opened=False):
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 29, 12, 3)
    yy, xx = np.mgrid[0:32, 0:32]
    body = rect_m(32, 32, 5, 16, 27, 28)
    sp.paint(body, np.where(yy < 19, 4, np.where(xx > 20, 2, 3)), P["wood"])
    sp.bevel(body, P["wood"][4], P["wood_dark"][1])
    if opened:
        sp.fill(rect_m(32, 32, 6, 16, 26, 19), P["gold"][4])
        glow(sp, 16, 14, 13, P["gold"][3], 60)
        lid = poly_m(32, 32, [(5, 16), (7, 6), (25, 6), (27, 16)])
        sp.paint(lid, np.where(yy < 9, 3, 2), P["wood"])
    else:
        lid = ell_m(32, 32, 16, 17, 11, 9) & (yy < 17)
        sp.shade(lid, P["wood"], 1, 4, dome=0.7, dither=0.1)
    sp.fill(rect_m(32, 32, 14, 6 if opened else 9, 18, 28), P["gold"][3])
    sp.fill(rect_m(32, 32, 14, 6 if opened else 9, 15, 28), P["gold"][5])
    sp.fill(rect_m(32, 32, 14, 17, 18, 21), P["gold"][4])
    sp.px(16, 19, P["wood_dark"][0])
    sp.outline(0.32)
    return sp


def pad(active=False):
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 25, 13, 4)
    base = ell_m(32, 32, 16, 18, 14, 8)
    sp.shade(base, P["stone"], 1, 4, dome=0.5, dither=0.1)
    ring = ell_m(32, 32, 16, 17, 11, 6)
    sp.fill(ring, P["ink"][1])
    inner = ell_m(32, 32, 16, 17, 9, 4.6)
    if active:
        glow(sp, 16, 15, 17, P["crystal_teal"][3], 40)
        sp.shade(inner, P["crystal_teal"], 2, 5, dome=1.0, dither=0.1)
        sp.fill(ell_m(32, 32, 15, 16, 3, 1.4), (230, 255, 248))
    else:
        sp.shade(inner, P["ink"], 0, 3, dome=0.6, dither=0.1)
    sp.fill(ell_m(32, 32, 16, 18, 14, 8) & ~ell_m(32, 32, 16, 19, 13, 7) & (np.mgrid[0:32, 0:32][1] < 20), P["stone"][5])
    sp.outline(0.32)
    return sp


def terminal():
    sp = Sprite(32, 48)
    sp.blob_shadow(18, 45, 10, 3)
    panel(sp, 9, 40, 25, 45, P["metal_dark"], 2)
    cyl(sp, 14, 32, 20, 41, P["metal_dark"], 0, 3)
    scr = panel(sp, 3, 6, 29, 34, P["metal_dark"], 2)
    face = rect_m(32, 48, 6, 9, 26, 31)
    yy = np.mgrid[0:48, 0:32][0]
    sp.fill(face, P["teal"][1])
    sp.fill(face & (yy < 14), P["teal"][2])
    for y, ln in ((13, 13), (17, 9), (21, 12), (25, 6)):
        sp.fill(rect_m(32, 48, 8, y, 8 + ln, y + 1), P["glass"][5])
    sp.fill(rect_m(32, 48, 6, 9, 26, 10), P["teal"][4])
    sp.outline(0.32)
    return sp


def puzzle(kind="power", solved=False):
    sp = Sprite(32, 48)
    sp.blob_shadow(18, 45, 12, 3)
    panel(sp, 4, 8, 28, 44, P["metal"], 2)
    panel(sp, 7, 12, 25, 30, P["ink"], 1)
    glyph = P["gold"][4] if not solved else P["crystal_teal"][4]
    if kind == "power":
        sp.fill(line_m(32, 48, [(17, 14), (12, 22), (18, 22), (14, 29)], 1), glyph)
    elif kind == "security":
        sp.fill(rect_m(32, 48, 11, 21, 21, 28), glyph)
        sp.fill(line_m(32, 48, [(12, 21), (12, 17), (16, 14), (20, 17), (20, 21)], 1), glyph)
    else:
        sp.fill(ell_m(32, 48, 16, 20, 5, 5), glyph)
        sp.fill(rect_m(32, 48, 14, 26, 19, 29), P["metal"][3])
    lc = P["crystal_teal"] if solved else P["red"]
    sp.fill(ell_m(32, 48, 16, 37, 4, 4), lc[3])
    sp.fill(ell_m(32, 48, 15, 36, 2, 2), lc[5])
    glow(sp, 16, 37, 9, lc[3], 36)
    sp.outline(0.32)
    return sp


def signpost():
    sp = Sprite(32, 48)
    sp.blob_shadow(18, 45, 9, 3)
    cyl(sp, 14, 20, 18, 45, P["wood"], 0, 3)
    board = rect_m(32, 48, 3, 8, 29, 24)
    sp.paint(board, np.where(np.mgrid[0:48, 0:32][0] < 11, 4, 3), P["wood"])
    sp.bevel(board, P["wood"][4], P["wood_dark"][1])
    for y, ln in ((12, 18), (16, 12), (20, 15)):
        sp.fill(rect_m(32, 48, 6, y, 6 + ln, y + 1), P["wood_dark"][1])
    sp.outline(0.32)
    return sp


# ------------------------------------------------------------------ forest decor
def stump(seed=1):
    sp = Sprite(32, 32)
    sp.blob_shadow(18, 27, 11, 3)
    yy, xx = np.mgrid[0:32, 0:32]
    body = rect_m(32, 32, 8, 14, 24, 27)
    sp.paint(body, np.where(xx < 12, 4, np.where(xx < 19, 3, np.where(xx < 22, 2, 1))), P["bark"])
    top = ell_m(32, 32, 16, 14, 8.5, 4.5)
    sp.fill(top, P["wood"][4])
    sp.fill(ell_m(32, 32, 16, 14, 5.5, 2.8), P["wood"][3])
    sp.fill(ell_m(32, 32, 16, 14, 2.5, 1.2), P["wood"][4])
    sp.fill(ell_m(32, 32, 16, 14, 8.5, 4.5) & ~ell_m(32, 32, 16, 14, 7.5, 3.6), P["bark"][3])
    sp.outline(0.32)
    return sp


def log():
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 27, 13, 3)
    body = rect_m(32, 32, 3, 15, 27, 26)
    yy, xx = np.mgrid[0:32, 0:32]
    sp.paint(body, np.where(yy < 18, 4, np.where(yy < 23, 3, 2)), P["bark"])
    sp.fill(body & (xx % 7 == 3), P["bark"][1])
    sp.fill(ell_m(32, 32, 27, 20.5, 2.8, 5.5), P["wood"][4])
    sp.fill(ell_m(32, 32, 27, 20.5, 1.2, 2.6), P["wood"][3])
    sp.outline(0.32)
    return sp


def mushrooms():
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 28, 10, 2.6)
    for cx, cy, r, col in ((11, 22, 5, "red"), (21, 20, 6.5, "rose"), (17, 25, 4, "orange")):
        stem = rect_m(32, 32, cx - 1.5, cy, cx + 1.5, cy + 6)
        sp.fill(stem, P["cream"][3]); sp.fill(rect_m(32, 32, cx + 1, cy, cx + 2, cy + 6), P["cream"][2])
        cap = ell_m(32, 32, cx, cy, r, r * 0.7) & (np.mgrid[0:32, 0:32][0] <= cy)
        sp.shade(cap, P[col], 1, 5, dome=0.8, dither=0.1)
        sp.px(cx - 1, cy - 2, P["cream"][5]); sp.px(cx + 2, cy - 1, P["cream"][5])
    sp.outline(0.32)
    return sp


def supply_cache(opened=False, empty=False):
    """The Supply Cache: a sealed steel strongbox with a brass strap, corner guards and a glowing lock. 32x32."""
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 29, 13, 3)
    yy, xx = np.mgrid[0:32, 0:32]
    steel, dark, gold, teal = P["metal"], P["metal_dark"], P["gold"], P["crystal_teal"]
    # --- body: a lit top-left, shaded bottom-right box
    body = rect_m(32, 32, 4, 16, 28, 28)
    sp.paint(body, np.where(yy < 19, 3, np.where(xx > 22, 1, 2)), steel)
    sp.bevel(body, steel[4], dark[1])
    for x in (8, 23):                                               # riveted panel seams
        sp.fill(rect_m(32, 32, x, 19, x + 1, 27), dark[2])
    for x, y in ((6, 21), (6, 25), (25, 21), (25, 25)):
        sp.px(x, y, gold[4])
        sp.px(x, y + 1, dark[1])
    sp.fill(rect_m(32, 32, 5, 27, 27, 28), dark[1])                   # kick plate
    if opened:
        # lid folded back behind the box, its underside showing
        lid = poly_m(32, 32, [(5, 16), (7, 4), (25, 4), (27, 16)])
        sp.paint(lid, np.where(yy < 7, 2, 1), dark)
        sp.bevel(lid, dark[3], dark[0])
        sp.fill(rect_m(32, 32, 8, 6, 24, 7), teal[2])
        if empty:
            # nothing left: a dark empty cavity, a few scratches on the floor, no light
            sp.fill(rect_m(32, 32, 6, 14, 26, 18), dark[0])
            sp.fill(rect_m(32, 32, 6, 14, 26, 15), dark[1])
            sp.fill(rect_m(32, 32, 7, 17, 25, 18), dark[2])
            sp.px(11, 16, dark[3])
            sp.px(18, 16, dark[3])
            sp.px(21, 17, dark[3])
        else:
            # open cavity full of glowing tokens
            sp.fill(rect_m(32, 32, 6, 14, 26, 18), teal[1])
            glow(sp, 16, 11, 14, teal[3], 70)
            for i, (x, y) in enumerate(((8, 14), (11, 13), (14, 14), (17, 12), (20, 13), (23, 14), (12, 11), (19, 10), (16, 9))):
                r = 1.6 if i < 6 else 1.3
                sp.fill(ell_m(32, 32, x, y, r + 0.6, r), gold[4 if i % 2 else 3])
                sp.px(x - 1, y - 1, gold[5])
            for x in (11, 16, 21):                                         # light shafts
                sp.fill(rect_m(32, 32, x, 1, x + 1, 8) & (bayer((32, 32)) + 0.5 > 0.55), teal[4])
    else:
        # --- domed lid
        lid = ell_m(32, 32, 16, 17, 12.5, 10) & (yy < 17)
        sp.shade(lid, steel, 1, 4, dome=0.8, dither=0.1)
        sp.fill(rect_m(32, 32, 4, 15, 28, 16), gold[3])               # brass hinge line
        sp.fill(rect_m(32, 32, 4, 15, 28, 15), gold[5])
        # vertical strap over the lid and body
        strap = (xx >= 14) & (xx <= 17) & ((lid) | rect_m(32, 32, 14, 16, 18, 28))
        sp.paint(strap, np.where(xx < 16, 4, 3), gold)
        sp.fill(rect_m(32, 32, 14, 8, 14, 15), gold[5])
        # lock plate with a glowing keyhole
        sp.fill(rect_m(32, 32, 13, 17, 19, 23), dark[1])
        sp.bevel(rect_m(32, 32, 13, 17, 19, 23), gold[4], gold[2])
        sp.fill(rect_m(32, 32, 15, 18, 17, 21), teal[4])
        sp.px(15, 21, dark[0])
        sp.px(16, 21, dark[0])
        glow(sp, 16, 20, 6, teal[3], 50)
        # side handles
        for x in (3, 28):
            sp.fill(rect_m(32, 32, x, 20, x + 1, 25), dark[1])
    # brass corner guards
    for x0, x1 in ((4, 7), (25, 28)):
        sp.fill(rect_m(32, 32, x0, 16, x1, 18), gold[3])
        sp.fill(rect_m(32, 32, x0, 25, x1, 28), gold[2])
    sp.outline(0.32)
    return sp
