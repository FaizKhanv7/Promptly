"""Rendered mobs, batch 1: Waystation Deck, Shardwood, Lumen Flats."""
from __future__ import annotations

import numpy as np

from .rutil import Mat, Scene, circle_pts, fur, gear_poly, on, smooth


def murk_blob():
    s = Scene(160, 2, seed=21, rim=(0.55, 0.9, 0.65))
    sl = Mat("#3b5f4a", "slime", bump=1.0, trans=0.55)
    sl2 = Mat("#2c4638", "slime", trans=0.4)
    s.shadow(80, 146, 58, 9, 0.6)
    s.ell(80, 138, -8, 56, 12, 18, sl2)
    s.ell(80, 108, 0, 46, 34, 36, sl)
    s.ell(52, 120, 4, 24, 22, 22, sl); s.ell(112, 122, 4, 26, 20, 22, sl)
    s.ell(80, 82, 8, 32, 30, 28, sl)
    s.ell(64, 64, 18, 13, 13, 11, sl); s.ell(98, 70, 16, 9, 9, 8, sl)
    for x, l in ((44, 22), (70, 30), (98, 26), (120, 16)):
        s.chain([(x, 124, 14), (x + 1, 124 + l * 0.55, 14), (x, 124 + l, 14)], 5.8, 2.4, sl)
        s.ell(x, 124 + l + 2.5, 14, 3.2, 4.2, 3.2, sl)
    for (x, y, r) in ((104, 94, 5), (56, 104, 3.6), (90, 70, 3), (70, 124, 4)):
        s.ell(x, y, 34, r, r, r, Mat("#b8e8c8", "glass", trans=0.7))
    for x in (66, 94):
        s.eye(x, 92, 32, 9.5, iris="#e4ff5a", pupil="round", glow=0.5, sclera="#f4ffc0", look=(0, 0.15))
        s.glow(x, 92, 15, "#d8ff60", 0.28)
    s.ell(80, 117, 34, 22, 9, 6, Mat("#0e170f", "plain", spec=0.2))
    for x in (65, 73, 81, 89, 97):
        s.spike((x, 111), (x, 121), 2.4, Mat("#ecf2d6", "bone"), z=38)
    return s.render()


def mire_jelly():
    s = Scene(160, 2, seed=22, rim=(0.6, 0.95, 0.95))
    bell = Mat("#48bdb5", "glass", trans=0.85, bump=1.0, env=0.35)
    inner = Mat("#9af2dc", "slime", trans=0.9, emis="#3ff0d0", emis_k=0.28)
    arm = Mat("#5fd2c0", "slime", trans=0.85)
    s.shadow(80, 150, 30, 5, 0.3)
    for k in range(9):
        x = 40 + k * 10
        w = 1 if k % 2 else -1
        s.chain([(x, 90, 8 + k % 3 * 4), (x + 4 * w, 108, 4), (x - 5 * w, 126, 2), (x + 3 * w, 144, 0)], 2.2, 0.5, arm)
    for k, x in enumerate((64, 78, 94)):
        w = 1 if k % 2 else -1
        s.chain([(x, 88, 14), (x + 5 * w, 104, 20), (x - 4 * w, 122, 22), (x + 3 * w, 140, 18)], 6.2, 1.4, inner)
        for t in (0.25, 0.5, 0.75):
            s.ell(x + 4 * w * np.sin(t * 6), 96 + t * 44, 22, 4.2, 6, 3, arm)
    s.ell(80, 66, 0, 50, 42, 42, bell, ymax=90)
    for u in np.linspace(-0.86, 0.86, 19):
        x, y, z = on(80, 66, 0, 50, 42, 42, u, 0.55, 0)
        s.ell(x, y + 2.5 + 1.6 * np.sin(u * 30), z - 1, 3.4, 3.2, 3.4, arm)
    for u in (-0.55, -0.25, 0.05, 0.35, 0.62):
        pts = [on(80, 66, 0, 50, 42, 42, u * f, -0.78 + t * 1.18, 0.4) for t, f in ((0, 0.1), (0.4, 0.55), (0.8, 0.9), (1.0, 1.0))]
        s.chain(pts, 1.5, 1.0, Mat("#7fffe0", "glow", emis="#59ffe0", emis_k=0.9), smooth=True)
    for (u, v, r) in ((-0.5, -0.5, 3), (0.4, -0.62, 2.4), (0.62, -0.1, 3.2), (-0.7, 0.05, 2.6), (0.1, -0.78, 2)):
        x, y, z = on(80, 66, 0, 50, 42, 42, u, v, 0.3)
        s.ell(x, y, z, r, r, r * 0.6, Mat("#f4ffa8", "slime", emis="#e0ff80", emis_k=0.35))
    for sx in (-1, 1):
        x, y, z = on(80, 66, 0, 50, 42, 42, sx * 0.24, 0.08, 1.5)
        s.eye(x, y, z, 7, iris="#1f5a78", pupil="round", look=(0, 0.2), sclera="#e8fff6")
    s.glow(80, 66, 40, "#59ffe0", 0.2)
    return s.render()


