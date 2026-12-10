"""Posed redraws with attitude: Murk Blob, Scrap Crab, Mirror Hydra, Frostling, Charge Thief.
Each takes state = "idle0" | "idle1" | "windup" (Frostling and the Thief only idle)."""
from __future__ import annotations

import numpy as np

from .rutil import Mat, Scene, circle_pts, fur, gear_poly, hexagon, on, shell_plate, smooth

BONE = Mat("#ece4d0", "bone")


def _st(state):
    return {"idle0": (0.0, 0.0), "idle1": (-3.0, 1.0), "windup": (0.0, 2.0)}[state]


# ----------------------------------------------------------------------------- MURK BLOB
def murk_blob(state="idle0"):
    dy, k = _st(state)
    wind = state == "windup"
    s = Scene(160, 2, seed=21, rim=(0.55, 0.9, 0.65))
    sl = Mat("#3e6350", "slime", bump=1.0, trans=0.55)
    sl2 = Mat("#2c4638", "slime", trans=0.4)
    dk = Mat("#1f3829", "slime", trans=0.3)
    s.shadow(76, 148, 62, 9, 0.6)
    s.ell(70, 142, -8, 62, 10, 18, sl2)                                                  # puddle + the trail it drags
    s.ell(30, 143, -6, 24, 6, 10, sl2)
    # the big droplet it drags behind: a heavy teardrop on a thin slime tether
    bx = 24 if not wind else 38
    s.chain([(70, 128, 6), (50, 134, 7), (bx + 8, 138, 9)], 8, 3, sl)
    s.ell(bx, 134, 10, 16, 14, 13, sl)
    s.ell(bx - 4, 128, 20, 5, 4, 3, Mat("#8fd8a8", "slime", spec=1.0, shine=100))
    # body leans right, sagging
    lean = -6 if wind else 4
    s.ell(88 + lean * 0.4, 112 + dy * 0.3, 0, 44 + k * 2, 28 - k * 2, 34, sl, rot=-6)
    s.ell(60, 126, 2, 20, 14, 18, sl)
    s.ell(118, 124, 4, 24, 18, 22, sl)
    # head: big, tilted, shoved forward
    hx, hy = (76, 64 + dy) if wind else (96, 78 + dy)
    s.ell(hx, hy, 10, 34, 30 - k, 28, sl, rot=-14 if not wind else 6)
    s.ell(hx + 14, hy - 18, 16, 14, 12, 12, sl, rot=-20)
    # asymmetric face: one big eye under a raised brow, one squinting
    s.ell(hx + 20, hy - 10, 34, 15, 4.4, 5, dk, rot=-26 if not wind else -12)                # raised brow
    s.ell(hx - 8, hy - 4, 34, 11, 3.6, 4.4, dk, rot=18)                                      # lowered, squinting brow
    s.eye(hx + 18, hy + 2, 36, 11.5 if not wind else 12, iris="#e4ff5a", pupil="round", glow=0.4, sclera="#f4ffc0", look=(-0.2, 0.15))
    s.eye(hx - 8, hy + 6, 34, 7.5, iris="#e4ff5a", pupil="round", glow=0.4, sclera="#f4ffc0", look=(-0.1, 0.2), squash=0.7)
    s.glow(hx + 18, hy + 2, 16, "#d8ff60", 0.25)
    if wind:
        s.ell(hx + 6, hy + 28, 34, 22, 12, 7, Mat("#0e170f", "plain"))
        s.ell(hx + 6, hy + 30, 36, 14, 5, 3, Mat("#ff7a5a", "skin", spec=0.4))
        for q in range(7):
            s.spike((hx - 10 + q * 5.6, hy + 20), (hx - 10 + q * 5.6, hy + 29), 2.4, BONE, z=40)
    else:
        s.ell(hx + 8, hy + 26, 34, 22, 7, 6, Mat("#0e170f", "plain", spec=0.2), rot=-10)          # crooked smirk
        s.ell(hx + 20, hy + 20, 36, 8, 3, 3, dk, rot=-30)
        for q in range(3):
            s.spike((hx + 12 + q * 6, hy + 22 - q * 1.5), (hx + 12 + q * 6, hy + 29 - q * 1.5), 2.3, BONE, z=40)
    for x, l in ((70, 18), (108, 22), (128, 12)):
        s.chain([(x, 128 + dy * 0.3, 14), (x, 128 + l * 0.6, 14), (x, 128 + l, 14)], 5.2, 2.2, sl)
        s.ell(x, 130 + l, 14, 3, 4, 3, sl)
    return s.render()


