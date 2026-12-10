"""The rest of the big set pieces: the cave, trader stall, greenhouse, Breach dome,
glyph obelisk, Power Core shrine. Same helpers and lighting as buildings.lab()."""
from __future__ import annotations

import numpy as np

from .buildings import (SHADOW_RGB, beam, blend, grass_fringe, ground_shadow_poly, gutter, plaster, quad_uv, shadow_band,
                        stone_course, stone_quad, volume_pass, window)
from .engine import Sprite, bayer, ell_m, line_m, poly_m, rect_m, shade_idx, shift
from .fx import paint_flame, soft_glow
from .palette import P
from .tech import power_core
from .terrain import voronoi

TEAL = P["crystal_teal"]


def _crystal_cluster(sp, x, base, heights, ramp=TEAL):
    for i, h in enumerate(heights):
        cx = x + (i - len(heights) / 2) * 4
        t = poly_m(sp.w, sp.h, [(cx - 2.5, base), (cx, base - h), (cx + 2.5, base)])
        sp.fill(t, ramp[3])
        sp.fill(t & (np.mgrid[0:sp.h, 0:sp.w][1] >= cx), ramp[1])
        sp.px(cx, base - h + 1, ramp[5])


# ------------------------------------------------------------------ the cave


# ------------------------------------------------------------------ trader stall


# ------------------------------------------------------------------ greenhouse


# ------------------------------------------------------------------ Breach dome


def _stone_ramp():
    return P["cliff"]


# ------------------------------------------------------------------ the cave (tunnel with depth)


# ------------------------------------------------------------------ trader stall (with its right side)


# ------------------------------------------------------------------ greenhouse (gable end + long side)
def greenhouse():
    W, H = 134, 100
    sp = Sprite(W, H)
    sp.blob_shadow(70, 95, 58, 6.5, alpha=104)
    yy, xx = np.mgrid[0:H, 0:W]
    g, m = P["glass"], P["metal"]
    d = (24, -11)
    # ---- right wall + roof slope + stone base, all receding
    stone_quad(sp, (104, 86), (128, 75), (104, 96), P["stone_warm"], rows=2, cols=10, dark=1)
    u, t, wallq = quad_uv(sp, (104, 52), (128, 41), (104, 86))
    v = t * 34
    sp.paint(wallq, np.where(u + t * 0.3 < 0.5, 3, 2), g)
    for x in range(1, 4):
        sp.fill(wallq & (np.abs(u - x / 4) < 0.02), m[2])
    sp.fill(wallq & (np.abs(t - 0.4) < 0.025), m[2]); sp.fill(wallq & (t < 0.05), m[3]); sp.fill(wallq & (t > 0.95), m[1])
    for k in range(7):                                                                  # plants seen through the side glass
        uu = (k + 0.5) / 7
        px_, py_ = 104 + uu * 24, 52 + 34 * 0.82 - uu * 11
        sp.fill(ell_m(W, H, px_, py_, 3.2, 5), P["leaf_sprout"][2])
    u, t, roofq = quad_uv(sp, (55, 20), (79, 9), (104, 52))
    sp.paint(roofq, np.where(u < 0.5, 2, 1), g)
    for x in range(1, 5):
        sp.fill(roofq & (np.abs(u - x / 5) < 0.018), m[2])
    sp.fill(roofq & (np.abs(t - 0.5) < 0.025), m[2]); sp.fill(roofq & (t > 0.94), m[1])
    sp.fill(line_m(W, H, [(55, 20), (79, 9)], 2), m[4])
    # ---- the front gable
    stone_course(sp, 4, 86, 106, 96, seed=7)
    body = poly_m(W, H, [(6, 86), (6, 52), (55, 20), (104, 52), (104, 86)])
    dd = (xx - 6) + (yy - 20)
    sp.paint(body, np.where(dd < 60, 4, np.where(dd < 130, 3, 2)), g)
    for x in range(14, 104, 9):
        h_ = 12 + (x * 7) % 14
        lf = ell_m(W, H, x, 82 - h_ / 2, 5, h_ / 2 + 2) & body
        sp.shade(lf, P["leaf_sprout"], 1, 5, dome=0.8, dither=0)
        if x % 18 == 5:
            sp.px(x + 1, 82 - h_, TEAL[5]); sp.px(x - 2, 82 - h_ + 3, (255, 150, 190))
    for k in range(4):
        sp.fill(line_m(W, H, [(16 + k * 22, 78), (34 + k * 22, 36)], 1) & body & (yy < 66), g[5])
    for x in range(6, 105, 14):
        sp.fill(rect_m(W, H, x, 52, x + 2, 86), m[4])
    for x in range(20, 100, 14):
        sp.fill(line_m(W, H, [(x, 52), (55 + (x - 55) * 0.45, 22)], 1), m[3])
    sp.fill(rect_m(W, H, 6, 52, 104, 54), m[4])
    sp.fill(line_m(W, H, [(6, 52), (55, 20), (104, 52)], 2), m[3])
    sp.fill(line_m(W, H, [(6, 53), (55, 21)], 1), m[5])
    door = rect_m(W, H, 46, 54, 64, 86)
    sp.fill(door, m[2]); sp.bevel(door, m[5], m[0])
    sp.fill(rect_m(W, H, 48, 56, 62, 84), g[3]); sp.fill(rect_m(W, H, 54, 56, 56, 84), m[3]); sp.px(59, 70, P["gold"][4])
    blend(sp, rect_m(W, H, 46, 54, 64, 60), SHADOW_RGB, 0.4)
    sp.fill(rect_m(W, H, 88, 24, 100, 34), m[3]); sp.fill(rect_m(W, H, 88, 24, 100, 25), m[5])
    barrel = rect_m(W, H, 108, 76, 118, 94)
    sp.paint(barrel, np.where(xx < 111, 4, np.where(xx < 116, 3, 1)), P["wood"])
    sp.fill(rect_m(W, H, 108, 80, 118, 81), P["metal_dark"][2]); sp.fill(rect_m(W, H, 108, 89, 118, 90), P["metal_dark"][2])
    sp.fill(ell_m(W, H, 113, 76, 5, 2), P["water"][3])
    volume_pass(sp, sx=0.20, sy=0.26)
    sp.outline(0.30)
    return sp