def scrap_crab():
    s = Scene(160, 2, seed=23, rim=(0.85, 0.7, 0.6))
    shell = Mat("#8c5a3f", "chitin", spec=0.4, shine=40, bump=1.0)
    shell2 = Mat("#6e4430", "chitin", spec=0.3)
    steel = Mat("#7f8898", "metal")
    s.shadow(80, 148, 66, 9, 0.6)
    for sx in (-1, 1):
        for k, (y0, ex, ey) in enumerate(((104, 54, 126), (112, 58, 134), (120, 60, 142))):
            kx = 80 + sx * (ex * 0.7 + 14)
            s.chain([(80 + sx * 32, y0, 6), (kx, y0 - 10, 10 - k * 2), (80 + sx * (ex + 14), ey, 8)], 4.6, 2.2, shell2, smooth=False)
            s.chain([(80 + sx * (ex + 14), ey, 8), (80 + sx * (ex + 18), 148, 10)], 2.4, 1.0, shell2, smooth=False)
    s.ell(80, 104, 0, 46, 30, 32, shell)
    s.ell(80, 90, 8, 34, 18, 24, shell)
    for (x, y, w, h, sl) in ((50, 86, 24, 14, (0.0, 0.0)), (80, 80, 26, 16, (-0.1, 0.05)), (62, 104, 28, 12, (0.05, 0.0)), (104, 98, 18, 14, (-0.12, 0.0))):
        s.plate([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2 + 1), (x + w / 2 - 1, y + h / 2), (x - w / 2, y + h / 2 - 1)], 26, 3.5, steel, bevel=1.8, slope=sl)
        for (rx, ry) in ((x - w / 2 + 3, y - h / 2 + 3), (x + w / 2 - 3, y + h / 2 - 3)):
            s.ell(rx, ry, 31, 1.4, 1.4, 1.2, Mat("#cfd6e2", "metal"))
    s.plate([(60, 80), (66, 80), (66, 108), (60, 108)], 29.5, 1.4, Mat("#e8b830", "plain", spec=0.3), bevel=0.8)
    for sx in (-1, 1):
        s.chain([(80 + sx * 38, 96, 8), (80 + sx * 52, 80, 14), (80 + sx * 58, 62, 18)], 10, 9, shell, smooth=True)
        s.chain([(80 + sx * 58, 60, 18), (80 + sx * 66, 40, 18), (80 + sx * 56, 24, 18)], 9, 1.8, shell)
        s.chain([(80 + sx * 58, 66, 18), (80 + sx * 70, 58, 16), (80 + sx * 72, 42, 16)], 7, 1.6, shell2)
        s.chain([(80 + sx * 22, 80, 22), (80 + sx * 26, 62, 26), (80 + sx * 24, 46, 28)], 2.6, 2.2, shell2)
        s.eye(80 + sx * 24, 42, 29, 8.4, iris="#e0a02c", pupil="hslit", look=(sx * 0.15, 0.2), sclera="#f0e4c0")
    s.ell(80, 118, 28, 20, 8, 8, Mat("#140c08", "plain"))
    for sx in (-1, 1):
        s.chain([(80 + sx * 12, 116, 30), (80 + sx * 20, 124, 34), (80 + sx * 14, 132, 32)], 3.6, 1.4, shell2)
    return s.render()


