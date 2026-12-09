"""Rendered bosses (design 256 -> 192px pixel art): Charge Thief, Breach Warden, Frost Vortex, Iron Golem, Mirror Hydra."""
from __future__ import annotations

import numpy as np

from .rutil import Mat, Scene, circle_pts, gear_poly, hexagon, on, shell_plate, smooth

BONE = Mat("#ece4d0", "bone")


def charge_thief():
    s = Scene(256, 2, seed=51, rim=(1.0, 0.6, 0.4), amb=((0.5, 0.45, 0.5), (0.26, 0.2, 0.28)))
    cl = Mat("#6a3552", "cloth", bump=1.4)
    cl2 = Mat("#44203a", "cloth", bump=1.2)
    sc = Mat("#e0603a", "cloth", bump=1.0)
    gold = Mat("#e0b050", "metal", spec=0.7)
    steel = Mat("#c8d0e0", "metal", spec=0.9, shine=70)
    sack = Mat("#b08a58", "cloth", bump=1.6)
    ch = Mat("#bff4ff", "glow", emis="#70e8ff", emis_k=1.4)
    s.shadow(128, 240, 70, 10, 0.55)
    for sx in (-1, 1):
        s.ell(128 + sx * 24, 232, 12, 18, 10, 18, Mat("#2a1a2c", "cloth"))
    s.glow(188, 150, 60, "#70e8ff", 0.4)
    s.ell(190, 164, -10, 38, 44, 32, sack)
    s.plate([(166, 126), (214, 126), (204, 142), (176, 142)], 10, 12, cl2, bevel=4)
    s.chain([(170, 134, 18), (190, 142, 22), (210, 134, 18)], 4, 4, Mat("#d8b050", "cloth"))
    for (x, y) in ((176, 160), (198, 176), (184, 190), (208, 150), (172, 178)):
        s.ell(x, y, 26, 6, 6, 6, ch)
    for (x, y) in ((186, 112), (204, 100), (214, 116), (194, 92)):
        s.chain([(x, y + 8, 22), (x, y - 8, 22)], 2, 0.6, Mat("#fff6a0", "glow", emis="#ffe060", emis_k=1.4))
    s.plate([(72, 140), (184, 140), (214, 236), (42, 236)], -6, 22, cl2, bevel=8)
    s.ell(128, 150, 4, 56, 78, 42, cl)
    for k in range(7):
        x = 78 + k * 16
        s.chain([(x, 150, 40), (x - (64 - x) * 0.12, 190, 40), (x - (64 - x) * 0.3, 232, 36)], 2.4, 1.2, cl2, smooth=False)
    s.plate([(72, 168), (184, 168), (184, 180), (72, 180)], 40, 4, Mat("#2a1424", "cloth"), bevel=1.6)
    s.plate([(116, 164), (140, 164), (140, 184), (116, 184)], 44, 4, gold, bevel=1.6)
    s.chain([(84, 108, 16), (56, 136, 24), (46, 162, 28)], 15, 11, cl, rz=10)
    s.ell(44, 168, 30, 11, 11, 10, Mat("#3a2230", "cloth"))
    s.plate([(36, 150), (50, 150), (50, 70), (43, 52)], 30, 4, steel, bevel=1.6)
    s.plate([(26, 150), (60, 150), (60, 158), (26, 158)], 32, 5, gold, bevel=1.6)
    s.chain([(172, 108, 16), (190, 132, 24), (184, 156, 30)], 15, 11, cl, rz=10)
    s.ell(182, 160, 32, 11, 11, 10, Mat("#3a2230", "cloth"))
    s.ell(128, 78, 8, 52, 58, 44, cl)
    s.chain([(128, 28, 10), (132, 14, 14), (138, 6, 12)], 22, 3, cl)
    s.ell(128, 90, 40, 34, 38, 24, Mat("#0a0610", "plain", spec=0.05))
    for sx in (-1, 1):
        s.ell(128 + sx * 14, 82, 56, 12, 5, 4, Mat("#ffd060", "glow", emis="#ff9a30", emis_k=1.5), rot=-sx * 16)
        s.glow(128 + sx * 14, 80, 22, "#ff9a30", 0.6)
    s.ell(128, 110, 58, 22, 9, 5, Mat("#3a0a12", "plain"))
    for k in range(6):
        s.spike((113 + k * 6, 105), (113 + k * 6, 114), 2.4, BONE, z=62)
    s.plate([(80, 120), (176, 120), (186, 138), (70, 138)], 22, 12, sc, bevel=5)
    s.plate([(150, 132), (172, 132), (184, 176), (166, 170)], 26, 6, sc, bevel=3)
    return s.render()


