"""Rendered mobs, batch 3: Undercity and Sanctum regulars."""
from __future__ import annotations

import numpy as np

from .rutil import Mat, Scene, circle_pts, fur, gear_poly, hexagon, on, shell_plate, smooth
from .mobs_r import dock_raccoon  # noqa: F401

BONE = Mat("#ece4d0", "bone")


def gloom_moth():
    s = Scene(160, 2, seed=41, rim=(0.9, 0.7, 1.0), amb=((0.52, 0.48, 0.6), (0.26, 0.22, 0.32)))

    def eyespot(cx_, cy_, r, c1=(1.0, 0.72, 0.22)):
        def pat(c):
            d = np.sqrt((c["u"] - cx_) ** 2 + (c["v"] - cy_) ** 2) / r
            ring = smooth(1.0, 0.85, d)
            core = smooth(0.55, 0.4, d)
            amber = np.array(c1, np.float32)[None] * np.ones((len(d), 1), np.float32)
            dark = np.array([0.1, 0.07, 0.16], np.float32)[None] * np.ones((len(d), 1), np.float32)
            col = np.where((d < 0.5)[:, None], dark, amber)
            return col, ring
        return pat
    up = Mat("#8e7cbc", "feather", bump=1.2, tip=0.4, pattern=eyespot(0.4, -0.15, 0.3))
    lo = Mat("#7a68a8", "feather", bump=1.2, tip=0.4, pattern=eyespot(0.15, 0.05, 0.24))
    fz = fur("#6a6684", tip=0.5)
    s.shadow(80, 154, 28, 4, 0.2)
    s.glow(80, 90, 70, "#ffb060", 0.18)
    for sx in (-1, 1):
        s.plate([(80 + sx * 10, 78), (80 + sx * 44, 28), (80 + sx * 70, 40), (80 + sx * 72, 70), (80 + sx * 54, 96), (80 + sx * 26, 98)], -4, 3, up, bevel=3)
        s.plate([(80 + sx * 10, 92), (80 + sx * 48, 100), (80 + sx * 52, 134), (80 + sx * 34, 146), (80 + sx * 18, 124)], -6, 3, lo, bevel=3)
        s.chain([(80 + sx * 14, 80, 4), (80 + sx * 44, 36, 2), (80 + sx * 66, 44, 0)], 1.8, 1.0, Mat("#3a3050", "bone"))
    s.chain([(80, 76, 0), (80, 100, 6), (80, 126, 0)], 14, 8, fz, rz=11)
    s.ell(80, 100, 8, 13, 30, 12, fur("#b0a8c8", tip=0.4))
    for k in range(6):
        s.ell(80, 86 + k * 8, 14, 12, 2, 4, fz)
    s.ell(80, 62, 8, 17, 15, 14, fz)
    for sx in (-1, 1):
        s.chain([(80 + sx * 7, 52, 14), (80 + sx * 18, 32, 18), (80 + sx * 26, 20, 18), (80 + sx * 24, 10, 16)], 2.0, 0.7, Mat("#4a4062", "bone"))
        for k in range(6):
            s.chain([(80 + sx * (10 + k * 2.4), 46 - k * 4.4, 16), (80 + sx * (17 + k * 2.4), 44 - k * 4.4, 16)], 0.9, 0.3, Mat("#6a5e88", "bone"), smooth=False)
        s.eye(80 + sx * 8, 62, 22, 6.6, iris="#ffb832", pupil="none", sclera="#ff9a20", glow=0.8)
    s.ell(80, 74, 24, 5, 3, 3, Mat("#3a3050", "chitin"))
    return s.render()