def rust_gremlin():
    s = Scene(160, 2, seed=24, rim=(1.0, 0.75, 0.55))
    sk = Mat("#b0683c", "skin", spec=0.18, shine=20, bump=1.2)
    sk2 = Mat("#8c4c2c", "skin", spec=0.12)
    mt = Mat("#7f8898", "metal", spec=0.5)
    rs = Mat("#8a4a2a", "rock", spec=0.15, bump=0.8)
    bone = Mat("#e8dcc0", "bone")
    s.shadow(80, 148, 40, 7, 0.55)
    s.chain([(88, 118, -8), (112, 130, -10), (126, 112, -8), (122, 94, -6)], 5, 1.6, sk2)
    for sx in (-1, 1):
        s.chain([(80 + sx * 12, 108, 2), (80 + sx * 16, 128, 10), (80 + sx * 14, 142, 12)], 9.5, 6, sk, rz=7)
        s.ell(80 + sx * 15, 146, 18, 11, 5, 11, sk2)
        for k in (-1, 0, 1):
            s.spike((80 + sx * 15 + k * 4.4, 147), (80 + sx * 15 + k * 5.4, 152), 1.9, bone, z=26)
    s.ell(80, 98, 0, 28, 34, 24, sk)
    s.ell(80, 112, 8, 20, 18, 16, Mat("#c27a46", "skin", spec=0.15))
    for sx in (-1, 1):
        s.chain([(80 + sx * 22, 80, 4), (80 + sx * 32, 98, 8), (80 + sx * 34, 116, 12)], 6.6, 4.6, sk, rz=5)
        s.ell(80 + sx * 35, 120, 12, 5.6, 6, 5, sk2)
        for k in (-1, 0, 1):
            s.spike((80 + sx * 35 + k * 2.4, 123), (80 + sx * 36 + k * 3.2, 129), 1.4, bone, z=14)
    s.plate(gear_poly(40, 124, 16, 10), 14, 4, mt, bevel=3)
    s.ell(40, 124, 20, 6, 6, 2, Mat("#26201c", "plain"))
    s.plate([(86, 70), (112, 74), (112, 90), (92, 94)], 22, 5, rs, bevel=2.4)
    for (x, y) in ((92, 76), (106, 80), (100, 90)):
        s.ell(x, y, 29, 1.8, 1.8, 1.4, Mat("#d0d6e0", "metal"))
    s.ell(80, 52, 6, 26, 21, 22, sk)
    s.ell(80, 64, 16, 14, 9, 10, Mat("#c27a46", "skin", spec=0.15))
    s.ell(80, 58, 30, 3.6, 3.2, 3, sk2)
    for sx in (-1, 1):
        s.plate([(80 + sx * 20, 46), (80 + sx * 52, 24), (80 + sx * 50, 52), (80 + sx * 22, 60)], 3, 5, sk, bevel=4)
        s.plate([(80 + sx * 26, 46), (80 + sx * 44, 32), (80 + sx * 44, 50), (80 + sx * 28, 56)], 6, 2, sk2, bevel=2)
        s.eye(80 + sx * 11, 48, 24, 6.4, iris="#ffd23a", pupil="slit", sclera="#ffe27a", glow=0.35)
        s.ell(80 + sx * 11, 41.5, 28, 8, 3, 3, sk2, rot=sx * 18)
    s.ell(80, 71, 22, 13, 4, 5, Mat("#1a0c08", "plain"))
    for x in (74, 80, 86):
        s.spike((x, 69), (x, 74), 1.8, Mat("#f0e8d0", "bone"), z=26)
    return s.render()


