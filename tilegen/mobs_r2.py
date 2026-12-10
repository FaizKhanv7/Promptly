"""Rendered mobs, batch 2: Ember Reach, The Breach, Frostspire."""
from __future__ import annotations

import numpy as np
from PIL import Image

from .rutil import Mat, Scene, circle_pts, fur, gear_poly, hexagon, on, shell_plate, smooth

EMBER = Mat("#ffb040", "glow", emis="#ff8a20", emis_k=1.3)
BONE = Mat("#ece4d0", "bone")


def cinder_imp():
    s = Scene(160, 2, seed=31, rim=(1.0, 0.6, 0.4), amb=((0.55, 0.45, 0.45), (0.3, 0.2, 0.24)))
    sk = Mat("#9c3a2c", "lava", bump=1.1, emis_k=1.3)
    sk2 = Mat("#7a2c26", "skin", spec=0.15, bump=1.0)
    horn = Mat("#2a1c1e", "chitin", spec=0.6)
    wing = Mat("#4a2434", "skin", trans=0.5, spec=0.15)
    s.shadow(80, 150, 38, 7, 0.55)
    for sx in (-1, 1):                                                                # wings
        s.plate([(80 + sx * 14, 80), (80 + sx * 62, 42), (80 + sx * 66, 80), (80 + sx * 50, 74), (80 + sx * 42, 104), (80 + sx * 26, 92)], -8, 3, wing, bevel=2.4)
        s.chain([(80 + sx * 16, 82, -4), (80 + sx * 44, 58, -2), (80 + sx * 62, 42, -2)], 2.6, 1.4, horn)
    s.chain([(88, 124, -6), (116, 136, -6), (128, 118, -4), (122, 100, -2)], 5, 1.6, sk2)
    for k in range(5):                                                                 # tail flame
        s.ell(122 + np.sin(k) * 2, 96 - k * 5, -2, 6 - k, 7 - k, 5 - k * 0.6, EMBER)
    s.glow(122, 90, 18, "#ff9a30", 0.5)
    for sx in (-1, 1):
        s.chain([(80 + sx * 10, 108, 2), (80 + sx * 14, 128, 8), (80 + sx * 12, 144, 10)], 8, 5.4, sk2, rz=6)
        s.ell(80 + sx * 13, 148, 16, 9, 4.4, 9, horn)
    s.ell(80, 96, 0, 24, 30, 20, sk)
    s.ell(80, 106, 8, 15, 16, 12, Mat("#b8503a", "skin", spec=0.15))
    s.chain([(58, 80, 4), (46, 96, 8), (44, 114, 14)], 5.6, 4, sk2)                       # left arm
    s.ell(43, 118, 14, 5.4, 5.8, 5, sk2)
    s.chain([(102, 80, 4), (116, 70, 10), (122, 52, 16)], 5.6, 4, sk2)                    # right arm raised with the stolen spark
    s.ell(122, 48, 16, 5.6, 5.8, 5, sk2)
    s.ell(124, 34, 20, 10, 10, 10, Mat("#aef0ff", "glow", emis="#80e8ff", emis_k=1.3))
    s.ell(121, 31, 28, 4, 3, 3, Mat("#ffffff", "glow", emis="#ffffff", emis_k=1.2))
    s.glow(124, 34, 30, "#80e8ff", 0.55)
    s.ell(80, 52, 6, 22, 19, 20, sk)
    for sx in (-1, 1):
        s.chain([(80 + sx * 12, 40, 6), (80 + sx * 20, 24, 8), (80 + sx * 18, 12, 8)], 6, 1.2, horn)
        s.eye(80 + sx * 9, 50, 22, 5.4, iris="#ffd030", pupil="slit", sclera="#ffb040", glow=0.6)
        s.ell(80 + sx * 9, 44, 26, 7, 2.4, 3, sk2, rot=sx * 16)
    s.ell(80, 64, 24, 11, 6, 6, Mat("#1a0a0a", "plain"))
    for x in (72, 77, 83, 88):
        s.spike((x, 62), (x, 68), 1.7, BONE, z=28)
    s.glow(80, 90, 40, "#ff6a20", 0.2)
    return s.render()


