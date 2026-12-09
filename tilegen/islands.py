"""Art for the side areas: Frostspire ice towers, Undercity industry, the Sanctum gate and pillars,
the Salvage Locks gate. Same toolkit as the buildings: front + receding side face, flat-lit
planes, hugging ground shadows, selective outlines.
"""
from __future__ import annotations

import numpy as np

from .buildings import SHADOW_RGB, beam, blend, ground_shadow_poly, quad_uv, shadow_band, volume_pass
from .engine import Sprite, ell_m, line_m, poly_m, rect_m, shade_idx, shift
from .fx import paint_flame, soft_glow
from .palette import P

SNOW = (240, 248, 255)


def _block(sp, x0, y0, x1, y1, ramp, d=(7, -3), tone=3):
    """A stone block: lit top face, front face, dark right face."""
    W, H = sp.w, sp.h
    sp.fill(poly_m(W, H, [(x0, y0), (x0 + d[0], y0 + d[1]), (x1 + d[0], y0 + d[1]), (x1, y0)]), ramp[5])
    sp.fill(rect_m(W, H, x0, y0, x1, y1), ramp[tone])
    sp.fill(rect_m(W, H, x0, y0, x1, y0 + 1), ramp[5]); sp.fill(rect_m(W, H, x0, y1 - 1, x1, y1), ramp[1])
    sp.paint(poly_m(W, H, [(x1, y0), (x1 + d[0], y0 + d[1]), (x1 + d[0], y1 + d[1]), (x1, y1)]), np.full((H, W), 1), ramp)