def breach_warden():
    s = Scene(256, 2, seed=52, rim=(0.6, 0.8, 1.0))
    st = Mat("#5870b0", "metal", spec=0.7, shine=60, env=0.4, bump=0.6)
    dk = Mat("#34406e", "metal", spec=0.6, env=0.3)
    hi = Mat("#7a90d0", "metal", spec=0.8, env=0.4)
    red = Mat("#e0504a", "glass", trans=0.4, env=0.5, emis="#ff3a30", emis_k=0.7)

    def hazard(c):
        x, y = c["x"] / s.f, c["y"] / s.f
        w = (np.sin((x + y) * 0.38) > 0.1).astype(np.float32)
        return np.array([0.95, 0.76, 0.18], np.float32)[None] * np.ones((len(x), 1), np.float32), w * (np.abs(c["v"]) < 0.9)
    stripe = Mat("#2a2f44", "metal", spec=0.5, pattern=hazard)
    s.shadow(128, 244, 90, 12, 0.55)
    for sx in (-1, 1):
        s.plate([(128 + sx * 44 - 26, 168), (128 + sx * 44 + 26, 168), (128 + sx * 44 + 28, 228), (128 + sx * 44 - 28, 228)], 6, 30, dk, bevel=6)
        s.plate([(128 + sx * 44 - 32, 214), (128 + sx * 44 + 32, 214), (128 + sx * 44 + 34, 240), (128 + sx * 44 - 34, 240)], 10, 28, st, bevel=6)
        s.plate([(128 + sx * 44 - 26, 190), (128 + sx * 44 + 26, 190), (128 + sx * 44 + 26, 200), (128 + sx * 44 - 26, 200)], 40, 3, stripe, bevel=1)
    s.plate([(66, 176), (190, 176), (186, 194), (70, 194)], 18, 22, stripe, bevel=4)
    s.ell(128, 118, 0, 70, 66, 50, st)
    s.plate([(84, 80), (172, 80), (166, 150), (90, 150)], 36, 12, dk, bevel=6)
    s.ell(128, 114, 46, 22, 22, 10, Mat("#1a1c28", "chitin", spec=0.9, shine=90))
    s.ell(128, 114, 52, 16, 16, 10, red)
    s.ell(128, 114, 60, 7, 7, 4, Mat("#0e0808", "plain", spec=0.9))
    s.ell(122, 108, 64, 3.6, 2.8, 2, Mat("#fff", "glow", emis="#ffffff", emis_k=1.3))
    s.glow(128, 114, 40, "#ff3a30", 0.5)
    for pts in ([(76, 90, 48), (88, 112, 50), (82, 134, 48)], [(180, 84, 46), (170, 108, 48), (176, 130, 46)], [(120, 150, 48), (126, 166, 46)]):
        s.chain(pts, 2.6, 1.4, Mat("#9ff4ff", "glow", emis="#50e8ff", emis_k=1.5), smooth=False)
    for sx in (-1, 1):
        s.ell(128 + sx * 78, 84, 8, 34, 28, 28, hi)
        s.chain([(128 + sx * 70, 62, 16), (128 + sx * 76, 44, 18), (128 + sx * 78, 30, 18)], 9, 1.4, dk, smooth=False)
        s.chain([(128 + sx * 86, 70, 16), (128 + sx * 98, 54, 18), (128 + sx * 104, 40, 18)], 8, 1.4, dk, smooth=False)
    s.chain([(52, 104, 10), (36, 150, 14), (34, 196, 16)], 20, 16, dk, rz=14)
    s.plate([(6, 128), (44, 116), (58, 196), (34, 232), (4, 206)], 26, 8, st, bevel=5)
    s.ell(30, 176, 40, 11, 11, 5, Mat("#60d0ff", "glow", emis="#40c0f0", emis_k=1.0))
    s.chain([(204, 104, 10), (222, 150, 14), (222, 194, 16)], 20, 16, dk, rz=14)
    s.plate([(206, 190), (246, 190), (246, 230), (206, 230)], 20, 16, st, bevel=4)
    s.plate([(220, 228), (236, 228), (236, 248), (220, 248)], 24, 6, Mat("#10121a", "metal"), bevel=2)
    s.ell(228, 244, 30, 6, 6, 4, Mat("#ff8a70", "glow", emis="#ff6040", emis_k=1.2))
    s.ell(128, 42, 6, 38, 32, 32, st)
    s.plate([(90, 40), (166, 40), (160, 58), (96, 58)], 34, 6, Mat("#14161e", "chitin", spec=0.8), bevel=2)
    s.plate([(96, 44), (160, 44), (156, 54), (100, 54)], 38, 3, Mat("#ff7a60", "glow", emis="#ff4a3a", emis_k=1.4), bevel=1)
    s.glow(128, 50, 50, "#ff4a3a", 0.35)
    s.chain([(128, 12, 20), (128, 2, 18)], 4, 3, dk)
    s.ell(128, 0, 18, 6, 6, 6, red)
    return s.render()