def shard_hopper():
    s = Scene(160, 2, seed=25, rim=(0.8, 0.6, 1.0))
    rock = Mat("#6b5d8a", "rock", bump=1.4, spec=0.12)
    rock2 = Mat("#554872", "rock", bump=1.2)
    cr = Mat("#b88af0", "glass", trans=0.8, emis="#a060f0", emis_k=0.22, env=0.4)
    s.shadow(80, 148, 56, 9, 0.6)
    for sx in (-1, 1):
        s.chain([(80 + sx * 26, 110, 6), (80 + sx * 38, 130, 12), (80 + sx * 40, 146, 14)], 13, 9, rock2, rz=10)
        s.ell(80 + sx * 42, 148, 18, 14, 5.4, 12, rock2)
    s.ell(80, 108, 0, 52, 40, 38, rock)
    s.ell(58, 88, 8, 26, 24, 24, rock)
    s.ell(92, 120, 14, 30, 18, 20, rock)
    for (x, y, h, r, a) in ((50, 76, 34, 7.5, -0.35), (66, 68, 48, 9, -0.1), (84, 70, 52, 10, 0.05), (102, 76, 42, 8.5, 0.3), (116, 88, 30, 6.5, 0.55), (36, 92, 24, 6, -0.7), (74, 62, 24, 5, -0.2), (94, 64, 28, 6, 0.2)):
        tip = (x + np.sin(a) * h, y - np.cos(a) * h)
        s.chain([(x, y + 4, 10), ((x + tip[0]) / 2, (y + tip[1]) / 2 + 2, 14), (tip[0], tip[1], 14)], r, 1.0, cr, smooth=False)
    s.glow(84, 52, 34, "#b070ff", 0.22)
    for sx in (-1, 1):
        s.ell(80 + sx * 13, 98, 30, 9, 7, 6, rock2)
        s.eye(80 + sx * 13, 99, 34, 6.4, iris="#40f0d8", pupil="round", look=(0, 0.2), glow=0.5, sclera="#cfeee8")
    s.ell(80, 120, 34, 22, 6, 6, Mat("#120c1c", "plain"))
    for x in (68, 92):
        s.spike((x, 116), (x, 126), 2.8, Mat("#f0ecf8", "bone"), z=38)
    for (x, y, r) in ((50, 120, 3), (112, 104, 3.4), (60, 138, 2.6)):
        s.ell(x, y, 30, r, r, r * 0.7, Mat("#9a88c0", "rock"))
    return s.render()


def echo_bat():
    s = Scene(160, 2, seed=26, rim=(0.8, 0.7, 1.0))
    fr = fur("#4e4272", tip=0.35)
    mem = Mat("#7a5ab4", "skin", trans=0.6, spec=0.15, bump=0.6)
    bone = Mat("#5c4a80", "bone", spec=0.1)
    s.shadow(80, 152, 30, 5, 0.25)
    for sx in (-1, 1):
        w = [(80 + sx * 12, 82), (80 + sx * 60, 30), (80 + sx * 74, 50), (80 + sx * 70, 66), (80 + sx * 56, 78), (80 + sx * 50, 96), (80 + sx * 36, 92), (80 + sx * 28, 112), (80 + sx * 14, 104)]
        s.plate(w, -6, 3, mem, bevel=2.4)
        s.chain([(80 + sx * 14, 84, 4), (80 + sx * 40, 54, 6), (80 + sx * 60, 30, 6)], 3.4, 2.0, bone)
        for (ex, ey) in ((74, 50), (68, 68), (52, 96), (28, 112)):
            s.chain([(80 + sx * 40, 54, 6), (80 + sx * (40 + (ex - 40) * 0.6), (54 + ey) / 2, 5), (80 + sx * ex, ey, 4)], 1.6, 0.8, bone, smooth=False)
    s.ell(80, 92, 0, 22, 28, 20, fr)
    s.ell(80, 98, 12, 12, 16, 10, fur("#8a78b4", tip=0.3))
    for sx in (-1, 1):
        s.chain([(80 + sx * 8, 116, 4), (80 + sx * 10, 128, 8), (80 + sx * 10, 140, 10)], 3.6, 2.2, fr)
        for k in (-1, 0, 1):
            s.spike((80 + sx * 10 + k * 2.6, 140), (80 + sx * 10 + k * 3.4, 147), 1.2, Mat("#e8e4f0", "bone"), z=12)
    s.ell(80, 54, 6, 24, 21, 22, fr)
    for sx in (-1, 1):
        s.plate([(80 + sx * 10, 42), (80 + sx * 24, 6), (80 + sx * 32, 40)], 2, 4, Mat("#4a3e6c", "skin", spec=0.1), bevel=4)
        s.plate([(80 + sx * 15, 40), (80 + sx * 24, 14), (80 + sx * 28, 38)], 5, 2, Mat("#d89ac8", "skin", spec=0.1), bevel=3)
        s.eye(80 + sx * 10, 52, 26, 6.6, iris="#ffd83a", pupil="slit", sclera="#fff0a8", glow=0.3)
    s.ell(80, 66, 22, 12, 9, 9, Mat("#d89ac8", "skin", spec=0.2))
    s.ell(80, 63, 28, 5.4, 3, 3, Mat("#8a4a78", "skin", spec=0.5))
    s.ell(80, 73, 26, 10, 5, 4, Mat("#100a18", "plain"))
    for x in (74, 86):
        s.spike((x, 71), (x, 77), 1.9, Mat("#f4f0fa", "bone"), z=30)
    for k, r in enumerate((26, 36, 46)):
        ang = np.linspace(40, 140, 15)
        pts = [(80 + r * np.cos(np.radians(a)), 118 + r * 0.8 * np.sin(np.radians(a)), 4) for a in ang]
        s.chain(pts, 1.0, 0.8, Mat("#7fe8ff", "glow", emis="#59e0ff", emis_k=1.0), smooth=False)
    return s.render()