def coolant_axolotl():
    s = Scene(160, 2, seed=42, rim=(0.5, 0.9, 1.0))
    sk = Mat("#e9a3bb", "skin", spec=0.5, shine=44, trans=0.35, bump=0.9)
    sk2 = Mat("#d4829f", "skin", spec=0.4, trans=0.3)
    gl = Mat("#ff7aa0", "skin", spec=0.4, trans=0.6)
    cool = Mat("#58cdf0", "glass", trans=0.9, env=0.55, emis="#40c0f0", emis_k=0.35)
    s.shadow(80, 152, 70, 8, 0.35)
    s.ell(80, 148, -8, 68, 9, 22, cool)
    s.glow(80, 148, 70, "#40c8f8", 0.32)
    s.chain([(100, 130, -2), (128, 138, -4), (148, 122, -4), (146, 104, -2)], 12, 2.4, sk2, rz=7)
    s.ell(80, 124, 0, 38, 28, 26, sk)
    for sx in (-1, 1):
        s.chain([(80 + sx * 28, 116, 8), (80 + sx * 42, 134, 14), (80 + sx * 44, 144, 18)], 8, 5, sk2)
        s.ell(80 + sx * 44, 148, 20, 10, 4.4, 9, sk2)
        for k in (-1, 0, 1):
            s.ell(80 + sx * 44 + k * 4.4, 150, 26, 2.2, 2.2, 2.2, sk)
    s.ell(80, 90, 6, 52, 34, 32, sk)
    s.ell(80, 104, 20, 36, 18, 20, Mat("#f6c8d6", "skin", spec=0.35, trans=0.3))
    for sx in (-1, 1):                                                              # feathery gills, three stalks each side
        for k, (ex, ey) in enumerate(((78, 50), (92, 78), (80, 108))):
            base = (80 + sx * 42, 82 + (k - 1) * 8, 8)
            tip = (80 + sx * ex, ey, 6)
            s.chain([base, ((base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 - 4, 10), tip], 4.4, 1.6, gl)
            for t in np.linspace(0.25, 1.0, 6):
                bx, by = base[0] + (tip[0] - base[0]) * t, base[1] + (tip[1] - base[1]) * t
                s.chain([(bx, by, 8), (bx + sx * 5, by - 7, 8), (bx + sx * 8, by - 11, 8)], 1.6, 0.5, gl, smooth=False)
                s.chain([(bx, by, 8), (bx + sx * 5, by + 6, 8), (bx + sx * 8, by + 10, 8)], 1.6, 0.5, gl, smooth=False)
    for sx in (-1, 1):
        s.eye(80 + sx * 22, 78, 34, 5.4, iris="#0c0a10", pupil="none", sclera="#0c0a10", look=(0, 0))
        s.ell(80 + sx * 34, 100, 28, 6.4, 4.4, 4, Mat("#ff8aa6", "skin", spec=0.3))
    s.chain([(52, 100, 34), (62, 110, 38), (80, 114, 40), (98, 110, 38), (108, 100, 34)], 1.5, 1.5, Mat("#5a2438", "plain"))
    for (x, y) in ((32, 112), (128, 100), (56, 56)):
        s.chain([(x, y, 20), (x, y + 8, 20)], 2.6, 1.2, cool)
        s.ell(x, y + 10, 20, 2.8, 3.4, 2.8, cool)
    return s.render()


def crate_mimic():
    s = Scene(160, 2, seed=43, rim=(1.0, 0.8, 0.6))
    wood = Mat("#a06c3a", "wood", bump=1.2)
    wood2 = Mat("#7a5028", "wood", bump=1.0)
    steel = Mat("#7f8898", "metal")
    s.shadow(80, 152, 56, 8, 0.55)
    for sx in (-1, 1):
        s.chain([(80 + sx * 38, 128, 6), (80 + sx * 46, 142, 10), (80 + sx * 48, 150, 12)], 8, 6, wood2)
        s.ell(80 + sx * 49, 152, 14, 11, 4.4, 8, wood2)
    s.plate([(26, 70), (134, 70), (134, 142), (26, 142)], 10, 22, wood, bevel=3)
    for x in (48, 70, 92, 114):
        s.plate([(x - 0.7, 72), (x + 0.7, 72), (x + 0.7, 140), (x - 0.7, 140)], 31.4, 0.6, Mat("#4e3320", "plain"), bevel=0.5)
    s.ell(80, 86, 28, 52, 15, 12, Mat("#1a060e", "plain", spec=0.1))                      # open mouth
    s.ell(80, 90, 34, 28, 6, 6, Mat("#d84868", "skin", spec=0.6, shine=40))                 # tongue
    s.plate([(18, 78), (142, 78), (146, 62), (14, 62)], 26, 6, wood, bevel=2)
    s.plate([(24, 62), (136, 62), (130, 24), (30, 24)], 4, 10, wood, bevel=3, slope=(0, 0.4))      # lid thrown back
    s.plate([(30, 26), (130, 26), (128, 34), (32, 34)], 14, 4, Mat("#7f8898", "metal"), bevel=1.4, slope=(0, 0.4))
    for k in range(9):
        x = 28 + k * 13
        s.spike((x, 78), (x, 92), 3.6, Mat("#f2ecdc", "bone"), z=34)
        s.spike((x + 6, 142 - 56), (x + 6, 142 - 70), 3.0, Mat("#f2ecdc", "bone"), z=34) if False else None
    for k in range(8):
        x = 33 + k * 13
        s.spike((x, 112), (x, 98), 3.2, Mat("#f2ecdc", "bone"), z=34)
    for sx in (-1, 1):
        s.eye(80 + sx * 22, 80, 38, 6.6, iris="#ffd428", pupil="slit", sclera="#ffe070", glow=0.7)
    s.glow(80, 82, 40, "#ffb020", 0.25)
    for (x, y) in ((30, 76), (130, 76), (30, 132), (130, 132)):
        s.plate([(x - 9, y - 9), (x + 9, y - 9), (x + 9, y + 9), (x - 9, y + 9)], 28, 4, steel, bevel=1.6)
        s.ell(x, y, 36, 2, 2, 2, Mat("#cfd6e2", "metal"))
    s.plate([(26, 108), (134, 108), (134, 114), (26, 114)], 29, 3, steel, bevel=1.4)
    return s.render()


def veil_pangolin():
    s = Scene(160, 2, seed=44, rim=(0.85, 0.75, 1.0), amb=((0.56, 0.52, 0.62), (0.28, 0.24, 0.34)))
    pl = Mat("#b5a8cc", "scale", scale=13.0, bump=0.8, spec=0.3, shine=30, tex=0.1)
    pl2 = Mat("#8f82aa", "scale", scale=13.0, bump=0.8, tex=0.1)
    sk = Mat("#8a7ea4", "skin", spec=0.2, bump=1.2)
    s.shadow(74, 152, 68, 8, 0.55)
    s.chain([(30, 110, -6), (8, 118, -4), (4, 136, -2), (12, 148, 0)], 14, 3.2, pl2, rz=10)
    for (x0, x1, z) in ((100, 104, -8), (56, 50, -8)):
        s.chain([(x0, 116, z), (x1, 134, z), (x1 + 2, 148, z + 2)], 10, 6.4, sk, rz=8)
        s.ell(x1 + 7, 150, z + 6, 12, 4.4, 8, sk)
    s.ell(64, 104, 0, 54, 40, 36, pl)
    s.ell(42, 108, 0, 28, 34, 28, pl)
    s.ell(98, 98, 8, 30, 38, 28, pl)
    s.ell(70, 80, 12, 42, 18, 24, pl)
    for (x0, x1) in ((108, 112), (44, 38)):
        s.chain([(x0, 118, 12), (x1, 134, 14), (x1 + 2, 148, 14)], 11, 7, sk, rz=9)
        s.ell(x1 + 8, 150, 18, 13, 5, 9, sk)
        for k in (0, 1, 2):
            s.spike((x1 + 12 + k * 3.6, 152), (x1 + 18 + k * 4.2, 157), 1.8, BONE, z=22)
    s.chain([(114, 92, 8), (130, 84, 12), (144, 88, 14)], 18, 10, sk, rz=14)
    s.ell(130, 88, 14, 16, 18, 14, sk)
    s.chain([(138, 94, 18), (150, 98, 18), (160, 104, 18)], 11, 3.4, sk)
    s.ell(160, 105, 18, 3.6, 3.2, 3.2, Mat("#1a1420", "skin", spec=0.8))
    s.eye(138, 84, 28, 5, iris="#7a5ad0", pupil="round", sclera="#d8d0f0", look=(0.4, 0.2))
    s.chain([(140, 108, 22), (152, 110, 22)], 1.3, 1.3, Mat("#1a1420", "plain"))
    for (x, y) in ((36, 60), (60, 44), (110, 56)):
        s.glow(x, y, 6, "#e8e0ff", 0.5)
    return s.render()


def mossbound_sloth():
    s = Scene(160, 2, seed=45, rim=(0.7, 1.0, 0.8), amb=((0.52, 0.54, 0.52), (0.26, 0.26, 0.28)))
    st = Mat("#8c9088", "rock", bump=1.5, spec=0.1)
    st2 = Mat("#6e726c", "rock", bump=1.3)
    ms = fur("#4f9a48", tip=0.6, bump=1.3)
    ms2 = fur("#3a7a38", tip=0.5)
    s.shadow(80, 152, 50, 8, 0.55)
    for sx in (-1, 1):
        s.chain([(80 + sx * 20, 120, 4), (80 + sx * 26, 138, 8), (80 + sx * 26, 148, 10)], 14, 9, st2, rz=11)
        s.ell(80 + sx * 26, 150, 14, 14, 5, 10, st2)
    s.ell(80, 100, 0, 40, 46, 34, st)
    s.ell(80, 108, 14, 28, 34, 20, Mat("#a2a69c", "rock", bump=1.2))
    for sx in (-1, 1):
        s.chain([(80 + sx * 34, 70, 6), (80 + sx * 54, 96, 10), (80 + sx * 58, 124, 14), (80 + sx * 56, 142, 14)], 12, 7, st, rz=8)
        for k in (-1, 0, 1):
            s.chain([(80 + sx * (56 + k * 5), 142, 16), (80 + sx * (58 + k * 5.6), 152, 18), (80 + sx * (58 + k * 6), 158, 18)], 3.4, 0.9, BONE)
    for (x, y, rx, ry) in ((52, 78, 18, 12), (108, 76, 16, 11), (64, 114, 14, 10), (98, 122, 13, 9), (48, 130, 10, 8)):
        s.ell(x, y, 24, rx, ry, 10, ms)
        s.ell(x - 2, y - 2, 30, rx * 0.6, ry * 0.5, 6, ms2)
    for x in (44, 64, 100, 116):
        s.chain([(x, 84, 26), (x + (3 if x < 80 else -3), 104, 28), (x + (6 if x < 80 else -6), 124, 26)], 2.6, 1.0, ms2)
    s.ell(80, 52, 8, 30, 26, 24, st)
    s.ell(80, 24, 12, 30, 12, 16, ms, ymax=36)
    s.ell(80, 60, 22, 22, 18, 14, Mat("#a6aa9e", "rock", bump=1.0))
    for sx in (-1, 1):
        s.ell(80 + sx * 14, 56, 30, 11, 14, 5, Mat("#3a3a40", "rock", spec=0.05), rot=sx * 28)
        s.eye(80 + sx * 13, 58, 34, 4.8, iris="#f2c040", pupil="hslit", sclera="#e8e4d0", look=(0, 0.3), squash=0.55)
        s.ell(80 + sx * 13, 53.5, 38, 6.6, 2.6, 3, st2)
    s.ell(80, 68, 34, 4.4, 3, 3, Mat("#1c1c20", "skin", spec=0.7))
    s.chain([(70, 80, 32), (80, 83, 34), (90, 80, 32)], 1.4, 1.4, Mat("#2a2a30", "plain"))
    return s.render()


def mirror_shade():
    s = Scene(160, 2, seed=46, rim=(0.8, 0.8, 1.0), amb=((0.5, 0.52, 0.7), (0.26, 0.24, 0.42)))
    gl = Mat("#8ad0f4", "glass", spec=1.0, shine=140, env=1.0, trans=0.5, bump=0.4)
    gl2 = Mat("#a890f4", "glass", spec=1.0, shine=140, env=1.0, trans=0.5)
    dk = Mat("#14102e", "chitin", spec=0.9, shine=120, env=0.6)
    s.shadow(80, 154, 26, 4, 0.2)
    s.glow(80, 80, 70, "#8a90ff", 0.28)
    s.chain([(80, 100, 0), (78, 128, 0), (82, 148, -2)], 22, 2, gl, rz=14)
    body = [(80, 30), (46, 56), (40, 100), (56, 150), (80, 130), (104, 150), (120, 100), (114, 56)]
    s.plate(body, -4, 16, gl, bevel=10)
    facets = [[(80, 56), (52, 66), (60, 100)], [(80, 56), (108, 66), (100, 100)], [(52, 66), (44, 104), (60, 100)], [(108, 66), (116, 104), (100, 100)],
              [(60, 100), (100, 100), (80, 132)], [(60, 100), (56, 142), (80, 132)], [(100, 100), (104, 142), (80, 132)]]
    for k, f in enumerate(facets):
        s.plate(f, 12, 4, gl2 if k % 2 else gl, bevel=1.5, slope=((k % 3 - 1) * 0.16, ((k // 2) % 3 - 1) * 0.12))
    for sx in (-1, 1):
        s.chain([(80 + sx * 34, 62, 8), (80 + sx * 50, 92, 12), (80 + sx * 56, 118, 14)], 8, 4, gl, rz=6)
        for k in (-1, 0, 1):
            s.chain([(80 + sx * 56, 118, 16), (80 + sx * (60 + k * 3), 130, 18), (80 + sx * (62 + k * 4.5), 140, 18)], 2.2, 0.5, Mat("#e8f0ff", "glass", env=1.0))
    s.ell(80, 38, 8, 22, 26, 18, gl)
    s.ell(80, 40, 22, 17, 21, 12, dk)
    for sx in (-1, 1):
        s.ell(80 + sx * 7, 38, 32, 6, 2.6, 3, Mat("#f4ffff", "glow", emis="#c8f0ff", emis_k=1.6), rot=-sx * 10)
        s.glow(80 + sx * 7, 38, 12, "#bfe8ff", 0.5)
    for (x, y, r) in ((26, 56, 7), (140, 76, 8), (24, 112, 6), (136, 128, 7), (116, 20, 6)):
        s.plate([(x, y - r * 1.8), (x + r, y), (x, y + r * 1.8), (x - r, y)], 8, 5, gl2, bevel=2.6, slope=(0.06, -0.04))
    return s.render()


def pillar_sentinel():
    s = Scene(160, 2, seed=47, rim=(0.85, 0.8, 1.0), amb=((0.56, 0.54, 0.62), (0.28, 0.25, 0.34)))
    st = Mat("#b6a9cb", "rock", bump=1.2, spec=0.12)
    dk = Mat("#8c80a6", "rock", bump=1.1)
    gold = Mat("#e8c870", "metal", spec=0.8, shine=50, env=0.35)
    glyph = Mat("#ffe090", "glow", emis="#ffd070", emis_k=1.3)
    s.shadow(80, 152, 56, 8, 0.55)
    s.plate([(30, 138), (130, 138), (130, 150), (30, 150)], 8, 12, dk, bevel=3)
    for sx in (-1, 1):
        s.plate([(80 + sx * 48, 70), (80 + sx * 66, 70), (80 + sx * 66, 138), (80 + sx * 48, 138)], 6, 16, st, bevel=4)
        s.plate([(80 + sx * 44, 128), (80 + sx * 72, 128), (80 + sx * 72, 142), (80 + sx * 44, 142)], 10, 14, dk, bevel=4)
        for y in (86, 104):
            s.plate([(80 + sx * 48, y), (80 + sx * 66, y), (80 + sx * 66, y + 2), (80 + sx * 48, y + 2)], 22, 1.2, dk, bevel=0.6)
    s.plate([(50, 100), (110, 100), (106, 140), (54, 140)], 6, 22, dk, bevel=4)
    s.plate([(38, 56), (122, 56), (118, 104), (42, 104)], 8, 26, st, bevel=5)
    for y in (66, 94):
        s.plate([(38, y), (122, y), (122, y + 3), (38, y + 3)], 34, 2, gold, bevel=1)
    s.plate([(80, 70), (96, 80), (80, 90), (64, 80)], 34, 3, glyph, bevel=1)
    s.glow(80, 80, 24, "#ffd070", 0.5)
    s.plate([(28, 46), (132, 46), (126, 62), (34, 62)], 18, 14, st, bevel=4)
    s.plate([(58, 6), (102, 6), (102, 48), (58, 48)], 12, 26, st, bevel=4)
    s.plate([(56, 6), (104, 6), (104, 12), (56, 12)], 30, 4, gold, bevel=1.4)
    for sx in (-1, 1):
        s.plate([(80 + sx * 6, 26), (80 + sx * 22, 22), (80 + sx * 22, 30), (80 + sx * 8, 34)], 36, 3, glyph, bevel=1)
        s.glow(80 + sx * 14, 28, 10, "#ffd070", 0.5)
    s.plate([(78, 32), (82, 32), (82, 40), (78, 40)], 36, 3, dk, bevel=1)
    s.plate([(68, 42), (92, 42), (92, 44), (68, 44)], 36, 2, dk, bevel=0.8)
    for pts in ([(50, 70, 34), (58, 82, 34), (52, 96, 34)], [(112, 112, 30), (104, 124, 30)], [(70, 14, 34), (74, 24, 34)]):
        s.chain(pts, 1.0, 0.7, Mat("#5a4c78", "plain"), smooth=False)
    return s.render()


TABLE = {n: globals()[n] for n in ("gloom_moth", "coolant_axolotl", "crate_mimic", "veil_pangolin", "mossbound_sloth", "mirror_shade", "pillar_sentinel", "dock_raccoon")}
