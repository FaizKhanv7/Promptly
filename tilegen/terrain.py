"""Terrain: seamless ground, dual-grid water/path autotiles, cliffs, bridges.

All 32x32. Repeating tiles are built from PERIODIC noise (period == tile) and
every stamp wraps around the edges, so they tile with zero visible seams.

Dual-grid: water/path tiles are drawn on the VERTEX grid. Tile bits are the
four surrounding cells: 1=NW 2=NE 4=SE 8=SW. 15 tiles per material give smooth,
organic shorelines and path edges with no corner special-casing.
"""
from __future__ import annotations

import numpy as np

from .engine import (Sprite, bayer, dilate, ell_m, fbm, line_m, poly_m, rect_m, shade_idx,
                     shift, tnoise)
from .palette import P, SHADOW

T = 32
BIOMES = {"green": "grass_green", "shard": "grass_shard", "amber": "grass_amber",
          "ember": "grass_ember", "breach": "grass_breach",
          "ice": "grass_ice", "steel": "grass_steel", "sanctum": "grass_sanctum"}
PLATED = ("steel", "sanctum")

FLOWER_COLORS = {
    "green": [(244, 240, 228), (244, 143, 178), (248, 214, 92), (150, 172, 255)],
    "shard": [(255, 226, 120), (120, 230, 222), (255, 160, 220), (240, 240, 255)],
    "amber": [(255, 236, 160), (255, 140, 80), (255, 250, 220), (214, 120, 232)],
    "ember": [(255, 190, 90), (255, 120, 60), (255, 230, 170), (255, 90, 90)],
    "breach": [(150, 230, 255), (120, 160, 255), (220, 240, 255), (96, 220, 200)],
    "ice": [(240, 250, 255), (170, 220, 255), (255, 255, 255), (190, 235, 245)],
    "steel": [(110, 230, 240), (255, 150, 60), (190, 200, 220), (110, 230, 240)],
    "sanctum": [(150, 240, 245), (230, 220, 250), (255, 255, 255), (170, 150, 220)],
}


# ------------------------------------------------------------------ ground
def _stamp(a, x, y, rows, wrap):
    """rows: list of (dy, [(dx, rgb)...]). Wraps when `wrap` so tiles stay seamless."""
    h, w = a.shape[:2]
    for dy, cols in rows:
        for dx, col in cols:
            px, py = x + dx, y + dy
            if wrap:
                a[py % h, px % w] = (*col, 255)
            elif 0 <= px < w and 0 <= py < h:
                a[py, px] = (*col, 255)