def facet_beetle():
    s = Scene(160, 2, seed=27, rim=(0.7, 0.85, 1.0))
    sh = Mat("#7160b8", "chitin", spec=0.8, shine=90, env=0.45, bump=0.3)
    sh2 = Mat("#4e4290", "chitin", spec=0.5)
    fac = Mat("#9fe0f4", "glass", trans=0.7, env=0.5)
    s.shadow(80, 150, 62, 9, 0.55)
    for sx in (-1, 1):
        for k, (y0, ex, ey) in enumerate(((100, 70, 120), (112, 74, 134), (124, 66, 146))):
            s.chain([(80 + sx * 24, y0, 6), (80 + sx * (ex * 0.6), y0 - 14, 12), (80 + sx * ex, ey - 8, 8), (80 + sx * (ex + 6), ey + 4, 8)], 4, 1.5, sh2, smooth=False)
    s.ell(80, 100, 0, 44, 50, 36, sh)
    for (poly, sl, tone) in (([(80, 62), (54, 86), (80, 100), (106, 86)], (0, -0.2), 0), ([(54, 86), (44, 118), (66, 132), (80, 100)], (-0.2, 0.0), 1),
                             ([(106, 86), (116, 118), (94, 132), (80, 100)], (0.2, 0.0), 1), ([(66, 132), (94, 132), (80, 148)], (0, 0.2), 2)):
        s.plate(poly, 24 if tone != 2 else 14, 5, fac if tone != 1 else Mat("#8ac4e8", "glass", trans=0.6, env=0.5), bevel=3.5, slope=sl)
    s.chain([(80, 66, 34), (80, 108, 38), (80, 144, 28)], 1.4, 1.4, Mat("#e8f4ff", "glow", emis="#9fe0ff", emis_k=0.5), smooth=False)
    s.glow(80, 100, 44, "#7fd8ff", 0.18)
    s.ell(80, 52, 6, 17, 14, 14, sh)
    for sx in (-1, 1):
        s.chain([(80 + sx * 8, 44, 16), (80 + sx * 24, 24, 20), (80 + sx * 34, 8, 22)], 2.2, 0.8, sh2)
        s.ell(80 + sx * 34, 7, 22, 3, 3, 3, Mat("#a0f0ff", "glow", emis="#80e8ff", emis_k=1.0))
        s.chain([(80 + sx * 6, 60, 18), (80 + sx * 12, 68, 20), (80 + sx * 6, 74, 18)], 3.4, 0.8, sh2)
        for (dx, dy) in ((0, 0), (3.6, 1.6), (1.6, 4.2), (-2.4, 2.8)):
            s.eye(80 + sx * 9 + sx * dx, 50 + dy, 20, 3.4, iris="#ffc040", pupil="none", glow=0.4, sclera="#ff9a20")
    return s.render()


