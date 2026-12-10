"""The inside of the Library on Waystation Deck: a big room you walk around in.

    the back wall    a two-storey wall of books with a gallery rail, a stone fireplace
                     (with a painting of the Reach above it), a tall moonlit window with
                     velvet curtains, a notice board and wall candles
    the left wing    the stacks: eight free-standing bookcases in four rows, one per module
                     (the eighth is the reference shelf)
    the centre       Pip's curved librarian's desk under the window, a big rug, four reading tables
    the right wing   the computer lab (four desks, two computers each) and a lounge with a sofa,
                     armchairs and a globe
    the bottom wall  the double doors, open onto the deck

One painted background (walls, floor, rugs, light, low furniture) and the tall pieces the
player can walk behind as separate sprites, plus a few animated overlays (the fire, the
lab screens, the flying books). Everything is drawn at 2x (32 px a tile) like the other
world art. src/arena/world/libraryMap.ts holds the matching walk map: keep the two in step.

    python -m tilegen.library_interior     writes the PNGs and the manifest entries
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

from .buildings import SHADOW_RGB, blend
from .engine import Sprite, bayer, ell_m, line_m, make_ramp, poly_m, rect_m
from .fx import paint_flame, soft_glow, sparks
from .palette import P

T = 32                     # pixels per tile in the exported art (2x)
ROOM_W, ROOM_H = 34, 24
WALL_H = 4                 # the back wall is four tiles tall; the floor starts on row 4
# Module cover colours, in course order (match COVER in src/arena/world/LibraryReader.tsx).
COVERS = ["#2F5E9E", "#A04E1C", "#6A4391", "#246F50", "#A23A5E", "#1F6E79", "#566F22"]
WARM = (255, 210, 140)
MOON = (176, 198, 255)
SCREEN = (120, 240, 200)
SCONCES = (10, 12, 22, 27, 31)

# Where the tall pieces stand (tile of the left edge; footprint rows). libraryMap.ts mirrors these.
STACK_X = (2, 7)
DESK_X = (23, 28)
ROWS = (9, 13, 17, 21)          # stacks on all four rows; lab desks on the first two


# --------------------------------------------------------------------------- small helpers
def _m(sp, x0, y0, x1, y1):
    return rect_m(sp.w, sp.h, int(x0), int(y0), int(x1), int(y1))


def _box(sp, x0, y0, x1, y1, ramp, tone=2, bevel=True):
    m = _m(sp, x0, y0, x1, y1)
    sp.fill(m, ramp[tone])
    if bevel:
        sp.bevel(m, ramp[min(ramp.n - 1, tone + 2)], ramp[max(0, tone - 2)])
    return m


def shift_down(m):
    out = np.zeros_like(m)
    out[1:] = m[:-1]
    return out


def _grow(m, n):
    for _ in range(n):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m


def _books(sp, x0, x1, y_base, height, ramp, rng, neutral_every=0.3, extras=True):
    """A shelf of book spines standing on y_base between x0 and x1, with the odd leaning book,
    a lying stack and a gap where a book is out."""
    neutrals = [P["cream"], P["wood"], P["ink"], P["red"], P["gold"], P["leaf_pine"]]
    x = x0
    leaned = False
    while x < x1 - 1:
        roll = rng.random()
        if extras and roll < 0.05 and x + 12 < x1 and height > 9:                   # a lying stack
            for k in range(3):
                w = int(rng.integers(8, 11))
                r = neutrals[int(rng.integers(0, len(neutrals)))] if rng.random() < 0.5 else ramp
                sp.fill(_m(sp, x, y_base - 3 * (k + 1), x + w, y_base - 3 * k), r[2])
                sp.fill(_m(sp, x, y_base - 3 * (k + 1), x + w, y_base - 3 * (k + 1) + 1), r[4])
                sp.fill(_m(sp, x + w - 2, y_base - 3 * (k + 1) + 1, x + w - 1, y_base - 3 * k), P["cream"][4])
            x += 12
            continue
        if extras and roll < 0.09 and x + 5 < x1:                                   # a gap: someone has it out
            x += int(rng.integers(3, 5))
            continue
        w = int(rng.integers(2, 5))
        if x + w > x1:
            w = x1 - x
        h = int(rng.integers(max(4, height - 5), height + 1))
        r = neutrals[int(rng.integers(0, len(neutrals)))] if rng.random() < neutral_every else ramp
        tone = int(rng.integers(1, 4))
        if extras and not leaned and roll > 0.93 and x + 8 < x1:                    # one book leaning on its neighbour
            leaned = True
            pts = [(x, y_base), (x + 3, y_base), (x + 7, y_base - h + 2), (x + 4, y_base - h + 1)]
            sp.fill(poly_m(sp.w, sp.h, pts), r[tone])
            sp.fill(line_m(sp.w, sp.h, [(x + 4, y_base - h + 1), (x + 7, y_base - h + 2)], 1), r[min(r.n - 1, tone + 2)])
            x += 8
            continue
        sp.fill(_m(sp, x, y_base - h, x + w, y_base), r[tone])
        sp.fill(_m(sp, x, y_base - h, x + w, y_base - h + 1), r[min(r.n - 1, tone + 2)])          # lit top
        sp.fill(_m(sp, x + w - 1, y_base - h + 1, x + w, y_base), r[max(0, tone - 1)])            # shaded side
        if h > 9 and w >= 3:                                                                    # gilt bands
            sp.fill(_m(sp, x + 1, y_base - h + 3, x + w - 1, y_base - h + 4), P["gold"][3])
            if h > 13:
                sp.fill(_m(sp, x + 1, y_base - 4, x + w - 1, y_base - 3), P["gold"][2])
        x += w


def _shelving(sp, x0, y0, x1, y1, rng, rows, dim=0.0):
    """Built-in shelving: a dark carcass with `rows` shelves of mixed books."""
    wd = P["wood_dark"]
    sp.fill(_m(sp, x0, y0, x1, y1), wd[0])
    step = (y1 - y0) / rows
    for k in range(rows):
        base = int(y0 + step * (k + 1)) - 3
        ramp = make_ramp(COVERS[int(rng.integers(0, len(COVERS)))], n=5)
        _books(sp, x0 + 1, x1 - 1, base, int(step) - 5, ramp, rng, neutral_every=0.55)
        sp.fill(_m(sp, x0, base, x1, base + 3), wd[3]); sp.fill(_m(sp, x0, base, x1, base + 1), wd[4])
        blend(sp, _m(sp, x0, base + 3, x1, base + 5), SHADOW_RGB, 0.45)
    blend(sp, _m(sp, x0, y0, x1, y0 + 4), SHADOW_RGB, 0.5)
    if dim:
        blend(sp, _m(sp, x0, y0, x1, y1), SHADOW_RGB, dim)


def _pilaster(sp, x, y0, y1):
    wd = P["wood_dark"]
    _box(sp, x - 5, y0, x + 5, y1, wd, 2)
    sp.fill(_m(sp, x - 2, y0 + 4, x - 1, y1 - 4), wd[1]); sp.fill(_m(sp, x + 1, y0 + 4, x + 2, y1 - 4), wd[1])   # fluting
    _box(sp, x - 7, y0, x + 7, y0 + 4, wd, 3)
    _box(sp, x - 7, y1 - 5, x + 7, y1, wd, 3)


def _sconce(sp, x, y):
    """A brass wall candle: back plate, arm, a cream candle and a flame. The glow is a live overlay."""
    g = P["gold"]
    x = int(x)
    sp.fill(ell_m(sp.w, sp.h, x, y + 6, 3, 5), g[2]); sp.fill(ell_m(sp.w, sp.h, x - 1, y + 4, 1, 2), g[4])
    sp.fill(_m(sp, x - 4, y + 9, x + 5, y + 11), g[1])
    sp.fill(_m(sp, x - 1, y - 2, x + 2, y + 9), P["cream"][4]); sp.fill(_m(sp, x + 1, y - 2, x + 2, y + 9), P["cream"][2])
    sp.fill(ell_m(sp.w, sp.h, x + 0.5, y - 5, 1.6, 3), (255, 190, 90)); sp.fill(ell_m(sp.w, sp.h, x + 0.5, y - 4, 0.8, 1.4), (255, 246, 200))


def _floor(sp, x0, y0, x1, y1, seed=3):
    """Basket-weave parquet: 16 px squares of four planks, turning a quarter each square."""
    rng = np.random.default_rng(seed)
    wd = make_ramp("#9c6638", n=6, dark=0.34, light=0.22)
    cell = 16
    for cy in range(y0, y1, cell):
        for cx in range(x0, x1, cell):
            horiz = ((cx - x0) // cell + (cy - y0) // cell) % 2 == 0
            for k in range(4):
                tone = 2 + (1 if rng.random() < 0.3 else 0) - (1 if rng.random() < 0.12 else 0)
                if horiz:
                    sp.fill(_m(sp, cx, cy + 4 * k, min(cx + cell, x1), min(cy + 4 * k + 4, y1)), wd[tone])
                    sp.fill(_m(sp, cx, cy + 4 * k, min(cx + cell, x1), cy + 4 * k + 1), wd[min(tone + 1, 4)])
                    sp.fill(_m(sp, cx, cy + 4 * k + 3, min(cx + cell, x1), min(cy + 4 * k + 4, y1)), wd[1])
                else:
                    sp.fill(_m(sp, cx + 4 * k, cy, min(cx + 4 * k + 4, x1), min(cy + cell, y1)), wd[tone])
                    sp.fill(_m(sp, cx + 4 * k, cy, cx + 4 * k + 1, min(cy + cell, y1)), wd[min(tone + 1, 4)])
                    sp.fill(_m(sp, cx + 4 * k + 3, cy, min(cx + 4 * k + 4, x1), min(cy + cell, y1)), wd[1])
            sp.fill(_m(sp, cx, cy + cell - 1, min(cx + cell, x1), min(cy + cell, y1)), wd[0])
            sp.fill(_m(sp, cx + cell - 1, cy, min(cx + cell, x1), min(cy + cell, y1)), wd[1])


def _rug(sp, x0, y0, x1, y1, base="#8c2f3c", medallion=True):
    """A woven rug: fringe, gold border with a repeating motif, field, and a diamond medallion."""
    red = make_ramp(base, n=5, dark=0.5)
    gold = P["gold"]
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    blend(sp, _m(sp, x0 + 3, y0 + 3, x1 + 3, y1 + 4), SHADOW_RGB, 0.3)
    sp.fill(_m(sp, x0, y0, x1, y1), red[1])
    sp.fill(_m(sp, x0 + 3, y0 + 3, x1 - 3, y1 - 3), gold[2])
    sp.fill(_m(sp, x0 + 5, y0 + 5, x1 - 5, y1 - 5), red[1])
    band = _m(sp, x0 + 5, y0 + 5, x1 - 5, y1 - 5) & ~_m(sp, x0 + 11, y0 + 11, x1 - 11, y1 - 11)
    sp.fill(band & (((xx - x0) // 3 + (yy - y0) // 3) % 4 == 0), gold[3])
    sp.fill(_m(sp, x0 + 11, y0 + 11, x1 - 11, y1 - 11), gold[1])
    field = _m(sp, x0 + 12, y0 + 12, x1 - 12, y1 - 12)
    sp.fill(field, red[2])
    sp.fill(field & ((xx + yy) % 8 == 0) & ((xx - yy) % 8 == 0), red[3])
    if medallion:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        rx, ry = (x1 - x0) / 2 - 30, (y1 - y0) / 2 - 22
        d = np.abs(xx - cx) / rx + np.abs(yy - cy) / ry
        sp.fill(field & (d <= 1), red[3])
        sp.fill(field & (d <= 1) & (d > 0.92), gold[3])
        sp.fill(field & (d <= 0.55), gold[1])
        sp.fill(field & (d <= 0.47), red[4])
        sp.fill(field & (d <= 0.2), gold[3])
        sp.fill(field & (d <= 0.08), red[1])
    for fx in range(int(x0) + 2, int(x1) - 1, 3):                                              # fringe
        sp.px(fx, y0 - 1, P["cream"][3]); sp.px(fx, y1, P["cream"][3])
        sp.px(fx, y0 - 2, P["cream"][2]); sp.px(fx, y1 + 1, P["cream"][2])


def _runner(sp, x0, y0, x1, y1):
    red = make_ramp("#8c2f3c", n=5, dark=0.5)
    sp.fill(_m(sp, x0, y0, x1, y1), red[1])
    sp.fill(_m(sp, x0 + 2, y0, x1 - 2, y1), P["gold"][2])
    sp.fill(_m(sp, x0 + 4, y0, x1 - 4, y1), red[2])
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    inner = _m(sp, x0 + 6, y0, x1 - 6, y1)
    cx = (x0 + x1) / 2
    v = (np.abs(xx - cx) + (yy % 24)) % 24
    sp.fill(inner & (v < 2), P["gold"][3])
    sp.fill(inner & (v >= 10) & (v < 12), red[3])


def _armchair(sp, cx, by, facing, color="#6a3a4c"):
    """A wing chair seen from the side, facing left or right. by is the floor line."""
    r = make_ramp(color, n=5)
    s = -1 if facing == "left" else 1
    back_x = cx - s * 9
    sp.blob_shadow(cx, by - 1, 14, 4)
    _box(sp, cx - 11, by - 15, cx + 11, by - 6, r, 2)                                            # seat
    _box(sp, back_x - 4, by - 34, back_x + 4, by - 6, r, 2)                                       # back
    sp.fill(_m(sp, back_x - 4, by - 34, back_x + 4, by - 32), r[4])
    ax0, ax1 = (cx - 4, cx + 11) if s > 0 else (cx - 11, cx + 4)
    arm = _m(sp, ax0, by - 21, ax1, by - 14)
    sp.fill(arm, r[3]); sp.bevel(arm, r[4], r[1])
    sp.fill(_m(sp, cx - 11, by - 16, cx + 11, by - 14), r[3])
    for lx in (cx - 10, cx + 8):
        sp.fill(_m(sp, lx, by - 6, lx + 2, by), P["wood_dark"][1])


def _plant(sp, cx, by, seed, big=True):
    rng = np.random.default_rng(seed)
    pot = P["rust"]
    sp.blob_shadow(cx, by - 1, 11, 3)
    pm = poly_m(sp.w, sp.h, [(cx - 9, by - 16), (cx + 9, by - 16), (cx + 7, by - 1), (cx - 7, by - 1)])
    sp.fill(pm, pot[2]); sp.bevel(pm, pot[4], pot[0])
    sp.fill(_m(sp, cx - 10, by - 18, cx + 10, by - 15), pot[3])
    n = 34 if big else 20
    top = 46 if big else 28
    for _ in range(n):
        a = rng.uniform(-2.6, -0.5)
        rr = abs(rng.normal(0, top * 0.38))
        x, y = cx + np.cos(a) * rr * 1.1, by - 18 + np.sin(a) * rr - rng.uniform(0, top * 0.35)
        sp.fill(ell_m(sp.w, sp.h, x, y, 3.5, 5.5), P["leaf_oak"][int(rng.integers(1, 5))])
        sp.px(x - 1, y - 2, P["leaf_oak"][5])


def _globe(sp, gx, gy):
    wd = P["wood_dark"]
    sp.blob_shadow(gx, gy + 27, 11, 3)
    sp.fill(_m(sp, gx - 2, gy + 10, gx + 2, gy + 24), wd[2])
    for lx in (-8, 0, 8):
        sp.fill(line_m(sp.w, sp.h, [(gx, gy + 20), (gx + lx, gy + 27)], 1), wd[1])
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    globe = ell_m(sp.w, sp.h, gx, gy, 11, 11)
    sp.paint(globe, np.where(((xx - gx) // 4 + (yy - gy) // 5) % 3 == 0, 3, 2), P["shallow"])
    sp.fill(globe & (np.sin((xx - gx) * 0.45) + np.cos((yy - gy) * 0.5) > 0.6), P["leaf_oak"][3])
    sp.fill(globe & (xx < gx - 4) & (yy < gy - 4), P["shallow"][4])
    sp.fill(ell_m(sp.w, sp.h, gx, gy, 13, 13) & ~ell_m(sp.w, sp.h, gx, gy, 12, 12) & (xx > gx - 2), P["gold"][3])


# --------------------------------------------------------------------------- the back wall
def _window(sp, x0, x1, y0, y1):
    """A tall arched window onto the night: stars, the moon, and islands of the Reach floating in the dark."""
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    cx = (x0 + x1) / 2
    rx = (x1 - x0) / 2
    ry = 34
    spring = y0 + ry
    arch = (((xx - cx) / rx) ** 2 + ((yy - spring) / ry) ** 2 <= 1) & (yy < spring)
    shape = (_m(sp, x0, spring, x1, y1) | arch) & (yy >= y0)
    sp.fill(_grow(shape, 5) & ~shape, P["wood_dark"][3])
    sp.fill(_grow(shape, 2) & ~shape, P["wood_dark"][4])
    # the sky, in dithered steps from deep to dusk blue
    sky = [(14, 18, 44), (22, 30, 66), (34, 46, 92), (52, 66, 116)]
    t = np.clip((yy - y0) / (y1 - y0), 0, 1)
    q = np.clip(np.floor(t * 4 + (bayer((H, W)) - 0.5) * 0.9), 0, 3).astype(int)
    for k, col in enumerate(sky):
        sp.fill(shape & (q == k), col)
    rng = np.random.default_rng(12)
    for _ in range(60):
        sx, sy = int(rng.integers(int(x0) + 3, int(x1) - 3)), int(rng.integers(int(y0) + 3, int(y1) - 34))
        if shape[sy, sx]:
            sp.px(sx, sy, (236, 240, 255) if rng.random() < 0.5 else (170, 186, 236))
    mx, my = x1 - 42, y0 + 40
    halo = ell_m(W, H, mx, my, 24, 24) & shape
    blend(sp, halo & ((xx + yy) % 2 == 0), (120, 140, 210), 0.3)
    blend(sp, ell_m(W, H, mx, my, 16, 16) & shape, (140, 160, 220), 0.25)
    sp.fill(ell_m(W, H, mx, my, 11, 11), (242, 240, 222))
    sp.fill(ell_m(W, H, mx + 5, my - 3, 9, 9) & ell_m(W, H, mx, my, 11, 11), (214, 214, 204))
    sp.fill(ell_m(W, H, mx - 3, my + 3, 2, 2), (204, 204, 194)); sp.fill(ell_m(W, H, mx + 2, my - 5, 1.5, 1.5), (226, 226, 214))
    # floating islands (silhouettes with a rim of moonlight)
    for ix, iy, iw in ((x0 + 42, y1 - 44, 44), (x0 + 112, y1 - 72, 26), (x1 - 64, y1 - 36, 54)):
        top = ell_m(W, H, ix, iy, iw / 2, 5) & (yy <= iy)
        under = poly_m(W, H, [(ix - iw / 2, iy), (ix + iw / 2, iy), (ix + 4, iy + iw * 0.45), (ix - 2, iy + iw * 0.4)])
        isl = (top | under) & shape
        sp.fill(isl, (30, 34, 66))
        sp.fill(top & shape, (44, 62, 78))
        sp.fill(top & ~shift_down(top) & shape, (150, 172, 220))
        for tx in range(int(ix - iw / 2) + 5, int(ix + iw / 2) - 3, 8):                         # a few trees
            sp.fill(ell_m(W, H, tx, iy - 7, 3, 4.5) & shape, (36, 54, 70))
            sp.px(tx - 1, iy - 11, (110, 130, 180))
    # mullions and transoms
    for k in range(1, 4):
        mxk = int(x0 + (x1 - x0) * k / 4)
        sp.fill(_m(sp, mxk - 1, y0, mxk + 2, y1) & shape, P["wood_dark"][2])
        sp.fill(_m(sp, mxk - 1, y0, mxk, y1) & shape, P["wood_dark"][3])
    for ty in range(int(spring), int(y1), 30):
        sp.fill(_m(sp, x0, ty, x1, ty + 2) & shape, P["wood_dark"][2])
    sp.fill(shape & arch & ~(((xx - cx) / (rx - 4)) ** 2 + ((yy - spring) / (ry - 4)) ** 2 <= 1), P["wood_dark"][2])
    # glass sheen
    sp.fill(shape & ((xx - yy) % 47 == 0), (196, 210, 255))
    sp.fill(shape & ((xx - yy) % 47 == 2) & ((xx + yy) % 2 == 0), (150, 170, 230))
    _box(sp, x0 - 8, y1, x1 + 8, y1 + 7, P["wood_dark"], 3)                                     # sill


def _curtain(sp, x0, x1, y0, y1, side):
    """Velvet drapes, gathered by a gold tie-back."""
    r = make_ramp("#7d1f2e", n=5, dark=0.55)
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    tie = y0 + (y1 - y0) * 0.6
    w = x1 - x0
    tt = np.clip((yy - y0) / (tie - y0), 0, 1)
    tb = np.clip((yy - tie) / (y1 - tie), 0, 1)
    pinch = np.where(yy < tie, 1 - 0.5 * tt ** 2, 0.5 + 0.5 * tb ** 1.4)
    if side == "left":
        m = (xx >= x0) & (xx < x0 + w * pinch) & (yy >= y0) & (yy < y1)
        u = (xx - x0) / np.maximum(1, w * pinch)
    else:
        m = (xx < x1) & (xx >= x1 - w * pinch) & (yy >= y0) & (yy < y1)
        u = (x1 - xx) / np.maximum(1, w * pinch)
    fold = np.floor(u * 4) % 2
    sp.paint(m, (2 + fold).astype(int), r)
    sp.fill(m & (np.abs(u * 4 - np.round(u * 4)) < 0.08), r[1])
    sp.fill(m & (u > 0.92), r[0])
    sp.fill(_m(sp, x0, tie - 2, x1, tie + 3) & m, P["gold"][3])
    sp.fill(_m(sp, x0, tie + 1, x1, tie + 2) & m, P["gold"][1])
    _box(sp, x0 - 4, y0, x1 + 4, y0 + 5, P["gold"], 2)


def _fireplace(sp, x0, x1, top, floor_y):
    """A stone chimney breast: a painting of the Reach, the mantel with candles, an arched firebox and a hearth."""
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    st = P["stone_warm"]
    breast = _m(sp, x0, top, x1, floor_y)
    rng = np.random.default_rng(4)
    for ry, y in enumerate(range(int(top), int(floor_y), 10)):                                  # ashlar courses
        off = 0 if ry % 2 == 0 else 13
        for bx in range(int(x0) - off, int(x1), 26):
            tone = int(rng.integers(1, 4))
            sp.fill(_m(sp, max(bx + 1, x0), y + 1, min(bx + 26, x1), min(y + 10, floor_y)), st[tone])
            sp.fill(_m(sp, max(bx + 1, x0), y + 1, min(bx + 26, x1), y + 2), st[tone + 1])
            sp.fill(_m(sp, max(bx, x0), y + 1, min(bx + 1, x1), min(y + 10, floor_y)), st[0])
        sp.fill(_m(sp, x0, y, x1, y + 1), st[0])
    sp.bevel(breast, st[4], st[0])
    cx = (x0 + x1) / 2
    # the painting: islands over a sunset, in a gold frame
    px0, px1, py0, py1 = cx - 52, cx + 52, top + 9, top + 48
    _box(sp, px0 - 5, py0 - 5, px1 + 5, py1 + 5, P["gold"], 2)
    sp.fill(_m(sp, px0 - 2, py0 - 2, px1 + 2, py1 + 2), P["gold"][1])
    pm = _m(sp, px0, py0, px1, py1)
    t = (yy - py0) / (py1 - py0)
    q = np.clip(np.floor(t * 4 + (bayer((H, W)) - 0.5) * 0.8), 0, 3)
    for k, col in enumerate([(62, 56, 112), (126, 72, 120), (214, 110, 98), (246, 172, 106)]):
        sp.fill(pm & (q == k), col)
    sp.fill(ell_m(W, H, cx + 22, py1 - 13, 7, 7) & pm, (255, 226, 150))
    for ix, iy, iw in ((cx - 26, py1 - 14, 30), (cx + 4, py1 - 22, 16), (cx + 34, py1 - 8, 22)):
        isl = (ell_m(W, H, ix, iy, iw / 2, 3) & (yy <= iy)) | poly_m(W, H, [(ix - iw / 2, iy), (ix + iw / 2, iy), (ix + 2, iy + iw * 0.5)])
        sp.fill(isl & pm, (60, 40, 70)); sp.fill(isl & pm & (yy <= iy - 1), (70, 96, 72))
    sp.fill(_m(sp, px0, py1 - 4, px1, py1) & pm, (60, 46, 80))
    # mantel shelf with candles and a little clock
    _box(sp, x0 - 5, top + 62, x1 + 5, top + 70, P["wood_dark"], 3)
    sp.fill(_m(sp, x0 - 5, top + 70, x1 + 5, top + 72), P["wood_dark"][0])
    for c in (int(x0 + 12), int(x0 + 20), int(x1 - 20), int(x1 - 12)):
        sp.fill(_m(sp, c - 1, top + 51, c + 2, top + 62), P["cream"][4]); sp.fill(_m(sp, c + 1, top + 51, c + 2, top + 62), P["cream"][2])
        sp.fill(ell_m(W, H, c + 0.5, top + 48, 1.5, 2.6), (255, 196, 100)); sp.px(c, top + 48, (255, 246, 210))
        sp.fill(_m(sp, c - 3, top + 60, c + 4, top + 62), P["gold"][2])
    _box(sp, cx - 8, top + 50, cx + 8, top + 62, P["wood"], 2)
    sp.fill(ell_m(W, H, cx, top + 56, 4, 4), P["cream"][4]); sp.px(cx, top + 54, P["ink"][1]); sp.px(cx + 1, top + 56, P["ink"][1])
    # the firebox: an arch of dark brick with a soot-black back (the flames are a live overlay)
    fx0, fx1, fy0, fy1 = cx - 36, cx + 36, top + 80, floor_y - 2
    rx = (fx1 - fx0) / 2
    box = _m(sp, fx0, fy0 + 12, fx1, fy1) | (ell_m(W, H, cx, fy0 + 12, rx, 12) & (yy < fy0 + 12))
    ring = _grow(box, 5) & ~box & (yy < fy1)
    sp.fill(ring, P["cliff_red"][1])
    sp.fill(ring & (((xx // 4) + (yy // 3)) % 2 == 0), P["cliff_red"][2])
    sp.fill(box, (24, 15, 18))
    sp.fill(box & (yy > fy1 - 14), (44, 24, 20))
    for lx in (cx - 24, cx + 20):                                                                # andirons
        sp.fill(_m(sp, lx, fy1 - 10, lx + 4, fy1), P["metal_dark"][1]); sp.fill(_m(sp, lx, fy1 - 12, lx + 4, fy1 - 10), P["metal_dark"][3])
    for lg in (poly_m(W, H, [(cx - 26, fy1 - 6), (cx + 22, fy1 - 10), (cx + 24, fy1 - 4), (cx - 24, fy1)]),
               poly_m(W, H, [(cx - 20, fy1 - 12), (cx + 26, fy1 - 4), (cx + 26, fy1), (cx - 20, fy1 - 6)])):
        sp.fill(lg, P["bark"][1]); sp.fill(lg & ((xx + yy * 2) % 6 == 0), P["bark"][2])
    sp.fill(_m(sp, cx - 22, fy1 - 3, cx + 22, fy1) & ((xx % 3) == 0), (255, 140, 60))           # embers
    # hearth stone out onto the floor
    _box(sp, x0 - 8, floor_y, x1 + 8, floor_y + 16, P["stone"], 3)
    sp.fill(_m(sp, x0 - 8, floor_y + 16, x1 + 8, floor_y + 18), P["stone"][0])
    for gx in range(int(x0) + 10, int(x1) + 8, 24):
        sp.fill(_m(sp, gx, floor_y + 2, gx + 1, floor_y + 15), P["stone"][2])
    sp.fill(_m(sp, x1 - 4, floor_y - 24, x1 - 2, floor_y + 8), P["metal_dark"][2])                # poker stand
    sp.fill(_m(sp, x1 - 7, floor_y + 6, x1 + 1, floor_y + 9), P["metal_dark"][3])
    sp.fill(ell_m(W, H, x0 + 6, floor_y + 7, 6, 5), P["gold"][2]); sp.fill(ell_m(W, H, x0 + 5, floor_y + 5, 3, 1.5), P["gold"][4])   # scuttle


def _notice_board(sp, x0, x1, y0, y1):
    _box(sp, x0 - 4, y0 - 4, x1 + 4, y1 + 4, P["wood_dark"], 3)
    cork = make_ramp("#b07a48", n=5)
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    m = _m(sp, x0, y0, x1, y1)
    sp.paint(m, np.where((xx * 7 + yy * 13) % 5 == 0, 1, 2), cork)
    rng = np.random.default_rng(9)
    notes = [P["cream"][4], (250, 236, 150), (190, 226, 214), (240, 196, 196), P["cream"][3]]
    cols = 4
    for k in range(8):
        nx = x0 + 4 + (k % cols) * ((x1 - x0 - 8) // cols) + int(rng.integers(-1, 3))
        ny = y0 + 4 + (k // cols) * 24 + int(rng.integers(0, 4))
        nw, nh = int(rng.integers(14, 20)), int(rng.integers(12, 18))
        nx1, ny1 = min(nx + nw, x1 - 2), min(ny + nh, y1 - 2)
        sp.fill(_m(sp, nx, ny, nx1, ny1), notes[k % len(notes)])
        blend(sp, _m(sp, nx + 1, ny1, nx1 + 1, ny1 + 1), SHADOW_RGB, 0.4)
        for ly in range(ny + 4, ny1 - 2, 3):
            sp.fill(_m(sp, nx + 2, ly, nx + int(rng.integers(6, max(7, nw - 2))), ly + 1), P["ink"][2])
        sp.fill(ell_m(sp.w, sp.h, nx + nw // 2, ny + 1, 1.5, 1.5), P["red"][3])


def room():
    W, H = ROOM_W * T, ROOM_H * T
    WH = WALL_H * T
    sp = Sprite(W, H)
    wd = P["wood_dark"]
    yy, xx = np.mgrid[0:H, 0:W]
    rng = np.random.default_rng(21)

    # ---- back wall: an upper gallery of books behind a rail, built-in shelving below
    sp.fill(_m(sp, 0, 0, W, WH), wd[1])
    _shelving(sp, T, 2, W - T, 40, rng, 2, dim=0.3)
    for bx in range(T + 2, W - T, 6):                                                              # balusters
        sp.fill(_m(sp, bx, 25, bx + 2, 40), wd[3]); sp.fill(_m(sp, bx, 25, bx + 1, 40), wd[4])
    sp.fill(_m(sp, T, 21, W - T, 25), wd[3]); sp.fill(_m(sp, T, 21, W - T, 22), wd[4])              # hand rail
    sp.fill(_m(sp, T, 40, W - T, 48), wd[3]); sp.fill(_m(sp, T, 40, W - T, 42), P["gold"][2])       # gallery beam
    sp.fill(_m(sp, T, 47, W - T, 49), wd[0])
    _shelving(sp, T, 50, W - T, WH - 6, rng, 3)
    sp.fill(_m(sp, T, WH - 6, W - T, WH), wd[2]); sp.fill(_m(sp, T, WH - 6, W - T, WH - 5), wd[3])  # skirting
    for px in range(2 * T, W - T, 3 * T):
        if 2 * T < px < 9 * T or 12 * T < px < 22 * T or 22 * T < px < 27 * T:
            continue
        _pilaster(sp, px, 50, WH)

    # ---- the fireplace (tiles 3-7), with the painting above it
    _fireplace(sp, 3 * T + 4, 8 * T - 4, 2, WH)
    # ---- the great window (tiles 14-19) with curtains either side
    sp.fill(_m(sp, 13 * T, 0, 21 * T, WH), make_ramp("#2f4a44", n=5)[1])
    sp.fill(_m(sp, 13 * T, 0, 21 * T, WH) & ((xx // 6) % 2 == 0), make_ramp("#2f4a44", n=5)[2])
    _window(sp, 14 * T + 6, 20 * T - 6, 4, WH - 12)
    _curtain(sp, 13 * T + 2, 14 * T + 12, 2, WH - 4, "left")
    _curtain(sp, 20 * T - 12, 21 * T - 2, 2, WH - 4, "right")
    # ---- the notice board (tiles 23-25) on a plain panel
    panel = make_ramp("#2f4a44", n=5)
    sp.fill(_m(sp, 22 * T + 10, 50, 26 * T - 10, WH - 6), panel[2])
    sp.fill(_m(sp, 22 * T + 10, 50, 26 * T - 10, WH - 6) & ((xx // 6) % 2 == 0), panel[1])
    _notice_board(sp, 22 * T + 18, 26 * T - 18, 60, WH - 18)
    # ---- wall candles between the bays (their glow is a live overlay)
    for sx in SCONCES:
        _sconce(sp, sx * T, 70)

    # ---- side walls (seen from above: a dark top edge and a lit inner face)
    for x0 in (0, W - T):
        side = _m(sp, x0, 0, x0 + T, H)
        sp.fill(side, wd[1])
        sp.fill(side & ((xx - x0) % 10 == 0), wd[0])
        sp.fill(side & ((yy % 64) == 0), wd[0])
        inner_x = x0 + T - 5 if x0 == 0 else x0
        sp.fill(_m(sp, inner_x, 0, inner_x + 5, H - T), wd[3])
        sp.fill(_m(sp, inner_x + (4 if x0 == 0 else 0), 0, inner_x + (5 if x0 == 0 else 1), H - T), wd[4])

    # ---- floor
    _floor(sp, T, WH, W - T, H - T)
    blend(sp, _m(sp, T, WH, W - T, WH + 8), SHADOW_RGB, 0.45)
    blend(sp, _m(sp, T, WH + 8, W - T, WH + 14), SHADOW_RGB, 0.2)
    for x0 in (T, W - T - 8):
        blend(sp, _m(sp, x0, WH, x0 + 8, H - T), SHADOW_RGB, 0.25)

    # ---- rugs: the big one under the reading tables, runners to the door and to Pip, the lounge, the fireside
    _rug(sp, 11 * T + 8, 11 * T + 14, 23 * T - 8, 20 * T - 2)
    _runner(sp, 16 * T + 6, 20 * T + 2, 18 * T - 6, (ROOM_H - 1) * T - 3)
    _runner(sp, 16 * T + 6, 10 * T + 8, 18 * T - 6, 11 * T + 12)
    _rug(sp, 23 * T + 20, 14 * T + 10, 33 * T - 12, 21 * T + 10, base="#1f4f6a")
    _rug(sp, 2 * T + 8, WH + 20, 10 * T - 8, 7 * T - 6, base="#6a4a22", medallion=False)

    # ---- low furniture baked into the floor
    _armchair(sp, 2 * T + 18, 6 * T - 2, "right")
    _armchair(sp, 9 * T + 14, 6 * T - 2, "left", color="#3f5a46")
    # the lounge: a sofa facing the coffee table, two armchairs, side tables with lamps, a globe
    sofa = make_ramp("#7a3b2e", n=5)
    sp.blob_shadow(28 * T, 16 * T - 4, 2 * T + 8, 5)
    _box(sp, 26 * T + 2, 15 * T - 22, 30 * T - 2, 15 * T - 4, sofa, 2)                            # back
    sp.fill(_m(sp, 26 * T + 2, 15 * T - 22, 30 * T - 2, 15 * T - 20), sofa[4])
    for k in range(3):
        _box(sp, 26 * T + 10 + k * 36, 15 * T - 8, 26 * T + 46 + k * 36, 16 * T - 8, sofa, 3)        # cushions
    _box(sp, 26 * T + 2, 15 * T - 12, 26 * T + 10, 16 * T - 4, sofa, 1)                             # arms
    _box(sp, 30 * T - 10, 15 * T - 12, 30 * T - 2, 16 * T - 4, sofa, 1)
    _box(sp, 26 * T + 30, 15 * T - 4, 26 * T + 44, 15 * T + 8, P["gold"], 3)                         # a cushion
    _armchair(sp, 24 * T + 18, 18 * T - 2, "right", color="#2f5a6a")
    _armchair(sp, 31 * T + 14, 18 * T - 2, "left", color="#2f5a6a")
    sp.blob_shadow(28 * T, 18 * T - 4, T + 4, 4)
    _box(sp, 27 * T + 2, 17 * T + 2, 29 * T - 2, 18 * T - 10, P["wood"], 3)                          # coffee table
    sp.fill(_m(sp, 27 * T + 2, 18 * T - 10, 29 * T - 2, 18 * T - 5), wd[2])
    sp.fill(ell_m(W, H, 27 * T + 22, 17 * T + 10, 5, 4), P["cream"][4])                               # teapot
    sp.fill(_m(sp, 27 * T + 27, 17 * T + 8, 27 * T + 31, 17 * T + 10), P["cream"][3])
    sp.fill(_m(sp, 28 * T + 6, 17 * T + 7, 28 * T + 22, 17 * T + 14), make_ramp(COVERS[3], n=5)[2])  # a book
    sp.fill(_m(sp, 28 * T + 6, 17 * T + 7, 28 * T + 22, 17 * T + 8), make_ramp(COVERS[3], n=5)[4])
    for lx in (25 * T + 14, 30 * T + 18):                                                          # side tables and lamps
        _box(sp, lx - 9, 15 * T - 8, lx + 9, 16 * T - 8, wd, 2)
        sp.fill(_m(sp, lx - 1, 15 * T - 24, lx + 1, 15 * T - 8), P["gold"][2])
        shade = poly_m(W, H, [(lx - 8, 15 * T - 24), (lx + 8, 15 * T - 24), (lx + 5, 15 * T - 34), (lx - 5, 15 * T - 34)])
        sp.fill(shade, P["cream"][3]); sp.fill(shade & (xx > lx + 2), P["cream"][2])
    _globe(sp, 32 * T + 12, 15 * T - 30)
    for (px, py, s) in ((T + 18, (ROOM_H - 1) * T - 2, 1), (W - T - 18, (ROOM_H - 1) * T - 2, 2),
                        (12 * T + 16, WH + 30, 3), (21 * T + 16, WH + 30, 4)):
        _plant(sp, px, py, seed=s, big=s < 3)

    # ---- bottom wall with the double doors in tiles 16-17, standing open
    sp.fill(_m(sp, 0, H - T, W, H), wd[1])
    sp.fill(_m(sp, 0, H - T, W, H - T + 5), wd[3]); sp.fill(_m(sp, 0, H - T, W, H - T + 1), wd[4])
    sp.fill(_m(sp, 16 * T, H - T, 18 * T, H), (252, 240, 206))
    sp.fill(_m(sp, 16 * T, H - T, 18 * T, H - T + 3), P["gold"][2])
    for side, x in ((-1, 16 * T), (1, 18 * T)):                                                   # the open leaves
        leaf = poly_m(W, H, [(x, H - T), (x + side * 14, H - T - 10), (x + side * 14, H - 6), (x, H)])
        sp.fill(leaf, wd[2]); sp.fill(leaf & ((yy % 8) == 0), wd[1])
        sp.fill(ell_m(W, H, x + side * 10, H - T / 2, 1.5, 1.5), P["gold"][4])
    mat = _m(sp, 16 * T + 8, H - T - 14, 18 * T - 8, H - T - 1)
    sp.fill(mat, P["wood"][2]); sp.bevel(mat, P["wood"][3], P["wood"][0])
    sp.paint(mat & ((xx + yy) % 4 < 2), np.full((H, W), 1), P["wood"])
    yd = H - T - 1 - yy
    spill = (yd >= 0) & (yd < 40) & (np.abs(xx - 17 * T) < 32 + yd * 0.6) & (bayer((H, W)) > yd / 40)
    blend(sp, spill & ~mat, (255, 244, 214), 0.2)

    # ---- light: moonlight through the window falls across the floor, mullion shadows and all
    floor = (yy >= WH) & (yy < H - T) & (xx >= T) & (xx < W - T)
    depth = (yy - WH) / (5.5 * T)
    shaft_x0 = 14 * T + 6 + (yy - WH) * 0.5
    shaft = floor & (depth >= 0) & (depth < 1) & (xx >= shaft_x0) & (xx < shaft_x0 + 6 * T - 12)
    u = (xx - shaft_x0) / (6 * T - 12)
    mull = (np.abs(u * 4 - np.round(u * 4)) < 0.025) | (np.abs((yy - WH) / 36 - np.round((yy - WH) / 36)) < 0.045)
    lit = shaft & ~mull & (bayer((H, W)) > depth * 0.95)
    blend(sp, lit, MOON, 0.2)
    blend(sp, lit & (depth < 0.45), MOON, 0.1)

    # warm pools: the fire, the candles, the reading lamps, the lounge lamps; cool ones under the lab screens
    bay = bayer((H, W))
    pools = [(5.5 * T, WH + 30, 3.8 * T, 1.8 * T, WARM, 0.2),
             (13.5 * T, 13.4 * T, 2.2 * T, 1.3 * T, WARM, 0.12), (20.5 * T, 13.4 * T, 2.2 * T, 1.3 * T, WARM, 0.12),
             (13.5 * T, 17.4 * T, 2.2 * T, 1.3 * T, WARM, 0.12), (20.5 * T, 17.4 * T, 2.2 * T, 1.3 * T, WARM, 0.12),
             (25.5 * T, 15.4 * T, 1.8 * T, 1.0 * T, WARM, 0.12), (30.5 * T, 15.4 * T, 1.8 * T, 1.0 * T, WARM, 0.12),
             (17 * T, 10.4 * T, 3.4 * T, 1.2 * T, WARM, 0.1)]
    for x0 in DESK_X:
        for row in ROWS[:2]:
            pools.append(((x0 + 2) * T, (row + 1.3) * T, 2.4 * T, 0.8 * T, SCREEN, 0.07))
    for sx in SCONCES:
        pools.append((sx * T, WH + 10, 1.4 * T, 0.6 * T, WARM, 0.1))
    for cx, cy, rx, ry, col, a in pools:
        dd = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
        blend(sp, floor & (dd < 0.55), col, a)
        blend(sp, floor & (dd >= 0.55) & (dd < 1) & (bay > (dd - 0.55) / 0.45), col, a * 0.6)

    # corners fall into shadow (stepped, no banding)
    d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H * 0.55) / (H * 0.62)) ** 2)
    q = np.floor(np.clip(d - 0.78, 0, 1) * 4 + bay * 0.5) / 4
    for k in (0.25, 0.5, 0.75, 1.0):
        blend(sp, (q >= k) & (q < k + 0.01), SHADOW_RGB, 0.11 * k * 2)
    return sp


# --------------------------------------------------------------------------- tall pieces
def stack(index):
    """A free-standing bookcase in the stacks: four tiles wide, a carved crest with a brass plaque,
    finials, four shelves mostly in the module's colour. index 7 is the reference shelf."""
    W, H = 4 * T, 116
    sp = Sprite(W, H)
    rng = np.random.default_rng(80 + index)
    wd = P["wood_dark"]
    ref = index >= len(COVERS)
    ramp = make_ramp("#7a5a3a" if ref else COVERS[index], n=5)
    sp.blob_shadow(W / 2, H - 3, W / 2 + 2, 6, alpha=90)
    x0, x1, y0, y1 = 4, W - 4, 26, H - 4
    _box(sp, x0 - 2, y0 - 8, x1 + 2, y0, wd, 3)                                                     # the top, from above
    sp.fill(_m(sp, x0 - 2, y0 - 8, x1 + 2, y0 - 6), wd[4])
    _box(sp, x0, y0, x1, y1, wd, 2)
    sp.fill(_m(sp, x0 + 6, y0 + 4, x1 - 6, y1 - 8), wd[0])
    top, bottom = y0 + 5, y1 - 9
    n = 4
    step = (bottom - top) / n
    for k in range(n):
        base = int(top + step * (k + 1)) - 2
        _books(sp, x0 + 7, x1 - 7, base, int(step) - 4, ramp, rng, neutral_every=0.55 if ref else 0.22)
        sp.fill(_m(sp, x0 + 6, base, x1 - 6, base + 3), wd[3]); sp.fill(_m(sp, x0 + 6, base, x1 - 6, base + 1), wd[4])
        blend(sp, _m(sp, x0 + 6, base + 3, x1 - 6, base + 5), SHADOW_RGB, 0.45)
    blend(sp, _m(sp, x0 + 6, y0 + 4, x1 - 6, y0 + 9), SHADOW_RGB, 0.5)
    for px in (x0, x1 - 6):                                                                         # carved posts
        _box(sp, px, y0, px + 6, y1, wd, 3)
        sp.fill(_m(sp, px + 2, y0 + 6, px + 3, y1 - 8), wd[1])
    _box(sp, x0 - 2, y1 - 8, x1 + 2, y1, wd, 2)                                                     # plinth
    sp.fill(_m(sp, x0 - 2, y1 - 8, x1 + 2, y1 - 7), wd[4])
    # crest: a pediment in the module's colour, a brass plaque and finials
    cx = W / 2
    ped = poly_m(W, H, [(cx - 36, y0 - 8), (cx, y0 - 24), (cx + 36, y0 - 8)])
    sp.fill(ped, wd[3]); sp.fill(ped & ~shift_down(ped), wd[4])
    inner = poly_m(W, H, [(cx - 27, y0 - 9), (cx, y0 - 20), (cx + 27, y0 - 9)])
    sp.fill(inner, wd[1] if ref else ramp[2])
    sp.fill(inner & ~shift_down(inner), wd[1] if ref else ramp[4])
    plaque = _m(sp, cx - 13, y0 - 8, cx + 13, y0 + 1)
    sp.fill(plaque, P["gold"][3]); sp.bevel(plaque, P["gold"][4], P["gold"][1])
    marks = 0 if ref else index + 1                                                                 # tally marks for the number
    for k in range(marks):
        mx = int(cx - (marks * 3) / 2 + k * 3 + 1)
        sp.fill(_m(sp, mx, y0 - 6, mx + 1, y0 - 1), wd[1])
    if ref:
        sp.fill(_m(sp, cx - 7, y0 - 4, cx + 7, y0 - 3), wd[1])
    for fx in (x0 + 1, x1 - 5):
        sp.fill(ell_m(W, H, fx + 2, y0 - 12, 3, 3), P["gold"][3]); sp.px(fx + 1, y0 - 14, P["gold"][5])
        sp.fill(_m(sp, fx + 1, y0 - 10, fx + 4, y0 - 8), P["gold"][2])
    if not ref:                                                                                     # a hanging banner
        bx = x1 - 3
        ban = poly_m(W, H, [(bx, y0 + 2), (bx + 5, y0 + 2), (bx + 5, y0 + 28), (bx + 2.5, y0 + 23), (bx, y0 + 28)])
        sp.fill(ban, ramp[3]); sp.fill(ban & (np.mgrid[0:H, 0:W][1] == bx), ramp[4])
        sp.fill(_m(sp, bx - 1, y0 + 1, bx + 6, y0 + 3), P["gold"][3])
    else:                                                                                           # the rolling ladder
        for lx in (x0 + 20, x0 + 32):
            sp.fill(line_m(W, H, [(lx, y0 - 6), (lx + 12, y1)], 2), P["wood"][3])
        for k in range(8):
            ly = y0 + k * 11
            f = (ly - y0 + 6) / (y1 - y0 + 6)
            sp.fill(line_m(W, H, [(x0 + 20 + 12 * f, ly), (x0 + 32 + 12 * f, ly)], 1), P["wood"][2])
    sp.outline(0.3)
    return sp