def slag_crawler():
    s = Scene(160, 2, seed=32, rim=(1.0, 0.65, 0.4), amb=((0.5, 0.42, 0.42), (0.26, 0.2, 0.24)))
    rock = Mat("#4a3a3e", "lava", bump=1.4, emis_k=1.8)
    body = Mat("#9a4a30", "chitin", spec=0.35, bump=0.8)
    horn = Mat("#2a1c1e", "chitin", spec=0.6)
    s.shadow(76, 150, 66, 9, 0.6)
    for k in range(6):
        x = 36 + k * 15
        s.chain([(x, 126, 4), (x + (4 if k % 2 else -4), 140, 6), (x + 2, 150, 8)], 6, 3.4, horn, smooth=False)
    s.chain([(30, 126, 0), (64, 122, 4), (98, 120, 6)], 16, 18, body, rz=14)
    s.ell(70, 100, 0, 52, 32, 34, rock)
    s.ell(46, 96, 8, 24, 20, 20, rock)
    s.ell(92, 104, 10, 24, 20, 20, rock)
    for (x, y, h, r) in ((50, 72, 14, 5), (70, 66, 18, 6), (90, 74, 14, 5)):
        s.chain([(x, y + 6, 18), (x, y - h * 0.4, 22), (x + 2, y - h, 20)], r, 1.2, horn)
    s.chain([(100, 124, 6), (120, 124, 12), (128, 126, 14)], 16, 14, body, rz=13)
    s.ell(126, 122, 14, 18, 17, 16, body)
    s.eye(134, 114, 26, 6.6, iris="#ffd040", pupil="round", sclera="#ff8a28", glow=0.7, look=(0.4, 0.2))
    for sx in (-1, 1):
        s.chain([(134, 134 + sx * 5, 24), (146, 138 + sx * 8, 26), (150, 132 + sx * 10, 26)], 4, 1, horn)
    for x in (24, 54, 84):
        s.ell(x, 142, 8, 2.6, 5, 2.6, EMBER)
    s.glow(70, 100, 70, "#ff7a28", 0.4)
    return s.render()