# ----------------------------------------------------------------------------- SCRAP CRAB
def scrap_crab(state="idle0"):
    dy, k = _st(state)
    wind = state == "windup"
    s = Scene(160, 2, seed=23, rim=(0.85, 0.7, 0.6))
    shell = Mat("#8c5a3f", "chitin", spec=0.4, shine=40, bump=1.0)
    shell2 = Mat("#6e4430", "chitin", spec=0.3)
    steel = Mat("#808a9c", "metal", spec=0.8)
    rust = Mat("#9a5a38", "rock", spec=0.2, bump=1.2)
    paint = Mat("#d8a030", "metal", spec=0.5, bump=0.6)
    s.shadow(86, 150, 66, 9, 0.6)
    crouch = 5 if wind else 0
    # far legs (shorter, behind), near legs planted wide
    for i, x in enumerate((84, 100, 116)):
        s.chain([(x, 110 + crouch, -6), (x + 12, 124, -4), (x + 20, 146, -2)], 4, 2.4, shell2, smooth=False)
    for i, (x0, x1, y1) in enumerate(((58, 30, 148), (74, 52, 152), (92, 82, 154))):
        s.chain([(x0, 112 + crouch, 14), ((x0 + x1) / 2 - 6, 118 + crouch, 20), (x1 - 4, y1 - 12, 18)], 7.4, 4.2, shell2, smooth=False)
        s.chain([(x1 - 4, y1 - 12, 18), (x1 - 8, y1, 18)], 4.4, 1.6, shell2, smooth=False)
    # body: three-quarter, hunched forward-left
    s.ell(88, 104 + crouch + dy * 0.3, 0, 44, 28, 32, shell, rot=-8)
    s.ell(78, 92 + crouch, 10, 32, 17, 24, shell, rot=-8)
    for (x, y, w, h, sl) in ((92, 90, 24, 14, (-0.1, 0.0)), (112, 104, 18, 12, (-0.15, 0.0)), (74, 106, 22, 11, (0.05, 0.0))):
        s.plate([(x - w / 2, y - h / 2 + crouch), (x + w / 2, y - h / 2 + 1 + crouch), (x + w / 2 - 1, y + h / 2 + crouch), (x - w / 2, y + h / 2 - 1 + crouch)], 28, 3.5, steel, bevel=1.8, slope=sl)
        s.ell(x - w / 2 + 3, y - h / 2 + 3 + crouch, 33, 1.4, 1.4, 1.2, Mat("#d0d6e2", "metal"))
    s.plate([(98, 82 + crouch), (104, 82 + crouch), (104, 110 + crouch), (98, 110 + crouch)], 31, 1.4, paint, bevel=0.8)
    # BIG rusted loader clamp on the near (left) side: tells you it guards before you read the badge
    up = -26 if wind else 0
    s.chain([(62, 96 + crouch, 12), (40, 82 + up * 0.5, 22), (26, 66 + up, 28)], 11, 10, steel, smooth=True)
    s.chain([(70, 86 + crouch, 24), (48, 70 + up * 0.7, 30), (34, 56 + up, 34)], 3.4, 3.4, Mat("#c8d0dc", "metal", spec=1.0))       # hydraulic ram
    pv = (46, 70 + up)
    s.ell(pv[0], pv[1], 30, 15, 15, 12, paint)
    s.ell(pv[0] + 1, pv[1], 40, 5, 5, 3, Mat("#2a2420", "metal"))
    gap = 24 if wind else 12
    # two curved, toothed jaws, like an excavator bucket clamp
    s.chain([(pv[0], pv[1] - 6, 30), (pv[0] - 18, pv[1] - 16 - gap, 32), (pv[0] - 32, pv[1] - 6 - gap * 0.6, 32), (pv[0] - 36, pv[1] - 2 - gap * 0.5, 32)], 9, 3.2, rust, rz=8)
    s.chain([(pv[0], pv[1] + 6, 30), (pv[0] - 18, pv[1] + 16 + gap, 32), (pv[0] - 32, pv[1] + 6 + gap * 0.6, 32), (pv[0] - 36, pv[1] + 2 + gap * 0.5, 32)], 9, 3.2, rust, rz=8)
    for q in range(3):
        tx = pv[0] - 14 - q * 8
        s.spike((tx, pv[1] - 10 - gap + q * 2), (tx, pv[1] - 1 - gap * 0.3), 3.6, Mat("#2a2420", "metal"), z=40)
        s.spike((tx, pv[1] + 10 + gap - q * 2), (tx, pv[1] + 1 + gap * 0.3), 3.6, Mat("#2a2420", "metal"), z=40)
    s.chain([(pv[0] - 6, pv[1] - 12, 40), (pv[0] - 24, pv[1] - 20 - gap, 42)], 3, 3, paint, smooth=False)
    # the small gripper, back right
    s.chain([(118, 96 + crouch, -2), (134, 84, 4), (140, 68 + up * 0.3, 6)], 5.6, 4, shell2)
    s.chain([(140, 68 + up * 0.3, 6), (146, 56 + up * 0.3, 8), (138, 48 + up * 0.3, 8)], 4.6, 1.6, shell)
    s.chain([(140, 70 + up * 0.3, 6), (152, 64 + up * 0.3, 8), (152, 52 + up * 0.3, 8)], 3.8, 1.4, shell2)
    # eye stalks tilted forward, eyes looking at you
    for (x, y) in ((58, 76), (76, 72)):
        s.chain([(x + 8, 86 + crouch, 24), (x + 2, 70 + crouch, 28), (x - 4, 56 + crouch, 30)], 3, 2.4, shell2)
        s.eye(x - 5, 52 + crouch, 32, 8.4, iris="#e0a02c", pupil="hslit", look=(-0.3, 0.25), sclera="#f0e4c0")
    s.ell(70, 118 + crouch, 30, 18, 7, 7, Mat("#140c08", "plain"), rot=-8)
    for q in range(2):
        s.chain([(60 + q * 20, 114 + crouch, 32), (56 + q * 20, 124 + crouch, 34), (62 + q * 20, 130 + crouch, 32)], 3.2, 1.2, shell2)
    return s.render()


