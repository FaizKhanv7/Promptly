"""Sci-fi set dressing for a broken dimension: pylons, scrap, crates, wrecks,
floating shards, the Power Core, rift cracks. These replace most trees as map
blockers (see world.py), so the Shattered Reach reads as ruined tech, not forest.
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, ell_m, line_m, poly_m, rect_m, shade_idx
from .fx import soft_glow
from .palette import P
from .terrain import voronoi

TEAL = P["crystal_teal"]


def _arc(sp, a, b, f, seed=0):
    """Jagged electric arc between two points (re-rolled per frame)."""
    rng = np.random.default_rng(seed * 7 + f * 13)
    pts = [a]
    for k in range(1, 5):
        t = k / 5
        pts.append((a[0] + (b[0] - a[0]) * t + rng.uniform(-3, 3), a[1] + (b[1] - a[1]) * t + rng.uniform(-2, 2)))
    pts.append(b)
    sp.fill(line_m(sp.w, sp.h, pts, 3), (40, 120, 170))
    sp.fill(line_m(sp.w, sp.h, pts, 1), (190, 250, 255))


# ------------------------------------------------------------------ pylons
def pylon(live=False, f=0):
    """Lattice power pylon (32x80, foot 76). Dead = dark, snapped arm, scorched; live = humming teal."""
    sp = Sprite(32, 80)
    m = P["metal"]
    if live:
        soft_glow(sp, 16, 30, 17, 30, (90, 230, 240), 26, tiers=2)
    sp.blob_shadow(18, 76, 12, 3)
    base = rect_m(32, 80, 8, 68, 24, 77)
    sp.shade(base, P["stone"], 0, 4, dome=0.4, profile=1.0, dither=0)
    sp.fill(rect_m(32, 80, 8, 68, 24, 69), P["stone"][5])
    col = poly_m(32, 80, [(10, 69), (22, 69), (19, 16), (13, 16)])
    sp.paint(col, shade_idx(col, 0, 4, dome=0.5, profile=1.0, gain=2.2, dither=0.1), m)
    for y in range(24, 68, 9):                                      # lattice cross-braces
        hw = 3 + (y - 16) * 0.12
        sp.fill(line_m(32, 80, [(16 - hw, y), (16 + hw, y + 9)], 1), m[1])
        sp.fill(line_m(32, 80, [(16 + hw, y), (16 - hw, y + 9)], 1), m[1])
    for y, ln in ((22, 14), (36, 11)):                              # cross arms
        arm = rect_m(32, 80, 16 - ln, y, 16 + ln, y + 3)
        if not live and y == 22:
            arm = poly_m(32, 80, [(16 - ln, y + 9), (16, y), (16 + ln, y), (16 + ln, y + 3), (16, y + 3), (16 - ln, y + 12)])
        sp.paint(arm, np.full(arm.shape, 3), m)
        sp.fill(arm & (np.mgrid[0:80, 0:32][0] == y), m[5])
        for sx in (-1, 1):                                          # insulators
            ix, iy = 16 + sx * (ln - 2), (y + 8 if (live or y != 22) else y + 13)
            col_ = TEAL if live else P["stone"]
            e = ell_m(32, 80, ix, iy, 2.4, 3.6)
            sp.shade(e, col_, 1, 4, dome=0.8, dither=0)
    sp.fill(poly_m(32, 80, [(13, 16), (16, 8), (19, 16)]), m[2])
    if live:
        orb = ell_m(32, 80, 16, 8, 3, 3)
        sp.shade(orb, TEAL, 1, 4, dome=1.0, dither=0)
        sp.px(15, 7, (255, 255, 255))
    else:
        for x, y in ((12, 40), (19, 30), (15, 55)):                # scorch marks
            sp.px(x, y, P["ink"][0]); sp.px(x + 1, y, P["ink"][1])
    sp.outline(0.30)
    if live:
        _arc(sp, (16 - 12, 30), (16 - 9, 44), f, 1)
        _arc(sp, (16 + 12, 30), (16 + 9, 44), f + 2, 2)
    else:
        sp.fill(line_m(32, 80, [(16 - 12, 35), (14, 50), (10, 62)], 1), P["ink"][1])    # dangling cable
    return sp


# ------------------------------------------------------------------ scrap & wrecks
def scrap_heap(variant=0):
    rng = np.random.default_rng(500 + variant)
    sp = Sprite(48, 40)
    sp.blob_shadow(26, 36, 19, 3.6)
    rust, steel = P["rust"], P["metal"]
    mound = ell_m(48, 40, 24, 28, 20, 9) & (np.mgrid[0:40, 0:48][0] < 36)
    sp.paint(mound, shade_idx(mound, 0, 3, dome=0.7, profile=0.8, dither=0.1), rust)
    plates = []
    for _ in range(6 + variant):
        cx, cy = rng.uniform(10, 38), rng.uniform(16, 32)
        w, h, a = rng.uniform(8, 15), rng.uniform(3, 6), rng.uniform(-0.6, 0.6)
        ca, sa = np.cos(a), np.sin(a)
        pts = [(cx + ca * x - sa * y, cy + sa * x + ca * y) for x, y in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
        plates.append((cy, pts, steel if rng.random() > 0.45 else rust))
    for _, pts, ramp in sorted(plates, key=lambda t: t[0]):
        m = poly_m(48, 40, pts)
        sp.fill(m, ramp[2])
        sp.bevel(m, ramp[4], ramp[0])
    gx, gy = 31 + variant * 2, 19
    gear = ell_m(48, 40, gx, gy, 5.5, 5.5)
    for k in range(8):
        a = k * 0.785
        gear |= ell_m(48, 40, gx + np.cos(a) * 6.2, gy + np.sin(a) * 6.2, 1.8, 1.8)
    sp.paint(gear, shade_idx(gear, 0, 4, dome=0.8, dither=0), steel)
    sp.fill(ell_m(48, 40, gx, gy, 2, 2), P["ink"][0])
    pipe = line_m(48, 40, [(8, 30), (13, 22), (21, 20)], 4)
    sp.paint(pipe, shade_idx(pipe, 0, 4, dome=1.0, dither=0), steel)
    sp.fill(line_m(48, 40, [(36, 24), (42, 28), (40, 34)], 1), TEAL[2])          # frayed energy cable
    sp.outline(0.30)
    for _ in range(2):
        sp.px(rng.uniform(12, 36), rng.uniform(10, 20), TEAL[5] if rng.random() > .4 else (255, 170, 70))
    return sp


def crate_stack(variant=0):
    sp = Sprite(32, 40)
    sp.blob_shadow(17, 37, 13, 3)
    m, w = P["metal"], P["wood"]

    def crate(x0, y0, x1, y1, ramp, teal=False):
        top = rect_m(32, 40, x0, y0, x1, y0 + 4)
        front = rect_m(32, 40, x0, y0 + 4, x1, y1)
        sp.fill(front, ramp[2]); sp.bevel(front, ramp[4], ramp[0])
        sp.fill(top, ramp[4]); sp.fill(rect_m(32, 40, x0, y0 + 3, x1, y0 + 4), ramp[1])
        sp.fill(line_m(32, 40, [(x0 + 1, y0 + 5), (x1 - 2, y1 - 2)], 1), ramp[1])
        sp.fill(line_m(32, 40, [(x1 - 2, y0 + 5), (x0 + 1, y1 - 2)], 1), ramp[1])
        if teal:
            sp.fill(rect_m(32, 40, x0 + 2, y0 + 8, x1 - 2, y0 + 10), TEAL[3])
            sp.fill(rect_m(32, 40, x0 + 2, y0 + 8, x1 - 2, y0 + 9), TEAL[5])
    crate(3, 20, 28, 36, m, True)
    crate(7 + variant * 2, 6, 23 + variant * 2, 20, w)
    sp.outline(0.30)
    return sp


def cable_spool():
    sp = Sprite(32, 32)
    sp.blob_shadow(17, 28, 13, 3)
    w = P["wood"]
    core = rect_m(32, 32, 8, 11, 24, 24)
    yy, xx = np.mgrid[0:32, 0:32]
    sp.paint(core, np.where((xx // 2) % 2 == 0, 3, 2), TEAL)
    sp.fill(core & (yy < 14), TEAL[5])
    sp.fill(core & (yy > 21), TEAL[1])
    for x in (7, 25):
        fl = ell_m(32, 32, x, 17.5, 4, 11)
        sp.shade(fl, w, 0, 4, dome=0.8, dither=0, profile=0.8)
        sp.fill(ell_m(32, 32, x, 17.5, 1.5, 1.5), P["ink"][0])
    sp.fill(line_m(32, 32, [(24, 22), (28, 27), (31, 28)], 1), TEAL[2])
    sp.outline(0.30)
    return sp


def wrecked_rack(variant=0):
    """Toppled server rack leaning on rubble, sparking (48x44)."""
    rng = np.random.default_rng(530 + variant)
    sp = Sprite(48, 44)
    sp.blob_shadow(26, 40, 19, 3.4)
    m = P["metal_dark"]
    rub = ell_m(48, 44, 22, 36, 17, 4.5)
    sp.shade(rub, P["rust"], 0, 3, dome=0.6, dither=0)
    pts = [(7, 38), (24, 38), (37, 8), (20, 8)]
    face = poly_m(48, 44, pts)
    sp.paint(face, shade_idx(face, 0, 3, dome=0.3, profile=1.0, dither=0.1, gain=1.6), m)
    side = poly_m(48, 44, [(24, 38), (30, 36), (43, 8), (37, 8)])
    sp.fill(side, m[1])
    sp.fill(line_m(48, 44, [(20, 8), (37, 8)], 1), m[4])
    for k in range(6):
        t = (k + 1) / 7.5
        a = (7 + (20 - 7) * t, 38 + (8 - 38) * t)
        b = (24 + (37 - 24) * t, 38 + (8 - 38) * t)
        sp.fill(line_m(48, 44, [a, b], 1), m[0])
        sp.px(a[0] + 3, a[1] - 1, TEAL[4] if (k + variant) % 3 else (255, 90, 70))
    sp.fill(line_m(48, 44, [(32, 20), (38, 26), (42, 34)], 1), (160, 70, 60))
    sp.outline(0.30)
    for _ in range(3):
        sp.px(rng.uniform(22, 40), rng.uniform(4, 14), (255, 220, 120) if rng.random() > .5 else TEAL[5])
    return sp


# ------------------------------------------------------------------ the Fracture
def floating_shard(variant=0):
    """A chunk of the broken dimension hovering above its own shadow (40x64, foot 60)."""
    rng = np.random.default_rng(560 + variant)
    sp = Sprite(40, 64)
    soft_glow(sp, 20, 42, 15, 9, (90, 230, 240), 30, tiers=2)
    sp.blob_shadow(21, 60, 11, 2.6, alpha=48)
    j = lambda: rng.uniform(-1.8, 1.8)
    pts = [(5 + j(), 24 + j()), (11 + j(), 11 + j()), (24 + j(), 8 + j()), (34 + j(), 17 + j()),
           (31 + j(), 30 + j()), (23 + j(), 40 + j()), (16 + j(), 34 + j())]
    rock = poly_m(40, 64, pts)
    bid, crack, tone = voronoi(40, 64, 3, 4, 70 + variant)
    idx = np.where(tone[bid] > 0.6, 4, np.where(tone[bid] < 0.3, 2, 3))
    idx = np.where(np.mgrid[0:64, 0:40][1] > 24, idx - 1, idx)
    idx = np.where(crack, 1, idx)
    sp.paint(rock, idx, P["cliff"])
    top = rock & (np.mgrid[0:64, 0:40][0] < 15)
    sp.fill(top & ~crack, P["cliff"][5])
    zig = [(14, 13), (17, 22), (14, 30), (19, 37)]
    sp.fill(line_m(40, 64, zig, 1) & rock, TEAL[4])
    for x, L in ((14, 9), (22, 12), (27, 7)):                         # crystals hanging underneath
        t = poly_m(40, 64, [(x - 2, 33 + (x - 14) * 0.1), (x, 33 + L), (x + 2, 33 + (x - 14) * 0.1)])
        sp.fill(t, TEAL[3]); sp.fill(t & (np.mgrid[0:64, 0:40][1] >= x), TEAL[1])
    sp.outline(0.30)
    for _ in range(4):                                                # drifting dust
        sp.px(rng.uniform(10, 30), rng.uniform(44, 56), TEAL[5])
    return sp


def power_core(lit=True, f=0):
    """One of the four Power Cores: floating cube in a four-prong cradle (48x64, foot 60)."""
    sp = Sprite(48, 64)
    ramp = TEAL if lit else P["metal"]
    if lit:
        soft_glow(sp, 24, 28, 22, 24, (90, 235, 245), 42 + 6 * (f % 2), tiers=3)
    sp.blob_shadow(25, 59, 16, 3.4)
    plate = ell_m(48, 64, 24, 54, 17, 6)
    sp.shade(plate, P["metal"], 0, 4, dome=0.5, dither=0, profile=0.9)
    sp.fill(ell_m(48, 64, 24, 53, 12, 4), P["metal_dark"][1])
    for sx in (-1, 1):                                                # prongs
        for off, ln in ((0, 0), (1, 0)):
            x0 = 24 + sx * 13
            pr = line_m(48, 64, [(x0, 52 - off * 3), (24 + sx * 14, 36), (24 + sx * 10, 24)], 3)
            sp.paint(pr, shade_idx(pr, 0, 4, dome=1.0, dither=0), P["metal"])
            sp.fill(ell_m(48, 64, 24 + sx * 10, 23, 2, 2), ramp[4])
    bob = (0, -1, -1, 0)[f % 4]
    cx, cy = 24, 29 + bob
    sp.poly([(cx, cy - 12), (cx + 10, cy - 6), (cx, cy), (cx - 10, cy - 6)], ramp[4])
    sp.poly([(cx - 10, cy - 6), (cx, cy), (cx, cy + 13), (cx - 10, cy + 7)], ramp[3])
    sp.poly([(cx, cy), (cx + 10, cy - 6), (cx + 10, cy + 7), (cx, cy + 13)], ramp[1])
    sp.fill(line_m(48, 64, [(cx, cy - 12), (cx + 10, cy - 6), (cx, cy), (cx - 10, cy - 6), (cx, cy - 12)], 1), ramp[5])
    sp.fill(line_m(48, 64, [(cx, cy), (cx, cy + 13)], 1), ramp[5])
    if lit:
        sp.fill(ell_m(48, 64, cx, cy - 2, 3, 3.6), (230, 255, 252))
        sp.fill(ell_m(48, 64, cx, cy - 2, 1.4, 1.8), (255, 255, 255))
    else:
        sp.fill(line_m(48, 64, [(cx - 3, cy - 8), (cx + 2, cy), (cx - 1, cy + 8)], 1), P["ink"][0])
    sp.outline(0.30)
    ring = ell_m(48, 64, cx, cy + 3, 15, 4) & ~ell_m(48, 64, cx, cy + 3, 13, 3)
    sp.fill(ring & (np.mgrid[0:64, 0:48][0] > cy + 2), ramp[4] if lit else P["metal"][3])
    return sp


def rift_crack(variant=0, flip=False):
    """Glowing fissure decal for the ground: the Fracture showing through."""
    rng = np.random.default_rng(600 + variant)
    sp = Sprite(32, 32)
    x, y = 2.0, rng.uniform(10, 22)
    pts = [(x, y)]
    for _ in range(6):
        x += rng.uniform(3, 5.5)
        y = min(max(y + rng.uniform(-5, 5), 4), 28)
        pts.append((x, y))
    sp.fill(line_m(32, 32, pts, 4), (16, 40, 70))
    sp.fill(line_m(32, 32, pts, 2), (50, 190, 205))
    sp.fill(line_m(32, 32, pts, 1), (200, 255, 255))
    br = [pts[3], (pts[3][0] + 4, pts[3][1] + rng.choice([-7, 7])), (pts[3][0] + 8, pts[3][1] + rng.choice([-9, 9]))]
    sp.fill(line_m(32, 32, br, 2), (16, 40, 70))
    sp.fill(line_m(32, 32, br, 1), (90, 220, 230))
    im = sp.image()
    if flip:
        from PIL import Image
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
        sp.a = np.array(im)
    return sp