def _hound(kind):
    ash = kind == "ash"
    s = Scene(160, 2, seed=33 if ash else 34, rim=(1.0, 0.6, 0.4) if ash else (0.7, 0.9, 1.0))
    f = fur("#4a4044", tip=0.5) if ash else fur("#d4e4f0", tip=0.35)
    fd = fur("#2c2528", tip=0.3) if ash else fur("#a4bcd0", tip=0.3)
    glow = "#ff7a28" if ash else "#8fe0ff"
    s.shadow(76, 150, 64, 8, 0.55)
    for (x0, x1) in ((98, 100), (50, 46)):                                           # far legs
        s.chain([(x0, 112, -8), (x1, 130, -6), (x1 + 2, 146, -4)], 8, 5, fd, rz=6)
        s.ell(x1 + 5, 148, 0, 9, 4.4, 7, fd)
    s.chain([(26, 92, -6), (10, 80, -8), (6, 58, -8), (12, 44, -8)], 8, 2.4, f)                    # tail
    s.ell(60, 98, 0, 38, 24, 22, f)
    s.ell(34, 100, 0, 22, 24, 18, f)
    s.ell(96, 94, 4, 24, 28, 20, f)
    for (x, y, h) in ((44, 74, 24), (58, 72, 28), (72, 72, 32), (86, 74, 30), (98, 76, 24)):      # mane / spines
        s.chain([(x, y + 4, 8), (x - 3, y - h * 0.5, 10), (x - 8, y - h, 10)], 7, 1.0, fd if ash else Mat("#e8f6ff", "glass", trans=0.7))
    s.chain([(100, 80, 6), (116, 64, 8), (124, 56, 10)], 20, 14, f, rz=14)
    s.ell(130, 54, 10, 22, 19, 17, f)
    s.chain([(138, 60, 12), (150, 64, 12), (156, 68, 12)], 12, 8, f)
    s.ell(158, 66, 12, 5.4, 4.4, 4.4, Mat("#14100e", "skin", spec=0.8, shine=60))
    for dx in (-1, 1):
        s.plate([(120 + dx * 6, 42), (126 + dx * 6, 18), (138 + dx * 6, 40)], 2 if dx < 0 else -6, 4, fd, bevel=3)
    s.eye(138, 50, 26, 5.4, iris="#ffd040" if ash else "#8fe8ff", pupil="slit", sclera="#ff9a30" if ash else "#e8f8ff", glow=0.6 if ash else 0.3, look=(0.3, 0.1))
    for x in (144, 150):
        s.spike((x, 72), (x, 80 if ash else 84), 2.0, BONE, z=18)
    for (x0, x1) in ((104, 108), (40, 32)):                                           # near legs
        s.chain([(x0, 112, 10), (x1, 130, 12), (x1 + 2, 146, 12)], 10, 6, f, rz=8)
        s.ell(x1 + 6, 148, 16, 11, 5, 8, f)
        for k in (0, 1, 2):
            s.spike((x1 + 9 + k * 3, 150), (x1 + 12 + k * 3, 154), 1.3, BONE, z=18)
    if ash:
        s.ell(108, 96, 22, 12, 12, 8, Mat("#ffc050", "glow", emis="#ff8a20", emis_k=1.3))
        s.glow(108, 96, 26, "#ff8a30", 0.6)
        for pts in ([(40, 84, 20), (52, 96, 22), (46, 110, 20)], [(70, 82, 22), (78, 94, 24)], [(120, 86, 14), (130, 94, 14)]):
            s.chain(pts, 1.6, 0.8, EMBER, smooth=False)
    else:
        for (x, y) in ((70, 76), (92, 80), (50, 82)):
            s.spike((x, y), (x + 2, y - 12), 3, Mat("#ecf8ff", "glass", trans=0.7), z=16)
        s.glow(150, 74, 14, "#bfeaff", 0.3)
    return s.render()


def ash_hound():
    return _hound("ash")


def rime_hound():
    return _hound("rime")


def _glitch(im, bands):
    a = np.array(im)
    b = a.copy()
    for (y0, y1, dx) in bands:
        b[y0:y1] = np.roll(a[y0:y1], dx, axis=1)
    return Image.fromarray(b, "RGBA")