def frost_vortex():
    s = Scene(256, 2, seed=53, rim=(0.7, 0.9, 1.0), amb=((0.58, 0.62, 0.72), (0.3, 0.32, 0.44)))
    ice = Mat("#a8dcf6", "glass", trans=0.8, env=0.5, spec=0.8, bump=0.6)
    ice2 = Mat("#7cbce2", "glass", trans=0.7, env=0.4)
    core = Mat("#dff4ff", "glass", trans=0.9, env=0.5, emis="#a0e0ff", emis_k=0.25)
    s.shadow(128, 244, 70, 10, 0.4)
    s.glow(128, 130, 120, "#8fd8ff", 0.3)
    for t in range(20):
        f = t / 19
        y = 234 - t * 7.4
        rr = 18 + f * 80
        cx = 128 + np.sin(t * 0.6) * (5 + f * 8)
        pts = [(cx + rr * np.cos(np.radians(a)), y + rr * 0.2 * np.sin(np.radians(a)), rr * 0.4 * np.sin(np.radians(a)) + 6) for a in np.linspace(-30, 210, 14)]
        s.chain(pts, 8 + f * 4, 6 + f * 3, ice if t % 2 else ice2, rz=7, smooth=True)
    for k in range(7):
        a = k * 0.9
        pts = [(128 + np.cos(a + h * 0.4) * (22 + h * 11), 226 - h * 18, 40) for h in range(9)]
        s.chain(pts, 1.6, 1.0, Mat("#f4fbff", "glow", emis="#e8f8ff", emis_k=0.9), smooth=True)
    s.ell(128, 84, 70, 46, 50, 40, core)
    for sx in (-1, 1):
        s.ell(128 + sx * 18, 76, 106, 14, 6, 5, Mat("#d0f8ff", "glow", emis="#70e8ff", emis_k=1.5), rot=-sx * 16)
        s.glow(128 + sx * 18, 76, 22, "#70e8ff", 0.6)
        s.chain([(128 + sx * 34, 58, 92), (128 + sx * 46, 44, 90), (128 + sx * 52, 26, 86)], 6, 1.5, Mat("#e8f8ff", "glass", trans=0.85, env=0.6), smooth=False)
    s.ell(128, 102, 108, 12, 9, 5, Mat("#16305a", "plain"))
    s.chain([(128, 44, 90), (128, 24, 88), (128, 8, 84)], 8, 1.5, Mat("#e8f8ff", "glass", trans=0.85, env=0.6), smooth=False)
    for (x, y, sz) in ((30, 80, 11), (224, 96, 13), (22, 160, 10), (232, 176, 12), (196, 40, 10), (58, 36, 11), (208, 220, 9)):
        s.chain([(x, y - sz * 2.4, 20), (x + 1, y, 24), (x, y + sz * 2.4, 20)], sz * 0.9, 1, Mat("#e8f8ff", "glass", trans=0.85, env=0.6, emis="#a8e0ff", emis_k=0.15), smooth=False)
    for (x, y) in ((50, 120), (214, 140), (84, 28), (172, 52), (36, 210), (222, 210)):
        s.glow(x, y, 8, "#ffffff", 0.7)
    return s.render()


