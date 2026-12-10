"""Small helpers shared by the rendered mobs."""
from __future__ import annotations

import numpy as np

from .rend import Mat, Scene, rgb  # noqa: F401


def fur(c, **kw):
    kw.setdefault("tip", 0.3)
    return Mat(c, "fur", **kw)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def circle_pts(cx, cy, r, a0, a1, z, n=9, rz=0.0):
    return [(cx + r * np.cos(np.radians(a)), cy + r * np.sin(np.radians(a)), z + rz * i / (n - 1)) for i, a in enumerate(np.linspace(a0, a1, n))]


def on(cx, cy, cz, rx, ry, rz, u, v, off=0.6):
    """A point on the front surface of an ellipsoid at local coords (u, v): for veins, spots, scales laid on a body."""
    q = max(0.0, 1 - u * u - v * v)
    return (cx + u * rx, cy + v * ry, cz + rz * np.sqrt(q) + off)


def gear_poly(cx, cy, r, teeth=10, inner=0.78):
    pts = []
    for i in range(teeth * 4):
        a = i * 2 * np.pi / (teeth * 4)
        rr = r if (i % 4) in (0, 1) else r * inner
        pts.append((cx + rr * np.cos(a), cy + rr * np.sin(a)))
    return pts


def solid(c, a=1.0):
    """pattern helper: a constant colour with weight a."""
    col = np.array(rgb(c), np.float32)
    return lambda cx: (col[None] * np.ones((len(cx["u"]), 1), np.float32), np.full(len(cx["u"]), a, np.float32))


def shell_plate(s, E, pts, mat, thick=4.0, bevel=3.0, lift=0.5):
    """A plate seated on the front surface of ellipsoid E=(cx, cy, cz, rx, ry, rz): z and tilt follow the shell under its centroid."""
    cx, cy, cz, rx, ry, rz = E
    x = sum(p[0] for p in pts) / len(pts)
    y = sum(p[1] for p in pts) / len(pts)
    u, v = (x - cx) / rx, (y - cy) / ry
    q = 1 - u * u - v * v
    if q <= 0.04:
        return False
    sq = np.sqrt(q)
    zc = cz + rz * sq
    s.plate(pts, zc - thick * 0.35 + lift, thick, mat, bevel=bevel, slope=(-(u * rz / rx) / sq, -(v * rz / ry) / sq))
    return True


def hexagon(x, y, r, sq=0.85, rot=30):
    return [(x + r * np.cos(np.radians(60 * k + rot)), y + r * sq * np.sin(np.radians(60 * k + rot))) for k in range(6)]