def fracture_wraith():
    s = Scene(160, 2, seed=35, rim=(0.4, 0.9, 1.0), amb=((0.4, 0.42, 0.62), (0.2, 0.18, 0.34)))
    cl = Mat("#3a3ea0", "cloth", bump=1.4, spec=0.1)
    cl2 = Mat("#262a72", "cloth", bump=1.2)
    bone = Mat("#c8d0ec", "bone", spec=0.3)
    s.shadow(80, 154, 24, 4, 0.25)
    for k in range(9):                                                                # tattered hem strips
        x = 40 + k * 10
        s.plate([(x - 7, 96), (x + 7, 96), (x + 8, 130 + (k * 5) % 11), (x + 1, 136 + (k * 7) % 9), (x - 6, 128 + (k * 3) % 8)], -10 + (k % 3), 3, cl2, bevel=3)
    s.chain([(80, 56, 0), (80, 90, 4), (80, 124, 0)], 26, 14, cl, rz=20)
    s.ell(80, 100, 6, 32, 36, 22, cl)
    for sx in (-1, 1):                                                                 # sleeves + claws
        s.chain([(80 + sx * 24, 68, 8), (80 + sx * 40, 92, 14), (80 + sx * 44, 112, 18)], 9, 5, cl, rz=6)
        for k in (-1, 0, 1):
            s.chain([(80 + sx * 44, 112, 20), (80 + sx * (48 + k * 4), 124, 22), (80 + sx * (50 + k * 5), 134, 22)], 2.2, 0.5, bone)
    s.ell(80, 44, 10, 28, 30, 24, cl)
    s.ell(80, 48, 24, 19, 22, 14, Mat("#07061a", "plain", spec=0.05))
    for sx in (-1, 1):
        s.ell(80 + sx * 8, 46, 32, 6, 3.4, 3, Mat("#b8ffff", "glow", emis="#60f0ff", emis_k=1.6), rot=-sx * 14)
        s.glow(80 + sx * 8, 46, 14, "#60f0ff", 0.55)
    for pts in ([(52, 80, 28), (60, 96, 30), (54, 112, 28)], [(104, 72, 26), (98, 90, 28), (106, 108, 28)], [(80, 112, 28), (84, 128, 26)]):
        s.chain(pts, 1.6, 0.8, Mat("#9ffaff", "glow", emis="#50f0ff", emis_k=1.5), smooth=False)
    s.glow(80, 80, 64, "#6070ff", 0.3)
    return _glitch(s.render(), [(58, 66, 4), (92, 100, -5), (120, 128, 4)])


def sentry_drone():
    s = Scene(160, 2, seed=36, rim=(0.6, 0.8, 1.0))
    hull = Mat("#5b6fa8", "metal", spec=0.85, shine=70, env=0.5)
    dk = Mat("#313a5e", "metal", spec=0.6, env=0.3)

    def hazard(c):
        x, y = c["x"] / s.f, c["y"] / s.f
        w = smooth(0.0, 0.2, np.sin((x + y) * 0.42)) * smooth(0.5, 0.38, np.abs(c["v"] - 0.45))
        return np.array([0.95, 0.75, 0.15], np.float32)[None] * np.ones((len(x), 1), np.float32), w * 0.9
    body = Mat("#5b6fa8", "metal", spec=0.85, shine=70, env=0.5, pattern=hazard)
    s.shadow(80, 152, 34, 5, 0.3)
    s.glow(80, 128, 24, "#8fe0ff", 0.7)
    s.chain([(80, 112, 10), (80, 126, 10), (80, 138, 10)], 10, 2, Mat("#c8f2ff", "glow", emis="#80e0ff", emis_k=1.3))
    for sx in (-1, 1):
        s.chain([(80 + sx * 40, 80, 4), (80 + sx * 54, 90, 8), (80 + sx * 58, 100, 10)], 7, 6, dk)
        s.chain([(80 + sx * 58, 96, 10), (80 + sx * 58, 114, 10)], 6, 5, hull)
        s.chain([(80 + sx * 58, 112, 10), (80 + sx * 58, 128, 10)], 3, 3, Mat("#14161e", "metal", spec=0.9))
    s.ell(80, 86, 0, 52, 36, 44, body)
    s.ell(80, 62, 6, 34, 22, 30, hull)
    s.ell(80, 82, 36, 22, 22, 12, Mat("#1a1c26", "chitin", spec=0.9, shine=90))
    s.ell(80, 82, 42, 17, 17, 10, Mat("#e04a44", "glass", trans=0.4, env=0.5, emis="#ff3a30", emis_k=0.7))
    s.ell(80, 82, 50, 8, 8, 4, Mat("#0e0808", "plain", spec=0.9, shine=80))
    s.ell(73, 75, 54, 4, 3, 2, Mat("#ffffff", "glow", emis="#ffffff", emis_k=1.2))
    s.glow(80, 82, 30, "#ff3a30", 0.4)
    s.chain([(80, 44, 22), (80, 24, 20), (80, 14, 18)], 3, 2, dk)
    s.ell(80, 10, 18, 4.4, 4.4, 4.4, Mat("#ff5a50", "glow", emis="#ff3a30", emis_k=1.2))
    s.plate([(30, 46), (130, 46), (122, 52), (38, 52)], 24, 3, Mat("#b6c4e0", "metal", spec=0.7), bevel=1.2)
    return s.render()