def static_wisp():
    s = Scene(160, 2, seed=28, rim=(1.0, 0.9, 0.6), amb=((0.55, 0.5, 0.45), (0.3, 0.25, 0.22)))
    core = Mat("#ffd24a", "glow", emis="#ffc83a", emis_k=1.0)
    shell = Mat("#ffb92a", "glass", trans=1.0, spec=0.6, env=0.4, emis="#ff9a10", emis_k=0.35)
    s.shadow(80, 152, 28, 5, 0.2)
    rng = np.random.default_rng(5)
    for k, a in enumerate(np.linspace(0, 2 * np.pi, 9, endpoint=False) + 0.3):
        r = 60 + 14 * (k % 3)
        pts = [(80, 78, 10)]
        for i in range(1, 5):
            f = i / 4
            pts.append((80 + np.cos(a) * r * f + rng.uniform(-6, 6), 78 + np.sin(a) * r * f + rng.uniform(-6, 6), 10))
        s.chain(pts, 1.6, 0.6, Mat("#fff6c0", "glow", emis="#ffe27a", emis_k=1.4), smooth=False)
    s.chain([(80, 112, 6), (76, 128, 4), (82, 142, 2)], 10, 1.5, shell)
    s.ell(80, 78, -4, 36, 36, 24, shell)
    s.ell(80, 78, 4, 27, 27, 28, core)
    s.ell(70, 66, 30, 9, 6, 4, Mat("#fffbe0", "glow", emis="#ffffff", emis_k=1.0))
    for sx in (-1, 1):
        s.ell(80 + sx * 10, 80, 30, 4.8, 6.4, 4, Mat("#3a2408", "plain", spec=0.9, shine=60))
        s.ell(80 + sx * 9.2, 78, 33, 1.5, 1.8, 1.4, Mat("#ffffff", "glow", emis="#ffffff", emis_k=1.0))
    s.chain([(70, 92, 30), (80, 96, 31), (90, 92, 30)], 1.4, 1.4, Mat("#3a2408", "plain"))
    s.glow(80, 78, 66, "#ffb830", 0.55)
    return s.render()


def surge_bot():
    s = Scene(160, 2, seed=29, rim=(1.0, 0.8, 0.5))
    mt = Mat("#8e98ad", "metal", spec=0.9, shine=70, env=0.55)
    dk = Mat("#4a5268", "metal", spec=0.6, env=0.3)
    am = Mat("#f2a42a", "chitin", spec=0.9, shine=80, env=0.35)

    def bands(c):
        v = c["v"]
        amber = smooth(0.16, 0.1, np.abs(v + 0.02))
        seam = smooth(0.03, 0.0, np.abs(np.abs(c["u"]) - 0.5)) + smooth(0.03, 0.0, np.abs(np.abs(v) - 0.6)) + smooth(0.03, 0.0, np.abs(c["u"]))
        col = np.where(amber[:, None] > 0.5, np.array([0.95, 0.62, 0.15], np.float32)[None], np.array([0.12, 0.13, 0.17], np.float32)[None])
        return col * np.ones((len(v), 1), np.float32), np.clip(np.maximum(amber, seam * 0.45), 0, 1)
    ball = Mat("#8e98ad", "metal", spec=0.9, shine=70, env=0.55, pattern=bands)
    s.shadow(80, 150, 56, 9, 0.55)
    for sx in (-1, 1):
        s.chain([(80 + sx * 42, 96, 6), (80 + sx * 56, 114, 10), (80 + sx * 58, 128, 12)], 6.4, 5, dk)
        s.ell(80 + sx * 58, 134, 14, 9, 8, 7, dk)
        for k in (-1, 1):
            s.spike((80 + sx * 58 + k * 3.4, 139), (80 + sx * 58 + k * 3.4, 150), 1.5, Mat("#ffd870", "metal"), z=16)
    s.ell(80, 94, 0, 52, 52, 46, ball)
    ring = circle_pts(80, 92, 36, 0, 360, 38, 33)
    s.chain(ring, 2.2, 2.2, dk, smooth=False)
    s.ell(80, 90, 38, 22, 22, 12, Mat("#20242e", "chitin", spec=0.9, shine=100))
    s.ell(80, 90, 44, 17, 17, 10, Mat("#f0a030", "glass", trans=0.4, env=0.5, emis="#f08a10", emis_k=0.5))
    s.ell(80, 90, 52, 8, 8, 4, Mat("#1a1008", "plain", spec=0.9, shine=80))
    s.ell(73, 83, 56, 4, 3, 2, Mat("#ffffff", "glow", emis="#ffffff", emis_k=1.0))
    s.chain([(80, 48, 20), (80, 30, 18), (80, 16, 16)], 3.6, 2.4, dk)
    s.ell(80, 12, 16, 6, 6, 6, am)
    rng = np.random.default_rng(3)
    for k in range(5):
        a = -np.pi / 2 + (k - 2) * 0.55
        s.chain([(80, 12, 16), (80 + np.cos(a) * 12 + rng.uniform(-3, 3), 12 + np.sin(a) * 12, 16), (80 + np.cos(a) * 22, 12 + np.sin(a) * 20, 16)], 1.2, 0.5, Mat("#fff2a0", "glow", emis="#ffe060", emis_k=1.4), smooth=False)
    for (x, y) in ((40, 60), (120, 60), (36, 118), (124, 118)):
        s.ell(x, y, 30, 2.4, 2.4, 2, Mat("#cfd6e2", "metal"))
    s.glow(80, 90, 40, "#ffa030", 0.2)
    return s.render()


