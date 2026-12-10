"""Tundra trees for Frostspire: conifers whose every tier carries a cap of snow, a squat heavy fir, a
frosted birch and a snow-capped shrub. Same seeded, per-tree approach as trees.py; registered into
trees.SPECIES, so `make_tree("snowpine", seed, w, h)` works everywhere.
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, bayer, ell_m, shade_idx
from .palette import P
from .trees import ANCHOR_PAD, _bush, _forked, ground_shadow, paint_tone, paint_trunk


def _drift(sp, cx, y, rx, ry):
    """A little pile of snow round the foot of the trunk."""
    W, H = sp.w, sp.h
    m = ell_m(W, H, cx, y, rx, ry)
    yy, xx = np.mgrid[0:H, 0:W]
    idx = np.where(yy < y - ry * 0.3, 5, np.where(xx > cx + rx * 0.35, 3, 4))
    idx = np.where(yy > y + ry * 0.45, 2, idx)
    sp.paint(m, idx, P["snow"])


def _snow_cap(sp, rng, load=1.0):
    """Lay snow on whatever is exposed to the sky: from each column's topmost pixel, 1-3 px down (the first
    pixel, the outline, stays so the silhouette keeps its edge). Lit from the upper left."""
    a = sp.a[..., 3] > 0
    H, W = a.shape
    depth = np.clip(np.round(load * (1.4 + 1.5 * rng.random(W))), 1, 4).astype(int)
    for x in range(W):
        ys = np.flatnonzero(a[:, x])
        if not len(ys):
            continue
        top = ys[0]
        for d in range(1, depth[x] + 1):
            y = top + d
            if y < H and a[y, x]:
                sp.a[y, x] = P["snow"].arr[5 if d == 1 else 4 if d == 2 else 3]
    return sp


def _snowpine(w, h, rng, leaf, bark, narrow=0.8, tiers=None, load=1.0, squat=False):
    """A conifer in stacked tiers; each tier's upper face is snow with a ragged lip and a dark underside."""
    sp = Sprite(w, h)
    cx, by = w / 2, h - ANCHOR_PAD
    ground_shadow(sp, cx, h - 4, w * 0.34, 4.5)
    trunk_h = max(6, h * (0.16 if squat else 0.12))
    paint_trunk(sp, rng, int(cx), by, by - trunk_h - 2, 6, 5, 0, bark, 0.9)
    tiers = tiers or int(np.clip(round(h / 18), 3, 7))
    yy, xx = np.mgrid[0:h, 0:w]
    bd = bayer((h, w), n=4) * 2.0
    tone = np.full((h, w), -1, np.int16)
    snow_idx = np.full((h, w), -1, np.int16)
    y_top, y_bot = 3, by - trunk_h * 0.55
    span = y_bot - y_top
    for k in range(tiers):
        f0, f1 = k / tiers, (k + 1) / tiers
        ya, yb = y_top + span * f0 * 0.92, y_top + span * (f1 + 0.06) * 0.98 + 2
        wk = (w / 2 - 2) * narrow * (0.30 + 0.70 * (k + 1) / tiers) * rng.uniform(0.9, 1.0)
        m = np.zeros((h, w), bool)
        sk = rng.uniform(0, 6.28)
        for y in range(int(ya), int(yb) + 1):
            f = min(1.0, max(0.0, (y - ya) / max(1, yb - ya)))
            hw = wk * (f ** 0.82) + 0.6 + 0.9 * np.sin(y * 0.9 + sk)
            m[y, max(0, int(round(cx - hw))):min(w, int(round(cx + hw)) + 1)] = True
        for x in range(int(cx - wk) - 1, int(cx + wk) + 2):                  # drooping lip
            if 0 <= x < w:
                d = int(round(1.6 * abs(np.sin((x - cx) * 0.62 + sk)) + 0.2))
                m[int(yb) - 1:int(yb) + d, x] |= m[int(yb) - 2, x]
        t = shade_idx(m, 1, 5, dome=0.7, gain=2.6, dither=0.0, bias=0.2, profile=0.9)
        t = np.where(m & (yy >= int(yb) - 1), np.maximum(t - 2, 1), t)       # dark under-lip
        # snow: everything above a ragged line across the tier, deeper on the lit (left) side
        edge = ya + (yb - ya) * np.clip(load * (0.46 + 0.20 * np.sin(xx * 0.8 + sk)) - 0.10 * (xx > cx), 0.12, 0.92)
        snow = m & (yy < edge + bd * 1.4)
        lip = m & ~snow & (yy < edge + 2.2)
        t = np.where(lip, np.maximum(t - 1, 1), t)                           # shaded leaf just under the snow
        tone[m] = t[m]
        sidx = np.where(xx < cx - wk * 0.2, 5, np.where(xx > cx + wk * 0.25, 3, 4))
        sidx = np.where(snow & (yy >= edge - 1.2 + bd), sidx - 1, sidx)      # shadowed rim of the snow
        snow_idx[snow] = sidx[snow]
    paint_tone(sp, tone, leaf)
    ms = snow_idx >= 0
    sp.paint(ms, np.clip(snow_idx, 0, 5), P["snow"])
    _drift(sp, cx, by + 1, w * 0.26, 3.2)
    sp.outline(0.40)
    return sp


def _frostbirch(w, h, rng, leaf, bark):
    sp = _forked(w, h, rng, leaf, bark, groups=2, crown=0.55, trunk=max(6, w * 0.1), lobe_k=0.85, sparse=True)
    _snow_cap(sp, rng, 1.1)
    _drift(sp, w / 2, h - ANCHOR_PAD + 1, w * 0.24, 3.0)
    return sp


def _snowshrub(w, h, rng, leaf, bark):
    sp = _bush(w, h, rng, leaf, bark)
    _snow_cap(sp, rng, 1.6)
    _drift(sp, w / 2, h - 5, w * 0.34, 2.6)
    return sp


SPECIES = {
    "snowpine": lambda w, h, r, lf, bk, **k: _snowpine(w, h, r, lf, bk, narrow=0.8, load=1.25),
    "snowspruce": lambda w, h, r, lf, bk, **k: _snowpine(w, h, r, lf, bk, narrow=0.56, tiers=int(np.clip(h // 14, 4, 8)), load=1.7),
    "snowfir": lambda w, h, r, lf, bk, **k: _snowpine(w, h, r, lf, bk, narrow=1.12, tiers=int(np.clip(h // 22, 3, 5)), load=1.45, squat=True),
    "frostbirch": lambda w, h, r, lf, bk, **k: _frostbirch(w, h, r, lf, bk),
    "snowshrub": lambda w, h, r, lf, bk, **k: _snowshrub(w, h, r, lf, bk),
}
DEFAULT_RAMPS = {
    "snowpine": ("leaf_pine_frost", "bark_grey"), "snowspruce": ("leaf_pine_frost", "bark_grey"),
    "snowfir": ("leaf_pine_frost", "bark_dead"), "frostbirch": ("leaf_frost", "bark_birch"),
    "snowshrub": ("leaf_pine_frost", "bark_grey"),
}