# ----------------------------------------------------------------------------- MIRROR HYDRA
def mirror_hydra(state="idle0"):
    dy, k = _st(state)
    wind = state == "windup"
    active = {"idle0": 1, "idle1": 2, "windup": 1}[state]
    s = Scene(256, 2, seed=55, rim=(0.8, 0.8, 1.0), amb=((0.5, 0.52, 0.7), (0.26, 0.24, 0.42)))
    gl = Mat("#8ed4f6", "glass", spec=1.0, shine=140, env=1.0, trans=0.5, bump=0.3)
    gl2 = Mat("#aa92f6", "glass", spec=1.0, shine=140, env=1.0, trans=0.5)
    hot = Mat("#e8f8ff", "glass", spec=1.0, shine=160, env=1.0, trans=0.5, emis="#bfe8ff", emis_k=0.45)
    base = Mat("#6c5c98", "scale", scale=12.0, bump=0.9, spec=0.4, tex=0.1)
    pool = Mat("#2c2470", "glass", trans=0.8, env=0.7, spec=1.0)
    dark = Mat("#240a30", "plain")
    s.shadow(128, 248, 100, 12, 0.5)
    s.glow(128, 130, 100, "#a090ff", 0.28)
    s.ell(128, 226, -6, 108, 17, 40, pool)
    s.ell(128, 198, 0, 84, 36, 44, base, ymax=240)
    s.ell(128, 176, 6, 62, 32, 36, base)
    up = -16 if wind else 0
    # three necks, pulled well apart, heads at three different heights
    necks = [
        ([(92, 192, 20), (50, 176, 22), (22, 146, 24), (28, 118, 26)], (34, 108 + dy, -1), "sleepy", 0.95),
        ([(128, 182, 24), (136, 146, 28), (122, 96 + up * 0.5, 30), (132, 54 + up, 32)], (132, 44 + up + dy, 0), "stern", 1.2),
        ([(164, 192, 20), (208, 170, 22), (234, 134, 24), (214, 92, 26)], (208, 82 + dy, 1), "sly", 1.0),
    ]
    for i, (pts, (hx, hy, d), expr, sc) in enumerate(necks):
        m = hot if i == active else (gl2 if i == 1 else gl)
        s.chain(pts, 20, 15, m, rz=15)
        for t in (0.25, 0.55):
            j = int(t * (len(pts) - 1))
            s.ell(pts[j][0], pts[j][1], pts[j][2] + 12, 22, 3, 3, Mat("#e8f0ff", "glass", env=1.0))
    for i, (pts, (hx, hy, d), expr, sc) in enumerate(necks):
        m = hot if i == active else (gl2 if i == 1 else gl)
        rot = {0: -18, 1: 0, 2: 14}[i]
        s.ell(hx, hy, 40, 28 * sc, 22 * sc, 24 * sc, m, rot=rot)
        for sx in (-1, 1):
            s.ell(hx + sx * 22 * sc, hy + 6 * sc, 38, 12 * sc, 14 * sc, 14 * sc, m, rot=rot)
            s.plate([(hx + sx * 18 * sc, hy - 14 * sc), (hx + sx * 36 * sc, hy - 36 * sc), (hx + sx * 30 * sc, hy - 6 * sc)], 36, 4, m, bevel=3)
        # snout shoved toward the way the head is looking
        ox = d * 10 * sc
        s.ell(hx + ox, hy + 14 * sc, 64, 17 * sc, 13 * sc, 18 * sc, m, rot=rot)
        jaw = 11 * sc if (wind and i == 1) or expr == "sly" else 4 * sc
        s.ell(hx + ox, hy + 24 * sc + jaw * 0.4, 70, 13 * sc, 5 * sc + jaw * 0.6, 8 * sc, dark, rot=rot)
        if (wind and i == 1) or expr == "sly":
            s.ell(hx + ox, hy + 28 * sc + jaw * 0.5, 72, 9 * sc, 4 * sc, 4, Mat("#e0507a", "skin", spec=0.6))
        for q in (-1, 0, 1):
            s.spike((hx + ox + q * 8 * sc, hy + 24 * sc), (hx + ox + q * 8 * sc, hy + 24 * sc + 9 * sc + jaw * 0.3), 2.6, BONE, z=76)
        for sx in (-1, 1):
            ex = hx + sx * 17 * sc
            ey = hy - 2 * sc
            sq = {"sleepy": 0.5, "stern": 0.9, "sly": 0.7 if sx > 0 else 1.0}[expr]
            s.eye(ex, ey, 66, 7.5 * sc, iris="#ffd030", pupil="slit", sclera="#fff0a0", glow=0.7, squash=sq)
            s.glow(ex, ey, 20, "#ffd030", 0.35)
            lid = {"sleepy": 3.0, "stern": 5.5, "sly": 4.0 if sx > 0 else 1.0}[expr]
            tilt = {"sleepy": 0, "stern": -sx * 22, "sly": -sx * 10}[expr]
            s.ell(ex, ey - 7.5 * sc * (1 - sq * 0.5) - 1 + (lid * 0.25), 70, 9.4 * sc, lid * sc, 5, m, rot=tilt)
        if i == active:                                                                  # the active head flashes like a reflection
            s.plate([(hx - 20 * sc, hy - 8 * sc), (hx - 15 * sc, hy - 12 * sc), (hx + 4 * sc, hy + 8 * sc), (hx - 1 * sc, hy + 12 * sc)], 80, 2, Mat("#ffffff", "glow", emis="#ffffff", emis_k=1.0), bevel=0.8)
            s.plate([(hx + 14 * sc, hy - 20 * sc), (hx + 17 * sc, hy - 14 * sc), (hx + 23 * sc, hy - 11 * sc), (hx + 17 * sc, hy - 8 * sc), (hx + 14 * sc, hy - 2 * sc), (hx + 11 * sc, hy - 8 * sc), (hx + 5 * sc, hy - 11 * sc), (hx + 11 * sc, hy - 14 * sc)], 82, 2, Mat("#ffffff", "glow", emis="#ffffff", emis_k=1.2), bevel=0.8)
            s.glow(hx, hy, 52 * sc, "#d8f0ff", 0.55)
    s.chain([(112, 22 + up, 36), (120, 4 + up, 40), (128, 20 + up, 42), (136, 4 + up, 40), (144, 22 + up, 36)], 5, 3, Mat("#f4d880", "metal", spec=0.8, shine=50), smooth=False)
    if wind:
        s.glow(132, 96 + up, 60, "#8a5aff", 0.5)
    for (x, y, sz) in ((16, 60, 9), (240, 60, 10), (20, 190, 8), (238, 200, 9), (74, 16, 8), (190, 18, 9)):
        s.plate([(x, y - sz * 2.2), (x + sz, y), (x, y + sz * 2.2), (x - sz, y)], 14, 8, gl2, bevel=3, slope=(0.05, -0.04))
    return s.render()