# ------------------------------------------------------------------ Breach dome (lit sphere with a terminator)


# ------------------------------------------------------------------ obelisk (plinth blocks show two faces)
def obelisk():
    W, H = 68, 100
    sp = Sprite(W, H)
    soft_glow(sp, 28, 20, 20, 24, (90, 230, 240), 24, tiers=2)
    sp.blob_shadow(36, 95, 28, 5, alpha=104)
    yy, xx = np.mgrid[0:H, 0:W]
    r = P["stone_warm"]
    for k, (x0, x1, y0, y1) in enumerate(((3, 53, 88, 96), (8, 48, 82, 89), (13, 43, 77, 83))):
        dd = 8 - k * 2
        # top face, right face, front face of each plinth block
        sp.fill(poly_m(W, H, [(x0, y0), (x0 + dd, y0 - dd // 2), (x1 + dd, y0 - dd // 2), (x1, y0)]), r[5])
        sp.paint(poly_m(W, H, [(x1, y0), (x1 + dd, y0 - dd // 2), (x1 + dd, y1 - dd // 2), (x1, y1)]), np.full((H, W), 1), r)
        front = rect_m(W, H, x0, y0, x1, y1)
        sp.fill(front, r[3]); sp.bevel(front, r[5], r[1])
    side = poly_m(W, H, [(39, 78), (47, 74), (42, 28), (35, 30)])
    sp.paint(side, np.where(yy < 50, 1, 0), r)
    shaft = poly_m(W, H, [(17, 78), (39, 78), (35, 30), (21, 30)])
    sp.paint(shaft, np.where(xx < 24, 4, np.where(xx < 33, 3, 2)), r)
    sp.fill(shaft & ((yy + 2) % 12 == 0), r[1])
    for y, kind in ((20, 'a'), (36, 'b'), (52, 'c'), (66, 'a')):
        cx = 28
        if kind == 'a':
            sp.fill(ell_m(W, H, cx, y, 4, 4) & ~ell_m(W, H, cx, y, 2.6, 2.6), TEAL[4]); sp.px(cx, y, TEAL[5])
        elif kind == 'b':
            sp.fill(line_m(W, H, [(cx - 4, y + 3), (cx, y - 4), (cx + 4, y + 3), (cx - 4, y + 3)], 1), TEAL[4])
        else:
            sp.fill(line_m(W, H, [(cx - 4, y), (cx + 4, y)], 1), TEAL[4]); sp.fill(line_m(W, H, [(cx, y - 4), (cx, y + 4)], 1), TEAL[4])
    sp.fill(line_m(W, H, [(30, 34), (27, 46), (31, 58)], 1), P["ink"][0])
    cap = poly_m(W, H, [(21, 30), (35, 30), (28, 22)])
    sp.fill(cap, r[4]); sp.fill(cap & (xx >= 28), r[2])
    sp.fill(poly_m(W, H, [(35, 30), (28, 22), (42, 28)]), r[1])
    sh = poly_m(W, H, [(22, 14), (28, 6), (34, 14), (28, 20)])
    sp.fill(sh, TEAL[3]); sp.fill(sh & (xx >= 28), TEAL[1]); sp.fill(line_m(W, H, [(28, 6), (28, 20)], 1), TEAL[5])
    for x in (8, 54):
        _crystal_cluster(sp, x, 88, (8, 12, 6))
    shadow_band(sp, 8, 54, 80, 96, top=0.5)
    volume_pass(sp, sx=0.22, sy=0.24)
    sp.outline(0.30)
    return sp


# ------------------------------------------------------------------ the cave: a cliff outcrop


# ------------------------------------------------------------------ Breach dome: armoured drum + gore dome
def breach_dome():
    """Armoured drum with a segmented plate dome on a stepped slab. Every plate is flat-lit, so the
    form reads as built, not painted (112x118)."""
    W, H = 112, 118
    sp = Sprite(W, H)
    yy, xx = np.mgrid[0:H, 0:W]
    pm, md = P["plum"], P["metal_dark"]
    ground_shadow_poly(sp, [(6, 110), (92, 111), (106, 103), (22, 102)], steps=8, dx=1.9, dy=1.0, alpha=128)
    cx, R = 49, 35
    # ---- slab: lit top, front, dark right face
    sp.fill(poly_m(W, H, [(6, 102), (92, 102), (106, 95), (20, 95)]), md[4])
    sp.fill(rect_m(W, H, 6, 102, 92, 111), md[2]); sp.bevel(rect_m(W, H, 6, 102, 92, 111), md[5], md[0])
    u, t, rf = quad_uv(sp, (92, 102), (106, 95), (92, 111))
    sp.paint(rf, np.where(t < 0.15, 2, 0), md)
    for x in range(10, 90, 10):
        sp.px(x, 106, md[5]); sp.px(x + 1, 107, md[0])
    # ---- drum (cylinder): shaded by angle, armour rings and plate seams
    drum = (rect_m(W, H, cx - R, 64, cx + R, 100) | (ell_m(W, H, cx, 100, R, 7) & (yy >= 100))) & (yy < 107)
    nxc = np.clip((xx + 0.5 - cx) / R, -1, 1)
    lam = -0.60 * nxc + 0.55 * np.sqrt(np.clip(1 - nxc * nxc, 0, 1))
    sp.paint(drum, np.digitize(lam, (0.10, 0.30, 0.50, 0.68)), pm)
    for y in (73, 85, 96):
        sp.fill(drum & (yy == y), pm[0]); sp.fill(drum & (yy == y + 1), pm[4])
    for k in range(-5, 6):
        sx_ = cx + np.sin(k * 0.28) * R
        sp.fill(drum & (np.abs(xx - sx_) < 0.6) & (yy > 66), pm[0])
        for y in (68, 79, 90):
            sp.px(sx_ + 2, y, pm[5])
    # ---- door in the drum with metal frame, orange glow, steps
    door = (ell_m(W, H, cx, 90, 11, 13) | rect_m(W, H, cx - 11, 90, cx + 11, 101)) & (yy < 101)
    fr = (ell_m(W, H, cx, 90, 14, 16) | rect_m(W, H, cx - 14, 90, cx + 14, 101)) & (yy < 101) & ~door
    sp.paint(fr, np.where(xx < cx, 4, 2), md)
    sp.fill(door, P["ink"][0]); sp.fill(door & (yy > 90), P["ember"][2]); sp.fill(door & (yy > 95), P["ember"][4])
    blend(sp, door & (xx > cx + 3), SHADOW_RGB, 0.4)
    for i in range(3):
        sp.fill(rect_m(W, H, cx - 14 - i * 3, 101 + i * 3, cx + 14 + i * 3, 104 + i * 3), md[3])
        sp.fill(rect_m(W, H, cx - 14 - i * 3, 101 + i * 3, cx + 14 + i * 3, 102 + i * 3), md[5])
        sp.fill(rect_m(W, H, cx - 14 - i * 3, 103 + i * 3, cx + 14 + i * 3, 104 + i * 3), md[1])
    # ---- buttress horns on the drum shoulders (lit face / dark face)
    for sgn in (-1, 1):
        x0 = cx + sgn * (R - 1)
        tip = (x0 + sgn * 12, 40)
        lit = poly_m(W, H, [(x0, 96), (x0, 64), tip])
        dark = poly_m(W, H, [(x0 - sgn * 6, 96), (x0, 64), tip, (x0 + sgn * 9, 94)])
        sp.fill(dark, P["rose"][1]); sp.fill(lit, P["rose"][3] if sgn < 0 else P["rose"][2])
        sp.fill(line_m(W, H, [(x0, 64), tip], 1), P["rose"][5])
    # ---- dome cap: gore plates, flat-lit per plate, seams and latitude rings
    cy = 64
    nx, ny = (xx + 0.5 - cx) / R, (yy + 0.5 - cy) / R
    cap = (nx ** 2 + ny ** 2 <= 1) & (ny <= 0.03)
    nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
    az = np.arctan2(nx, nz)
    el = np.arcsin(np.clip(-ny, 0, 1))
    G = 6
    gi = np.clip(np.floor((az + np.pi / 2) / (np.pi / G)), 0, G - 1)
    amid = -np.pi / 2 + (gi + 0.5) * np.pi / G
    nxm, nzm, nym = np.sin(amid) * np.cos(el), np.cos(amid) * np.cos(el), -np.sin(el)
    lam2 = -0.58 * nxm + (-0.60) * nym + 0.55 * nzm
    bands = np.digitize(lam2, (0.05, 0.28, 0.50, 0.72))
    sp.paint(cap, np.clip(bands, 0, 5), pm)
    frac = ((az + np.pi / 2) / (np.pi / G)) % 1.0
    sp.fill(cap & ((frac < 0.045) | (frac > 0.955)), pm[0])
    for k in (1, 2):
        ring = np.abs(el - k * np.pi / 6) < 0.035
        sp.fill(cap & ring, pm[0])
        sp.fill(cap & (np.abs(el - k * np.pi / 6 - 0.05) < 0.02), pm[5])
    for k in range(-2, 3):
        for e_ in (0.28, 0.75):
            a_ = k * np.pi / G * 1.0
            sp.px(cx + np.sin(a_) * np.cos(e_) * R, cy - np.sin(e_) * R, pm[5])
    # glowing fracture seam across the plates
    bolt = [(50, 30), (44, 40), (52, 46), (42, 56), (47, 63)]
    sp.fill(line_m(W, H, bolt, 3) & cap, P["orange"][2]); sp.fill(line_m(W, H, bolt, 1) & cap, (255, 236, 170))
    soft_glow(sp, 48, 46, 16, 20, (255, 150, 60), 24, tiers=2)
    sp.fill(rect_m(W, H, cx - 2, 20, cx + 2, 31), md[3])                                  # crown spire
    sp.fill(ell_m(W, H, cx, 18, 3, 3), P["orange"][3]); sp.px(cx - 1, 17, (255, 240, 200))
    for x in (cx - 28, cx + 28):                                                           # warning lamps on the slab corners
        sp.fill(ell_m(W, H, x, 99, 2.4, 2.4), (255, 110, 70)); sp.px(x - 1, 98, (255, 220, 190))
    shadow_band(sp, cx - 14, cx + 14, 88, 100, top=0.4)
    volume_pass(sp, sx=0.20, sy=0.22)
    sp.outline(0.30)
    grass_fringe(sp, 4, 96, 111, seed=5, step=6)
    return sp


# ------------------------------------------------------------------ monuments


def _ell_pts(cx, cy, rx, ry, n=28):
    return [(cx + np.cos(a) * rx, cy + np.sin(a) * ry) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]


def _tier(sp, cx, cy, rx, ry, hgt, ramp, seed=0):
    """A stone drum: shaded side wall with block seams, lit top ellipse, bright rim."""
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    wall = (rect_m(W, H, cx - rx, cy, cx + rx, cy + hgt) | (ell_m(W, H, cx, cy + hgt, rx, ry) & (yy >= cy + hgt))) & (yy < cy + hgt + ry + 1)
    nxc = np.clip((xx + 0.5 - cx) / rx, -1, 1)
    lam = -0.60 * nxc + 0.55 * np.sqrt(np.clip(1 - nxc * nxc, 0, 1))
    idx = np.digitize(lam, (0.08, 0.28, 0.48, 0.66)) + 1
    sp.paint(wall, np.clip(idx, 0, ramp.n - 1), ramp)
    for k in range(-7, 8):
        sx_ = cx + np.sin(k * 0.21) * rx
        sp.fill(wall & (np.abs(xx - sx_) < 0.6), ramp[0])
    for k in range(1, 3):
        sp.fill(wall & (yy == cy + k * hgt // 3), ramp[1])
    top = ell_m(W, H, cx, cy, rx, ry)
    sp.paint(top, np.where((xx - cx) / rx + (yy - cy) / ry * 0.6 < -0.15, 5, 4), ramp)
    sp.fill(top & ~ell_m(W, H, cx + 1, cy + 1, rx - 1, ry - 1), ramp[5])
    sp.fill(wall & (yy >= cy + hgt - 1) & (xx > cx + rx * 0.45), ramp[0])
    return top


def _pillar(sp, x, yb, h, ramp, orb_ramp, lit=True):
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    base = rect_m(W, H, x - 6, yb - 5, x + 6, yb)
    sp.fill(base, ramp[3]); sp.fill(rect_m(W, H, x - 6, yb - 5, x + 6, yb - 4), ramp[5])
    sp.fill(rect_m(W, H, x + 3, yb - 4, x + 6, yb), ramp[0])
    shaft = rect_m(W, H, x - 4, yb - h, x + 4, yb - 5)
    sp.paint(shaft, np.where(xx < x - 2, 5, np.where(xx < x + 1, 4, np.where(xx < x + 3, 2, 1))), ramp)
    for y in range(yb - h + 6, yb - 6, 7):
        sp.fill(shaft & (yy == y), ramp[1])
    cap = rect_m(W, H, x - 6, yb - h - 3, x + 6, yb - h + 1)
    sp.fill(cap, ramp[3]); sp.fill(rect_m(W, H, x - 6, yb - h - 3, x + 6, yb - h - 2), ramp[5]); sp.fill(rect_m(W, H, x + 3, yb - h - 2, x + 6, yb - h + 1), ramp[0])
    o = ell_m(W, H, x, yb - h - 8, 4, 4)
    sp.shade(o, orb_ramp if lit else P["metal"], 1, 5, dome=1.0, dither=0)
    sp.px(x - 1, yb - h - 9, (255, 255, 255) if lit else P["metal"][5])
    if lit:
        soft_glow(sp, x, yb - h - 8, 10, 10, (90, 235, 245), 34, tiers=2)


def core_shrine(lit=True, f=0):
    """Two-tier stone dais with steps, four capped pillars and a floating Power Core (116x110)."""
    W, H = 116, 110
    sp = Sprite(W, H)
    r = P["stone_warm"]
    cx = 58
    ground_shadow_poly(sp, _ell_pts(cx, 92, 46, 13), steps=8, dx=1.9, dy=1.0, alpha=128)
    _tier(sp, cx, 80, 46, 13, 12, r)                                         # lower drum
    t2 = _tier(sp, cx, 70, 35, 10, 10, r)                                    # upper drum
    ring = ell_m(W, H, cx, 70, 26, 7.4) & ~ell_m(W, H, cx, 70, 23, 6)
    sp.fill(ring, TEAL[3] if lit else P["metal"][2])
    for a in np.linspace(0, 6.28, 13)[:-1]:
        sp.px(cx + np.cos(a) * 29, 70 + np.sin(a) * 8.2, TEAL[5] if lit else P["metal"][4])
    for i in range(4):                                                       # steps down the front
        x0, x1, y0 = cx - 11 - i * 2, cx + 11 + i * 2, 79 + i * 4
        sp.fill(rect_m(W, H, x0, y0, x1, y0 + 4), r[3])
        sp.fill(rect_m(W, H, x0, y0, x1, y0 + 1), r[5])
        sp.fill(rect_m(W, H, x0, y0 + 3, x1, y0 + 4), r[1])
        sp.fill(rect_m(W, H, x1 - 2, y0 + 1, x1, y0 + 4), r[0])
    _pillar(sp, cx - 21, 66, 30, r, TEAL, lit)                               # back pair
    _pillar(sp, cx + 21, 66, 30, r, TEAL, lit)
    sp.outline(0.30)
    core = power_core(lit, f)
    sp.stamp(core, cx - core.w // 2, 66 - 53)
    _pillar(sp, cx - 31, 76, 34, r, TEAL, lit)                               # front pair
    _pillar(sp, cx + 31, 76, 34, r, TEAL, lit)
    sp.outline(0.30)
    grass_fringe(sp, 14, 104, 93, seed=7, step=7)
    return sp


# ------------------------------------------------------------------ trader stall v2
def kiosk():
    """Market stall: posts, counter with a visible top, shelves, striped awning with a hip side (92x96)."""
    W, H = 92, 96
    sp = Sprite(W, H)
    yy, xx = np.mgrid[0:H, 0:W]
    w, wd = P["wood"], P["wood_dark"]
    ground_shadow_poly(sp, [(4, 90), (72, 90), (86, 82), (18, 82)], steps=8, dx=1.9, dy=1.0, alpha=128)
    # ---- receding right side: plank wall, counter side, barrel
    u, t, sw_ = quad_uv(sp, (70, 40), (84, 34), (70, 86))
    sp.paint(sw_, np.where((u * 8).astype(int) % 2 == 0, 1, 0), wd)
    sp.fill(sw_ & (t < 0.08), wd[0]); sp.fill(sw_ & (u > 0.9), wd[0])
    u, t, cs = quad_uv(sp, (74, 66), (86, 60), (74, 88))
    sp.paint(cs, np.where(t < 0.1, 2, 1), w)
    # ---- back wall + shelves
    back = rect_m(W, H, 10, 40, 68, 80)
    sp.paint(back, np.where(xx % 6 == 0, 0, 2), wd)
    for y in (54, 66):
        sp.fill(rect_m(W, H, 10, y, 68, y + 2), w[3]); sp.fill(rect_m(W, H, 10, y, 68, y + 1), w[5])
        for i, c in enumerate(("crystal_teal", "crystal_purple", "gold", "red", "crystal_blue", "orange", "teal")):
            x = 14 + i * 8
            sp.fill(rect_m(W, H, x, y - 8, x + 5, y), P[c][3]); sp.fill(rect_m(W, H, x, y - 8, x + 2, y), P[c][4])
            sp.fill(rect_m(W, H, x + 1, y - 10, x + 4, y - 8), w[3])
    blend(sp, rect_m(W, H, 10, 40, 68, 52), SHADOW_RGB, 0.5)                 # awning shades the shelves
    # ---- posts (round, shaded) front + back
    for x in (4, 66):
        post = rect_m(W, H, x, 24, x + 6, 84)
        sp.paint(post, np.where(xx < x + 2, 5, np.where(xx < x + 4, 3, 1)), w)
        sp.fill(rect_m(W, H, x - 1, 80, x + 7, 85), P["stone_warm"][3])
    # ---- counter: front face + visible top face (receding) with goods on it
    top = poly_m(W, H, [(2, 68), (74, 68), (86, 62), (14, 62)])
    sp.fill(top, w[5]); sp.fill(line_m(W, H, [(14, 62), (86, 62)], 1), w[4])
    front = rect_m(W, H, 2, 68, 74, 88)
    sp.paint(front, np.where(yy < 70, 4, np.where(xx % 9 == 0, 1, np.where(yy > 84, 2, 3))), w)
    sp.bevel(front, w[5], wd[0])
    sp.fill(rect_m(W, H, 2, 86, 74, 88), wd[1])
    sp.fill(ell_m(W, H, 38, 78, 7, 6), P["gold"][3]); sp.fill(ell_m(W, H, 37, 77, 5, 4.4), P["gold"][4]); sp.px(35, 75, P["gold"][5])
    for x, c in ((20, "crystal_teal"), (30, "crystal_purple"), (60, "gold")):
        t_ = poly_m(W, H, [(x - 3, 66), (x, 57), (x + 3, 66)])
        sp.fill(t_, P[c][3]); sp.fill(t_ & (xx >= x), P[c][1]); sp.px(x, 59, P[c][5])
    crate = rect_m(W, H, 44, 56, 54, 66)
    sp.fill(crate, w[2]); sp.bevel(crate, w[4], wd[0]); sp.fill(line_m(W, H, [(45, 57), (53, 65)], 1), wd[1])
    # ---- awning: striped front slope + striped hip triangle on the right, scalloped hem
    aw = poly_m(W, H, [(0, 40), (8, 12), (70, 12), (78, 40)])
    stripe = (xx // 9) % 2
    sp.paint(aw, np.where(stripe == 0, 3, 4), P["red"])
    sp.fill(aw & (stripe == 1), P["cream"][4]); sp.fill(aw & (stripe == 1) & (yy > 30), P["cream"][3])
    sp.fill(aw & (yy < 15), P["red"][5]); sp.fill(aw & (yy > 34) & (stripe == 0), P["red"][2])
    for x in range(0, 78, 9):
        sp.fill(ell_m(W, H, x + 4.5, 40, 4.5, 3.5) & (yy >= 38), P["red"][2] if (x // 9) % 2 == 0 else P["cream"][2])
    tri = poly_m(W, H, [(70, 12), (78, 40), (90, 33)])
    ex, ey = 12, -7
    L = np.hypot(ex, ey)
    s_ = ((xx + 0.5 - 78) * ex + (yy + 0.5 - 40) * ey) / L
    sp.paint(tri, np.where((s_ // 6).astype(int) % 2 == 0, 1, 0), P["red"])
    sp.fill(tri & ((s_ // 6).astype(int) % 2 == 1), P["cream"][1])
    sp.fill(line_m(W, H, [(70, 12), (78, 40)], 1), (255, 200, 160))
    sp.fill(rect_m(W, H, 6, 10, 72, 14), w[4]); sp.fill(rect_m(W, H, 6, 13, 72, 14), wd[1])
    sp.fill(ell_m(W, H, 39, 6, 7, 7), P["gold"][3]); sp.fill(ell_m(W, H, 38, 5, 5, 5), P["gold"][4]); sp.px(36, 3, P["gold"][5])
    for x in (16, 60):                                                      # hanging lanterns
        sp.fill(line_m(W, H, [(x, 40), (x, 44)], 1), P["metal"][3])
        sp.fill(rect_m(W, H, x - 3, 44, x + 4, 52), P["metal_dark"][1]); sp.fill(rect_m(W, H, x - 2, 45, x + 3, 51), (240, 140, 56))
        soft_glow(sp, x, 48, 10, 10, (255, 170, 80), 34, tiers=2)
    for i in range(8):
        sp.px(6 + i * 10, 42 + (2 if i % 2 else 0), P["crystal_teal"][4])
    brl = rect_m(W, H, 72, 72, 82, 90)                                       # barrel with a lit top
    sp.paint(brl, np.where(xx < 75, 4, np.where(xx < 80, 3, 1)), w)
    sp.fill(ell_m(W, H, 77, 72, 5, 2), w[5]); sp.fill(ell_m(W, H, 77, 72, 3.4, 1.2), P["water"][3])
    sp.fill(rect_m(W, H, 72, 77, 82, 78), P["metal_dark"][2]); sp.fill(rect_m(W, H, 72, 85, 82, 86), P["metal_dark"][2])
    shadow_band(sp, 10, 68, 40, 60, top=0.5)
    volume_pass(sp, sx=0.18, sy=0.26)
    sp.outline(0.30)
    grass_fringe(sp, 2, 84, 89, seed=2, step=7)
    return sp


# ------------------------------------------------------------------ solar array v2
def solar():
    """Tilted panel with visible thickness, braced legs and footings (104x74)."""
    W, H = 104, 74
    sp = Sprite(W, H)
    yy, xx = np.mgrid[0:H, 0:W]
    m, bl = P["metal"], P["roof_blue"]
    ground_shadow_poly(sp, [(14, 68), (80, 68), (98, 58), (30, 58)], steps=9, dx=2.0, dy=1.0, alpha=124)
    for x in (22, 66):                                                       # back legs + braces
        sp.fill(line_m(W, H, [(x + 10, 30), (x + 12, 62)], 3), m[1])
    # footings
    for x in (18, 62):
        sp.fill(rect_m(W, H, x, 63, x + 14, 69), P["stone"][3]); sp.fill(rect_m(W, H, x, 63, x + 14, 64), P["stone"][5]); sp.fill(rect_m(W, H, x + 11, 64, x + 14, 69), P["stone"][0])
    for x in (22, 66):                                                       # front legs
        leg = rect_m(W, H, x, 44, x + 5, 64)
        sp.paint(leg, np.where(xx < x + 2, 5, np.where(xx < x + 4, 3, 1)), m)
    sp.fill(line_m(W, H, [(24, 56), (70, 56)], 2), m[2])                    # cross brace
    # panel slab: top surface (A bottom-left, B bottom-right, D top-left), thickness below/right
    A, B, D = (8, 46), (80, 46), (28, 14)
    C4 = (B[0] + D[0] - A[0], B[1] + D[1] - A[1])
    sp.fill(poly_m(W, H, [(A[0], A[1] + 5), (B[0], B[1] + 5), (B[0], B[1]), (A[0], A[1])]), m[1])        # front edge
    sp.fill(poly_m(W, H, [(B[0], B[1]), (B[0], B[1] + 5), (C4[0], C4[1] + 5), (C4[0], C4[1])]), m[0])      # right edge
    sp.fill(rect_m(W, H, A[0], A[1] + 4, B[0], A[1] + 5), m[0])
    u, t, pan = quad_uv(sp, A, B, D)
    gx = np.clip(u, 0, 1)
    sp.paint(pan, np.where(gx < 0.3, 4, np.where(gx < 0.65, 3, 2)), bl)
    for k in range(1, 8):
        sp.fill(pan & (np.abs(u - k / 8) < 0.012), bl[1])
    for k in range(1, 4):
        sp.fill(pan & (np.abs(t - k / 4) < 0.02), bl[1])
    sp.fill(pan & (np.abs(u - t * 0.7 - 0.12) < 0.025), bl[5])
    sp.fill(pan & ((t < 0.04) | (u < 0.02)), m[5]); sp.fill(pan & ((t > 0.96) | (u > 0.98)), m[3])
    volume_pass(sp, sx=0.16, sy=0.20)
    sp.outline(0.30)
    return sp


def _lumpy_ell(W, H, cx, cy, rx, ry, seed, amp=0.16):
    """Rounded, bumpy rock mass (no straight edges)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W]
    dx, dy = (xx + 0.5 - cx) / rx, (yy + 0.5 - cy) / ry
    th = np.arctan2(dy, dx)
    k = int(rng.integers(4, 7))
    edge = 1 + amp * np.sin(k * th + rng.uniform(0, 6.28)) + amp * 0.6 * np.sin((2 * k + 1) * th + rng.uniform(0, 6.28))
    return np.hypot(dx, dy) <= edge


# ------------------------------------------------------------------ the cave: a rocky hill
def cave():
    """Organic rocky hill: overlapping rock masses, flat-lit facets from each surface's own angle,
    strata, mossy crown, a rough overhang over a stone-lipped tunnel (136x116)."""
    from .engine import blur3, dist_in, fbm as _fbm
    W, H = 136, 116
    sp = Sprite(W, H)
    rng = np.random.default_rng(31)
    r = P["cliff"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(10, 104), (112, 104), (126, 97), (28, 95)], steps=8, dx=2.0, dy=1.0, alpha=128)
    # ---- silhouette: overlapping masses, tall in the middle, stepping down to the sides
    masses = ((64, 60, 44, 46, 3), (22, 82, 24, 24, 5), (110, 80, 26, 26, 7), (88, 36, 20, 17, 9), (40, 46, 22, 20, 11), (124, 96, 12, 10, 13))
    M = np.zeros((H, W), bool)
    for cx, cy, rx, ry, sd in masses:
        M |= _lumpy_ell(W, H, cx, cy, rx, ry, sd)
    M &= yy < 105
    # ---- height field -> per-facet normals -> crisp flat-lit facets
    h = dist_in(M).astype(np.float64)
    h = blur3(blur3(h)) + (105 - yy) * 0.10
    gy, gx = np.gradient(h)
    bid, crack, tone = voronoi(W, H, 10, 8, 41, stretch=1.1)
    nid = bid.max() + 1
    cnt = np.bincount(bid[M], minlength=nid).astype(float) + 1e-6
    fx = np.bincount(bid[M], weights=gx[M], minlength=nid) / cnt
    fy = np.bincount(bid[M], weights=gy[M], minlength=nid) / cnt
    L = np.array([-0.52, -0.62, 0.59])
    lam_f = (-fx * L[0] - fy * L[1] + L[2]) / np.sqrt(fx * fx + fy * fy + 1)
    lam = lam_f[bid] + (tone[bid] - 0.5) * 0.14
    idx = np.digitize(lam, (0.30, 0.42, 0.52, 0.60, 0.67)) + 0                          # 0..5, flat per facet
    idx = np.where(((yy * 1.0 + xx * 0.18) % 10) < 1.0, idx - 1, idx)                    # strata
    idx = np.where(yy > 92, idx - 1, idx)
    idx = np.where(crack, 1, idx)
    idx = np.where(shift(crack, 1, 1) & ~crack, idx + 1, idx)
    sp.paint(M, np.clip(idx, 0, r.n - 1), r)
    # lit rim + moss on up-facing facets near the crown
    sp.fill(M & ~shift(M, 1, 1) & (xx < 80), r[5])
    mfield = _fbm(W, H, 9, 7, 6, 3)
    moss = M & (lam > 0.52) & (yy < 60) & (mfield > 0.60)
    sp.fill(moss, P["leaf_oak"][2]); sp.fill(moss & (mfield > 0.66), P["leaf_oak"][3]); sp.fill(moss & (mfield > 0.72) & (lam > 0.6), P["leaf_oak"][4])
    # ---- rough overhang slab above the arch, with a cast shadow into the mouth
    cx_, cy_ = 62, 84
    slab = _lumpy_ell(W, H, cx_, 54, 31, 9, 17, amp=0.10) & M
    sp.paint(slab, np.where(yy < 54, 5, 3), r)
    sp.fill(slab & ~shift(slab, 0, 1), r[1]); sp.fill(slab & (yy > 57), r[1])
    blend(sp, M & (yy >= 59) & (yy < 70) & (np.abs(xx - cx_) < 28), SHADOW_RGB, 0.45)
    # ---- tunnel: stone lip, lit left wall / dark right wall / ceiling / floor / far glow
    lip = (ell_m(W, H, cx_, cy_, 26, 31) | rect_m(W, H, cx_ - 26, cy_, cx_ + 26, 106)) & (yy < 106)
    outer = (ell_m(W, H, cx_, cy_, 21, 26) | rect_m(W, H, cx_ - 21, cy_, cx_ + 21, 106)) & (yy < 106)
    inner = (ell_m(W, H, cx_ + 2, cy_ + 3, 10, 14) | rect_m(W, H, cx_ - 8, cy_ + 3, cx_ + 12, 99)) & (yy < 99)
    sp.paint(lip & ~outer, np.where(xx < cx_, 5, np.where(xx < cx_ + 10, 3, 1)), r)
    sp.fill(lip & ~outer & ~shift(lip, 1, 1), r[5])
    for k in range(7):
        a = np.pi + k * np.pi / 6
        bx, by = cx_ + np.cos(a) * 23.5, cy_ + np.sin(a) * 28.5
        sp.fill(rect_m(W, H, bx - 1, by - 1, bx + 2, by + 2) & lip & ~outer, r[2])
    rho = np.minimum(np.hypot((xx - cx_) / 21.0, (yy - cy_) / 26.0), 1.0)
    depth = np.clip((1 - rho) / 0.5, 0, 1)
    wall = outer & ~inner
    sp.paint(wall & (xx < cx_) & (yy < 97), np.clip(4 - (depth * 3.2).astype(int), 0, 5), r)
    sp.paint(wall & (xx >= cx_) & (yy < 97), np.clip(2 - (depth * 2.4).astype(int), 0, 5), r)
    sp.paint(wall & (yy < 68), np.clip(1 - (depth * 1.5).astype(int), 0, 5), r)
    sp.paint(wall & (yy >= 97), np.clip(3 - (depth * 2.6).astype(int), 0, 5), r)
    sp.fill(inner, P["ink"][0])
    sp.fill(ell_m(W, H, cx_ + 2, cy_ + 10, 7, 4.5) & inner, (22, 80, 100))
    sp.fill(ell_m(W, H, cx_ + 2, cy_ + 11, 3.6, 2.2) & inner, (90, 235, 240))
    for sx in (-10, -3, 5, 12):
        Ls = int(rng.integers(6, 11))
        t_ = poly_m(W, H, [(cx_ + sx - 3, 62), (cx_ + sx, 62 + Ls), (cx_ + sx + 3, 62)])
        sp.fill(t_ & wall, r[2]); sp.px(cx_ + sx, 62 + Ls - 1, r[4])
    # ---- torches on the rock, steps, boulders, crystals
    for x in (28, 100):
        sp.fill(rect_m(W, H, x - 1, 70, x + 2, 80), P["metal_dark"][2])
        sp.fill(rect_m(W, H, x - 3, 68, x + 4, 71), P["metal_dark"][3])
        paint_flame(sp, x + 0.5, 69, 10, 6, 0, x * 0.1, licks=False)
        soft_glow(sp, x, 66, 11, 11, (255, 170, 80), 34, tiers=2)
    for i in range(3):
        x0, x1, y0 = cx_ - 24 - i * 3, cx_ + 24 + i * 3, 105 + i * 3
        sp.fill(rect_m(W, H, x0, y0, x1, y0 + 3), P["stone_warm"][3])
        sp.fill(rect_m(W, H, x0, y0, x1, y0 + 1), P["stone_warm"][5])
        sp.fill(rect_m(W, H, x0, y0 + 2, x1, y0 + 3), P["stone_warm"][1])
    for bx, by, br in ((16, 104, 8), (36, 108, 6), (104, 108, 8), (124, 102, 7), (8, 98, 5)):
        b = ell_m(W, H, bx, by, br, br * 0.72)
        sp.shade(b, P["stone"], 0, 5, dome=0.8, dither=0, profile=0.8)
    _crystal_cluster(sp, 26, 108, (12, 18, 9)); _crystal_cluster(sp, 116, 106, (10, 16, 22, 11))
    volume_pass(sp, sx=0.16, sy=0.22)
    sp.outline(0.30)
    grass_fringe(sp, 6, 128, 107, seed=9, step=6)
    return sp
