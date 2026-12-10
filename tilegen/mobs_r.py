"""Driftfall mobs, rendered (see rend.py): realistic proportions, materials and lighting. 160x160 regulars, 256x256 bosses."""
from __future__ import annotations

import numpy as np

from .rend import Mat, Scene, rgb


def fur(c, **kw):
    kw.setdefault("tip", 0.3)
    return Mat(c, "fur", **kw)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def circle_pts(cx, cy, r, a0, a1, z, n=9, rz=0.0):
    return [(cx + r * np.cos(np.radians(a)), cy + r * np.sin(np.radians(a)), z + rz * i / (n - 1)) for i, a in enumerate(np.linspace(a0, a1, n))]


# ----------------------------------------------------------------------------- raccoon
def dock_raccoon():
    s = Scene(160, 2, seed=11)
    grey = fur("#6f6762", tip=0.5)
    dark = fur("#2a2426", tip=0.2)
    pale = fur("#c9bfae", tip=0.3)
    s.shadow(80, 146, 50, 9, 0.55)
    # tail: arcs around behind the body, banded
    cxx, cyy, R_ = 98, 96, 36

    def tail_pat(c):
        ang = np.degrees(np.arctan2(c["y"] / s.f - cyy, c["x"] / s.f - cxx))
        band = (np.sin(ang * 0.5 * np.pi / 10 * 1.0) > 0).astype(np.float32)
        col = np.where(band[:, None] > 0, np.array([0.12, 0.1, 0.11], np.float32)[None], np.array([0.74, 0.68, 0.6], np.float32)[None])
        return col * np.ones((len(ang), 1), np.float32), np.ones(len(ang), np.float32)

    tail = Mat("#9a9086", "fur", tip=0.3, pattern=tail_pat)
    s.chain(circle_pts(cxx, cyy, R_, 108, -62, -26, 11), 10.5, 8.0, tail, rz=9)
    s.ell(122.5, 60.5, -26, 9, 9, 9, dark)                                       # dark tip
    # hind legs / haunches and feet
    for sx in (-1, 1):
        s.ell(80 + sx * 21, 118, -2, 17, 21, 17, grey)
        s.ell(80 + sx * 22, 142, 12, 12, 6.5, 14, dark)
        for k in (-1, 0, 1):
            s.ell(80 + sx * 22 + k * 4.4, 146, 22, 2.4, 2.4, 3, Mat("#d8d0c2", "bone"))
    # torso with a paler belly
    def belly(c):
        u, v = c["u"], c["v"]
        w = smooth(0.7, 0.2, np.abs(u)) * smooth(-0.3, 0.2, v)
        col = np.array([0.66, 0.62, 0.55], np.float32)[None] * np.ones((len(u), 1), np.float32)
        return col, w * 0.85
    torso = Mat("#6c645f", "fur", tip=0.45, pattern=belly)
    s.ell(80, 98, 0, 28, 34, 24, torso)
    s.ell(80, 82, 6, 25, 14, 20, grey)                                            # shoulders
    # head
    def mask(c):
        u, v = c["u"], c["v"]
        d = np.sqrt(((np.abs(u) - 0.42) / 0.40) ** 2 + ((v + 0.14) / 0.24) ** 2)
        eyes = smooth(1.05, 0.7, d)
        bridge = smooth(0.5, 0.35, np.abs(u)) * smooth(0.22, 0.1, np.abs(v + 0.1))
        stripe = smooth(0.2, 0.08, np.abs(u)) * smooth(-0.12, -0.5, v)
        w = np.clip(np.maximum(np.maximum(eyes, bridge), stripe), 0, 1) * 0.96
        col = np.array([0.1, 0.085, 0.09], np.float32)[None] * np.ones((len(u), 1), np.float32)
        return col, w
    head = Mat("#8a817a", "fur", tip=0.45, pattern=mask)
    s.ell(80, 58, 4, 25, 21, 22, head)
    for sx in (-1, 1):                                                            # fluffy cheeks
        s.ell(80 + sx * 21, 66, 6, 11, 11, 9, pale)
    s.ell(80, 72, 20, 13, 10, 16, pale)                                           # muzzle
    s.ell(80, 77, 34, 5.2, 3.8, 4, Mat("#15110f", "skin", spec=0.9, shine=60))    # nose
    s.ell(80, 83, 28, 4, 2, 3, dark)
    for sx in (-1, 1):                                                            # ears
        s.ell(80 + sx * 19, 40, 0, 9, 10, 5, dark)
        s.ell(80 + sx * 19, 41, 4, 6, 7, 3, pale)
        s.ell(80 + sx * 19.5, 34.4, 3, 8.4, 3, 3, pale)
        s.eye(80 + sx * 10.5, 55, 25, 4.6, iris="#3a2414", pupil="round", look=(-sx * 0.1, 0.1), sclera="#2a1c14")
        s.ell(80 + sx * 10.5, 50.2, 29, 6.2, 2.4, 3, dark, rot=sx * 14)           # brow, a sly look
        for k, dy in enumerate((-1.5, 0, 1.5)):                                    # whiskers
            s.chain([(80 + sx * 12, 76 + dy, 34), (80 + sx * 22, 75 + dy * 2.4, 34), (80 + sx * 30, 74 + dy * 4, 32)], 0.5, 0.3, Mat("#e8e2d6", "bone"))
    # crate hugged to the chest
    wood = Mat("#9a6a3a", "wood")
    metal = Mat("#7c8696", "metal", scale=1.0)
    s.plate([(50, 102), (110, 102), (110, 142), (50, 142)], 22, 8, wood, bevel=2.4)
    for x in (64, 80, 96):
        s.plate([(x - 0.7, 104), (x + 0.7, 104), (x + 0.7, 140), (x - 0.7, 140)], 31.4, 0.4, Mat("#4e3320", "plain"), bevel=0.5)
    s.plate([(49, 110), (111, 110), (111, 117), (49, 117)], 29, 4, metal, bevel=1.6)
    s.plate([(49, 128), (111, 128), (111, 135), (49, 135)], 29, 4, metal, bevel=1.6)
    s.plate([(47, 100), (113, 100), (113, 106), (47, 106)], 27, 6, wood, bevel=2)
    for (x, y) in ((54, 113), (106, 113), (54, 131), (106, 131)):
        s.ell(x, y, 34, 1.6, 1.6, 1.4, Mat("#cfd6e2", "metal"))
    # arms and hands gripping the crate's top edge
    for sx in (-1, 1):
        s.chain([(80 + sx * 24, 84, 6), (80 + sx * 31, 100, 14), (80 + sx * 24, 108, 28)], 9, 6.5, grey, rz=8)
        s.ell(80 + sx * 20, 104, 30, 9, 6.4, 7, dark)
        for k in range(4):
            fx = 80 + sx * (13 + k * 4.4)
            s.chain([(fx, 103, 31), (fx - sx * 0.5, 106.5, 34), (fx - sx * 1.5, 110.5, 33)], 2.0, 1.7, dark)
            s.ell(fx - sx * 1.6, 111, 33, 1.5, 1.5, 1.5, Mat("#e8e2d6", "bone"))
    return s.render()