# ----------------------------------------------------------------------------- FROSTLING
def frostling(state="idle0"):
    dy, k = _st(state)
    s = Scene(160, 2, seed=38, rim=(0.6, 0.85, 1.0), amb=((0.58, 0.62, 0.7), (0.3, 0.32, 0.42)))
    sn = fur("#e6f1fa", tip=0.2, bump=0.8)
    ic = Mat("#9ad4f2", "glass", trans=0.8, env=0.4, emis="#60c0ee", emis_k=0.15)
    cloth = Mat("#3a82c0", "cloth", bump=1.2)
    cloth2 = Mat("#2c68a4", "cloth", bump=1.0)
    s.shadow(80, 150, 44, 7, 0.5)
    # wide, planted stance; leaning into it
    for sx, x in ((-1, 62), (1, 98)):
        s.chain([(x - sx * 2, 126, 4), (x + sx * 4, 140, 8), (x + sx * 8, 146, 10)], 10, 7, sn, rz=8)
        s.ell(x + sx * 10, 148, 14, 13, 5.4, 10, ic)
    s.ell(78, 108 + dy * 0.5, 0, 34, 34, 28, sn, rot=-8)
    # near arm: one chunky frost mitten raised like a fist
    s.chain([(50, 96, 8), (34, 92, 12), (30, 76 + dy * 0.5, 16)], 8, 7, sn)
    s.ell(30, 66 + dy * 0.5, 22, 17, 15, 14, ic)
    s.plate([(22, 78), (40, 78), (40, 84), (22, 84)], 26, 4, cloth2, bevel=1.4)
    for q in range(3):
        s.chain([(22 + q * 8, 56 + dy * 0.5, 30), (22 + q * 8, 62 + dy * 0.5, 32)], 3.4, 2.6, Mat("#c8ecff", "glass", trans=0.7, env=0.5), smooth=False)
    s.chain([(108, 96, 6), (122, 110, 8), (126, 124, 12)], 7, 5.6, sn)
    s.ell(127, 128, 12, 7, 7, 6, ic)
    # head shoved forward, squinting, trying to look tough
    s.ell(90, 66 + dy, 8, 31, 27, 26, sn, rot=-10)
    for (x, h, r, a) in ((70, 26, 7, -0.6), (88, 40, 9, -0.25), (106, 28, 7, 0.1)):
        s.chain([(x, 44 + dy, 14), (x + np.sin(a) * h * 0.5, 44 - h * 0.5 + dy, 16), (x + np.sin(a) * h, 44 - h + dy, 16)], r, 1.0, ic, smooth=False)
    for sx in (-1, 1):
        ex, ey = 90 + sx * 12, 66 + dy
        s.eye(ex, ey, 30, 7.6, iris="#3a78c8", pupil="round", sclera="#f4f8ff", look=(0.25, 0.25), squash=0.8)
        s.ell(ex, ey - 7.2, 34, 9.6, 4.8, 5, sn, rot=-sx * 20)                     # heavy squinting lid
        s.ell(ex, ey - 11, 36, 10, 2.8, 4, Mat("#7fa8cc", "skin", spec=0.2), rot=-sx * 24)
    s.ell(92, 78 + dy, 34, 4, 3, 3, Mat("#f0a090", "skin", spec=0.5))
    s.chain([(82, 88 + dy, 32), (92, 91 + dy, 34), (104, 88 + dy, 32)], 1.4, 1.4, Mat("#2a3a58", "plain"))
    # scarf: a wrap and a long tail whipping off to one side
    s.chain([(90 + 26 * np.cos(np.radians(a)), 90 + 7 * np.sin(np.radians(a)) + dy, 16 + 12 * np.sin(np.radians(a))) for a in np.linspace(-10, 190, 13)], 6, 6, cloth)
    s.chain([(66, 94, 10), (44, 100 + dy, 6), (28, 90 + dy, 4), (12, 100 + dy, 2)], 7, 3, cloth)
    s.plate([(10, 98), (22, 92), (28, 104), (14, 108)], 0, 3, cloth2, bevel=1.4)
    for (x, y, r) in ((128, 74, 4.4), (138, 64, 3), (132, 84, 2.4)):
        s.ell(x, y, 10, r, r, r, Mat("#f4faff", "cloth"))
    return s.render()


