"""Procedural trees. Every call is seeded, so each tree has its own silhouette.

make_tree(species, seed, w, h, leaf=None, bark=None, frame=0) -> Sprite.
Width/height are free, so one species gives squat, tall, wide and slim trees.

Foliage is painted as chunky LOBES (dark base, lit mid disc, light cap, tiny
highlight: crisp steps, no noise) sitting on a visible forked trunk and limbs.

Species: oak, grand, maple, blossom, birch, tall, cypress, willow, bush, sapling,
         amber, pine, spruce, shard, glowcap, spire, ember, snag, burning
"""
from __future__ import annotations

import numpy as np

from .engine import (Sprite, bayer, dilate, ell_m, erode, jitter_ramp, line_m, poly_m, shade_idx, tnoise)
from .palette import P, SHADOW

ANCHOR_PAD = 5


def anchor(sp):
    return (sp.w // 2, sp.h - ANCHOR_PAD)


# ------------------------------------------------------------------ lobes
def lump_params(rng):
    return int(rng.integers(5, 9)), rng.uniform(0, 6.28), rng.uniform(0, 6.28)


def lumpy(w, h, cx, cy, r, prm, amp=0.12, squash=0.9):
    """Scalloped disc. Same params => same silhouette at any scale (concentric lit discs)."""
    k, p1, p2 = prm
    yy, xx = np.mgrid[0:h, 0:w]
    dx, dy = xx + 0.5 - cx, (yy + 0.5 - cy) / squash
    th = np.arctan2(dy, dx)
    edge = r * (1 + amp * np.sin(k * th + p1) + amp * 0.5 * np.sin((2 * k + 1) * th + p2))
    return np.hypot(dx, dy) <= edge


def lobe(tone, rng, cx, cy, r, lit=True, squash=0.9, shadow=1, mid=3, light=4, high=5):
    """One leaf cloud: dark base, lit disc up-left, lighter cap, tiny highlight, leaf notches."""
    h, w = tone.shape
    prm = lump_params(rng)
    base = lumpy(w, h, cx, cy, r, prm, squash=squash)
    tone[base] = shadow
    m = lumpy(w, h, cx - 0.10 * r, cy - 0.15 * r, r * 0.86, prm, squash=squash) & base
    tone[m] = mid if lit else shadow + 1
    if lit:
        cap = lumpy(w, h, cx - 0.26 * r, cy - 0.33 * r, r * 0.58, prm, squash=squash) & base
        tone[cap] = light
        if r >= 7:
            tone[lumpy(w, h, cx - 0.36 * r, cy - 0.44 * r, r * 0.26, prm, squash=squash) & base] = high
        ys, xs = np.nonzero(m & ~cap)
        for _ in range(int(r / 2.4)):                      # dark leaf notches in the mid band
            if len(ys):
                i = int(rng.integers(0, len(ys)))
                x, y = xs[i], ys[i]
                for ddx, ddy in ((0, 0), (1, 1)):
                    if 0 <= y + ddy < h and 0 <= x + ddx < w and base[y + ddy, x + ddx]:
                        tone[y + ddy, x + ddx] = mid - 1
    return base


def paint_tone(sp, tone, ramp):
    m = tone >= 0
    sp.paint(m, np.clip(tone, 0, ramp.n - 1), ramp)
    return m


def ground_shadow(sp, cx, y, rx, ry, alpha=84):
    sp.blob_shadow(cx + rx * 0.16, y, rx, ry, alpha=alpha, color=SHADOW)


# ------------------------------------------------------------------ trunk + limbs
def paint_trunk(sp, rng, x_base, y_base, y_top, wb, wt, lean, bark, flare=1.0):
    """Tapered, root-flared trunk lit from the left, with bark streaks. -> (centre-line, mask)."""
    h, w = sp.h, sp.w
    mask = np.zeros((h, w), bool)
    tone = np.zeros((h, w), np.int16)
    streak = rng.random((h // 3 + 2, w + 2))
    span = max(1, y_base - y_top)
    ph = rng.uniform(0, 6.28)
    center = []
    for y in range(int(y_top), int(y_base) + 1):
        t = min(1.0, max(0.0, (y_base - y) / span))
        wd = wt + (wb - wt) * (1 - t) ** 1.7 + max(0.0, 0.14 - t) * wb * 7 * flare
        c = x_base + lean * t * t + 0.9 * np.sin(t * 4.5 + ph)
        x0, x1 = int(round(c - wd / 2)), int(round(c + wd / 2))
        center.append((c, y))
        for x in range(x0, x1 + 1):
            if not (0 <= x < w):
                continue
            u = (x - x0 + 0.5) / (x1 - x0 + 1)
            idx = 3 if u < 0.24 else 2 if u < 0.56 else 1 if u < 0.84 else 0
            s = streak[(y - int(y_top)) // 3, x]
            if s > 0.80 and idx > 0:
                idx -= 1
            elif s < 0.10 and idx < 3:
                idx += 1
            mask[y, x] = True
            tone[y, x] = idx
    for _ in range(int(rng.integers(1, 4))):
        ky = int(rng.uniform(y_top + 2, y_base - 4))
        row = np.nonzero(mask[ky])[0]
        if len(row) > 3:
            tone[ky:ky + 2, int(rng.choice(row[1:-1]))] = 0
    sp.paint(mask, tone, bark)
    return center, mask


def limb(sp, rng, a, b, width, bark):
    """Curved limb from a to b, round-shaded, drawn over the trunk."""
    mx, my = (a[0] + b[0]) / 2 + rng.uniform(-2, 2), (a[1] + b[1]) / 2 + 2
    m = line_m(sp.w, sp.h, [a, (mx, my), b], width)
    sp.paint(m, shade_idx(m, 0, bark.n - 1, dome=0.9, dither=0.1, gain=2.4), bark)
    return m


# ------------------------------------------------------------------ canopy trees
def _forked(w, h, rng, leaf, bark, groups=None, crown=0.68, trunk=None, lobe_k=1.0, sparse=False,
            petals=None, hang=False):
    """Forked trunk + limbs + crown made of lobe groups (oak, maple, blossom, birch, willow...)."""
    sp = Sprite(w, h)
    g = groups or int(rng.integers(2, 4))
    bx, by = w // 2 + int(rng.integers(-2, 3)), h - ANCHOR_PAD
    crown_h = h * crown
    crown_bot = 3 + crown_h
    fork_y = min(by - 8, crown_bot + h * 0.07)
    wb = trunk or max(8, w * 0.12)
    ground_shadow(sp, bx, h - 4, w * 0.30, 5)
    paint_trunk(sp, rng, bx, by, fork_y - 2, wb, wb * 0.62, rng.uniform(-2, 2), bark)
    xs = {1: [0.5], 2: [0.30, 0.70], 3: [0.22, 0.50, 0.78], 4: [0.18, 0.40, 0.62, 0.84]}[g]
    groups_ = []
    for i, f in enumerate(xs):
        edge = abs(f - 0.5) * 2
        R = w * (0.25 if g <= 2 else 0.20 if g == 3 else 0.16) * lobe_k * rng.uniform(0.92, 1.1)
        cx = np.clip(w * f + rng.uniform(-3, 3), R + 2, w - R - 2)
        cy = max(R + 3, 3 + crown_h * (0.36 + 0.16 * edge + rng.uniform(-0.04, 0.05)))
        groups_.append((cx, cy, R))
        limb(sp, rng, (bx + (cx - bx) * 0.08, fork_y), (cx, min(cy + R * 0.9, crown_bot)), max(3, wb * 0.46), bark)
    tone = np.full((h, w), -1, np.int16)
    for (cx, cy, R), (cx2, cy2, R2) in zip(groups_, groups_[1:]):                       # back fill
        lobe(tone, rng, (cx + cx2) / 2, max((cy + cy2) / 2 - R * 0.1, R * 0.7), R * 0.85, lit=False)
    for cx, cy, R in sorted(groups_, key=lambda t: t[1]):
        sats = [(cx + rng.uniform(-0.5, 0.5) * R, cy + R * 0.78, R * 0.66)]            # belly lobe fills the underside
        for _ in range(int(rng.integers(2, 5)) if not sparse else 1):
            a = rng.uniform(np.pi * 0.85, np.pi * 2.1) if rng.random() > 0.2 else rng.uniform(0, np.pi)
            d, r = R * rng.uniform(0.62, 0.82), R * rng.uniform(0.5, 0.75)
            sats.append((cx + np.cos(a) * d, cy + np.sin(a) * d * 0.85, r))
        for x, y, r in sorted(sats, key=lambda t: t[1]):
            lobe(tone, rng, np.clip(x, r + 1, w - r - 1), max(y, r + 1), r)
        lobe(tone, rng, cx, cy, R)
    m = paint_tone(sp, tone, leaf)
    if petals is not None:
        for _ in range(int(w / 6)):
            sp.px(rng.uniform(4, w - 4), rng.uniform(crown_bot, h - 7), petals)
        ys, xs_ = np.nonzero(m & (tone >= 4))
        for _ in range(int(w / 5)):
            if len(ys):
                i = int(rng.integers(0, len(ys)))
                sp.px(xs_[i], ys[i], petals)
    if hang:
        for x in range(int(w * 0.12), int(w * 0.88), 2):
            col = np.nonzero(m[:, x])[0]
            if len(col) == 0:
                continue
            y0, L = col[-1], int(rng.integers(10, 30) * (1 - abs(x / w - 0.5) * 0.6))
            for k in range(L):
                px = x + int(np.sin(k * 0.45 + x) * 1.2)
                c = leaf[3] if k < L * 0.5 else leaf[2] if k < L * 0.85 else leaf[1]
                sp.px(px, y0 + k + 1, c)
    sp.outline(0.42)
    return sp


def _poplar(w, h, rng, leaf, bark):
    """Columnar tree: stacked lobes on a short trunk."""
    sp = Sprite(w, h)
    bx, by = w // 2, h - ANCHOR_PAD
    ground_shadow(sp, bx, h - 4, w * 0.30, 4.5)
    paint_trunk(sp, rng, bx, by, by - h * 0.22, max(6, w * 0.13), max(4, w * 0.09), rng.uniform(-1, 1), bark)
    tone = np.full((h, w), -1, np.int16)
    n = int(np.clip(h / 22, 3, 6))
    ys = np.linspace(by - h * 0.2, 4 + w * 0.17, n)
    for i, y in enumerate(ys):
        prof = 1 - abs(i - n * 0.42) / (n * 0.9)
        R = w * (0.26 + 0.12 * prof)
        lobe(tone, rng, bx + rng.uniform(-w * 0.05, w * 0.05), y, R, squash=1.0)
    paint_tone(sp, tone, leaf)
    sp.outline(0.42)
    return sp


def _bush(w, h, rng, leaf, bark, berries=False):
    sp = Sprite(w, h)
    ground_shadow(sp, w / 2, h - 3, w * 0.38, 3.8)
    tone = np.full((h, w), -1, np.int16)
    n = int(rng.integers(3, 6))
    pts = [(w * (0.2 + 0.6 * i / (n - 1)) + rng.uniform(-3, 3), h - 5 - rng.uniform(0.28, 0.46) * h) for i in range(n)]
    for x, y in sorted(pts, key=lambda t: t[1]):
        R = max(5, w * rng.uniform(0.2, 0.28))
        lobe(tone, rng, np.clip(x, R + 1, w - R - 1), np.clip(y, R + 1, h - R - 3), R)
    m = paint_tone(sp, tone, leaf)
    if berries:
        ys, xs = np.nonzero(m & (tone >= 3))
        for _ in range(int(w / 5)):
            i = int(rng.integers(0, len(ys)))
            sp.px(xs[i], ys[i], (222, 62, 62)); sp.px(xs[i], ys[i] - 1, (255, 140, 120))
    sp.outline(0.42)
    return sp


def _sapling(w, h, rng, leaf, bark):
    sp = Sprite(w, h)
    bx, by = w // 2, h - ANCHOR_PAD
    ground_shadow(sp, bx, h - 4, w * 0.3, 3.5)
    paint_trunk(sp, rng, bx, by, h * 0.45, 4, 3, rng.uniform(-2, 2), bark, 0.5)
    tone = np.full((h, w), -1, np.int16)
    lobe(tone, rng, bx - 3, h * 0.30, w * 0.28)
    lobe(tone, rng, bx + 4, h * 0.36, w * 0.22)
    paint_tone(sp, tone, leaf)
    sp.outline(0.42)
    return sp


def _pine(w, h, rng, leaf, bark, narrow=1.0, tiers=None):
    sp = Sprite(w, h)
    cx, by = w / 2, h - ANCHOR_PAD
    ground_shadow(sp, cx, h - 4, w * 0.34, 4.5)
    trunk_h = max(6, h * 0.12)
    paint_trunk(sp, rng, int(cx), by, by - trunk_h - 2, 6, 5, 0, bark, 0.9)
    tiers = tiers or int(np.clip(round(h / 20), 3, 7))
    tone = np.full((h, w), -1, np.int16)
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
        for x in range(int(cx - wk) - 1, int(cx + wk) + 2):
            if 0 <= x < w:
                d = int(round(1.6 * abs(np.sin((x - cx) * 0.62 + sk)) + 0.2))
                m[int(yb) - 1:int(yb) + d, x] |= m[int(yb) - 2, x]
        t = shade_idx(m, 1, 5, dome=0.7, gain=2.6, dither=0.0, bias=0.2, profile=0.9)
        yy, xx = np.mgrid[0:h, 0:w]
        t = np.where(m & (((xx - cx) * (1 if k % 2 else -1) + yy * 2) % 11 == 0) & (yy > ya + 3), t - 1, t)
        t = np.where(m & (yy >= int(yb) - 1), np.maximum(t - 2, 1), t)           # dark under-lip
        tone[m] = t[m]
    paint_tone(sp, tone, leaf)
    sp.outline(0.40)
    return sp


def _crystal_pts(cx, cy, ang, length, width):
    ca, sa = np.sin(ang), -np.cos(ang)
    px, py = -sa, ca

    def Pp(a, b):
        return (cx + ca * a + px * b, cy + sa * a + py * b)
    return [Pp(0, -width / 2), Pp(length * 0.72, -width / 2), Pp(length, 0), Pp(length * 0.72, width / 2), Pp(0, width / 2)], (Pp(0, 0), Pp(length, 0))


def paint_crystal(sp, cx, cy, ang, length, width, ramp):
    """Hex prism, three facets (lit / mid / dark) and a bright tip."""
    pts, (b, t) = _crystal_pts(cx, cy, ang, length, width)
    m = poly_m(sp.w, sp.h, pts)
    yy, xx = np.mgrid[0:sp.h, 0:sp.w]
    ax, ay = t[0] - b[0], t[1] - b[1]
    L = max(np.hypot(ax, ay), 1)
    sd = ((xx + 0.5 - b[0]) * ay - (yy + 0.5 - b[1]) * ax) / L * (1 if np.cos(ang) >= -0.2 else -1)
    idx = np.where(sd < -width * 0.16, 4, np.where(sd < width * 0.12, 3, 1))
    along = ((xx + 0.5 - b[0]) * ax + (yy + 0.5 - b[1]) * ay) / (L * L)
    idx = np.where(along > 0.8, np.minimum(idx + 1, ramp.n - 1), idx)
    idx = np.where(along < 0.12, np.maximum(idx - 1, 0), idx)
    sp.paint(m, idx, ramp)
    fl = 1 if np.cos(ang) >= -0.2 else -1
    sp.fill(line_m(sp.w, sp.h, [(b[0] - ay / L * width * 0.22 * fl, b[1] + ax / L * width * 0.22 * fl), t], 1) & m, ramp[ramp.n - 1])
    return m


def _shard(w, h, rng, leaf, bark):
    sp = Sprite(w, h)
    bx, by = w // 2, h - ANCHOR_PAD
    ground_shadow(sp, bx, h - 4, w * 0.32, 4.5)
    cy = h * 0.42
    center, _ = paint_trunk(sp, rng, bx, by, cy + h * 0.14, 9, 5, rng.uniform(-3, 3), bark, 1.3)
    top = center[0]
    n = int(np.clip(w / 5, 9, 16))
    items = []
    for i in range(n):
        a = (i / (n - 1) - 0.5) * 2.5 + rng.uniform(-0.12, 0.12)
        items.append((abs(a), a, h * rng.uniform(0.30, 0.50) * (1 - 0.30 * abs(a) / 1.25), rng.uniform(8, 13)))
    for _, a, L, wd in sorted(items, reverse=True):
        paint_crystal(sp, top[0] + a * 4, top[1] + 4, a, L, wd, leaf)
    for s_ in (-1, 1):
        paint_crystal(sp, bx + s_ * rng.uniform(6, 10), by, s_ * rng.uniform(0.9, 1.25), rng.uniform(9, 14), 6, leaf)
    sp.outline(0.32)
    return sp


def _spire(w, h, rng, leaf, bark):
    sp = Sprite(w, h)
    cx, by = w // 2, h - ANCHOR_PAD
    ground_shadow(sp, cx, h - 4, w * 0.40, 5)
    m = ell_m(w, h, cx, by - 3, w * 0.34, 7) & (np.mgrid[0:h, 0:w][0] <= by)
    sp.paint(m, shade_idx(m, 0, P["stone"].n - 1, dome=0.7, profile=0.8, dither=0.15), P["stone"])
    n = int(np.clip(w / 8, 4, 7))
    xs = np.linspace(cx - w * 0.30, cx + w * 0.30, n) + rng.uniform(-2, 2, n)
    for i in np.argsort(-np.abs(xs - cx)):
        spread = (xs[i] - cx) / (w * 0.5)
        L = h * rng.uniform(0.55, 0.80) * (1 - 0.40 * abs(spread))
        paint_crystal(sp, xs[i], by - 3, spread * 0.42 + rng.uniform(-.07, .07), L, rng.uniform(10, 15), leaf)
    sp.outline(0.32)
    return sp


def _glowcap(w, h, rng, leaf, bark):
    """Giant glowing mushroom: spotted dome cap, gill underside, thick stem."""
    from .fx import soft_glow
    sp = Sprite(w, h)
    bx, by = w // 2, h - ANCHOR_PAD
    ground_shadow(sp, bx, h - 4, w * 0.34, 4.5)
    cap_h = h * 0.50
    soft_glow(sp, bx, cap_h * 0.8, w * 0.62, cap_h * 0.95, (150, 130, 255) if leaf is P["cap_purple"] else (110, 255, 220), 34)
    sw = max(8, w * 0.17)
    stem = np.zeros((h, w), bool)
    for y in range(int(cap_h * 0.7), by + 1):
        t = (y - cap_h * 0.7) / max(1, by - cap_h * 0.7)
        half = sw / 2 * (1 + 0.55 * t ** 3) * (1 + 0.08 * np.sin(y * 0.5))
        stem[y, int(bx - half):int(bx + half) + 1] = True
    sp.paint(stem, shade_idx(stem, 0, 4, dome=0.9, profile=0.8, dither=0.1, gain=2.4), P["cream"])
    yy, xx = np.mgrid[0:h, 0:w]
    cap = ell_m(w, h, bx, cap_h * 0.92, w * 0.47, cap_h * 0.92) & (yy < cap_h * 0.92 + 3)
    sp.paint(cap, shade_idx(cap, 1, 5, dome=1.0, profile=0.7, gain=2.3, dither=0.12), leaf)
    gill = ell_m(w, h, bx, cap_h * 0.92 + 1, w * 0.47, 6) & (yy > cap_h * 0.92 - 2) & (yy < cap_h * 0.92 + 5)
    sp.paint(gill, np.where(xx % 3 == 0, 0, 1), leaf)
    for _ in range(int(w / 9)):                                    # spots
        x, y = rng.uniform(w * 0.2, w * 0.8), rng.uniform(cap_h * 0.2, cap_h * 0.75)
        if cap[int(y), int(x)]:
            r = rng.uniform(1.6, 3.2)
            sp.fill(ell_m(w, h, x, y, r, r * 0.8) & cap, leaf[5])
            sp.fill(ell_m(w, h, x - r * .3, y - r * .3, r * .5, r * .4) & cap, (255, 255, 255))
    sp.outline(0.36)
    return sp


def _ember(w, h, rng, leaf, bark, embers=True, frame=None):
    """Charred/dead tree: forked limbs. With `frame` set, the tips burn (animated)."""
    sp = Sprite(w, h)
    bx, by = w // 2, h - ANCHOR_PAD
    ground_shadow(sp, bx, h - 4, w * 0.28, 4.5)
    mask = np.zeros((h, w), bool)
    tips = []

    def limb_(x, y, ang, length, width, depth):
        nx, ny = x + np.sin(ang) * length, y - np.cos(ang) * length
        mask[:] |= line_m(w, h, [(x, y), ((x + nx) / 2 + rng.uniform(-2, 2), (y + ny) / 2), (nx, ny)], int(width))
        if depth == 0 or width < 2:
            tips.append((nx, ny))
            return
        for s in (-1, 1) if rng.random() > 0.2 else (rng.choice([-1, 1]),):
            limb_(nx, ny, ang + s * rng.uniform(0.35, 0.85), length * rng.uniform(0.62, 0.82), max(1, width * 0.66), depth - 1)

    limb_(bx, by, rng.uniform(-0.12, 0.12), h * 0.30, max(6, w * 0.11), 4)
    mask |= poly_m(w, h, [(bx - w * 0.12, by + 1), (bx - 3, by - 8), (bx + 3, by - 8), (bx + w * 0.12, by + 1)])
    idx = shade_idx(mask, 0, bark.n - 1, dome=0.9, dither=0.25, gain=2.3)
    sp.paint(mask, idx, bark)
    if embers:
        crack = tnoise(w, h, 7, 9, int(rng.integers(1, 9999)))
        glow = (mask & ~erode(mask)) & (crack > 0.60)
        sp.fill(glow, P["ember"][3])
        sp.fill(glow & (crack > 0.78), P["ember"][4])
    sp.outline(0.30)
    sp.tips = tips
    if frame is not None:
        from .fx import GLOW_WARM, paint_flame, soft_glow, sparks
        soft_glow(sp, bx, h * 0.5, w * 0.55, h * 0.42, GLOW_WARM, 20, tiers=2)
        order = sorted(tips, key=lambda t: t[1])[:max(3, len(tips) // 2)]
        for i, (tx, ty) in enumerate(order):
            ht = rng.uniform(9, 16)
            paint_flame(sp, tx, ty + 3, ht, rng.uniform(6, 9), frame, i * 1.3, licks=False)
        sparks(sp, bx, h * 0.45, h * 0.3, w * 0.5, frame, int(w), 6)
    elif embers:
        for _ in range(int(rng.integers(4, 8))):
            x, y = rng.uniform(4, w - 4), rng.uniform(2, h * 0.55)
            sp.px(x, y, P["ember"][4])
            if rng.random() > 0.5:
                sp.px(x, y + 1, P["ember"][2])
    return sp


# ------------------------------------------------------------------ public api
SPECIES = {
    "oak": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk),
    "grand": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk, groups=int(r.integers(3, 5)), crown=0.58, trunk=max(14, w * 0.14), lobe_k=1.1),
    "maple": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk, groups=2, crown=0.62),
    "amber": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk),
    "blossom": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk, petals=(255, 240, 246)),
    "birch": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk, groups=2, crown=0.55, trunk=max(6, w * 0.1), lobe_k=0.85),
    "willow": lambda w, h, r, lf, bk, **k: _forked(w, h, r, lf, bk, groups=2, crown=0.50, hang=True),
    "tall": lambda w, h, r, lf, bk, **k: _poplar(w, h, r, lf, bk),
    "cypress": lambda w, h, r, lf, bk, **k: _pine(w, h, r, lf, bk, narrow=0.55, tiers=int(np.clip(h // 16, 4, 8))),
    "bush": lambda w, h, r, lf, bk, **k: _bush(w, h, r, lf, bk),
    "berry": lambda w, h, r, lf, bk, **k: _bush(w, h, r, lf, bk, berries=True),
    "sapling": lambda w, h, r, lf, bk, **k: _sapling(w, h, r, lf, bk),
    "pine": lambda w, h, r, lf, bk, **k: _pine(w, h, r, lf, bk),
    "spruce": lambda w, h, r, lf, bk, **k: _pine(w, h, r, lf, bk, narrow=0.78, tiers=int(np.clip(h // 14, 4, 8))),
    "shard": lambda w, h, r, lf, bk, **k: _shard(w, h, r, lf, bk),
    "glowcap": lambda w, h, r, lf, bk, **k: _glowcap(w, h, r, lf, bk),
    "spire": lambda w, h, r, lf, bk, **k: _spire(w, h, r, lf, bk),
    "ember": lambda w, h, r, lf, bk, **k: _ember(w, h, r, lf, bk),
    "snag": lambda w, h, r, lf, bk, **k: _ember(w, h, r, lf, bk, embers=False),
    "burning": lambda w, h, r, lf, bk, frame=0, **k: _ember(w, h, r, lf, bk, frame=frame),
    "frostpine": lambda w, h, r, lf, bk, **k: _pine(w, h, r, lf, bk, narrow=0.7, tiers=int(np.clip(h // 15, 4, 8))),
    "icespire": lambda w, h, r, lf, bk, **k: _spire(w, h, r, lf, bk),
}

DEFAULT_RAMPS = {
    "oak": ("leaf_oak", "bark"), "grand": ("leaf_oak2", "bark"), "maple": ("leaf_maple", "bark"),
    "amber": ("leaf_amber", "bark"), "blossom": ("leaf_blossom", "bark"), "birch": ("leaf_birch", "bark_birch"),
    "willow": ("leaf_willow", "bark"), "tall": ("leaf_oak2", "bark"), "cypress": ("leaf_cypress", "bark"),
    "bush": ("leaf_sprout", "bark"), "berry": ("leaf_oak", "bark"), "sapling": ("leaf_sprout", "bark"),
    "pine": ("leaf_pine", "bark"), "spruce": ("leaf_pine", "bark"), "shard": ("leaf_shard", "bark_shard"),
    "glowcap": ("cap_purple", "bark"), "spire": ("leaf_spire", "bark"), "ember": ("ember", "bark_dead"),
    "snag": ("ember", "bark_grey"), "burning": ("ember", "bark_dead"),
    "frostpine": ("leaf_frost", "bark_grey"), "icespire": ("leaf_ice", "bark_grey"),
}


def make_tree(species, seed, w, h, leaf=None, bark=None, frame=0):
    rng = np.random.default_rng(seed)
    dl, db = DEFAULT_RAMPS[species]
    leaf_r = jitter_ramp(P[leaf or dl], rng)
    bark_r = jitter_ramp(P[bark or db], rng, dh=0.008, dv=0.04)
    return SPECIES[species](w, h, rng, leaf_r, bark_r, frame=frame)


# ------------------------------------------------------------------ the roster
# (species, seed, width, height[, leaf ramp]). Change a seed to re-roll ONE tree;
# change width/height for squatter / slimmer / taller. Names: species_a, _b, ...
TREE_ROSTER = [
    ("oak", 1, 88, 96), ("oak", 2, 104, 100), ("oak", 3, 72, 88), ("oak", 21, 96, 92), ("oak", 22, 80, 104), ("oak", 23, 64, 80), ("oak", 41, 92, 84), ("oak", 42, 76, 96),
    ("grand", 4, 128, 128), ("grand", 5, 116, 120),
    ("maple", 6, 84, 92, "leaf_maple"), ("maple", 24, 96, 96, "leaf_amber2"), ("maple", 25, 76, 88, "leaf_amber"), ("maple", 43, 68, 80, "leaf_maple"),
    ("blossom", 7, 88, 92), ("blossom", 26, 72, 84), ("blossom", 27, 100, 96), ("blossom", 44, 80, 88, "leaf_blossom_w"),
    ("birch", 8, 52, 96), ("birch", 28, 60, 104), ("birch", 29, 44, 88), ("birch", 45, 56, 100),
    ("tall", 9, 52, 108), ("tall", 30, 44, 96), ("tall", 31, 60, 116), ("tall", 46, 48, 88),
    ("cypress", 10, 32, 88), ("cypress", 32, 28, 76), ("cypress", 47, 36, 100),
    ("pine", 11, 44, 80), ("pine", 12, 52, 96), ("pine", 13, 60, 112), ("pine", 33, 68, 124), ("pine", 34, 40, 72), ("pine", 35, 56, 104),
    ("spruce", 14, 40, 96), ("spruce", 36, 48, 112), ("spruce", 37, 36, 84), ("spruce", 48, 44, 104),
    ("willow", 15, 92, 96), ("willow", 38, 80, 88), ("willow", 49, 100, 100),
    ("bush", 16, 44, 38), ("bush", 39, 52, 44), ("bush", 40, 36, 32), ("berry", 17, 48, 40), ("berry", 50, 40, 34),
    ("sapling", 18, 28, 44), ("sapling", 51, 24, 38), ("sapling", 52, 32, 50),
    ("amber", 19, 92, 96), ("amber", 53, 76, 88), ("amber", 54, 100, 104), ("amber", 55, 68, 80),
    ("shard", 20, 72, 96), ("shard", 56, 88, 104), ("shard", 57, 64, 84),
    ("glowcap", 58, 72, 80), ("glowcap", 59, 60, 68, "cap_teal"), ("glowcap", 60, 84, 92), ("glowcap", 61, 52, 60, "cap_teal"),
    ("spire", 62, 64, 88), ("spire", 63, 80, 100), ("spire", 64, 48, 72),
    ("ember", 65, 72, 96), ("ember", 66, 56, 80), ("ember", 67, 84, 104), ("ember", 68, 64, 88),
    ("snag", 69, 64, 88), ("snag", 70, 52, 76),
    ("burning", 71, 72, 96), ("burning", 72, 60, 84), ("burning", 73, 84, 100), ("burning", 74, 64, 90),
    ("frostpine", 80, 44, 92), ("frostpine", 81, 52, 108), ("frostpine", 82, 40, 76), ("frostpine", 83, 56, 120),
    ("icespire", 84, 56, 80), ("icespire", 85, 72, 96), ("icespire", 86, 44, 64),
    ("snowpine", 90, 48, 88), ("snowpine", 91, 56, 104), ("snowpine", 92, 44, 76), ("snowpine", 93, 60, 116),
    ("snowspruce", 94, 40, 96), ("snowspruce", 95, 36, 84), ("snowspruce", 96, 44, 108),
    ("snowfir", 97, 64, 84), ("snowfir", 98, 56, 72),
    ("frostbirch", 99, 56, 96), ("frostbirch", 100, 48, 88),
    ("snowshrub", 101, 44, 36), ("snowshrub", 102, 36, 30),
]


def roster(seed_offset=0, frame=0):
    """[(name, species, Sprite)] for the whole roster."""
    out, counts = [], {}
    for ent in TREE_ROSTER:
        sp_, seed, w, h = ent[:4]
        leaf = ent[4] if len(ent) > 4 else None
        n = counts.get(sp_, 0)
        counts[sp_] = n + 1
        out.append((f"{sp_}_{chr(97 + n)}", sp_, make_tree(sp_, seed + seed_offset, w, h, leaf=leaf, frame=frame)))
    return out


# tundra species live in tundra.py (it imports this module's helpers, so it registers last)
from . import tundra  # noqa: E402

SPECIES.update(tundra.SPECIES)
DEFAULT_RAMPS.update(tundra.DEFAULT_RAMPS)