def void_maw():
    s = Scene(160, 2, seed=37, rim=(0.7, 0.6, 1.0), amb=((0.46, 0.44, 0.62), (0.22, 0.18, 0.34)))
    pl = Mat("#5a4fb0", "chitin", spec=0.5, shine=50, bump=1.0)
    pl2 = Mat("#3f3688", "chitin", spec=0.4)
    s.shadow(80, 150, 66, 9, 0.6)
    for sx in (-1, 1):
        s.chain([(80 + sx * 44, 112, 4), (80 + sx * 58, 134, 8), (80 + sx * 60, 148, 10)], 12, 8, pl2, rz=9)
    s.ell(80, 96, 0, 62, 56, 44, pl, ymax=146)
    SHL = (80, 96, 0, 62, 56, 44)
    for k in range(9):
        a = np.radians(-172 + k * 20.5)
        pts = [(80 + np.cos(a) * 26, 96 + np.sin(a) * 26), (80 + np.cos(a - 0.19) * 58, 96 + np.sin(a - 0.19) * 52), (80 + np.cos(a + 0.19) * 58, 96 + np.sin(a + 0.19) * 52)]
        shell_plate(s, SHL, pts, pl2 if k % 2 else pl, thick=6, bevel=3)
    s.ell(80, 108, 30, 40, 30, 12, Mat("#0b0720", "plain", spec=0.05))
    for rr, kk in ((26, 0.5), (18, 0.8), (10, 1.2)):
        pts = circle_pts(80, 110, rr, 0, 360, 40, 25)
        s.chain(pts, 1.6, 1.6, Mat("#8a6cff", "glow", emis="#7050ff", emis_k=kk), smooth=False)
    s.ell(80, 110, 44, 6, 5, 4, Mat("#d8ccff", "glow", emis="#b8a0ff", emis_k=1.5))
    s.glow(80, 110, 40, "#7a5aff", 0.45)
    for k in range(18):
        a = np.radians(k * 20)
        rx, ry = 40, 30
        x, y = 80 + np.cos(a) * rx, 108 + np.sin(a) * ry
        inx, iny = 80 + np.cos(a) * (rx - 14), 108 + np.sin(a) * (ry - 11)
        s.chain([(x, y, 34), ((x + inx) / 2, (y + iny) / 2, 38), (inx, iny, 36)], 3.2, 0.6, Mat("#f0ecff", "bone", spec=0.4), smooth=False)
    for sx in (-1, 1):
        s.chain([(80 + sx * 30, 52, 16), (80 + sx * 34, 36, 22), (80 + sx * 34, 24, 24)], 4.4, 3.4, pl2)
        s.eye(80 + sx * 34, 20, 28, 8.4, iris="#58f0ff", pupil="round", sclera="#d8f4ff", glow=0.5)
    return s.render()