def iron_golem():
    s = Scene(256, 2, seed=54, rim=(1.0, 0.75, 0.5), amb=((0.52, 0.5, 0.56), (0.26, 0.22, 0.3)))
    st = Mat("#8190a8", "metal", spec=0.6, shine=40, env=0.3, bump=0.8)
    dk = Mat("#4a5470", "metal", spec=0.5, env=0.25)
    hi = Mat("#a4b2c8", "metal", spec=0.7, env=0.3)
    am = Mat("#ffa030", "glow", emis="#ff8a1a", emis_k=1.4)
    rust = Mat("#8a5a40", "rock", spec=0.1, bump=1.0)
    s.shadow(128, 244, 96, 12, 0.55)
    for sx in (-1, 1):
        s.plate([(128 + sx * 40 - 28, 168), (128 + sx * 40 + 28, 168), (128 + sx * 40 + 30, 226), (128 + sx * 40 - 30, 226)], 6, 32, dk, bevel=6)
        s.plate([(128 + sx * 40 - 36, 214), (128 + sx * 40 + 36, 214), (128 + sx * 40 + 38, 242), (128 + sx * 40 - 38, 242)], 10, 30, st, bevel=7)
    s.plate([(66, 150), (190, 150), (180, 190), (76, 190)], 8, 30, dk, bevel=8)
    s.chain([(176, 80, -10), (196, 54, -10), (206, 30, -10)], 12, 10, dk)
    s.chain([(190, 60, -10), (210, 66, -10), (218, 44, -10)], 8, 8, dk)
    for k, (x, y) in enumerate(((212, 22), (224, 10), (206, 2))):
        s.ell(x, y, 0, 12 - k, 9 - k, 8, Mat("#d8dee8", "rock", tex=0.2))
    s.ell(128, 110, 0, 74, 62, 52, st)
    s.plate([(56, 70), (200, 70), (186, 170), (70, 170)], 34, 18, st, bevel=7, slope=(0, 0))
    for y in (86, 142):
        s.plate([(62, y), (194, y), (194, y + 4), (62, y + 4)], 54, 2, dk, bevel=1.2)
    s.plate([(90, 92), (166, 92), (166, 148), (90, 148)], 50, 8, Mat("#1c1218", "metal", spec=0.3), bevel=3)
    s.ell(128, 120, 54, 34, 26, 8, am)
    for k in range(5):
        s.plate([(94, 98 + k * 11), (162, 98 + k * 11), (162, 102 + k * 11), (94, 102 + k * 11)], 58, 3, dk, bevel=1)
    for x in (104, 128, 152):
        s.plate([(x - 2, 94), (x + 2, 94), (x + 2, 146), (x - 2, 146)], 58, 3, dk, bevel=1)
    s.glow(128, 120, 54, "#ff8a1a", 0.5)
    for (x, y) in ((70, 80), (186, 80), (80, 160), (176, 160)):
        s.ell(x, y, 54, 3, 3, 2.4, Mat("#d4dae6", "metal"))
    s.plate([(100, 168), (112, 168), (108, 190), (96, 186)], 50, 5, rust, bevel=2)
    for sx in (-1, 1):
        gx = 128 + sx * 82
        s.plate(gear_poly(gx, 82, 30, 12), 20, 14, st, bevel=5)
        s.ell(gx, 82, 36, 15, 15, 6, dk)
        s.ell(gx, 82, 42, 9, 9, 4, am)
        s.chain([(gx - sx * 6, 104, 10), (gx + sx * 6, 140, 16), (gx + sx * 4, 176, 20)], 22, 17, dk, rz=18)
        s.ell(gx + sx * 4, 192, 24, 26, 24, 22, st)
        for k in (-1, 0, 1):
            s.plate([(gx + sx * 4 + k * 14 - 5, 202), (gx + sx * 4 + k * 14 + 5, 202), (gx + sx * 4 + k * 14 + 5, 214), (gx + sx * 4 + k * 14 - 5, 214)], 36, 4, dk, bevel=1.4)
    s.plate([(90, 20), (166, 20), (166, 70), (90, 70)], 18, 34, st, bevel=7)
    s.plate([(86, 14), (170, 14), (170, 26), (86, 26)], 40, 6, hi, bevel=2.4)
    s.plate([(98, 36), (158, 36), (158, 52), (98, 52)], 54, 4, Mat("#10080a", "plain"), bevel=1.4)
    s.plate([(102, 40), (154, 40), (154, 48), (102, 48)], 58, 3, am, bevel=1)
    s.glow(128, 44, 40, "#ff8a1a", 0.5)
    s.plate([(106, 54), (150, 54), (150, 64), (106, 64)], 54, 3, dk, bevel=1)
    for sx in (-1, 1):
        s.plate([(128 + sx * 40, 34), (128 + sx * 52, 34), (128 + sx * 52, 52), (128 + sx * 40, 52)], 56, 5, dk, bevel=1.6)
    return s.render()


