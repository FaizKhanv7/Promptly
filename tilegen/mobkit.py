"""Shared drawing kit for Driftfall mobs: a Canvas with volume-shaded shapes, glossy eyes, tapered limbs, glow.
Each mob is a function returning a finished Sprite (64x64 regulars, 128x128 bosses). Lit from the top-left."""
from __future__ import annotations

import numpy as np

from .engine import Sprite, ell_m, line_m, make_ramp, poly_m, rect_m
from .fx import soft_glow

INK = (28, 20, 40)


def rp(hexcol, n=6, **kw):
    kw.setdefault("dark", 0.58)
    return make_ramp(hexcol, n=n, **kw)


class C:
    def __init__(s, w=64, h=64):
        s.w, s.h = w, h
        s.sp = Sprite(w, h)
        s.yy, s.xx = np.mgrid[0:h, 0:w]

    # masks
    def E(s, cx, cy, rx, ry):
        return ell_m(s.w, s.h, cx, cy, rx, ry)

    def R(s, x0, y0, x1, y1):
        return rect_m(s.w, s.h, x0, y0, x1, y1)

    def Pg(s, pts):
        return poly_m(s.w, s.h, pts)

    def Ln(s, pts, w=1):
        return line_m(s.w, s.h, pts, w)

    def limb(s, p0, p1, r0, r1):
        n = int(max(abs(p1[0] - p0[0]), abs(p1[1] - p0[1])) * 2) + 2
        m = np.zeros((s.h, s.w), bool)
        for t in np.linspace(0, 1, n):
            m |= s.E(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, r0 + (r1 - r0) * t, r0 + (r1 - r0) * t)
        return m

    def chain(s, pts, r0, r1):
        m = np.zeros((s.h, s.w), bool)
        k = len(pts) - 1
        for i in range(k):
            m |= s.limb(pts[i], pts[i + 1], r0 + (r1 - r0) * i / k, r0 + (r1 - r0) * (i + 1) / k)
        return m

    # painting
    def vol(s, m, ramp, lo=0, hi=5, dome=1.0, **kw):
        kw.setdefault("dither", 0.18)
        kw.setdefault("profile", 0.6)
        s.sp.shade(m, ramp, lo, hi, dome=dome, **kw)

    def flat(s, m, color):
        s.sp.fill(m, color)

    def band(s, m, ramp, base=3, lit=4, dark=2, hi=5, deep=1, lx=0.3, dx=0.7):
        ys, xs = np.nonzero(m)
        if not len(xs):
            return
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        u = (s.xx - x0 + 0.5) / max(1, x1 - x0)
        idx = np.full((s.h, s.w), base)
        idx = np.where(u < lx, lit, idx)
        idx = np.where(u > dx, dark, idx)
        idx = np.where(s.yy < y0 + 1.2, np.minimum(idx + 1, hi), idx)
        idx = np.where(s.yy >= y1 - 1.2, np.maximum(idx - 1, deep), idx)
        s.sp.paint(m, np.clip(idx, 0, ramp.n - 1), ramp)

    def eye(s, cx, cy, r=3.0, iris=(60, 40, 90), pupil=True, glow=None, ink=INK, look=(0, 0)):
        s.flat(s.E(cx, cy, r + 0.8, r + 0.8), ink)
        s.flat(s.E(cx, cy, r, r), (248, 248, 252))
        ix, iy = cx + look[0], cy + look[1]
        s.flat(s.E(ix, iy, r * 0.66, r * 0.66), iris)
        if pupil:
            s.flat(s.E(ix + look[0] * 0.2, iy, r * 0.34, r * 0.34), ink)
        s.flat(s.E(cx - r * 0.38, cy - r * 0.42, max(0.8, r * 0.26), max(0.8, r * 0.26)), (255, 255, 255))

    def slit_eye(s, cx, cy, w=3.0, h=1.6, col=(255, 220, 90), ink=INK, tilt=0):
        s.flat(s.Pg([(cx - w - 1, cy + tilt), (cx, cy - h - 1), (cx + w + 1, cy - tilt), (cx, cy + h + 1)]), ink)
        s.flat(s.Pg([(cx - w, cy + tilt), (cx, cy - h), (cx + w, cy - tilt), (cx, cy + h)]), col)
        s.flat(s.R(cx - 0.6, cy - h * 0.9, cx + 0.6, cy + h * 0.9), ink)

    def glow(s, cx, cy, r, color, alpha=60, tiers=3):
        soft_glow(s.sp, cx, cy, r, r, color, alpha, tiers)

    def shadow(s, cx, cy, rx, ry, alpha=90):
        s.sp.blob_shadow(cx, cy, rx, ry, alpha=alpha)

    def done(s, outline=0.55):
        s.sp.outline(outline)
        return s.sp