def frostling():
    s = Scene(160, 2, seed=38, rim=(0.6, 0.85, 1.0), amb=((0.58, 0.62, 0.7), (0.3, 0.32, 0.42)))
    sn = fur("#e6f1fa", tip=0.2, bump=0.8)
    ic = Mat("#9ad4f2", "glass", trans=0.8, env=0.4, emis="#60c0ee", emis_k=0.15)
    cloth = Mat("#3a82c0", "cloth", bump=1.2)
    s.shadow(80, 150, 40, 7, 0.5)
    for sx in (-1, 1):
        s.chain([(80 + sx * 14, 124, 4), (80 + sx * 17, 138, 8), (80 + sx * 17, 146, 10)], 10, 7, sn, rz=8)
        s.ell(80 + sx * 17, 148, 14, 12, 5.4, 10, ic)
    s.ell(80, 108, 0, 34, 34, 28, sn)
    for sx in (-1, 1):
        s.chain([(80 + sx * 30, 94, 6), (80 + sx * 44, 108, 10), (80 + sx * 46, 124, 14)], 7.4, 5.6, sn)
        s.ell(80 + sx * 46, 128, 14, 6.6, 6.6, 6, ic)
    s.ell(80, 62, 8, 30, 27, 26, sn)
    for (x, h, r, a) in ((52, 24, 6, -0.5), (64, 34, 7, -0.22), (80, 42, 8, 0), (96, 34, 7, 0.22), (108, 24, 6, 0.5)):
        s.chain([(x, 42, 14), (x + np.sin(a) * h * 0.5, 42 - h * 0.5, 16), (x + np.sin(a) * h, 42 - h, 16)], r, 1.0, ic, smooth=False)
    s.chain([(80 + 27 * np.cos(np.radians(a)), 86 + 7 * np.sin(np.radians(a)), 16 + 12 * np.sin(np.radians(a))) for a in np.linspace(-10, 190, 13)], 6.2, 6.2, cloth)
    s.chain([(96, 92, 26), (100, 108, 26), (96, 124, 24)], 6.0, 4.4, cloth)
    for sx in (-1, 1):
        s.eye(80 + sx * 12, 62, 28, 8, iris="#3a78c8", pupil="round", sclera="#f4f8ff", look=(0, 0.2))
        s.ell(80 + sx * 21, 74, 20, 6.4, 4, 4, Mat("#bcd8f0", "skin", spec=0.2))
    s.ell(80, 74, 33, 4, 3, 3, Mat("#f0a090", "skin", spec=0.5))
    s.chain([(72, 86, 30), (80, 89, 32), (88, 86, 30)], 1.3, 1.3, Mat("#2a3a58", "plain"))
    for (x, y, r) in ((124, 70, 5), (136, 58, 3.6), (130, 80, 2.6)):
        s.ell(x, y, 10, r, r, r, Mat("#f4faff", "cloth"))
    return s.render()


def whiteout_owl():
    s = Scene(160, 2, seed=39, rim=(0.7, 0.88, 1.0), amb=((0.58, 0.6, 0.66), (0.3, 0.3, 0.4)))
    fe = Mat("#cfdcea", "feather", bump=1.3, tip=0.3)
    fe2 = Mat("#9fb4cc", "feather", bump=1.3)
    disc = Mat("#f2f6fa", "feather", bump=1.0)
    amber = Mat("#e6a840", "chitin", spec=0.6)
    s.shadow(80, 152, 40, 7, 0.5)
    for sx in (-1, 1):
        for k in (-1, 0, 1):
            s.chain([(80 + sx * 14 + k * 4, 140, 10), (80 + sx * 14 + k * 4.4, 148, 12), (80 + sx * 14 + k * 5.4, 154, 12)], 2.2, 0.8, amber)
    for sx in (-1, 1):
        s.plate([(80 + sx * 22, 70), (80 + sx * 54, 84), (80 + sx * 58, 118), (80 + sx * 44, 148), (80 + sx * 28, 132), (80 + sx * 24, 110)], -2, 8, fe2, bevel=6)
        for k in range(5):
            s.plate([(80 + sx * (26 + k * 6), 96 + k * 2), (80 + sx * (32 + k * 6), 98 + k * 2), (80 + sx * (33 + k * 6), 134 + k * 3), (80 + sx * (27 + k * 6), 130 + k * 3)], 6, 2, fe, bevel=1.4)
    s.ell(80, 100, 0, 36, 46, 32, fe)
    s.ell(80, 108, 12, 24, 36, 18, disc)
    for k in range(4):
        for j in range(3 + k % 2):
            x = 66 + j * 14 - (k % 2) * 7
            s.ell(x, 100 + k * 9, 24, 7, 4.6, 3, fe2)
    for sx in (-1, 1):
        s.plate([(80 + sx * 12, 40), (80 + sx * 26, 6), (80 + sx * 30, 44)], 4, 5, fe2, bevel=4)
    s.ell(80, 54, 10, 38, 32, 28, fe)
    s.ell(80, 56, 24, 32, 26, 14, disc)
    for sx in (-1, 1):
        s.ell(80 + sx * 15, 54, 34, 15, 15, 5, Mat("#c0d0e0", "feather", bump=0.5))
        s.eye(80 + sx * 15, 54, 36, 11, iris="#ffc828", pupil="round", sclera="#ffd860", look=(0, 0.2), glow=0.25)
    s.chain([(80, 62, 44), (80, 72, 48), (80, 80, 44)], 6, 1.8, amber)
    for (x, y) in ((16, 30), (140, 22), (24, 120), (140, 110), (10, 76)):
        s.glow(x, y, 6, "#ffffff", 0.7)
    return s.render()