def mirror_hydra():
    s = Scene(256, 2, seed=55, rim=(0.8, 0.8, 1.0), amb=((0.5, 0.52, 0.7), (0.26, 0.24, 0.42)))
    gl = Mat("#8ed4f6", "glass", spec=1.0, shine=140, env=1.0, trans=0.5, bump=0.3)
    gl2 = Mat("#aa92f6", "glass", spec=1.0, shine=140, env=1.0, trans=0.5)
    base = Mat("#6c5c98", "scale", scale=10.0, bump=1.2, spec=0.4)
    pool = Mat("#2c2470", "glass", trans=0.8, env=0.7, spec=1.0)
    s.shadow(128, 246, 100, 12, 0.5)
    s.glow(128, 130, 100, "#a090ff", 0.3)
    s.ell(128, 224, -6, 108, 18, 40, pool)
    s.ell(128, 190, 0, 84, 40, 44, base, ymax=236)
    s.ell(128, 168, 6, 64, 36, 36, base)
    necks = [([(86, 176, 20), (60, 140, 24), (50, 98, 26), (46, 64, 28)], (46, 54, -1)), ([(128, 166, 24), (132, 124, 28), (126, 80, 30), (128, 44, 32)], (128, 34, 0)),
             ([(170, 176, 20), (196, 140, 24), (206, 98, 26), (210, 64, 28)], (210, 54, 1))]
    for k, (pts, (hx, hy, d)) in enumerate(necks):
        s.chain(pts, 20, 15, gl if k != 1 else gl2, rz=15)
        for t in (0.2, 0.45, 0.7):
            i = int(t * (len(pts) - 1))
            s.ell(pts[i][0], pts[i][1], pts[i][2] + 12, 22, 3, 3, Mat("#e8f0ff", "glass", env=1.0), rot=0)
    for k, (pts, (hx, hy, d)) in enumerate(necks):
        big = k == 1
        sc = 1.25 if big else 1.0
        m = gl2 if big else gl
        s.ell(hx, hy, 40, 28 * sc, 22 * sc, 24 * sc, m)                              # skull
        for sx in (-1, 1):
            s.ell(hx + sx * 22 * sc, hy + 6 * sc, 38, 12 * sc, 14 * sc, 14 * sc, m)   # cheeks
            s.plate([(hx + sx * 18 * sc, hy - 14 * sc), (hx + sx * 34 * sc, hy - 34 * sc), (hx + sx * 30 * sc, hy - 6 * sc)], 36, 4, m, bevel=3)   # brow horns
        s.ell(hx, hy + 14 * sc, 64, 17 * sc, 13 * sc, 18 * sc, m)                    # snout toward the viewer
        s.ell(hx, hy + 24 * sc, 70, 13 * sc, 5 * sc, 8 * sc, Mat("#240a30", "plain"))
        for q in (-1, 0, 1):
            s.spike((hx + q * 8 * sc, hy + 24 * sc), (hx + q * 8 * sc, hy + 34 * sc), 2.6, BONE, z=76)
        for sx in (-1, 1):
            s.ell(hx + sx * 7 * sc, hy + 9 * sc, 82, 2.4, 2.4, 2, Mat("#140820", "plain"))
            s.eye(hx + sx * 17 * sc, hy - 2 * sc, 66, 7.5 * sc, iris="#ffd030", pupil="slit", sclera="#fff0a0", glow=0.7)
            s.glow(hx + sx * 17 * sc, hy - 2 * sc, 22, "#ffd030", 0.4)
    s.chain([(112, 24, 36), (120, 6, 40), (128, 22, 42), (136, 6, 40), (144, 24, 36)], 5, 3, Mat("#f4d880", "metal", spec=0.8, shine=50), smooth=False)
    for (x, y, sz) in ((20, 70, 10), (236, 112, 12), (22, 180, 9), (232, 40, 10), (70, 14, 9), (190, 20, 10)):
        s.plate([(x, y - sz * 2.2), (x + sz, y), (x, y + sz * 2.2), (x - sz, y)], 14, 8, gl2, bevel=3, slope=(0.05, -0.04))
    return s.render()


TABLE = {n: globals()[n] for n in ("charge_thief", "breach_warden", "frost_vortex", "iron_golem", "mirror_hydra")}