def pc_desk(pair, frame=0):
    """A lab desk: four tiles wide, two computers (modules 2*pair and 2*pair+1), keyboards and a mug.
    Frames scroll the code on the screens. The eighth slot is a printer."""
    W, H = 4 * T, 92
    sp = Sprite(W, H)
    wd = P["wood_dark"]
    sp.blob_shadow(W / 2, H - 3, W / 2 + 2, 5, alpha=80)
    _box(sp, 2, H - 44, W - 2, H - 30, P["wood"], 3)
    sp.fill(_m(sp, 2, H - 44, W - 2, H - 42), P["wood"][4])
    _box(sp, 6, H - 30, W - 6, H - 6, wd, 2)
    for px0 in (10, W // 2 + 4):
        pan = _m(sp, px0, H - 26, px0 + W // 2 - 18, H - 10)
        sp.fill(pan, wd[1]); sp.bevel(pan, wd[0], wd[3])
        sp.fill(_m(sp, px0 + W // 4 - 12, H - 19, px0 + W // 4 - 6, H - 17), P["gold"][3])
    for lx in (4, W - 8):
        sp.fill(_m(sp, lx, H - 30, lx + 4, H - 2), wd[1])
    for k in range(2):
        i = pair * 2 + k
        cx = 32 + 64 * k
        if i >= len(COVERS):                                                                       # the printer
            pr = _m(sp, cx - 20, H - 66, cx + 20, H - 44)
            sp.fill(pr, P["stone"][4]); sp.bevel(pr, P["stone"][5], P["stone"][2])
            sp.fill(_m(sp, cx - 14, H - 72, cx + 14, H - 66), P["cream"][4])
            sp.fill(_m(sp, cx - 16, H - 58, cx + 16, H - 56), P["stone"][1])
            sp.fill(_m(sp, cx + 12, H - 64, cx + 16, H - 62), (120, 240, 160) if frame % 2 == 0 else (60, 120, 80))
            sp.fill(_m(sp, cx - 12, H - 50, cx + 12, H - 44), P["cream"][3])
            continue
        ramp = make_ramp(COVERS[i], n=5)
        sp.fill(_m(sp, cx - 3, H - 52, cx + 3, H - 42), P["metal_dark"][2])
        sp.fill(_m(sp, cx - 10, H - 44, cx + 10, H - 41), P["metal_dark"][3])
        bez = _m(sp, cx - 24, 6, cx + 24, H - 50)
        sp.fill(bez, P["metal_dark"][1]); sp.bevel(bez, P["metal_dark"][3], P["metal_dark"][0])
        sp.fill(_m(sp, cx - 20, 10, cx + 20, H - 56), (18, 46, 46))
        for row, ly in enumerate(range(14, H - 60, 4)):
            seed = row + frame + i * 5
            ln = int(6 + (np.sin(seed * 1.7) + 1) * 9)
            ind = 2 * int((np.cos(seed * 0.9) + 1) * 1.5)
            col = (88, 214, 150) if seed % 3 else (240, 200, 110)
            sp.fill(_m(sp, cx - 16 + ind, ly, min(cx + 16, cx - 16 + ind + ln), ly + 2), col)
        if frame % 2 == 0:                                                                        # the cursor blinks
            sp.fill(_m(sp, cx - 16, H - 63, cx - 13, H - 61), (220, 255, 240))
        sp.fill(_m(sp, cx - 20, 10, cx + 20, 12), (120, 240, 200))
        sp.fill(_m(sp, cx - 24, H - 54, cx + 24, H - 50), ramp[2])                                 # module stripe
        kb = _m(sp, cx - 16, H - 40, cx + 16, H - 33)
        sp.fill(kb, P["stone"][4]); sp.bevel(kb, P["stone"][5], P["stone"][2])
        for kx in range(cx - 14, cx + 14, 4):
            sp.fill(_m(sp, kx, H - 38, kx + 3, H - 37), P["stone"][2])
            sp.fill(_m(sp, kx + 1, H - 35, kx + 4, H - 34), P["stone"][2])
        sp.fill(ell_m(W, H, cx + 22, H - 37, 3, 2), P["stone"][4])                                  # mouse
        soft_glow(sp, cx, 24, 32, 26, SCREEN, 24, tiers=2)
    sp.fill(_m(sp, 60, H - 49, 67, H - 42), P["red"][3]); sp.fill(_m(sp, 67, H - 48, 69, H - 45), P["red"][2])   # mug
    sp.outline(0.3)
    return sp


def pip_desk():
    """Pip's librarian's desk: a curved front of polished wood with brass trim, six tiles wide,
    with a bell, a banker's lamp, an inkwell and quill, an open ledger and a stack of returns."""
    W, H = 6 * T, 86
    sp = Sprite(W, H)
    wd = P["wood_dark"]
    yy, xx = np.mgrid[0:H, 0:W]
    cx = W / 2
    sp.blob_shadow(cx, H - 6, W / 2, 8, alpha=90)
    cy = H - 56
    outer = ell_m(W, H, cx, cy, W / 2 - 2, 46)
    front = outer & (yy >= cy) & (yy < H - 6)
    sp.fill(front, wd[2])
    sp.fill(front & ((xx.astype(int) - int(cx)) % 24 == 0), wd[1])
    sp.fill(front & ((xx.astype(int) - int(cx)) % 24 == 1), wd[3])
    sp.fill(front & (yy >= H - 13), wd[1])
    sp.fill(front & (yy == H - 40), P["gold"][3])
    top = ell_m(W, H, cx, cy, W / 2 - 2, 22) & (yy < cy + 6)
    sp.fill(top, P["wood"][3])
    sp.fill(top & ~shift_down(top), P["wood"][4])
    sp.fill(top & ~ell_m(W, H, cx, cy, W / 2 - 5, 19), P["gold"][2])
    blend(sp, ell_m(W, H, cx, cy - 4, W / 2 - 40, 10), (255, 230, 190), 0.12)
    for k in range(4):                                                                             # a stack of returns
        col = make_ramp(COVERS[(k * 3) % 7], n=5)
        ox, oy = 22 + (k % 2) * 2, cy - 2 - k * 5
        sp.fill(_m(sp, ox, oy - 5, ox + 26, oy), col[2]); sp.fill(_m(sp, ox, oy - 5, ox + 26, oy - 4), col[4])
        sp.fill(_m(sp, ox + 23, oy - 4, ox + 25, oy - 1), P["cream"][4])
    sp.fill(ell_m(W, H, 66, cy - 4, 7, 6) & (yy < cy - 1), P["gold"][3])                             # bell
    sp.fill(ell_m(W, H, 64, cy - 7, 2, 2), P["gold"][5]); sp.fill(_m(sp, 58, cy - 2, 75, cy), P["gold"][1])
    lx = W - 50                                                                                     # banker's lamp
    sp.fill(_m(sp, lx - 1, cy - 20, lx + 1, cy - 2), P["gold"][2])
    shade = poly_m(W, H, [(lx - 11, cy - 20), (lx + 11, cy - 20), (lx + 7, cy - 28), (lx - 7, cy - 28)])
    sp.fill(shade, P["leaf_pine"][3]); sp.fill(_m(sp, lx - 7, cy - 28, lx + 7, cy - 26), P["leaf_pine"][5])
    sp.fill(_m(sp, lx - 9, cy - 3, lx + 9, cy), P["gold"][3])
    book = poly_m(W, H, [(cx + 6, cy - 4), (cx + 20, cy - 7), (cx + 34, cy - 4), (cx + 34, cy + 5), (cx + 20, cy + 2), (cx + 6, cy + 5)])
    sp.fill(book, P["cream"][4]); sp.fill(line_m(W, H, [(cx + 20, cy - 7), (cx + 20, cy + 2)], 1), P["cream"][1])
    for ly in (cy - 2, cy + 1):
        sp.fill(_m(sp, cx + 9, ly, cx + 18, ly + 1), P["cream"][1]); sp.fill(_m(sp, cx + 22, ly, cx + 31, ly + 1), P["cream"][1])
    sp.fill(ell_m(W, H, cx - 14, cy, 4, 3), P["ink"][1])                                             # inkwell and quill
    sp.fill(line_m(W, H, [(cx - 14, cy - 2), (cx - 6, cy - 18)], 1), P["cream"][4])
    sp.fill(line_m(W, H, [(cx - 12, cy - 6), (cx - 7, cy - 16)], 2), P["cream"][3])
    sp.outline(0.3)
    soft_glow(sp, lx, cy - 6, 34, 22, WARM, 36, tiers=3)
    return sp


def table(variant=0):
    """A reading table: green banker's lamp, open books, two chairs tucked in."""
    W, H = 3 * T, 72
    sp = Sprite(W, H)
    wd = P["wood_dark"]
    rng = np.random.default_rng(60 + variant)
    sp.blob_shadow(W / 2, H - 4, W / 2, 6, alpha=80)
    seat = P["red"] if variant == 0 else P["leaf_pine"]
    for cx in (22, 74):                                                                             # chair backs
        back = _m(sp, cx - 10, 10, cx + 10, 30)
        sp.fill(back, wd[2]); sp.bevel(back, wd[4], wd[0])
        sp.fill(_m(sp, cx - 7, 14, cx + 7, 26), seat[2])
        for k in range(3):
            sp.fill(_m(sp, cx - 5 + k * 5, 15, cx - 4 + k * 5, 25), seat[1])
    top = _m(sp, 2, 26, W - 2, 50)
    sp.fill(top, P["wood"][3]); sp.bevel(top, P["wood"][4], P["wood"][1])
    sp.fill(_m(sp, 2, 50, W - 2, 58), wd[2]); sp.fill(_m(sp, 2, 50, W - 2, 51), wd[3])
    for lx in (6, W - 10):
        sp.fill(_m(sp, lx, 58, lx + 4, H - 4), wd[1])
    bx = 30 if variant == 0 else 12
    book = poly_m(W, H, [(bx, 34), (bx + 14, 32), (bx + 28, 34), (bx + 28, 44), (bx + 14, 42), (bx, 44)])
    sp.fill(book, P["cream"][4]); sp.fill(line_m(W, H, [(bx + 14, 32), (bx + 14, 42)], 1), P["cream"][1])
    for ly in (36, 39):
        sp.fill(_m(sp, bx + 3, ly, bx + 12, ly + 1), P["cream"][1]); sp.fill(_m(sp, bx + 16, ly, bx + 25, ly + 1), P["cream"][1])
    for k in range(int(rng.integers(2, 4))):                                                       # a few closed books
        col = make_ramp(COVERS[int(rng.integers(0, 7))], n=5)
        ox = (6 if variant == 0 else 46) + k
        sp.fill(_m(sp, ox, 44 - k * 4, ox + 18, 48 - k * 4), col[2]); sp.fill(_m(sp, ox, 44 - k * 4, ox + 18, 45 - k * 4), col[4])
    lx = 80 if variant == 0 else 78
    sp.fill(_m(sp, lx - 1, 22, lx + 1, 36), P["gold"][2])
    shade = poly_m(W, H, [(lx - 9, 22), (lx + 9, 22), (lx + 5, 14), (lx - 5, 14)])
    sp.fill(shade, P["leaf_pine"][3]); sp.fill(_m(sp, lx - 5, 14, lx + 5, 16), P["leaf_pine"][5])
    sp.fill(_m(sp, lx - 5, 35, lx + 5, 37), P["gold"][3])
    sp.outline(0.3)
    soft_glow(sp, lx, 28, 30, 18, WARM, 34, tiers=3)
    return sp


# --------------------------------------------------------------------------- animated overlays
def fire_sheet(frames=6):
    """The flames in the hearth, 80x48 a frame (the logs are in the room)."""
    fw, fh = 80, 48
    sheet = Image.new("RGBA", (fw * frames, fh))
    for f in range(frames):
        sp = Sprite(fw, fh)
        soft_glow(sp, fw / 2, fh - 10, 38, 22, (255, 150, 60), 40, tiers=3)
        for cx, hgt, wid, sd in ((fw / 2 - 15, 22, 14, 0.0), (fw / 2 + 14, 20, 13, 1.7), (fw / 2, 32, 18, 3.1)):
            paint_flame(sp, cx, fh - 6, hgt + 3 * np.sin(f * 2 * np.pi / frames + sd), wid, f * 4 / frames, seed=sd)
        sparks(sp, fw / 2, fh - 6, 26, 18, f, seed=3, n=5)
        sheet.alpha_composite(sp.image(), (f * fw, 0))
    return sheet


def glow_sprite():
    sp = Sprite(64, 64)
    soft_glow(sp, 32, 32, 32, 32, WARM, 70, tiers=4)
    return sp


def fly_sheet():
    """Books that fly around the room flapping their covers: three colours, four frames each, 24x20."""
    fw, fh = 24, 20
    cols = [COVERS[0], COVERS[2], COVERS[4]]
    sheet = Image.new("RGBA", (fw * 4, fh * len(cols)))
    for row, c in enumerate(cols):
        r = make_ramp(c, n=5)
        for f in range(4):
            sp = Sprite(fw, fh)
            lift = (0, 3, 6, 3)[f]
            cx, cy = fw / 2, 12
            pages = poly_m(fw, fh, [(cx - 6, cy - 1), (cx, cy + 1), (cx + 6, cy - 1), (cx + 6, cy + 2), (cx, cy + 4), (cx - 6, cy + 2)])
            sp.fill(pages, P["cream"][4])
            sp.fill(pages & (np.mgrid[0:fh, 0:fw][0] >= cy + 2), P["cream"][2])
            for side in (-1, 1):
                tip_x, tip_y = cx + side * (11 - lift * 0.6), cy - 1 - lift
                cov = poly_m(fw, fh, [(cx, cy + 1), (cx + side, cy - 1), (tip_x, tip_y), (tip_x, tip_y + 3), (cx + side, cy + 4)])
                sp.fill(cov, r[2] if side < 0 else r[3])
                sp.fill(line_m(fw, fh, [(cx + side, cy - 1), (tip_x, tip_y)], 1), r[4])
                sp.px(tip_x - side * 2, tip_y + 1, P["gold"][3])
            sp.fill(_m(sp, cx - 1, cy - 1, cx + 1, cy + 5), r[1])
            sp.outline(0.32)
            sheet.alpha_composite(sp.image(), (f * fw, row * fh))
    return sheet


# --------------------------------------------------------------------------- export
def export(root: Path):
    """Write every PNG and return their manifest entries (frame sizes at 1x, as the game reads them)."""
    out = root / "public" / "assets" / "arena"
    still = {"still": {"row": 0, "frames": 1, "fps": 0}}
    entries = {}

    def save(name, im, anims=None, frames=1, rows=1):
        im.save(out / f"{name}.png")
        entries[name] = {"src": f"/assets/arena/{name}.png", "frameW": im.width // 2 // frames, "frameH": im.height // 2 // rows,
                         "sheetW": im.width // 2, "sheetH": im.height // 2, "anims": anims or still}

    save("library-room", room().image())
    for i in range(8):
        save(f"library-stack-{i}", stack(i).image())
    for d in range(4):
        frames = [pc_desk(d, f).image() for f in range(4)]
        sheet = Image.new("RGBA", (frames[0].width * 4, frames[0].height))
        for f, im in enumerate(frames):
            sheet.alpha_composite(im, (f * im.width, 0))
        save(f"library-pcdesk-{d}", sheet, {"idle": {"row": 0, "frames": 4, "fps": 3}}, frames=4)
    save("library-pipdesk", pip_desk().image())
    save("library-table-0", table(0).image())
    save("library-table-1", table(1).image())
    save("library-fire", fire_sheet(), {"burn": {"row": 0, "frames": 6, "fps": 9}}, frames=6)
    save("library-glow", glow_sprite().image())
    save("library-flybook", fly_sheet(), {f"fly{r}": {"row": r, "frames": 4, "fps": 9} for r in range(3)}, frames=4, rows=3)
    for stale in ("library-desk", "library-counter", "library-table"):
        p = out / f"{stale}.png"
        if p.exists():
            p.unlink()
    return entries


def update_manifest(root: Path, entries):
    """Swap the Library's entries in manifest.extra.json without re-running the whole world export."""
    import json
    path = root / "src" / "arena" / "sprites" / "manifest.extra.json"
    data = json.loads(path.read_text(encoding="utf8"))
    sprites = {k: v for k, v in data["sprites"].items() if not k.startswith("library-")}
    sprites.update(entries)
    data["sprites"] = sprites
    path.write_text(json.dumps(data), encoding="utf8")


if __name__ == "__main__":
    here = Path(__file__).resolve().parent.parent
    update_manifest(here, export(here))