# ----------------------------------------------------------------------------- CHARGE THIEF
def charge_thief(state="idle0"):
    dy, k = _st(state)
    s = Scene(256, 2, seed=51, rim=(1.0, 0.6, 0.4), amb=((0.5, 0.45, 0.5), (0.26, 0.2, 0.28)))
    f1 = fur("#5a3a48", tip=0.4)
    f2 = fur("#3e2634", tip=0.3)
    belly = fur("#a07a68", tip=0.3)
    sc = Mat("#e0603a", "cloth", bump=1.0)
    metal = Mat("#8190a8", "metal", spec=0.8, shine=50)
    dkm = Mat("#3a4458", "metal", spec=0.6)
    cell = Mat("#8ff6ff", "glow", emis="#50eaff", emis_k=1.3)
    rubber = Mat("#1e1a24", "cloth", spec=0.4, shine=30)
    leather = Mat("#7a4a2e", "cloth", bump=1.0)
    s.shadow(122, 244, 92, 10, 0.55)
    # long tail
    s.chain([(40, 168, -8), (16, 150, -10), (14, 112, -10), (30, 86, -10)], 12, 4, f1)
    # crouched hind legs, front legs reaching
    s.chain([(70, 168, 10), (52, 196, 14), (64, 232, 16)], 22, 12, f2, rz=14)
    s.ell(76, 238, 22, 24, 8, 14, f2)
    s.chain([(96, 176, 8), (96, 208, 12), (110, 236, 14)], 18, 10, f1, rz=12)
    s.ell(120, 240, 20, 22, 7, 12, f2)
    s.chain([(156, 170, 8), (180, 196, 12), (196, 230, 14)], 16, 9, f1, rz=12)
    s.ell(206, 238, 20, 20, 7, 12, f2)
    # long low body, back arched
    s.ell(108, 160 + dy, 0, 70, 34, 34, f1, rot=8)
    s.ell(92, 136 + dy, -2, 46, 26, 30, f1, rot=4)
    s.ell(124, 178 + dy, 10, 44, 18, 22, belly, rot=8)
    # battery pack strapped on its back
    s.plate([(60, 76 + dy), (126, 76 + dy), (126, 142 + dy), (60, 142 + dy)], 8, 28, dkm, bevel=5, slope=(0.0, 0.1))
    for q in range(3):
        s.plate([(68, 88 + q * 16 + dy), (118, 88 + q * 16 + dy), (118, 98 + q * 16 + dy), (68, 98 + q * 16 + dy)], 40, 4, cell, bevel=1.6)
    s.glow(94, 108 + dy, 54, "#50eaff", 0.45)
    s.plate([(60, 70 + dy), (126, 70 + dy), (126, 78 + dy), (60, 78 + dy)], 36, 6, metal, bevel=2)
    for sx in (-1, 1):
        s.ell(94 + sx * 22, 68 + dy, 40, 7, 6, 6, Mat("#d8b050", "metal", spec=0.8))
    s.plate([(56, 100 + dy), (134, 104 + dy), (134, 112 + dy), (56, 108 + dy)], 40, 4, leather, bevel=1.6)
    s.plate([(56, 128 + dy), (134, 128 + dy), (134, 136 + dy), (56, 136 + dy)], 40, 4, leather, bevel=1.6)
    # the cable whip: from the pack, up, over, and cracking out ahead
    wind = -18 if state == "idle1" else 0
    s.chain([(88, 70 + dy, 36), (112, 28, 40), (170, 14 + wind, 44), (222, 44 + wind, 48), (244, 88, 50)], 6, 3.4, rubber, smooth=True)
    s.ell(246, 94, 50, 11, 11, 9, metal)
    for sx in (-1, 1):
        s.chain([(246, 94, 52), (246 + sx * 8, 108, 54), (246 + sx * 6, 118, 54)], 3, 1.2, Mat("#d0d6e2", "metal"), smooth=False)
    s.ell(246, 98, 56, 7, 7, 5, Mat("#e8ffff", "glow", emis="#70f0ff", emis_k=1.6))
    s.glow(246, 98, 30, "#70f0ff", 0.7)
    for pts in ([(246, 98, 56), (232, 92, 56), (224, 100, 56)], [(246, 98, 56), (238, 112, 56)], [(246, 98, 56), (252, 80, 56)]):
        s.chain(pts, 1.4, 0.7, Mat("#e8ffff", "glow", emis="#a0f8ff", emis_k=1.5), smooth=False)
    # head: low, forward, sneaky
    s.ell(176, 130 + dy, 12, 34, 28, 28, f1, rot=-6)
    s.chain([(196, 138 + dy, 20), (214, 146 + dy, 22), (230, 154 + dy, 22)], 17, 10, f1)
    s.ell(232, 156 + dy, 22, 6.4, 5.4, 5, Mat("#14100e", "skin", spec=0.8, shine=60))
    s.ell(206, 150 + dy, 26, 26, 10, 10, belly, rot=10)
    for sx, ex in ((-1, 156), (1, 188)):
        s.ell(ex, 98 + dy, -2, 14, 18, 8, f2, rot=sx * 16)
        s.ell(ex, 100 + dy, 4, 8, 12, 5, Mat("#c89888", "skin"), rot=sx * 16)
    # goggles pushed up on the brow, well above the eyes
    s.chain(circle_pts(174, 100 + dy, 26, 190, 350, 38, 12), 3, 3, leather)
    for ex in (160, 190):
        s.ell(ex, 94 + dy, 38, 9, 9, 7, Mat("#d8b050", "metal", spec=0.8))
        s.ell(ex, 94 + dy, 44, 6.4, 6.4, 5, Mat("#70e8ff", "glass", trans=0.4, env=0.6, emis="#40d0f0", emis_k=0.4))
    s.eye(194, 128 + dy, 38, 8, iris="#ffb030", pupil="slit", sclera="#ffd870", glow=0.8, look=(0.3, 0.1), squash=0.62)
    s.eye(168, 132 + dy, 36, 7, iris="#ffb030", pupil="slit", sclera="#ffd870", glow=0.8, look=(0.3, 0.1), squash=0.55)
    s.ell(194, 120 + dy, 42, 11, 3.4, 4, f2, rot=-16); s.ell(168, 125 + dy, 40, 10, 3.4, 4, f2, rot=-10)
    s.ell(214, 160 + dy, 28, 16, 6, 5, Mat("#2a0a12", "plain"), rot=8)
    for q in range(4):
        s.spike((208 + q * 5, 158 + dy), (208 + q * 5, 165 + dy), 1.9, BONE, z=32)
    # scarf trailing behind
    s.chain([(154, 150 + dy, 24), (126, 152 + dy, 20), (96, 142 + dy, 16)], 9, 4, sc)
    return s.render()


TABLE = {n: globals()[n] for n in ("murk_blob", "scrap_crab", "mirror_hydra", "frostling", "charge_thief")}
STATES = {"murk_blob": ("idle0", "idle1", "windup"), "scrap_crab": ("idle0", "idle1", "windup"), "mirror_hydra": ("idle0", "idle1", "windup"),
          "frostling": ("idle0", "idle1"), "charge_thief": ("idle0", "idle1")}