# ------------------------------------------------------------------ Frostspire
def ice_tower(variant=0):
    """Faceted ice tower on a plinth: lit front, dark side, ledges, glowing slits, snowy pyramid cap."""
    fw, Hh, segs = ((26, 120, 3), (34, 156, 4), (22, 96, 2))[variant]
    W, H = fw + 34, Hh
    sp = Sprite(W, H)
    ic, gl = P["cliff_ice"], P["glass"]
    x0, yb = 10, H - 12
    yt = int(H * 0.36)
    ground_shadow_poly(sp, [(x0 - 6, yb + 4), (x0 + fw + 8, yb + 4), (x0 + fw + 18, yb - 2), (x0 + 4, yb - 4)], steps=8, dx=2.0, dy=1.0, alpha=120)
    _block(sp, x0 - 6, yb - 6, x0 + fw + 6, yb + 5, ic, d=(9, -4), tone=3)
    top = yb - 6
    yy, xx = np.mgrid[0:H, 0:W]
    front = poly_m(W, H, [(x0, top), (x0 + fw, top), (x0 + fw - 3, yt), (x0 + 3, yt)])
    cx = (xx - x0) / max(fw, 1)
    sp.paint(front, np.where(cx < 0.25, 5, np.where(cx < 0.72, 4, 3)), ic)
    u, t, right = quad_uv(sp, (x0 + fw, top), (x0 + fw + 10, top - 5), (x0 + fw - 3, yt))
    sp.paint(right, np.where(t < 0.5, 2, 1), ic)
    sp.fill(right & (u > 0.9), ic[0])
    span = (top - yt) / segs
    for k in range(1, segs + 1):                                     # ledges
        y = int(top - k * span)
        sp.fill(rect_m(W, H, x0 - 1 + k, y, x0 + fw + 1 - k, y + 2), ic[5])
        sp.fill(rect_m(W, H, x0 + k, y + 2, x0 + fw - k, y + 5), ic[1])
        sp.fill(rect_m(W, H, x0 + fw - k, y, x0 + fw + 9 - k, y + 3), ic[0])
        for sx in range(x0 + 3 + k, x0 + fw - 3 - k, 2):
            sp.px(sx, y - 1, SNOW)                                   # snow on the ledge
    for k in range(segs):                                            # glowing slits
        y = int(top - (k + 0.55) * span) - 6
        sx = x0 + fw // 2 - 1
        sp.fill(rect_m(W, H, sx - 1, y - 1, sx + 4, y + 11), ic[0])
        sp.fill(rect_m(W, H, sx, y, sx + 3, y + 10), gl[4]); sp.fill(rect_m(W, H, sx, y, sx + 1, y + 10), gl[5])
        soft_glow(sp, sx + 1, y + 5, 7, 9, (130, 230, 255), 36, tiers=2)
    apex = (x0 + fw // 2 + 4, yt - int(H * 0.22))
    sp.paint(poly_m(W, H, [(x0 + 1, yt), (x0 + fw - 1, yt), apex]), np.where(cx < 0.5, 5, 4), ic)
    sp.paint(poly_m(W, H, [(x0 + fw - 3, yt), (x0 + fw + 6, yt - 5), apex]), np.full((H, W), 1), ic)
    sp.fill(line_m(W, H, [(x0 + 1, yt), apex], 1), SNOW)
    sp.fill(line_m(W, H, [apex, (apex[0], apex[1] - 14)], 1), ic[5])
    sp.fill(ell_m(W, H, apex[0], apex[1] - 15, 2.6, 2.6), gl[5]); soft_glow(sp, apex[0], apex[1] - 15, 10, 10, (150, 240, 255), 40, tiers=2)
    for sx_, h_ in ((x0 - 8, 12), (x0 + fw + 12, 9)):                # ice crystals at the foot
        t_ = poly_m(W, H, [(sx_ - 3, yb + 3), (sx_, yb + 3 - h_), (sx_ + 3, yb + 3)])
        sp.fill(t_, gl[3]); sp.fill(t_ & (xx >= sx_), gl[1]); sp.px(sx_, yb + 3 - h_ + 1, SNOW)
    volume_pass(sp, sx=0.16, sy=0.22)
    sp.outline(0.32)
    return sp


# ------------------------------------------------------------------ Undercity
def gantry():
    """Freight gantry: braced steel uprights, hoist beam, chain and hook, orange hazard trim (64x124)."""
    W, H = 64, 124
    sp = Sprite(W, H)
    m, mo = P["metal"], P["orange"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(6, 116), (44, 116), (58, 108), (20, 108)], steps=8, dx=2.0, dy=1.0, alpha=124)
    for x in (10, 42):
        up = rect_m(W, H, x, 14, x + 8, 116)
        sp.paint(up, np.where(xx < x + 3, 5, np.where(xx < x + 6, 3, 1)), m)
        sp.fill(rect_m(W, H, x + 8, 16, x + 11, 118), m[0])
        sp.fill(rect_m(W, H, x - 3, 112, x + 11, 118), P["stone"][3]); sp.fill(rect_m(W, H, x - 3, 112, x + 11, 113), P["stone"][5])
    for y in range(24, 108, 16):                                     # cross braces
        sp.fill(line_m(W, H, [(18, y), (42, y + 16)], 2), m[2]); sp.fill(line_m(W, H, [(42, y), (18, y + 16)], 2), m[1])
        sp.fill(rect_m(W, H, 18, y, 42, y + 2), m[3])
    beam_ = rect_m(W, H, 2, 8, 62, 18)
    sp.paint(beam_, np.where(yy < 11, 5, np.where(yy < 15, 3, 1)), m)
    for x in range(4, 60, 8):
        sp.fill(poly_m(W, H, [(x, 8), (x + 4, 8), (x + 8, 18), (x + 4, 18)]), mo[3])        # hazard stripes
    sp.fill(rect_m(W, H, 26, 18, 38, 28), m[2]); sp.bevel(rect_m(W, H, 26, 18, 38, 28), m[5], m[0])
    sp.fill(line_m(W, H, [(32, 28), (32, 62)], 1), m[4])
    for y in range(32, 62, 4):
        sp.px(33, y, m[1])
    sp.fill(line_m(W, H, [(32, 62), (32, 70), (36, 74), (32, 78)], 2), m[3])               # hook
    sp.fill(ell_m(W, H, 52, 5, 2.4, 2.4), (255, 120, 70)); soft_glow(sp, 52, 5, 8, 8, (255, 130, 70), 36, tiers=2)
    shadow_band(sp, 10, 52, 18, 30, top=0.5)
    volume_pass(sp, sx=0.18, sy=0.22)
    sp.outline(0.30)
    return sp


