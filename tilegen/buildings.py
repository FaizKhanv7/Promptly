"""Detailed buildings and monuments, built from shared construction helpers.

Roofs are real shingle rows (staggered, lit top edge, dark gap line, tone variety,
light falling off to the right), walls have timber framing, stone courses,
framed windows with sills and flower boxes, panelled doors with steps, gutters.
Light is top-left. Sprites are bottom-anchored; see FOOT in world.py.
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, bayer, ell_m, line_m, poly_m, rect_m, shade_idx, shift
from .fx import soft_glow
from .palette import P, SHADOW
from .terrain import voronoi


# ------------------------------------------------------------------ 3D shading toolkit
SHADOW_RGB = np.array((26, 20, 58), np.float32)        # cool, never pure black
WARM_RGB = np.array((255, 236, 200), np.float32)


def blend(sp, mask, color, amt):
    """Mix solid pixels under `mask` toward `color` by `amt` (a flat tone step, no gradients)."""
    m = mask & (sp.a[..., 3] == 255)
    rgb = sp.a[..., :3].astype(np.float32)
    rgb[m] = rgb[m] * (1 - amt) + np.array(color, np.float32) * amt
    sp.a[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)


def shadow_band(sp, x0, x1, y0, y1, top=0.6, bands=4):
    """Cast shadow that is darkest at y0 and dithers away by y1 (eave on wall, lintel on door...)."""
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    box = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
    t = np.clip(1 - (yy - y0) / max(y1 - y0, 1), 0, 1) * top
    q = np.floor(t * bands + 0.5 + bayer((sp.h, sp.w)) * 0.45) / bands
    m = box & (q > 0)
    solid = sp.a[..., 3] == 255
    rgb = sp.a[..., :3].astype(np.float32)
    qq = np.clip(q, 0, 1)[..., None]
    out = rgb * (1 - qq) + SHADOW_RGB * qq
    sel = m & solid
    rgb[sel] = out[sel]
    sp.a[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)


def volume_pass(sp, sx=0.30, sy=0.26, light=0.10, bands=5, rim=True):
    """Make a flat sprite read as a solid: light on the left/top, cool shadow sinking in on the
    right and the base, with ordered-dither banding, plus a warm rim on top-left edges."""
    solid = sp.a[..., 3] == 255
    ys, xs = np.nonzero(solid)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    gx = np.clip((xx - x0) / max(x1 - x0, 1), 0, 1)
    gy = np.clip((yy - y0) / max(y1 - y0, 1), 0, 1)
    s = (sx * np.clip((gx - 0.28) / 0.72, 0, 1) ** 1.25 + sy * np.clip((gy - 0.5) / 0.5, 0, 1) ** 1.5
         - light * np.clip((0.30 - gx) / 0.30, 0, 1) - 0.5 * light * np.clip((0.22 - gy) / 0.22, 0, 1))
    q = np.floor(s * bands + 0.5 + bayer((sp.h, sp.w)) * 0.28) / bands
    rgb = sp.a[..., :3].astype(np.float32)
    emit = rgb.max(axis=2) >= 236                                   # flames, lamps, glints stay bright
    qp, ql = np.clip(q, 0, 1)[..., None], np.clip(-q, 0, 1)[..., None]
    out = rgb * (1 - qp) + SHADOW_RGB * qp
    out = out * (1 - ql) + WARM_RGB * ql
    m = solid & ~emit
    rgb[m] = out[m]
    if rim:
        edge = solid & ~shift(solid, 1, 1)
        rgb[edge & ~emit] = rgb[edge & ~emit] * 0.78 + WARM_RGB * 0.22
    sp.a[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)


def roof_hips(sp, mask, top_l, top_r, bot_l, bot_r, w=9):
    """Hip-roof volume: a lit strip down the left slope, a shaded strip down the right, with
    crisp hip lines, so the roof reads as slopes instead of one flat sheet."""
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    t = np.clip((yy - top_l[1]) / max(bot_l[1] - top_l[1], 1), 0, 1)
    xl = top_l[0] + (bot_l[0] - top_l[0]) * t
    xr = top_r[0] + (bot_r[0] - top_r[0]) * t
    wid = w * (0.55 + 0.45 * t)
    left = mask & (xx < xl + wid)
    right = mask & (xx > xr - wid)
    blend(sp, left, WARM_RGB, 0.22)
    blend(sp, right, SHADOW_RGB, 0.40)
    sp.fill(mask & (np.abs(xx - (xl + wid)) < 0.6) & left, sp.a[0, 0, :3] if False else (250, 190, 140))
    sp.fill(mask & (np.abs(xx - (xr - wid)) < 0.6) & right, (60, 26, 40))


# ------------------------------------------------------------------ construction helpers
def shingles(sp, mask, ramp, y0, rowh=4, sw=7, base=3, seed=0, lit=None):
    """Staggered shingle rows over `mask`. lit=(x0,x1): light on the left, shade on the right."""
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    row = (yy - y0) // rowh
    py = (yy - y0) % rowh
    off = (row % 2) * (sw // 2)
    col = (xx + off) // sw
    px = (xx + off) % sw
    var = (row * 7 + col * 13 + seed * 5) % 5
    tone = base + np.where(var == 0, -1, np.where(var == 4, 1, 0))
    if lit:
        g = (xx - lit[0]) / max(lit[1] - lit[0], 1)
        tone = tone + np.where(g < 0.28, 1, np.where(g > 0.72, -1, 0))
    tone = np.where(py == rowh - 1, tone - 2, tone)
    tone = np.where(py == 0, tone + 1, tone)
    tone = np.where((px == 0) & (py < rowh - 1), tone - 1, tone)
    sp.paint(mask, np.clip(tone, 0, ramp.n - 1), ramp)


def stone_course(sp, x0, y0, x1, y1, ramp=None, seed=1):
    ramp = ramp or P["stone_warm"]
    m = rect_m(sp.w, sp.h, x0, y0, x1, y1)
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    bh, bw = 5, 11
    row = (yy - y0) // bh
    off = (row % 2) * (bw // 2)
    col = (xx - x0 + off) // bw
    var = (row * 5 + col * 11 + seed) % 4
    tone = 2 + np.where(var == 0, 1, np.where(var == 3, -1, 0))
    py, px = (yy - y0) % bh, (xx - x0 + off) % bw
    tone = np.where((py == bh - 1) | (px == 0), 0, tone)
    tone = np.where((py == 0) & (px > 0), tone + 1, tone)
    sp.paint(m, np.clip(tone, 0, ramp.n - 1), ramp)


def plaster(sp, mask, ramp=None, seed=2):
    ramp = ramp or P["plaster"]
    sp.fill(mask, ramp[3])
    rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(mask)
    for _ in range(len(ys) // 70):
        i = int(rng.integers(0, len(ys)))
        sp.px(xs[i], ys[i], ramp[2] if rng.random() > 0.5 else ramp[4])


def beam(sp, x0, y0, x1, y1, ramp=None):
    ramp = ramp or P["wood_dark"]
    m = rect_m(sp.w, sp.h, x0, y0, x1, y1)
    sp.fill(m, ramp[2])
    sp.bevel(m, ramp[4], ramp[0])
    return m


def window(sp, x, y, w, h, frame=None, shutters=False):
    """Framed window: glass with a diagonal reflection, mullions, sill with shadow."""
    fr = frame or P["wood_dark"]
    g = P["glass"]
    sp.fill(rect_m(sp.w, sp.h, x - 2, y - 2, x + w + 2, y + h + 2), fr[1])
    sp.bevel(rect_m(sp.w, sp.h, x - 2, y - 2, x + w + 2, y + h + 2), fr[4], fr[0])
    pane = rect_m(sp.w, sp.h, x, y, x + w, y + h)
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    d = (xx - x) + (yy - y)
    idx = np.where(d < (w + h) * 0.30, 4, np.where(d < (w + h) * 0.6, 3, 2))
    idx = np.where((d >= 5) & (d < 8) & (d < (w + h) * 0.7), 5, idx)       # reflection streak
    idx = np.where((d >= 10) & (d < 11), 5, idx)
    sp.paint(pane, idx, g)
    blend(sp, rect_m(sp.w, sp.h, x, y, x + w, y + 3), SHADOW_RGB, 0.55)           # reveal: frame shades the glass
    blend(sp, rect_m(sp.w, sp.h, x, y, x + 2, y + h), SHADOW_RGB, 0.40)
    sp.fill(rect_m(sp.w, sp.h, x + w // 2, y, x + w // 2 + 1, y + h), fr[2])
    sp.fill(rect_m(sp.w, sp.h, x, y + h // 2, x + w, y + h // 2 + 1), fr[2])
    sp.fill(rect_m(sp.w, sp.h, x + w - 1, y + 1, x + w, y + h), g[5])               # lit lower-right reveal edge
    sill = rect_m(sp.w, sp.h, x - 3, y + h + 2, x + w + 3, y + h + 4)
    sp.fill(sill, P["stone_warm"][4])
    sp.fill(rect_m(sp.w, sp.h, x - 3, y + h + 3, x + w + 3, y + h + 4), P["stone_warm"][2])
    sp.fill(rect_m(sp.w, sp.h, x - 2, y + h + 4, x + w + 3, y + h + 5), P["plaster"][1])      # sill shadow
    if shutters:
        for sx in (-6, w + 2):
            sh = rect_m(sp.w, sp.h, x + sx, y - 2, x + sx + 4, y + h + 2)
            sp.fill(sh, P["teal"][3])
            sp.bevel(sh, P["teal"][4], P["teal"][1])
            for yy_ in range(y + 1, y + h + 1, 3):
                sp.fill(rect_m(sp.w, sp.h, x + sx + 1, yy_, x + sx + 3, yy_ + 1), P["teal"][2])


def flower_box(sp, x, y, w, seed=0):
    rng = np.random.default_rng(seed)
    sp.fill(rect_m(sp.w, sp.h, x, y, x + w, y + 4), P["wood"][2])
    sp.fill(rect_m(sp.w, sp.h, x, y, x + w, y + 1), P["wood"][4])
    sp.fill(rect_m(sp.w, sp.h, x, y + 3, x + w, y + 4), P["wood_dark"][1])
    for i in range(int(w / 2)):
        px = x + 1 + i * 2
        sp.px(px, y - 1 - rng.integers(0, 2), P["leaf_sprout"][3])
        sp.px(px + 1, y - 2 - rng.integers(0, 2), P["leaf_sprout"][4])
    for _ in range(max(2, w // 4)):
        fx = x + rng.integers(1, w - 1)
        sp.px(fx, y - 3, (250, 150, 180) if rng.random() > .4 else (255, 232, 140))


def door(sp, x, y, w, h, ramp=None):
    """Double door: arched transom, raised panels, handles, frame."""
    rp = ramp or P["teal"]
    fr = P["wood_dark"]
    sp.fill(rect_m(sp.w, sp.h, x - 2, y - 2, x + w + 2, y + h), fr[1])
    arch = ell_m(sp.w, sp.h, x + w / 2, y + 1, w / 2 + 2, 6)
    sp.fill(arch & (np.mgrid[0:sp.h, 0:sp.w][0] < y + 1), fr[1])
    sp.bevel(rect_m(sp.w, sp.h, x - 2, y - 2, x + w + 2, y + h), fr[4], fr[0])
    leaf_w = w // 2
    for i in range(2):
        lx = x + i * leaf_w
        leaf = rect_m(sp.w, sp.h, lx, y, lx + leaf_w, y + h)
        sp.fill(leaf, rp[3] if i == 0 else rp[2])
        sp.bevel(leaf, rp[4], rp[1])
        for py_, ph in ((y + 3, h // 2 - 5), (y + h // 2 + 1, h // 2 - 5)):                    # raised panels
            pn = rect_m(sp.w, sp.h, lx + 2, py_, lx + leaf_w - 2, py_ + ph)
            sp.fill(pn, rp[2] if i == 0 else rp[1])
            sp.bevel(pn, rp[1], rp[4])
    sp.fill(rect_m(sp.w, sp.h, x + leaf_w - 1, y, x + leaf_w + 1, y + h), fr[1])
    for hx in (x + leaf_w - 3, x + leaf_w + 2):
        sp.px(hx, y + h // 2 + 1, P["gold"][4]); sp.px(hx, y + h // 2 + 2, P["gold"][2])
    blend(sp, rect_m(sp.w, sp.h, x, y, x + w, y + 4), SHADOW_RGB, 0.5)            # lintel shadow on the leaves
    blend(sp, rect_m(sp.w, sp.h, x, y, x + 2, y + h), SHADOW_RGB, 0.4)             # left reveal
    tr = ell_m(sp.w, sp.h, x + w / 2, y - 1, w / 2 - 1, 4.5) & (np.mgrid[0:sp.h, 0:sp.w][0] < y)
    sp.paint(tr, np.where(np.mgrid[0:sp.h, 0:sp.w][1] < x + w / 2, 4, 3), P["glass"])


def steps(sp, x0, x1, y, n=2):
    for i in range(n):
        m = rect_m(sp.w, sp.h, x0 - i * 3, y + i * 3, x1 + i * 3, y + i * 3 + 3)
        sp.fill(m, P["stone_warm"][3])
        sp.fill(rect_m(sp.w, sp.h, x0 - i * 3, y + i * 3, x1 + i * 3, y + i * 3 + 1), P["stone_warm"][5])
        sp.fill(rect_m(sp.w, sp.h, x0 - i * 3, y + i * 3 + 2, x1 + i * 3, y + i * 3 + 3), P["stone_warm"][1])


def wall_lamp(sp, x, y):
    soft_glow(sp, x, y + 2, 9, 9, (255, 170, 80), 40, tiers=2)
    sp.fill(rect_m(sp.w, sp.h, x - 1, y - 3, x + 2, y - 1), P["metal_dark"][2])
    sp.fill(rect_m(sp.w, sp.h, x - 1, y - 1, x + 2, y + 4), (250, 170, 70))
    sp.px(x, y, (255, 240, 180))
    sp.fill(rect_m(sp.w, sp.h, x - 2, y + 4, x + 3, y + 5), P["metal_dark"][2])


def gutter(sp, x0, x1, y):
    sp.fill(rect_m(sp.w, sp.h, x0, y, x1, y + 2), P["metal"][3])
    sp.fill(rect_m(sp.w, sp.h, x0, y, x1, y + 1), P["metal"][5])

# ------------------------------------------------------------------ oblique geometry
def quad_uv(sp, A, B, D):
    """Parallelogram A, B, D, B+D-A. Returns (u, t, mask): u runs A->B, t runs A->D, both 0..1."""
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    ex, ey = (B[0] - A[0], B[1] - A[1]), (D[0] - A[0], D[1] - A[1])
    det = ex[0] * ey[1] - ex[1] * ey[0]
    px, py = xx + 0.5 - A[0], yy + 0.5 - A[1]
    u = (px * ey[1] - py * ey[0]) / det
    t = (ex[0] * py - ex[1] * px) / det
    return u, t, (u >= 0) & (u <= 1) & (t >= 0) & (t <= 1)


def roof_tri(sp, pts, e0, e1, ramp, rowh=4, sw=7, base=2, seed=0):
    """Shingled triangular hip slope; rows run parallel to the eave e0->e1."""
    m = poly_m(sp.w, sp.h, pts)
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    dx, dy = e1[0] - e0[0], e1[1] - e0[1]
    L = np.hypot(dx, dy)
    ux, uy = dx / L, dy / L
    px, py = xx + 0.5 - e0[0], yy + 0.5 - e0[1]
    s = px * ux + py * uy
    dist = np.abs(px * uy - py * ux)
    row = (dist // rowh).astype(int)
    pos = dist % rowh
    off = (row % 2) * (sw // 2)
    col = ((s + off) // sw).astype(int)
    cp = (s + off) % sw
    var = (row * 7 + col * 13 + seed * 5) % 5
    tone = base + np.where(var == 0, -1, np.where(var == 4, 1, 0))
    tone = np.where(pos < 1, tone - 2, tone)
    tone = np.where(pos >= rowh - 1, tone + 1, tone)
    tone = np.where((cp < 1) & (pos >= 1), tone - 1, tone)
    sp.paint(m, np.clip(tone, 0, ramp.n - 1), ramp)
    return m


def stone_quad(sp, A, B, D, ramp, rows=2, cols=9, seed=3, dark=1):
    """Stone courses on a receding plane (foundation seen from the side)."""
    u, t, m = quad_uv(sp, A, B, D)
    row = np.minimum((t * rows).astype(int), rows - 1)
    col = ((u * cols + (row % 2) * 0.5)).astype(int)
    var = (row * 5 + col * 11 + seed) % 4
    tone = 2 - dark + np.where(var == 0, 1, np.where(var == 3, -1, 0))
    gap = ((u * cols + (row % 2) * 0.5) % 1.0 < 0.1) | ((t * rows) % 1.0 > 0.86)
    tone = np.where(gap, 0, tone)
    sp.paint(m, np.clip(tone, 0, ramp.n - 1), ramp)
    return m

# ------------------------------------------------------------------ grounding
def ground_shadow_poly(sp, poly, steps=7, dx=1.8, dy=1.0, alpha=124):
    """Shadow cast down-right from a footprint polygon, hugging the base (drawn FIRST, under the building)."""
    best = np.full((sp.h, sp.w), 99)
    for k in range(steps, -1, -1):
        m = poly_m(sp.w, sp.h, [(x + dx * k, y + dy * k) for x, y in poly])
        best[m] = k
    bay = bayer((sp.h, sp.w)) + 0.5
    cover = best < 99
    keep = cover & ((best < steps - 2) | (bay > (best - (steps - 3)) / 3.0))
    a = np.where(best < 3, alpha, np.where(best < 5, alpha * 0.72, alpha * 0.5)).astype(np.uint8)
    sel = keep & (sp.a[..., 3] == 0)
    sp.a[sel, :3] = SHADOW
    sp.a[sel, 3] = a[sel]


def grass_fringe(sp, x0, x1, y, seed=0, step=5, ramp=None):
    """Blades growing over the foot of a building so it sits IN the ground, not on it."""
    ramp = ramp or P["leaf_oak"]
    rng = np.random.default_rng(seed)
    for x in range(int(x0), int(x1), step):
        for _ in range(int(rng.integers(2, 4))):
            bx = x + int(rng.integers(-2, 3))
            h = int(rng.integers(3, 7))
            lean = int(rng.integers(-1, 2))
            for k in range(h):
                px, py = bx + (lean if k >= h // 2 else 0), y - k + 1
                col = ramp[1] if k == 0 else ramp[3] if k < h - 1 else ramp[5]
                sp.px(px, py, col)
            sp.px(bx + 1, y + 1, ramp[1])


# ------------------------------------------------------------------ the lab (Waystation house), single roof
def lab():
    """Terracotta hip-roof house: front facade, right wall, hip slope, planted into the ground."""
    from .engine import Ramp
    W, H = 140, 136
    sp = Sprite(W, H)
    ro, pl, wd = P["roof_terra"], P["plaster"], P["wood_dark"]
    yy, xx = np.mgrid[0:H, 0:W]
    shaded = Ramp([pl[0], pl[0], pl[1], pl[1], pl[2]])
    st = P["stone_warm"]
    # shadow first: footprint pushed down-right, hugging the base line
    ground_shadow_poly(sp, [(8, 125), (103, 126), (124, 116), (30, 114)], steps=8, dx=1.9, dy=1.0, alpha=128)

    # ---- right wall (shaded plane) + foundation
    u, t, side = quad_uv(sp, (100, 82), (122, 72), (100, 116))
    v = t * 34
    plaster(sp, side, shaded, seed=6)
    sp.fill(side & (u > 0.93), wd[1]); sp.fill(side & (v >= 2) & (v < 6), wd[1]); sp.fill(side & (v >= 30) & (v < 34), wd[1])
    sp.fill(side & (u > 0.24) & (u < 0.74) & (v > 7) & (v < 28), wd[1])
    pane = side & (u > 0.29) & (u < 0.69) & (v > 10) & (v < 25)
    sp.paint(pane, np.where(u + v / 60 < 0.6, 3, 2), P["glass"])
    sp.fill(pane & (np.abs(u - 0.49) < 0.025), wd[1]); sp.fill(pane & (np.abs(v - 17.5) < 0.7), wd[1])
    blend(sp, pane & (v < 14), SHADOW_RGB, 0.5)
    sp.fill(side & (u > 0.2) & (u < 0.78) & (v >= 28) & (v < 30.5), st[3])
    stone_quad(sp, (100, 116), (122, 106), (100, 125), st, rows=2, cols=9, dark=1)

    # ---- front wall, framing, foundation
    wall = rect_m(W, H, 12, 78, 100, 116)
    plaster(sp, wall, seed=4)
    beam(sp, 12, 82, 100, 86)
    beam(sp, 12, 82, 17, 116); beam(sp, 95, 82, 100, 116)
    beam(sp, 12, 112, 100, 116)
    for x in (30, 82):
        sp.fill(line_m(W, H, [(x, 86), (x - 8, 110)], 1), wd[2])
    stone_course(sp, 10, 115, 102, 125)

    # ---- the one roof: front slope + right hip slope, ridge, eave underside, gutter
    front = poly_m(W, H, [(26, 40), (88, 40), (110, 80), (2, 80)])
    shingles(sp, front, ro, 40, seed=1, lit=(2, 110))
    sp.fill(rect_m(W, H, 26, 39, 89, 42), ro[5])                                       # ridge cap
    roof_tri(sp, [(88, 40), (110, 80), (132, 70)], (110, 80), (132, 70), ro, base=1, seed=5)
    sp.fill(line_m(W, H, [(88, 40), (110, 80)], 1), (255, 196, 150))                  # lit hip line
    sp.fill(poly_m(W, H, [(2, 80), (110, 80), (110, 83), (2, 83)]), ro[1])
    sp.fill(poly_m(W, H, [(110, 80), (132, 70), (132, 73), (110, 83)]), ro[0])
    gutter(sp, 3, 109, 83)
    sp.fill(line_m(W, H, [(110, 83), (132, 73)], 1), P["metal"][2])
    # chimney on the front slope (brick, with a cap)
    ch = rect_m(W, H, 68, 46, 80, 64)
    brick = ((yy // 3 + (xx // 4) % 2) % 2 == 0)
    sp.paint(ch, np.where(brick, 2, 1), P["rust"])
    sp.fill(ch & (xx < 71), P["rust"][4]); sp.fill(ch & (xx > 77), P["rust"][0])
    sp.fill(rect_m(W, H, 66, 43, 82, 47), P["stone_warm"][3]); sp.fill(rect_m(W, H, 66, 43, 82, 44), P["stone_warm"][5])
    # solar array following the slope (narrows toward the ridge)
    pan = poly_m(W, H, [(36, 48), (60, 48), (68, 72), (28, 72)])
    sp.fill(pan, P["roof_blue"][2]); sp.bevel(pan, P["roof_blue"][4], P["roof_blue"][0])
    for k in range(1, 5):
        sp.fill(line_m(W, H, [(36 + k * 6, 48), (28 + k * 8, 72)], 1) & pan, P["roof_blue"][1])
    for y_ in (54, 60, 66):
        sp.fill(line_m(W, H, [(26, y_), (70, y_)], 1) & pan, P["roof_blue"][1])
    sp.fill(line_m(W, H, [(40, 64), (50, 50)], 1) & pan, P["roof_blue"][5])
    sp.fill(line_m(W, H, [(57, 40), (57, 24)], 1), P["metal"][4])                       # antenna
    sp.fill(ell_m(W, H, 57, 24, 2, 2), P["crystal_teal"][4])
    sp.fill(line_m(W, H, [(57, 30), (52, 33)], 1), P["metal"][3])

    # ---- windows, boxes, door, lamps, downspout
    window(sp, 22, 90, 16, 15, shutters=True); window(sp, 74, 90, 16, 15, shutters=True)
    flower_box(sp, 20, 108, 22, 1); flower_box(sp, 72, 108, 22, 2)
    door(sp, 49, 94, 14, 20)
    steps(sp, 45, 67, 116, 2)
    wall_lamp(sp, 42, 98); wall_lamp(sp, 70, 98)
    sp.fill(rect_m(W, H, 103, 84, 106, 118), P["metal"][3]); sp.fill(rect_m(W, H, 103, 84, 104, 118), P["metal"][5])

    # ---- cast shadows, volume, outline, then grass growing over the foot
    shadow_band(sp, 12, 101, 84, 98, top=0.5)
    blend(sp, side & (v < 6), SHADOW_RGB, 0.55)
    blend(sp, side & (u < 0.09), SHADOW_RGB, 0.3)
    shadow_band(sp, 12, 101, 112, 126, top=0.35)
    volume_pass(sp, sx=0.18, sy=0.26)
    sp.outline(0.30)
    grass_fringe(sp, 6, 104, 125, seed=3)
    grass_fringe(sp, 104, 124, 116, seed=4, step=6)
    return sp


def _bookshelf_window(sp, x, y, w, h, seed=0):
    """Tall arched window you can see shelves of books through: dark shelving, rows of coloured
    spines with lit tops, a glint of glass across the front."""
    rng = np.random.default_rng(seed)
    fr = P["wood_dark"]
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    arch = ell_m(sp.w, sp.h, x + w / 2, y + w / 2, w / 2 + 2, w / 2 + 2) & (yy < y + w / 2)
    box = rect_m(sp.w, sp.h, x - 2, y + w // 2, x + w + 2, y + h + 2)
    sp.fill(arch | box, fr[1])
    inner_arch = ell_m(sp.w, sp.h, x + w / 2, y + w / 2, w / 2, w / 2) & (yy < y + w / 2)
    inner = inner_arch | rect_m(sp.w, sp.h, x, y + w // 2, x + w, y + h)
    sp.fill(inner, fr[0])
    spines = [P["red"], P["gold"], P["teal"], P["plum"], P["crystal_blue"], P["orange"], P["cream"]]
    shelf_h = 7
    for sy in range(y + w // 2 - 2, y + h - 2, shelf_h):
        cx = x
        while cx < x + w:
            bw = int(rng.integers(1, 3))
            bh = int(rng.integers(4, 6))
            ramp = spines[int(rng.integers(0, len(spines)))]
            m = inner & rect_m(sp.w, sp.h, cx, sy + shelf_h - 1 - bh, cx + bw, sy + shelf_h - 1)
            sp.fill(m, ramp[3])
            sp.fill(m & (yy == sy + shelf_h - 1 - bh), ramp[4])
            cx += bw + (1 if rng.random() < 0.25 else 0)
        sp.fill(inner & rect_m(sp.w, sp.h, x, sy + shelf_h - 1, x + w, sy + shelf_h), fr[2])
    d = (xx - x) + (yy - y)
    blend(sp, inner & (d >= 6) & (d < 9), (230, 250, 255), 0.35)                    # glass glint
    blend(sp, inner & (d >= 13) & (d < 14), (230, 250, 255), 0.30)
    sp.fill(inner & (np.abs(xx - (x + w / 2 - 0.5)) < 0.6), fr[2])                 # mullion
    sill = rect_m(sp.w, sp.h, x - 3, y + h + 2, x + w + 3, y + h + 4)
    sp.fill(sill, P["stone"][4])
    sp.fill(rect_m(sp.w, sp.h, x - 3, y + h + 3, x + w + 3, y + h + 4), P["stone"][2])


def library():
    """The Library on Waystation Deck: grey stone walls, a steep slate-teal roof with a round
    dormer window, two tall windows full of books, a wooden door under a hanging open-book sign."""
    from .engine import make_ramp
    W, H = 140, 150
    sp = Sprite(W, H)
    ro = make_ramp("#3f8a80", n=6, dark=0.52)
    st, wd = P["stone"], P["wood_dark"]
    yy, xx = np.mgrid[0:H, 0:W]
    ground_shadow_poly(sp, [(8, 139), (103, 140), (124, 130), (30, 128)], steps=8, dx=1.9, dy=1.0, alpha=128)

    # ---- right wall: stone, one narrow book window
    u, t, side = quad_uv(sp, (100, 92), (122, 82), (100, 130))
    v = t * 38
    stone_quad(sp, (100, 92), (122, 82), (100, 130), st, rows=7, cols=5, dark=1)
    sp.fill(side & (u > 0.93), st[1])
    pane = side & (u > 0.32) & (u < 0.68) & (v > 9) & (v < 27)
    sp.fill(side & (u > 0.26) & (u < 0.74) & (v > 7) & (v < 29), wd[1])
    sp.paint(pane, np.where((v.astype(int) // 5) % 2 == 0, 2, 1), P["plum"])
    sp.fill(pane & ((v.astype(int) % 5) == 4), wd[2])

    # ---- front wall: coursed stone with a carved frieze and quoins
    stone_course(sp, 12, 92, 100, 130, ramp=st, seed=7)
    frieze = rect_m(W, H, 12, 92, 100, 98)
    sp.fill(frieze, P["cream"][3]); sp.bevel(frieze, P["cream"][4], P["cream"][1])
    for k in range(14, 100, 6):
        sp.fill(rect_m(W, H, k, 96, k + 3, 97), P["cream"][1])                      # dentils
    for qx in (12, 96):
        for qy in range(98, 130, 8):
            q = rect_m(W, H, qx, qy, qx + 4, qy + 4)
            sp.fill(q, st[4]); sp.bevel(q, st[5], st[2])
    stone_course(sp, 10, 129, 102, 139, ramp=P["stone_warm"], seed=9)

    # ---- the roof: steep front slope, right hip, ridge, eaves
    front = poly_m(W, H, [(30, 34), (84, 34), (110, 92), (2, 92)])
    shingles(sp, front, ro, 34, rowh=4, sw=6, seed=3, lit=(2, 110))
    sp.fill(rect_m(W, H, 30, 33, 85, 36), ro[5])
    roof_tri(sp, [(84, 34), (110, 92), (132, 82)], (110, 92), (132, 82), ro, base=1, seed=6)
    sp.fill(line_m(W, H, [(84, 34), (110, 92)], 1), (200, 245, 230))
    sp.fill(poly_m(W, H, [(2, 92), (110, 92), (110, 95), (2, 95)]), ro[1])
    sp.fill(poly_m(W, H, [(110, 92), (132, 82), (132, 85), (110, 95)]), ro[0])
    gutter(sp, 3, 109, 95)
    sp.fill(line_m(W, H, [(110, 95), (132, 85)], 1), P["metal"][2])

    # round dormer window on the front slope, with a little gable over it
    dorm = rect_m(W, H, 46, 52, 68, 74)
    sp.fill(dorm, st[3]); sp.bevel(dorm, st[5], st[1])
    gable = poly_m(W, H, [(42, 54), (57, 42), (72, 54)])
    sp.fill(gable, ro[2]); sp.fill(line_m(W, H, [(42, 54), (57, 42)], 1), ro[5]); sp.fill(line_m(W, H, [(57, 42), (72, 54)], 1), ro[1])
    ring = ell_m(W, H, 57, 63, 8, 8)
    sp.fill(ring, wd[1])
    glass = ell_m(W, H, 57, 63, 6, 6)
    sp.fill(glass, (255, 214, 130))                                                  # warm lamplight inside
    sp.fill(glass & (xx < 57) & (yy < 63), (255, 236, 190))
    sp.fill(glass & (np.abs(xx - 57) < 0.6), wd[2]); sp.fill(glass & (np.abs(yy - 63) < 0.6), wd[2])
    # a weathervane quill on the ridge
    sp.fill(line_m(W, H, [(57, 33), (57, 18)], 1), P["metal"][4])
    sp.fill(poly_m(W, H, [(57, 18), (66, 13), (63, 19)]), P["cream"][4])
    sp.fill(line_m(W, H, [(57, 19), (65, 14)], 1), P["cream"][2])

    # ---- windows full of books, the door, the sign, lamps
    _bookshelf_window(sp, 22, 101, 16, 22, seed=11)
    _bookshelf_window(sp, 74, 101, 16, 22, seed=12)
    door(sp, 49, 108, 14, 21, ramp=P["wood"])
    steps(sp, 45, 67, 130, 2)
    # hanging sign: an open book
    sp.fill(line_m(W, H, [(50, 98), (50, 101)], 1), P["metal_dark"][3]); sp.fill(line_m(W, H, [(62, 98), (62, 101)], 1), P["metal_dark"][3])
    board = rect_m(W, H, 46, 100, 67, 107)
    sp.fill(board, wd[2]); sp.bevel(board, wd[4], wd[0])
    for px0, tone in ((48, 4), (57, 3)):
        sp.fill(rect_m(W, H, px0, 101, px0 + 8, 106), P["cream"][tone])
    sp.fill(rect_m(W, H, 56, 101, 57, 106), P["red"][2])
    for ly in (102, 104):
        sp.fill(rect_m(W, H, 49, ly, 55, ly + 1), P["cream"][1]); sp.fill(rect_m(W, H, 58, ly, 64, ly + 1), P["cream"][1])
    wall_lamp(sp, 42, 112); wall_lamp(sp, 70, 112)

    # ---- shadows, volume, outline, grass at the foot
    shadow_band(sp, 12, 101, 95, 108, top=0.5)
    blend(sp, side & (v < 6), SHADOW_RGB, 0.55)
    blend(sp, side & (u < 0.09), SHADOW_RGB, 0.3)
    shadow_band(sp, 12, 101, 126, 140, top=0.35)
    volume_pass(sp, sx=0.18, sy=0.26)
    sp.outline(0.30)
    grass_fringe(sp, 6, 104, 139, seed=5)
    grass_fringe(sp, 104, 124, 130, seed=6, step=6)
    return sp