def _plate_overlay(idx, ramp, biome, seed):
    """Riveted steel plates (Undercity) or staggered pale flagstones (Sanctum) over the tone field."""
    h, w = idx.shape
    yy, xx = np.mgrid[0:h, 0:w]
    big = fbm(w, h, max(2, w // 360), max(2, h // 360), seed + 77, 2) > 0.5          # zones of larger plates
    pw0, ph0 = (16, 16) if biome == "steel" else (30, 18)
    pw = np.where(big, pw0 * 2, pw0)
    ph = np.where(big, ph0 * 2, ph0)
    row = yy // ph
    off = np.where(biome == "sanctum", (row % 2) * (pw // 2), 0)
    col = (xx + off) // pw
    px, py = (xx + off) % pw, yy % ph
    var = (row * 7 + col * 13 + seed + big * 3) % 5
    tone = idx + np.where(var == 0, -1, np.where(var == 4, 1, 0))
    tone = np.where(((px == 1) & (py > 0)) | ((py == 1) & (px > 0)), idx + 1, tone)
    tone = np.where((px == pw - 1) | (py == ph - 1), idx - 1, tone)
    tone = np.where((px == 0) | (py == 0), idx - 2, tone)
    if biome == "steel":
        grate = (var == 2) & (px > 3) & (px < 12) & (py > 3) & (py < 12) & (px % 2 == 0)
        tone = np.where(grate, idx - 2, tone)
        for rx_, ry_ in ((3, 3), (pw - 4, 3), (3, ph - 4), (pw - 4, ph - 4)):
            tone = np.where((px == rx_) & (py == ry_), idx + 2, tone)
    return ramp.arr[np.clip(tone, 0, ramp.n - 1)].copy()


def paint_ground(w, h, biome, seed=1, wrap=True, flowers=0.0, tuft_density=0.34, region=None):
    """RGBA ground for one biome. `flowers` = flower density (0 = none)."""
    ramp = P[BIOMES[biome]]
    rng = np.random.default_rng(seed)
    cx, cy = max(2, round(w / 72)), max(2, round(h / 72))
    f = 0.62 * fbm(w, h, cx, cy, seed, 3) + 0.38 * fbm(w, h, cx * 3, cy * 3, seed + 5, 2)
    z = (f - f.mean()) / (f.std() + 1e-6)
    z = z + 0.30 * bayer((h, w), n=8)
    idx = np.full((h, w), 3, np.int16)
    idx[z < -1.2] = 2
    idx[z < -2.0] = 1
    idx[z > 0.90] = 4
    idx[z > 2.0] = 5
    if biome in PLATED:
        return _plate_overlay(idx, ramp, biome, seed)
    a = ramp.arr[idx].copy()

    cell = 8
    for gy in range(0, h, cell):
        for gx in range(0, w, cell):
            if rng.random() > tuft_density * 0.8 + 0.12 * (z[min(gy, h - 1), min(gx, w - 1)] > 0.3):
                continue
            x = gx + int(rng.integers(1, cell - 1))
            y = gy + int(rng.integers(2, cell))
            base = int(idx[y % h, x % w])
            dark, lite = ramp[base - 1], ramp[base + 1]
            if biome == "breach":
                rows = [(0, [(0, dark)]), (-1, [(1, lite)]), (-2, [(2, lite)])]
            elif biome == "ember":
                rows = [(0, [(-1, dark), (0, dark)]), (-1, [(0, lite)])]
            else:
                rows = [(0, [(-1, dark), (0, dark), (1, dark)]), (-1, [(-1, lite), (1, lite)]), (-2, [(0, lite)])]
            _stamp(a, x, y, rows, wrap)
    if biome in ("green", "amber"):
        for _ in range(int(w * h / 900)):
            _stamp(a, int(rng.integers(0, w)), int(rng.integers(0, h)), [(0, [(0, (226, 232, 212))])], wrap)
    if flowers > 0:
        fz = fbm(w, h, cx * 2, cy * 2, seed + 91, 2)
        cols = FLOWER_COLORS[biome]
        for _ in range(int(w * h * flowers / 100)):
            x, y = int(rng.integers(0, w)), int(rng.integers(0, h))
            if fz[y, x] < 0.52:
                continue
            c = cols[int(rng.integers(0, len(cols)))]
            _stamp(a, x, y, [(0, [(0, c)]), (-1, [(0, c)]), (1, [(0, c)]), (0, [(-1, c), (1, c)])], wrap)
            _stamp(a, x, y, [(0, [(0, (255, 214, 90))])], wrap)
    if biome == "shard":                                           # gold sparkles
        for _ in range(int(w * h / 420)):
            _stamp(a, int(rng.integers(0, w)), int(rng.integers(0, h)), [(0, [(0, (255, 226, 120))])], wrap)
    if biome == "breach":                                          # slanted rain marks
        for _ in range(int(w * h / 260)):
            x, y = int(rng.integers(0, w)), int(rng.integers(0, h))
            _stamp(a, x, y, [(0, [(0, ramp[4])]), (1, [(-1, ramp[3])])], wrap)
    if biome == "ember":                                           # ash flecks + tiny embers
        for _ in range(int(w * h / 300)):
            x, y = int(rng.integers(0, w)), int(rng.integers(0, h))
            _stamp(a, x, y, [(0, [(0, ramp[0] if rng.random() > .25 else (240, 130, 60))])], wrap)
    return a


def grass_tile(biome, variant=0):
    return Sprite_from(paint_ground(T, T, biome, seed=11 + variant * 7 + hash(biome) % 50,
                                    flowers=0.0 if variant < 2 else 1.1,
                                    tuft_density=(0.22, 0.34, 0.30, 0.42)[variant % 4]))


def Sprite_from(arr):
    s = Sprite(arr.shape[1], arr.shape[0])
    s.a = arr.astype(np.uint8)
    return s


# ------------------------------------------------------------------ dual-grid fields
def _edge_field(bits, seed, warp=0.22):
    """Signed field >0 inside material. Depends only on shared corners + a periodic warp."""
    nw, ne, se, sw = (1.0 if bits & b else -1.0 for b in (1, 2, 4, 8))
    yy, xx = np.mgrid[0:T, 0:T]
    u, v = (xx + 0.5) / T, (yy + 0.5) / T
    e = (nw * (1 - u) + ne * u) * (1 - v) + (sw * (1 - u) + se * u) * v
    wv = (fbm(T, T, 2, 2, seed, 2) - 0.5) * 2 * warp
    return e + wv


def water_tile(bits, frame=0, kind="river"):
    """Natural shoreline: ragged edge, wandering sand strip, pebbles, foam, shallows,
    dark ripple dashes and slanted light streaks. Periodic, so neighbours match."""
    e = _edge_field(bits, 5, warp=0.34)
    e = e + (fbm(T, T, 4, 4, 6, 2) - 0.5) * 0.24 + (tnoise(T, T, 8, 8, 77) - 0.5) * 0.09 + (tnoise(T, T, 16, 16, 78) - 0.5) * 0.04
    sandw = 0.11 + 0.20 * fbm(T, T, 2, 2, 31, 2)                    # strip width wanders along the shore
    water, shallow, sand = P["water_shard" if kind == "shard" else "water"], P["shallow"], P["sand"]
    gy, gx = np.gradient(e)
    shaded = (gx + gy) > 0                                           # land up-left shades the water
    a = np.zeros((T, T, 4), np.uint8)
    yy, xx = np.mgrid[0:T, 0:T]
    bay = bayer((T, T), n=8) + 0.5
    # ---- land side
    depth = np.clip(-e / sandw, 0, 2)
    on_sand = (e <= 0) & (depth < 1.0)
    idx = np.where(depth < 0.22, 1, np.where(depth < 0.55, 2, 3))
    idx = np.where((depth >= 0.55) & (depth < 0.8) & ~shaded, 4, idx)
    a[on_sand] = sand.arr[idx][on_sand]
    speck = (e <= 0) & (depth >= 0.85) & (depth < 1.25) & (bay > (depth - 0.85) / 0.4)   # sand fading into grass
    a[speck & (a[..., 3] == 0)] = sand.arr[3]
    peb = tnoise(T, T, 16, 16, 91)
    a[on_sand & (peb > 0.80) & (depth > 0.3)] = sand.arr[4]
    a[on_sand & (peb < 0.16) & (depth > 0.3)] = sand.arr[1]
    a[(e <= 0) & (e > -0.03)] = (*sand[0], 255)                      # wet rim
    # ---- water side
    w = e > 0
    n1 = np.roll(fbm(T, T, 2, 2, 19, 3), frame * 8, axis=0)
    idx = np.where(n1 > 0.68, 2, np.where(n1 < 0.30, 4, 3))
    body = water.arr[np.clip(idx, 0, water.n - 1)]
    a[w] = body[w]
    sh = (e > 0) & (e <= 0.17)
    band = np.where(e < 0.17 * (0.55 + 0.45 * (bay)), 3, 2)           # shallows dither into deeper water
    a[sh] = shallow.arr[band][sh]
    a[sh & shaded] = water.arr[3][None, :][0] if False else a[sh & shaded]
    a[(e > 0) & (e <= 0.05) & shaded] = water.arr[2]                  # shadow tucked under the bank
    foam = tnoise(T, T, 12, 12, 55)
    a[(e > 0) & (e <= 0.05) & ~shaded & (foam > 0.42)] = (*shallow[4], 255)
    # ---- ripples: dark dashes + slanted light streaks, scrolling with `frame`
    rng = np.random.default_rng(23)
    for _ in range(6):
        x, y, ln = int(rng.integers(0, T)), (int(rng.integers(0, T)) + frame * 8) % T, int(rng.integers(3, 6))
        for k in range(ln):
            px, py = (x + k) % T, y
            if e[py, px] > 0.24:
                a[py, px] = (*water[1], 255)
    for _ in range(5):
        x, y, ln = int(rng.integers(0, T)), (int(rng.integers(0, T)) + frame * 8) % T, int(rng.integers(4, 8))
        for k in range(ln):
            px, py = (x + k) % T, (y + k // 3) % T
            if e[py, px] > 0.24:
                a[py, px] = (*water[5], 255)
    return Sprite_from(a)


def paver_pattern(seed=3):
    """32x32 periodic cobbles: 16x8 staggered bricks with per-stone tone + bevel."""
    r = P["paver"]
    rng = np.random.default_rng(seed)
    tones = rng.integers(2, 4, size=(4, 2))
    a = np.zeros((T, T, 4), np.uint8)
    for y in range(T):
        row = y // 8
        py = y % 8
        for x in range(T):
            bx = ((x + (row % 2) * 8) % T) // 16
            px = (x + (row % 2) * 8) % 16
            t = int(tones[row, bx])
            if px == 0 or py == 0:
                col = r[0]                                   # mortar
            else:
                col = r[t]
                if py == 1 and px > 1:
                    col = r[min(t + 1, r.n - 1)]            # top-left light
                if px == 1 and py > 1:
                    col = r[min(t + 1, r.n - 1)]
                if py == 7 or px == 15:
                    col = r[max(t - 1, 1)]                   # bottom-right shade
                if px == 1 and py == 1:
                    col = r[min(t + 2, r.n - 1)]
            a[y, x] = (*col, 255)
    # cracks and moss in the mortar
    for _ in range(3):
        x, y = int(rng.integers(2, 28)), int(rng.integers(2, 28))
        a[y, x] = (*r[1], 255)
        a[(y + 1) % T, (x + 1) % T] = (*r[1], 255)
    for _ in range(3):
        x, y = int(rng.integers(0, T)), (int(rng.integers(0, 4)) * 8) % T
        a[y, x] = (*P["grass_green"][3], 255)
    return a


def deck_pattern(seed=5):
    """32x32 periodic metal deck: 16x16 riveted plates, beveled, some with a teal light strip."""
    r = P["metal"]
    rng = np.random.default_rng(seed)
    tone = rng.integers(2, 4, size=(2, 2))
    a = np.zeros((T, T, 4), np.uint8)
    for y in range(T):
        for x in range(T):
            px, py, bx, by = x % 16, y % 16, x // 16, y // 16
            t = int(tone[by, bx])
            col = r[t]
            if px == 0 or py == 0:
                col = r[0]
            elif px == 1 or py == 1:
                col = r[min(t + 2, r.n - 1)]
            elif px == 15 or py == 15:
                col = r[max(t - 1, 1)]
            a[y, x] = (*col, 255)
    for bx in (0, 16):
        for by in (0, 16):
            for dx, dy in ((3, 3), (12, 3), (3, 12), (12, 12)):
                a[by + dy, bx + dx] = (*r[5], 255)
                a[by + dy + 1, bx + dx + 1] = (*r[0], 255)
    for x in range(20, 28):                                    # light strip on one plate
        a[8, x] = (*P["crystal_teal"][3], 255)
    for _ in range(6):
        a[int(rng.integers(0, T)), int(rng.integers(0, T))] = (*r[1], 255)
    return a


_PATTERNS = {}


def path_tile(bits, material="pavers"):
    if material not in _PATTERNS:
        _PATTERNS[material] = paver_pattern() if material == "pavers" else deck_pattern()
    _PAVER = _PATTERNS[material]
    e = _edge_field(bits, 9, warp=0.2) + (tnoise(T, T, 8, 8, 12) - 0.5) * 0.07
    r = P["paver"] if material == "pavers" else P["metal"]
    gy, gx = np.gradient(e)
    shadowside = (gx + gy) > 0
    a = np.zeros((T, T, 4), np.uint8)
    inside = e > 0.02
    a[inside] = _PAVER[inside]
    rim = (e > 0.02) & (e <= 0.11)
    a[rim & ~shadowside] = (*r[4], 255)                      # lit kerb (top-left edges)
    a[rim & shadowside] = (*r[1], 255)                       # shaded kerb
    ring = (e > -0.05) & (e <= 0.02)
    a[ring] = (*P["ink"][1], 255)                            # outline
    cast = (e > -0.16) & (e <= -0.05) & (gx + gy < 0)        # soft drop shadow on the grass
    a[cast & (a[..., 3] == 0)] = (*SHADOW, 70)
    return Sprite_from(a)


# ------------------------------------------------------------------ cliffs
def voronoi(w, h, cx, cy, seed, stretch=1.0):
    """Periodic Voronoi: (cell id, crack mask). Cracked-stone facets that wrap."""
    rng = np.random.default_rng(seed)
    pts = np.array([((i + rng.uniform(0.15, 0.85)) * w / cx, (j + rng.uniform(0.15, 0.85)) * h / cy)
                    for j in range(cy) for i in range(cx)])
    yy, xx = np.mgrid[0:h, 0:w]
    best = np.full((h, w), 1e9)
    second = np.full((h, w), 1e9)
    bid = np.zeros((h, w), int)
    for k, (px, py) in enumerate(pts):
        d = np.full((h, w), 1e9)
        for ox in (-w, 0, w):
            for oy in (-h, 0, h):
                d = np.minimum(d, np.hypot(xx + 0.5 - px - ox, (yy + 0.5 - py - oy) * stretch))
        closer = d < best
        second = np.where(closer, best, np.minimum(second, d))
        bid = np.where(closer, k, bid)
        best = np.where(closer, d, best)
    return bid, (second - best) < 1.15, rng.random(len(pts))


def cliff_tile(mask):
    """mask bits: 1=N 2=E 4=S 8=W neighbours that are also cliff."""
    n, e, s, w_ = (bool(mask & b) for b in (1, 2, 4, 8))
    r = P["cliff"]
    sp = Sprite(T, T)
    top = 0 if n else 4
    cap_bot = T if s else 17
    x0 = 0 if w_ else 2
    x1 = T if e else T - 2
    cap = rect_m(T, T, x0, top, x1, cap_bot)
    face = np.zeros((T, T), bool) if s else rect_m(T, T, x0, cap_bot, x1, T)
    for cx_, cy_, openc in ((x0, top, not n and not w_), (x1 - 1, top, not n and not e),
                            (x0, cap_bot - 1, not s and not w_ and False), (x1 - 1, cap_bot - 1, False)):
        if openc:
            cap[cy_, cx_] = False
    yy, xx = np.mgrid[0:T, 0:T]
    # plateau: big cracked slabs, lit top-left
    bid, crack, tone = voronoi(T, T, 3, 3, 7)
    cidx = np.where(tone[bid] > 0.62, 4, np.where(tone[bid] < 0.30, 2, 3))
    cidx = np.where(crack, 2, cidx)
    sp.paint(cap, cidx, r)
    hl = crack & ~shift(crack, 1, 1) & cap & (cidx == 2)
    if not n:
        sp.fill(cap & (yy < top + 2), r[5])
    if not w_:
        sp.fill(cap & (xx < x0 + 2), r[5])
    if not e:
        sp.fill(cap & (xx >= x1 - 2), r[2])
    if face.any():
        fid, fcrack, ft = voronoi(T, T, 5, 3, 21, stretch=0.55)      # tall rock columns
        fidx = np.where(ft[fid] > 0.60, 3, np.where(ft[fid] < 0.28, 1, 2))
        fidx = np.where(yy > T - 6, fidx - 1, fidx)                  # darker toward the ground
        fidx = np.where(fcrack, 1, fidx)
        fidx = np.where(shift(fcrack, 1, 0) & ~fcrack, fidx + 1, fidx)   # lit left side of each crack
        sp.paint(face, np.clip(fidx, 0, r.n - 1), r)
        sp.fill(face & (yy == cap_bot), r[0])
        sp.fill(face & (yy == cap_bot + 1), r[1])                    # shadow under the overhang
    sp.outline(0.30)
    return sp


# ------------------------------------------------------------------ bridge / gate / misc
def bridge_tile(kind="mid"):
    """Horizontal timber bridge. kind: mid | start | end (rail posts)."""
    sp = Sprite(T, T)
    w, wd = P["wood"], P["wood_dark"]
    deck = rect_m(T, T, 0, 5, T, 27)
    sp.fill(deck, wd[1])
    for x in range(0, T, 8):                                   # planks
        pl = rect_m(T, T, x + 1, 6, x + 8, 26)
        sp.paint(pl, shade_idx(pl, 1, 4, dome=0.5, dither=0.1, profile=1.0), w)
        sp.fill(pl & rect_m(T, T, x + 1, 6, x + 2, 26), w[4])
        sp.px(x + 4, 8, wd[0])
        sp.px(x + 4, 24, wd[0])
    for y, hi in ((3, True), (28, False)):                      # rails
        rail = rect_m(T, T, 0, y - 1, T, y + 2)
        sp.fill(rail, w[3] if hi else wd[2])
        sp.fill(rail & rect_m(T, T, 0, y - 1, T, y), w[4] if hi else w[2])
    posts = {"start": [3], "end": [28], "mid": []}[kind]
    for x in posts:
        for y in (3, 28):
            pm = rect_m(T, T, x - 2, y - 5, x + 2, y + 3)
            sp.paint(pm, shade_idx(pm, 1, 4, dome=0.8, dither=0), w)
            sp.fill(rect_m(T, T, x - 2, y - 5, x + 2, y - 4), P["gold"][3])
    sp.outline(0.32)
    return sp


def gate_tile(opened=False):
    """Energy barrier between two posts. 32x48."""
    sp = Sprite(T, 48)
    sp.blob_shadow(16, 44, 13, 3.6, alpha=80)
    m = P["metal"]
    for x in (4, 24):
        post = rect_m(T, 48, x, 8, x + 4, 44)
        sp.paint(post, shade_idx(post, 0, 4, dome=1.0, dither=0), m)
        cap = rect_m(T, 48, x - 1, 4, x + 5, 9)
        sp.fill(cap, P["red"][3] if not opened else P["crystal_teal"][3])
        sp.fill(rect_m(T, 48, x, 4, x + 2, 6), P["red"][4] if not opened else P["crystal_teal"][4])
    if not opened:
        for i, y in enumerate(range(14, 40, 6)):
            sp.fill(rect_m(T, 48, 8, y, 24, y + 2), P["orange"][3])
            sp.fill(rect_m(T, 48, 8, y, 24, y + 1), P["orange"][4])
            sp.fill(rect_m(T, 48, 8, y + 1, 24, y + 2), P["orange"][2])
        sp.px(16, 12, P["gold"][4])
    else:
        for y in range(14, 40, 6):
            for x in range(9, 24, 5):
                sp.px(x, y, P["crystal_teal"][4])
    sp.outline(0.32)
    return sp


def boulder(variant=0, crystal="teal", w=32, h=32):
    rng = np.random.default_rng(100 + variant)
    sp = Sprite(w, h)
    sp.blob_shadow(w / 2 + 2, h - 5, w * 0.40, 4.2)
    pts = [(w * 0.5 + np.cos(a) * (w * 0.40 + rng.uniform(-2, 2)),
            h * 0.62 + np.sin(a) * (h * 0.26 + rng.uniform(-1.5, 1.5))) for a in np.linspace(0, 2 * np.pi, 11)[:-1]]
    m = poly_m(w, h, pts) | ell_m(w, h, w * 0.5, h * 0.58, w * 0.38, h * 0.26)
    m &= np.mgrid[0:h, 0:w][0] < h - 4
    sp.paint(m, shade_idx(m, 0, P["stone"].n - 1, dome=0.75, profile=0.8, dither=0.12), P["stone"])
    cr = P["crystal_" + crystal]
    for k in range(int(rng.integers(2, 4))):
        cx = w * rng.uniform(0.3, 0.7)
        L = rng.uniform(6, 11)
        base = h * 0.5 + rng.uniform(-1, 2)
        tri = poly_m(w, h, [(cx - 2.5, base), (cx, base - L), (cx + 2.5, base)])
        sp.fill(tri, cr[3])
        sp.fill(tri & (np.mgrid[0:h, 0:w][1] >= cx), cr[1])
        sp.px(cx, base - L + 1, cr[4])
    sp.outline(0.32)
    return sp


# ------------------------------------------------------------------ the void (map rim)
def _void_field(bits):
    e = _edge_field(bits, 14, warp=0.30)
    return e + (fbm(T, T, 4, 4, 15, 2) - 0.5) * 0.22 + (tnoise(T, T, 8, 8, 16) - 0.5) * 0.08


def void_mask(bits):
    """Pixels of a rim tile that are void (beyond the land edge)."""
    return _void_field(bits) > 0


def void_tile(bits):
    """Dual-grid rim of the broken dimension: crumbling rock lip, glowing teal seam, a dithered halo.
    Everything deeper than the halo is left transparent so the world-space background shows."""
    e = _void_field(bits)
    rock, dirt = P["cliff"], P["dirt"]
    bay = bayer((T, T), n=8) + 0.5
    gy, gx = np.gradient(e)
    a = np.zeros((T, T, 4), np.uint8)
    lip = (e <= 0) & (e > -0.14)
    a[lip] = rock.arr[np.where((gx + gy) > 0, 2, 3)][lip]
    a[(e <= 0) & (e > -0.05)] = (*rock[0], 255)
    crumb = (e <= -0.14) & (e > -0.27) & (bay > (-e - 0.14) / 0.13)
    a[crumb] = dirt.arr[2]
    a[(e > 0) & (e <= 0.05)] = (130, 245, 252, 255)
    halo = (e > 0.05) & (e <= 0.16) & (bay > (e - 0.05) / 0.11)
    a[halo] = (40, 150, 180, 255)
    return Sprite_from(a)


def void_background(w, h, seed=3):
    """World-space starfield with large soft nebula blobs: unique everywhere, never tiled."""
    rng = np.random.default_rng(seed)
    cx, cy = max(3, w // 520), max(3, h // 520)
    neb = 0.6 * fbm(w, h, cx, cy, seed, 4) + 0.4 * fbm(w, h, cx * 3, cy * 3, seed + 9, 3)
    bay = bayer((h, w), n=8) + 0.5
    n = neb + 0.05 * (bay - 0.5)
    deep = np.array((10, 8, 30, 255), np.uint8)
    purple = np.array((36, 20, 76, 255), np.uint8)
    blue = np.array((16, 36, 92, 255), np.uint8)
    glow = np.array((58, 34, 108, 255), np.uint8)
    a = np.empty((h, w, 4), np.uint8)
    a[:] = deep
    a[n > 0.52] = purple
    a[n < 0.38] = blue
    a[n > 0.64] = glow
    for _ in range(int(w * h / 600)):
        x, y = int(rng.integers(0, w)), int(rng.integers(0, h))
        a[y, x] = (235, 245, 255, 255) if rng.random() > 0.3 else (110, 235, 245, 255)
    for _ in range(int(w * h / 22000)):                               # a few bigger twinkles
        x, y = int(rng.integers(2, w - 2)), int(rng.integers(2, h - 2))
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            a[y + dy, x + dx] = (200, 235, 255, 255)
    return a