def vent(f=0):
    """Steam vent: grated steel box with a rising steam plume (40x72)."""
    W, H = 40, 72
    sp = Sprite(W, H)
    m = P["metal"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(4, 66), (28, 66), (36, 60), (12, 60)], steps=6, dx=1.8, dy=1.0, alpha=120)
    _block(sp, 4, 48, 28, 64, m, d=(8, -4), tone=3)
    for x in range(7, 27, 3):
        sp.fill(rect_m(W, H, x, 52, x + 1, 62), m[0])
    sp.fill(rect_m(W, H, 4, 48, 28, 50), m[5])
    for k in range(4):
        life = (f * 0.25 + k * 0.25) % 1.0
        cy, r = 44 - life * 38, 3.5 + life * 6
        cx = 18 + np.sin(k * 2.0 + f) * (2 + life * 5)
        mk = ell_m(W, H, cx, cy, r, r * 0.85)
        sp.a[mk & (sp.a[..., 3] == 0)] = (230, 236, 246, int(210 * (1 - life)))
    volume_pass(sp, sx=0.14, sy=0.2)
    sp.outline(0.30)
    return sp


def gear(size=56):
    """Big shaded gear (a rolling mill wheel)."""
    sp = Sprite(size, size)
    c, r = size / 2, size / 2 - 3
    g = ell_m(size, size, c, c, r * 0.8, r * 0.8)
    for k in range(10):
        a = k * 0.628
        g |= ell_m(size, size, c + np.cos(a) * r * 0.9, c + np.sin(a) * r * 0.9, r * 0.2, r * 0.2)
    sp.paint(g, shade_idx(g, 0, 5, dome=0.7, profile=0.8, dither=0), P["metal"])
    sp.fill(ell_m(size, size, c, c, r * 0.5, r * 0.5), P["metal_dark"][2])
    sp.paint(ell_m(size, size, c, c, r * 0.36, r * 0.36), shade_idx(ell_m(size, size, c, c, r * 0.36, r * 0.36), 0, 5, dome=1, dither=0), P["orange"])
    sp.outline(0.30)
    return sp