def hiss_serpent():
    s = Scene(160, 2, seed=30, rim=(1.0, 0.9, 0.5))

    def diamond(c):
        x, y = c["x"] / s.f, c["y"] / s.f
        d = np.abs(((x + y) % 28) - 14) + np.abs(((x - y) % 28) - 14)
        col = np.array([0.82, 0.55, 0.16], np.float32)[None] * np.ones((len(x), 1), np.float32)
        return col, (d < 9).astype(np.float32)
    sc = Mat("#8a9a38", "scale", scale=5.0, bump=1.0, spec=0.4, pattern=diamond)
    sc2 = Mat("#6a7a2c", "scale", scale=5.0, bump=1.0)
    belly = Mat("#d8d08a", "scale", scale=6.0, bump=0.8)
    s.shadow(80, 150, 60, 9, 0.55)
    for (cy, rx, ry, z) in ((128, 56, 20, 0), (106, 46, 18, 6), (86, 36, 16, 10)):
        s.ell(80, cy, z, rx, ry, 26 - z * 0.5, sc)
    s.chain([(128, 138, 0), (140, 142, -4), (148, 132, -6)], 6, 1.5, sc2)
    neck = [(80, 84, 12), (86, 66, 14), (78, 48, 16), (82, 32, 18)]
    s.chain(neck, 17, 12, sc, rz=12)
    s.chain([(80, 84, 22), (86, 66, 24), (78, 48, 26)], 7, 5, belly, rz=3)
    s.plate([(82, 44), (40, 24), (46, 6), (82, 14), (118, 6), (124, 24)], 6, 6, Mat("#7a8a30", "scale", scale=5.0), bevel=5)
    s.plate([(82, 40), (54, 24), (58, 12), (82, 18), (106, 12), (110, 24)], 10, 3, Mat("#e0a030", "skin", spec=0.4), bevel=3)
    s.ell(82, 28, 16, 22, 18, 17, sc)
    s.ell(82, 40, 22, 16, 9, 8, belly)
    for sx in (-1, 1):
        s.eye(82 + sx * 11, 24, 26, 5.6, iris="#ffd028", pupil="slit", sclera="#ffe27a", glow=0.35)
        s.ell(82 + sx * 11, 19, 30, 7, 2.2, 3, sc2, rot=sx * 18)
    s.ell(82, 44, 28, 12, 3, 4, Mat("#150a08", "plain"))
    for x in (76, 88):
        s.spike((x, 44), (x, 52), 1.9, Mat("#f8f4e4", "bone"), z=32)
    s.chain([(82, 46, 28), (82, 56, 28), (78, 64, 28)], 1.4, 0.9, Mat("#e03a4a", "skin", spec=0.5))
    s.chain([(82, 56, 28), (86, 64, 28)], 1.1, 0.7, Mat("#e03a4a", "skin", spec=0.5))
    return s.render()


TABLE = {n: f for n, f in globals().items() if n in (
    "murk_blob", "mire_jelly", "scrap_crab", "rust_gremlin", "shard_hopper", "echo_bat", "facet_beetle", "static_wisp", "surge_bot", "hiss_serpent")}