def glacier_tortoise():
    s = Scene(160, 2, seed=40, rim=(0.7, 0.9, 1.0), amb=((0.56, 0.6, 0.68), (0.28, 0.3, 0.4)))
    ice = Mat("#a4cfe8", "glass", trans=0.7, env=0.45, spec=0.9, bump=0.8)
    ice2 = Mat("#7fb0d4", "glass", trans=0.6, env=0.4)
    skin = Mat("#6f8aa4", "skin", spec=0.3, bump=1.4)
    s.shadow(74, 152, 66, 9, 0.55)
    for (x, z) in ((40, 6), (66, -6), (96, -6), (122, 6)):
        s.chain([(x, 110, z), (x + 2, 130, z + 4), (x + 2, 146, z + 6)], 12, 9, skin, rz=9)
        s.ell(x + 4, 149, z + 8, 13, 5.4, 9, Mat("#4a607a", "skin"))
    s.chain([(116, 100, 8), (136, 100, 10), (150, 94, 12)], 14, 9, skin)
    s.ell(152, 92, 12, 12, 10, 10, skin)
    s.eye(156, 88, 20, 4.4, iris="#3c88c8", pupil="round", sclera="#d8ecf8", look=(0.4, 0.1))
    s.chain([(152, 100, 18), (160, 101, 18)], 1.2, 1.0, Mat("#1a2030", "plain"))
    SH = (78, 92, 0, 64, 52, 46)
    s.ell(*SH, ice, ymax=132)
    for (x, y, rr) in ((78, 62, 14), (52, 76, 13), (104, 76, 13), (36, 98, 12), (78, 96, 15), (120, 98, 12), (60, 112, 11), (96, 112, 11)):
        shell_plate(s, SH, hexagon(x, y, rr), ice2 if (x + y) % 2 else ice, thick=4.5, bevel=3)
    for (x, y, h, r) in ((58, 56, 34, 6), (80, 48, 48, 8), (102, 58, 32, 6)):
        s.chain([(x, y + 6, 24), (x + 1, y - h * 0.5, 28), (x + 2, y - h, 26)], r, 0.8, Mat("#e8f6ff", "glass", trans=0.85, env=0.5, emis="#a0d8ff", emis_k=0.12), smooth=False)
    s.ell(78, 130, 4, 62, 6, 22, Mat("#7fa0b8", "rock", bump=1.2))
    for (x, y) in ((24, 98), (130, 76), (96, 38)):
        s.ell(x, y, 30, 8, 3.6, 5, Mat("#f4faff", "cloth", bump=0.8))
    return s.render()


TABLE = {n: globals()[n] for n in ("cinder_imp", "slag_crawler", "ash_hound", "fracture_wraith", "sentry_drone", "void_maw", "frostling", "rime_hound", "whiteout_owl", "glacier_tortoise")}