def foundry():
    """Industrial hall: riveted steel front, receding side with louvers, glowing furnace door, tall stack (156x132)."""
    from .buildings import grass_fringe  # noqa
    W, H = 156, 132
    sp = Sprite(W, H)
    m, mo, ro = P["metal"], P["orange"], P["metal_dark"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(8, 124), (112, 125), (138, 114), (34, 112)], steps=9, dx=2.0, dy=1.0, alpha=128)
    # right side wall
    u, t, side = quad_uv(sp, (112, 52), (138, 40), (112, 124))
    sp.paint(side, np.where(t < 0.08, 2, 1), m)
    sp.fill(side & ((t * 72 % 6) < 1.2) & (u > 0.2) & (u < 0.8), m[0])                # louvres
    sp.fill(side & (u > 0.94), m[0])
    # chimney (behind, tall)
    st = rect_m(W, H, 84, 2, 100, 56)
    sp.paint(st, np.where(xx < 88, 4, np.where(xx < 96, 3, 1)), ro)
    sp.fill(rect_m(W, H, 82, 2, 102, 8), m[3]); sp.fill(rect_m(W, H, 82, 2, 102, 4), m[5])
    sp.fill(rect_m(W, H, 84, 8, 100, 12), (255, 130, 70)); soft_glow(sp, 92, 4, 14, 12, (255, 140, 70), 34, tiers=2)
    # roof: low slope with corrugation + right hip
    roof = poly_m(W, H, [(14, 50), (110, 50), (118, 62), (6, 62)])
    sp.paint(roof, np.where(((xx - 6) // 5) % 2 == 0, 3, 2), ro)
    sp.fill(roof & (yy < 52), ro[5]); sp.fill(rect_m(W, H, 6, 62, 118, 64), ro[0])
    sp.paint(poly_m(W, H, [(110, 50), (118, 62), (140, 52), (134, 42)]), np.full((H, W), 1), ro)
    # front wall: riveted steel panels
    wall = rect_m(W, H, 8, 62, 112, 124)
    sp.paint(wall, np.where(((xx - 8) // 26) % 2 == 0, 3, 2), m)
    for px_ in range(8, 112, 26):
        sp.fill(rect_m(W, H, px_, 62, px_ + 1, 124), m[0]); sp.fill(rect_m(W, H, px_ + 1, 62, px_ + 2, 124), m[5])
        for y in range(70, 120, 12):
            sp.px(px_ + 4, y, m[5]); sp.px(px_ + 22, y, m[5])
    sp.fill(rect_m(W, H, 8, 112, 112, 124), m[1]); sp.fill(rect_m(W, H, 8, 112, 112, 113), m[4])
    # furnace door
    sp.fill(rect_m(W, H, 46, 84, 74, 124), ro[1]); sp.bevel(rect_m(W, H, 46, 84, 74, 124), ro[5], ro[0])
    door = (ell_m(W, H, 60, 100, 11, 14) | rect_m(W, H, 49, 100, 71, 124)) & (yy < 124)
    sp.fill(door, (60, 20, 30)); sp.fill(door & (yy > 104), mo[2]); sp.fill(door & (yy > 112), mo[4])
    soft_glow(sp, 60, 118, 30, 14, (255, 150, 70), 40, tiers=3)
    # vertical copper pipes on the facade with flanges
    for x in (22, 98):
        pp = rect_m(W, H, x, 56, x + 8, 124)
        sp.paint(pp, np.where(xx < x + 3, 5, np.where(xx < x + 6, 3, 1)), mo)
        for y in (70, 96):
            sp.fill(rect_m(W, H, x - 2, y, x + 10, y + 3), mo[5]); sp.fill(rect_m(W, H, x - 2, y + 2, x + 10, y + 3), mo[1])
    for x, y in ((30, 80), (82, 80), (30, 100), (88, 98)):                              # warning lamps
        sp.fill(ell_m(W, H, x, y, 2, 2), (255, 110, 70))
    shadow_band(sp, 8, 112, 62, 78, top=0.55)
    volume_pass(sp, sx=0.16, sy=0.22)
    sp.outline(0.30)
    return sp


# ------------------------------------------------------------------ the Undercity production chain
def coolant_tank():
    """Tall coolant tank: banded steel drum, glass level gauge full of glowing blue coolant, ladder, valve (64x112)."""
    W, H = 64, 112
    sp = Sprite(W, H)
    m, cb = P["metal"], P["crystal_blue"]
    yy, xx = np.mgrid[0:H, 0:W]
    cx, rx = 26, 20
    ground_shadow_poly(sp, [(6, 100), (44, 104), (62, 94), (26, 90)], steps=8, dx=2.0, dy=1.0, alpha=124)
    body = rect_m(W, H, cx - rx, 28, cx + rx, 98) | ell_m(W, H, cx, 98, rx, 6)
    f = (xx - (cx - rx)) / (2 * rx)
    idx = np.where(f < 0.16, 5, np.where(f < 0.40, 4, np.where(f < 0.64, 3, np.where(f < 0.86, 2, 1))))
    sp.paint(body, idx, m)
    for y in (42, 66, 88):                                              # rolled bands
        band = body & (yy >= y) & (yy < y + 3)
        sp.paint(band, np.clip(idx - 2, 0, 5), m)
        sp.paint(body & (yy == y - 1), np.clip(idx + 1, 0, 5), m)
    for y in range(34, 96, 7):                                          # rivets
        sp.px(cx - rx + 3, y, m[5]); sp.px(cx + rx - 4, y, m[0])
    cap = ell_m(W, H, cx, 28, rx, 6)
    sp.paint(cap, np.where(yy < 28, 5, 4), m)
    sp.fill(ell_m(W, H, cx, 28, rx - 5, 3), m[3]); sp.fill(ell_m(W, H, cx - 1, 27, rx - 9, 2), m[5])
    g0, g1 = 36, 90                                                     # level gauge
    sp.fill(rect_m(W, H, cx - 6, g0 - 2, cx + 6, g1 + 2), m[0])
    sp.fill(rect_m(W, H, cx - 4, g0, cx + 4, g1), cb[0])
    lvl = 58
    sp.fill(rect_m(W, H, cx - 4, lvl, cx + 4, g1), cb[3])
    sp.fill(rect_m(W, H, cx - 4, lvl, cx + 4, lvl + 1), cb[5])
    sp.fill(rect_m(W, H, cx - 4, lvl + 1, cx - 2, g1), cb[4])
    for y in range(g0 + 4, g1, 8):
        sp.fill(rect_m(W, H, cx + 5, y, cx + 8, y + 1), m[5])
    soft_glow(sp, cx, 74, 12, 22, (90, 170, 255), 34, tiers=3)
    lx = cx + rx - 3                                                    # ladder
    sp.fill(rect_m(W, H, lx, 32, lx + 1, 96), m[0]); sp.fill(rect_m(W, H, lx + 5, 32, lx + 6, 96), m[0])
    for y in range(34, 96, 5):
        sp.fill(rect_m(W, H, lx, y, lx + 6, y + 1), m[4])
    pp = line_m(W, H, [(cx + 6, 24), (cx + 6, 12), (58, 12), (58, 40)], 5)   # top pipe + valve
    sp.paint(pp, shade_idx(pp, 0, 4, dome=1.0, dither=0), cb)
    for fx, fy in ((cx + 6, 17), (46, 12), (58, 30)):
        sp.fill(rect_m(W, H, fx - 4, fy - 1, fx + 5, fy + 2), m[5]); sp.fill(rect_m(W, H, fx - 4, fy + 1, fx + 5, fy + 2), m[1])
    sp.fill(ell_m(W, H, 46, 8, 5, 3), P["red"][3]); sp.fill(rect_m(W, H, 45, 8, 47, 12), P["red"][1])
    volume_pass(sp, sx=0.14, sy=0.2)
    sp.outline(0.30)
    return sp


def pump_house():
    """Pump house: steel box with a glowing impeller window and pressure gauge, coolant pipe in at the foot (96x84)."""
    W, H = 96, 84
    sp = Sprite(W, H)
    m, mo, cb = P["metal"], P["orange"], P["crystal_blue"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(6, 78), (66, 80), (88, 70), (28, 66)], steps=8, dx=2.0, dy=1.0, alpha=126)
    _block(sp, 8, 30, 66, 78, m, d=(16, -9), tone=3)
    sp.fill(rect_m(W, H, 6, 26, 68, 32), P["metal_dark"][2]); sp.fill(rect_m(W, H, 6, 26, 68, 28), P["metal_dark"][4])
    sp.paint(poly_m(W, H, [(68, 26), (84, 17), (84, 23), (68, 32)]), np.full((H, W), 1), P["metal_dark"])
    sp.fill(rect_m(W, H, 14, 18, 28, 26), m[3]); sp.fill(rect_m(W, H, 14, 18, 28, 20), m[4])
    for x in range(16, 27, 3):
        sp.fill(rect_m(W, H, x, 21, x + 1, 25), m[0])
    sp.fill(ell_m(W, H, 40, 54, 17, 17), m[0]); sp.fill(ell_m(W, H, 40, 54, 15, 15), cb[0])
    for a in np.arange(0, 6.28, 0.785):                                 # impeller blades
        sp.fill(line_m(W, H, [(40, 54), (40 + np.cos(a) * 13, 54 + np.sin(a) * 13)], 2), cb[3 if np.cos(a) < 0.3 else 2])
    sp.fill(ell_m(W, H, 40, 54, 4, 4), m[4]); sp.fill(ell_m(W, H, 39, 53, 2, 2), m[5])
    soft_glow(sp, 40, 54, 20, 20, (90, 170, 255), 36, tiers=3)
    sp.fill(ell_m(W, H, 16, 40, 5, 5), m[5]); sp.fill(ell_m(W, H, 16, 40, 3.5, 3.5), (30, 36, 56))
    sp.fill(line_m(W, H, [(16, 40), (18, 37)], 1), P["red"][4])
    sp.fill(rect_m(W, H, 54, 52, 62, 77), m[1]); sp.bevel(rect_m(W, H, 54, 52, 62, 77), m[4], m[0])
    sp.fill(ell_m(W, H, 60, 36, 2, 2), (110, 230, 255)); soft_glow(sp, 60, 36, 7, 7, (110, 230, 255), 36, tiers=2)
    pp = line_m(W, H, [(0, 72), (10, 72)], 6)                           # coolant arriving from the left
    sp.paint(pp, shade_idx(pp, 0, 4, dome=1.0, dither=0), cb)
    sp.fill(rect_m(W, H, 8, 68, 11, 77), m[5]); sp.fill(rect_m(W, H, 10, 68, 11, 77), m[1])
    shadow_band(sp, 8, 66, 30, 44, top=0.5)
    volume_pass(sp, sx=0.16, sy=0.22)
    sp.outline(0.30)
    return sp


def reactor():
    """Power reactor: hazard-striped plinth, steel drum with cyan energy slits, copper coil, crackling electrode (80x112)."""
    W, H = 80, 112
    sp = Sprite(W, H)
    m, mo, tl = P["metal"], P["orange"], P["teal"]
    yy, xx = np.mgrid[0:H, 0:W]
    cx, rx = 34, 24
    ground_shadow_poly(sp, [(4, 102), (52, 106), (76, 96), (30, 92)], steps=9, dx=2.0, dy=1.0, alpha=128)
    _block(sp, 6, 90, 62, 104, P["stone"], d=(12, -6), tone=3)          # plinth
    for x in range(8, 60, 10):
        sp.fill(poly_m(W, H, [(x, 94), (x + 5, 94), (x + 2, 103), (x - 3, 103)]) & rect_m(W, H, 6, 94, 62, 103), mo[3])
    body = rect_m(W, H, cx - rx, 44, cx + rx, 90)
    f = (xx - (cx - rx)) / (2 * rx)
    sp.paint(body, np.where(f < 0.16, 5, np.where(f < 0.40, 4, np.where(f < 0.66, 3, np.where(f < 0.88, 2, 1)))), m)
    for y in (52, 82):
        sp.paint(body & (yy >= y) & (yy < y + 3), np.full((H, W), 1), P["metal_dark"])
    for k, off in enumerate((-13, -5, 3, 11)):                          # energy slits
        x = cx + off
        sp.fill(rect_m(W, H, x, 58, x + 3, 78), tl[0]); sp.fill(rect_m(W, H, x + 1, 59, x + 2, 77), tl[4] if k != 2 else (230, 255, 252))
    soft_glow(sp, cx, 68, 26, 18, (90, 235, 245), 34, tiers=3)
    cap = ell_m(W, H, cx, 44, rx, 7)
    sp.paint(cap, np.where(yy < 44, 5, 4), m); sp.fill(ell_m(W, H, cx, 44, rx - 6, 4), P["metal_dark"][2])
    for (y, r) in ((38, 13), (31, 11), (24, 9), (18, 7)):               # copper coil
        e = ell_m(W, H, cx, y, r, 3.4)
        sp.paint(e, np.where(yy < y, 5, 3), mo)
        sp.fill(ell_m(W, H, cx, y + 0.5, r - 3, 1.4), mo[1])
    sp.fill(rect_m(W, H, cx - 1, 8, cx + 2, 18), m[3])
    sp.fill(ell_m(W, H, cx, 7, 5, 5), tl[4]); sp.fill(ell_m(W, H, cx - 1, 6, 2.4, 2.4), (230, 255, 252))
    soft_glow(sp, cx, 7, 18, 18, (120, 245, 255), 44, tiers=3)
    for a in (-0.9, 0.6, 2.2):                                          # arcs
        sp.fill(line_m(W, H, [(cx, 7), (cx + np.cos(a) * 9, 7 + np.sin(a) * 6), (cx + np.cos(a) * 14, 7 + np.sin(a) * 9)], 1), (210, 255, 255))
    volume_pass(sp, sx=0.14, sy=0.2)
    sp.outline(0.30)
    return sp


# ------------------------------------------------------------------ the Sanctum
def sanctum_gate():
    """Dominant sealed gate: massive columns, glyph lintel, sealed double door with a sigil, steps (176x156)."""
    W, H = 176, 156
    sp = Sprite(W, H)
    r, tl = P["cliff_sanct"], P["crystal_teal"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(10, 148), (140, 148), (164, 136), (34, 134)], steps=9, dx=2.1, dy=1.0, alpha=126)
    # wings (low walls) either side
    for x0, x1 in ((4, 34), (110, 140)):
        _block(sp, x0, 104, x1, 142, r, d=(10, -5), tone=3)
    # side face of the main mass
    u, t, side = quad_uv(sp, (116, 44), (138, 33), (116, 142))
    sp.paint(side, np.where(u > 0.85, 0, 1), r)
    sp.fill(side & ((t * 102) % 17 < 1.0), r[0])
    # main facade
    face = rect_m(W, H, 34, 40, 110, 142)
    sp.paint(face, np.where((xx - 34) < 14, 4, 3), r)
    for y in range(50, 140, 17):
        sp.fill(face & (yy == y), r[1]); sp.fill(face & (yy == y + 1), r[5])
    # columns with capitals and bases
    for x in (30, 100):
        col = rect_m(W, H, x, 52, x + 16, 138)
        sp.paint(col, np.where(xx < x + 4, 5, np.where(xx < x + 10, 3, 1)), r)
        for y in range(60, 134, 12):
            sp.fill(col & (yy == y), r[1])
        sp.fill(rect_m(W, H, x - 3, 44, x + 19, 53), r[4]); sp.fill(rect_m(W, H, x - 3, 44, x + 19, 46), r[5]); sp.fill(rect_m(W, H, x + 12, 46, x + 19, 53), r[0])
        sp.fill(rect_m(W, H, x - 3, 134, x + 19, 142), r[3]); sp.fill(rect_m(W, H, x - 3, 134, x + 19, 135), r[5])
    # lintel with glyphs
    lint = poly_m(W, H, [(26, 44), (118, 44), (118, 28), (72, 14), (26, 28)])
    sp.paint(lint, np.where(xx < 60, 5, 4), r)
    sp.fill(rect_m(W, H, 26, 44, 118, 47), r[1])
    for i in range(9):
        gx = 38 + i * 9
        sp.fill(rect_m(W, H, gx, 33, gx + 4, 37), tl[3]); sp.px(gx + 2, 35, tl[5])
    sp.fill(line_m(W, H, [(26, 28), (72, 14), (118, 28)], 2), r[5])
    sp.paint(poly_m(W, H, [(118, 44), (118, 28), (138, 17), (138, 33)]), np.full((H, W), 1), r)
    # the sealed door
    door = (ell_m(W, H, 72, 88, 26, 36) | rect_m(W, H, 46, 88, 98, 142)) & (yy < 142)
    sp.fill(door, P["ink"][1])
    sp.paint(door & (yy > 60), np.where(xx < 72, 2, 1), r)
    sp.fill(door & (np.abs(xx - 72) < 1.2), tl[2]); sp.fill(door & (np.abs(xx - 72) < 0.6), tl[5])       # glowing seam
    for k, rad in enumerate((20, 13, 6)):
        ring = ell_m(W, H, 72, 100, rad, rad) & ~ell_m(W, H, 72, 100, rad - 2, rad - 2)
        sp.fill(ring & door, tl[3] if k != 1 else tl[2])
    for a in np.linspace(0, 6.28, 9)[:-1]:
        sp.fill(ell_m(W, H, 72 + np.cos(a) * 24, 100 + np.sin(a) * 24, 1.6, 1.6) & door, tl[4])
    soft_glow(sp, 72, 100, 30, 34, (90, 235, 245), 26, tiers=3)
    blend(sp, door & (yy < 70), SHADOW_RGB, 0.45)
    for i in range(5):                                                                  # steps
        sp.fill(rect_m(W, H, 40 - i * 4, 142 + i * 3, 104 + i * 4, 145 + i * 3), r[3])
        sp.fill(rect_m(W, H, 40 - i * 4, 142 + i * 3, 104 + i * 4, 143 + i * 3), r[5])
        sp.fill(rect_m(W, H, 40 - i * 4, 144 + i * 3, 104 + i * 4, 145 + i * 3), r[1])
    for x in (20, 124):                                                                 # beacon braziers
        sp.fill(rect_m(W, H, x, 96, x + 6, 112), r[2]); sp.fill(ell_m(W, H, x + 3, 94, 5, 4), tl[3]); soft_glow(sp, x + 3, 92, 11, 11, (90, 235, 245), 34, tiers=2)
    shadow_band(sp, 40, 110, 44, 64, top=0.5)
    volume_pass(sp, sx=0.16, sy=0.2)
    sp.outline(0.30)
    return sp


def pillar(variant=0):
    """Fluted pillar; variant 0 intact with a glowing cap, 1 broken stump."""
    W, H = 36, 84 if variant == 0 else 56
    sp = Sprite(W, H)
    r, tl = P["cliff_sanct"], P["crystal_teal"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(6, H - 6), (24, H - 6), (32, H - 12), (14, H - 12)], steps=6, dx=1.8, dy=1.0, alpha=120)
    top = 16 if variant == 0 else 18
    _block(sp, 6, H - 12, 26, H - 4, r, d=(6, -3), tone=3)
    shaft = poly_m(W, H, [(9, H - 12), (23, H - 12), (22, top), (10, top + (4 if variant else 0))]) if variant else rect_m(W, H, 9, top, 23, H - 12)
    sp.paint(shaft, np.where(xx < 12, 5, np.where(xx < 18, 3, 1)), r)
    for y in range(top + 6, H - 12, 9):
        sp.fill(shaft & (yy == y), r[1])
    if variant == 0:
        sp.fill(rect_m(W, H, 6, 10, 26, 18), r[4]); sp.fill(rect_m(W, H, 6, 10, 26, 12), r[5]); sp.fill(rect_m(W, H, 20, 12, 26, 18), r[0])
        sp.fill(ell_m(W, H, 16, 6, 4, 4), tl[4]); soft_glow(sp, 16, 6, 10, 10, (90, 235, 245), 34, tiers=2)
    else:
        sp.fill(poly_m(W, H, [(10, top + 4), (14, top), (18, top + 5), (22, top + 1), (23, top + 8)]), r[4])
    volume_pass(sp, sx=0.14, sy=0.2)
    sp.outline(0.30)
    return sp


# ------------------------------------------------------------------ Salvage Locks
def lock_gate():
    """Sluice gate spanning the river: two stone piers, a barred steel gate, a winch house (120x88)."""
    W, H = 120, 88
    sp = Sprite(W, H)
    r, m = P["stone_warm"], P["metal"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(4, 80), (112, 80), (118, 72), (12, 72)], steps=6, dx=1.8, dy=1.0, alpha=110)
    for x0 in (2, 90):
        _block(sp, x0, 30, x0 + 26, 82, r, d=(8, -4), tone=3)
        sp.fill(rect_m(W, H, x0, 30, x0 + 26, 34), r[5])
    gate = rect_m(W, H, 28, 38, 90, 80)
    sp.fill(gate, m[1])
    for x in range(30, 90, 6):
        sp.fill(rect_m(W, H, x, 38, x + 3, 80), m[3]); sp.fill(rect_m(W, H, x, 38, x + 1, 80), m[5])
    for y in (46, 62, 76):
        sp.fill(rect_m(W, H, 28, y, 90, y + 3), m[2])
    blend(sp, gate & (yy > 62), (40, 80, 120), 0.35)
    sp.fill(rect_m(W, H, 24, 22, 96, 32), m[3]); sp.bevel(rect_m(W, H, 24, 22, 96, 32), m[5], m[0])      # gantry beam
    sp.fill(ell_m(W, H, 60, 16, 9, 9), m[2]); sp.fill(ell_m(W, H, 60, 16, 5, 5), P["orange"][3])
    for a in np.linspace(0, 6.28, 7)[:-1]:
        sp.fill(line_m(W, H, [(60, 16), (60 + np.cos(a) * 9, 16 + np.sin(a) * 9)], 1), m[0])
    sp.fill(rect_m(W, H, 14, 18, 26, 30), P["orange"][2]); sp.fill(rect_m(W, H, 94, 18, 106, 30), P["orange"][2])
    sp.fill(ell_m(W, H, 20, 24, 2, 2), (255, 220, 160)); sp.fill(ell_m(W, H, 100, 24, 2, 2), (255, 220, 160))
    volume_pass(sp, sx=0.16, sy=0.2)
    sp.outline(0.30)
    return sp
