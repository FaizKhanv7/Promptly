"""Mobs, batch B: Ember Reach, The Breach, Frostspire."""
from __future__ import annotations

import numpy as np

from .mobkit import C, INK, rp


# ----------------------------------------------------------------------------- EMBER REACH
def cinder_imp():
    c = C()
    sk = rp("#c4452f", dark=0.6)
    dk = rp("#4a2c3a", dark=0.5)
    c.shadow(32, 58, 14, 2.8)
    for sx in (-1, 1):                                                         # wings
        c.vol(c.Pg([(32 + sx * 6, 34), (32 + sx * 24, 18), (32 + sx * 26, 32), (32 + sx * 18, 30), (32 + sx * 14, 42)]), dk, 0, 4, dome=0.5)
        c.flat(c.Ln([(32 + sx * 7, 34), (32 + sx * 24, 19)], 1), dk[1])
    c.flat(c.Ln([(38, 52), (48, 56), (52, 48), (50, 42)], 2), sk[2])               # tail + flame tip
    c.flat(c.Pg([(48, 42), (52, 42), (50, 34)]), (255, 190, 60)); c.flat(c.Pg([(49, 42), (51, 42), (50, 38)]), (255, 245, 170))
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 4, 49), (32 + sx * 5, 57), 3, 2.4) | c.E(32 + sx * 6, 58, 3.6, 2), sk, 0, 4)
    c.vol(c.E(32, 42, 9, 11), sk, 0, 5)
    for (x, y, w) in ((28, 38, 3), (35, 44, 2.4), (31, 48, 2)):                    # ember cracks
        c.flat(c.Ln([(x, y), (x + w, y + 4)], 1), (255, 170, 60))
    c.vol(c.limb((26, 36), (21, 44), 2.8, 2.2), sk, 0, 4)                         # left arm
    c.vol(c.limb((38, 36), (44, 30), 2.8, 2.2), sk, 0, 4)                         # right arm raising the spark
    c.glow(46, 26, 8, (255, 240, 120), 80, 3)
    c.flat(c.E(46, 26, 4, 4), (255, 240, 130)); c.flat(c.E(45, 25, 1.6, 1.6), (255, 255, 255))   # stolen charge
    c.vol(c.E(32, 24, 11, 9), sk, 0, 5)
    for sx in (-1, 1):
        c.vol(c.Pg([(32 + sx * 5, 18), (32 + sx * 9, 7), (32 + sx * 10, 18)]), dk, 0, 4)    # horns
        c.slit_eye(32 + sx * 5, 24, 2.8, 1.8, (255, 210, 60), tilt=-sx * 0.8)
    c.flat(c.Pg([(26, 30), (32, 33), (38, 30), (36, 34), (32, 35), (28, 34)]), INK)
    for x in (28.5, 31, 33.5, 36):
        c.flat(c.Pg([(x - 0.7, 30.6), (x + 0.7, 30.6), (x, 33)]), (250, 244, 225))
    return c.done()


def slag_crawler():
    c = C()
    rk = rp("#4d3b40", dark=0.55)
    sk = rp("#a8462e", dark=0.6)
    c.shadow(30, 58, 26, 3.6)
    for k in range(6):                                                         # stubby legs
        x = 14 + k * 6.4
        c.flat(c.Ln([(x, 50), (x + (1 if k % 2 else -1), 56)], 3), sk[1])
    c.vol(c.chain([(14, 50), (28, 48), (42, 47)], 8, 10), sk, 0, 5)
    hump = c.E(28, 40, 19, 13)
    c.vol(hump, rk, 0, 5, dome=1.2)
    for pts in ([(14, 40), (20, 36), (24, 40), (30, 34)], [(26, 42), (32, 46), (38, 42), (44, 46)], [(20, 30), (25, 33), (28, 29)]):
        c.flat(c.Ln(pts, 2) & hump, (255, 120, 40)); c.flat(c.Ln(pts, 1) & hump, (255, 220, 110))
    c.glow(28, 40, 16, (255, 130, 50), 34, 3)
    for (x, y) in ((16, 34), (34, 31), (40, 38)):
        c.flat(c.Pg([(x - 2, y + 3), (x, y - 3), (x + 2, y + 3)]) & hump, rk[5])
    head = c.E(48, 47, 9, 8)
    c.vol(head, sk, 0, 5)
    c.eye(50, 44, 3.0, iris=(255, 190, 50), look=(1, 0.5))
    c.vol(c.Pg([(52, 50), (60, 54), (56, 57), (50, 54)]), rk, 0, 4)                 # mandible
    c.flat(c.Pg([(53, 50), (55, 50), (54, 53)]), (250, 244, 225))
    for x in (6, 20, 36):                                                         # molten drips
        c.flat(c.E(x, 53, 1.6, 2.2) | c.Ln([(x, 50), (x, 53)], 2), (255, 150, 50))
    return c.done()


def _hound(kind):
    c = C()
    if kind == "ash":
        fur, dk, acc = rp("#5b4a50", dark=0.6), rp("#3a2d36", dark=0.5), (255, 120, 40)
    else:
        fur, dk, acc = rp("#cfe6f4", dark=0.5), rp("#8fb4d6", dark=0.5), (160, 235, 255)
    c.shadow(28, 59, 24, 3.2)
    for (x0, x1, tone) in ((36, 35, dk), (24, 25, dk)):                              # far legs
        c.vol(c.limb((x0, 44), (x1, 56), 3, 2.2) | c.E(x1 + 1, 57, 3.6, 2), tone, 0, 4)
    c.flat(c.chain([(12, 36), (5, 30), (3, 21)], 3.2, 1.2), fur[2])                    # tail
    body = c.E(27, 38, 16, 10) | c.E(18, 40, 9, 9) | c.E(39, 36, 10, 11)
    c.vol(body, fur, 0, 5, dome=1.1)
    for (x0, x1) in ((41, 43), (20, 16)):                                            # near legs
        c.vol(c.limb((x0, 44), (x1, 56), 3.6, 2.6) | c.E(x1 + 1.5, 57.5, 4, 2.2), fur, 0, 5)
    spikes = [(22, 29, 5), (27, 28, 6), (32, 28, 7), (37, 28, 6), (41, 28, 5)]
    for (x, y, h) in spikes:
        c.vol(c.Pg([(x - 2.5, y + 2), (x + 2.5, y + 1), (x + 1, y - h)]), dk if kind == "ash" else fur, 0, 5, dome=0.8)
    c.vol(c.limb((42, 34), (50, 28), 8, 6), fur, 0, 5)
    head = c.E(52, 27, 8, 7)
    c.vol(head, fur, 0, 5)
    c.vol(c.Pg([(54, 25), (63, 30), (62, 36), (53, 35)]), fur, 0, 5, dome=0.7)
    for (x, y) in ((47, 21), (52, 20)):
        c.vol(c.Pg([(x - 3, y + 4), (x, y - 8), (x + 4, y + 3)]), dk, 0, 4)
    c.slit_eye(53, 25, 3.0, 1.8, (255, 200, 60) if kind == "ash" else (140, 230, 255), tilt=0.8)
    c.flat(c.Ln([(54, 34), (60, 34)], 1), INK)
    for x in (56, 59):
        c.flat(c.Pg([(x - 1, 34), (x + 1, 34), (x, 38 if kind == "ash" else 40)]), (250, 246, 236))
    c.flat(c.E(62, 31, 1.2, 1.2), INK)
    if kind == "ash":
        c.glow(38, 38, 9, (255, 130, 50), 60, 3); c.flat(c.E(38, 38, 5, 5), (255, 140, 50)); c.flat(c.E(37, 37, 2, 2), (255, 230, 120))
        for pts in ([(20, 34), (24, 38), (22, 43)], [(28, 33), (32, 37)], [(46, 40), (49, 44)]):
            c.flat(c.Ln(pts, 1) & body, (255, 150, 60))
        for (x, y, r) in ((6, 20, 3), (2, 12, 2.4), (9, 10, 2)):
            c.flat(c.E(x, y, r, r) & (((c.xx + c.yy) % 2) == 0), (190, 186, 196))
    else:
        for (x, y) in ((24, 33), (33, 31), (40, 33)):
            c.flat(c.Pg([(x - 1.5, y + 2), (x, y - 4), (x + 1.5, y + 2)]), (230, 250, 255))
        for (x, y, r) in ((63, 22, 3), (58, 14, 2.4), (62, 8, 2)):
            c.flat(c.E(x, y, r, r) & (((c.xx + c.yy) % 2) == 0), (230, 248, 255))
        c.flat(c.Ln([(50, 30), (56, 30)], 1), fur[5])
    return c.done()


def ash_hound():
    return _hound("ash")


def rime_hound():
    return _hound("rime")


# ----------------------------------------------------------------------------- THE BREACH
def _glitch(sp, bands):
    a = sp.a.copy()
    for (y0, y1, dx) in bands:
        a[y0:y1] = np.roll(sp.a[y0:y1], dx, axis=1)
    sp.a = a


def fracture_wraith():
    c = C()
    rb = rp("#3d4aa8", dark=0.62)
    c.shadow(32, 60, 10, 2, 40)
    c.glow(32, 30, 24, (110, 120, 255), 36, 3)
    robe = c.Pg([(21, 24), (43, 24), (50, 50), (45, 46), (41, 62), (36, 52), (32, 60), (27, 52), (22, 62), (19, 46), (14, 50)])
    c.vol(robe, rb, 0, 5, dome=0.8)
    for k in range(5):
        c.flat(c.Ln([(26 + k * 3, 32), (24 + k * 4, 56)], 1) & robe, rb[1])
    c.vol(c.E(32, 18, 11, 12), rb, 0, 5)
    face = c.E(32, 20, 7, 8)
    c.flat(face, (10, 8, 30))
    for sx in (-1, 1):
        c.flat(c.Pg([(32 + sx * 2, 19), (32 + sx * 6, 17), (32 + sx * 6.4, 21.6), (32 + sx * 3, 21.4)]), (120, 255, 255))
        c.glow(32 + sx * 4.4, 19.6, 5, (110, 255, 255), 60, 2)
    for sx in (-1, 1):                                                         # claws
        c.vol(c.limb((32 + sx * 9, 32), (32 + sx * 15, 42), 2.8, 2), rb, 0, 4)
        for k in (-1, 0, 1):
            c.flat(c.Ln([(32 + sx * 15, 42), (32 + sx * (17 + k * 2), 48)], 1), (200, 210, 255))
    for pts in ([(22, 34), (26, 40), (24, 46)], [(40, 30), (38, 36), (42, 44)]):    # rift cracks
        c.flat(c.Ln(pts, 1), (150, 255, 255))
    sp = c.done()
    _glitch(sp, [(31, 34, 3), (41, 43, -4), (50, 53, 3)])
    return sp


def sentry_drone():
    c = C()
    st = rp("#5b6fa8", dark=0.58)
    rd = rp("#e0504a", dark=0.5)
    c.shadow(32, 61, 13, 2.2, 40)
    c.glow(32, 52, 10, (120, 200, 255), 50, 3)
    c.flat(c.Pg([(26, 46), (38, 46), (35, 54), (29, 54)]), (150, 220, 255)); c.flat(c.Pg([(29, 46), (35, 46), (33, 51), (31, 51)]), (240, 252, 255))
    for sx in (-1, 1):                                                         # gun arms
        c.vol(c.limb((32 + sx * 13, 34), (32 + sx * 22, 38), 3, 2.6), st, 0, 4)
        c.flat(c.R(32 + sx * 22 - 2, 36, 32 + sx * 22 + 2, 46), st[1] if sx > 0 else st[2]); c.flat(c.R(32 + sx * 22 - 1, 44, 32 + sx * 22 + 1, 50), INK)
    body = c.E(32, 34, 17, 13)
    c.vol(body, st, 0, 5, dome=1.1)
    c.vol(c.E(32, 24, 11, 6), st, 1, 5)
    c.flat(c.R(14, 36, 50, 39) & body, (255, 200, 60)); [c.flat(c.Pg([(x, 36), (x + 3, 36), (x + 1, 39), (x - 2, 39)]) & body, INK) for x in range(15, 49, 8)]
    lens = c.E(32, 31, 8, 7)
    c.flat(c.E(32, 31, 9, 8), INK); c.vol(lens, rd, 0, 5); c.glow(32, 31, 12, (255, 90, 80), 50, 2)
    c.flat(c.E(32, 31, 3, 3), INK); c.flat(c.E(30, 29, 1.4, 1.2), (255, 255, 255))
    c.flat(c.Ln([(32, 20), (32, 10)], 2), st[2]); c.flat(c.E(32, 8, 2.4, 2.4), rd[4])
    c.flat(c.R(18, 17, 46, 19), st[3]); c.flat(c.R(18, 17, 46, 18), st[5])        # rotor
    return c.done()


def void_maw():
    c = C()
    pl = rp("#5a4fb0", dark=0.6)
    c.shadow(32, 58, 25, 3.8)
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 17, 48), (32 + sx * 23, 56), 4, 3) | c.E(32 + sx * 24, 57, 4.4, 2.2), pl, 0, 4)
    shell = c.E(32, 36, 24, 20) & ~c.R(0, 56, 64, 64)
    c.vol(shell, pl, 0, 5, dome=1.1)
    for k in range(5):                                                         # armor plates
        a = -2.4 + k * 0.6
        m = c.Pg([(32 + np.cos(a) * 8, 36 + np.sin(a) * 8), (32 + np.cos(a - 0.3) * 25, 36 + np.sin(a - 0.3) * 21), (32 + np.cos(a + 0.3) * 25, 36 + np.sin(a + 0.3) * 21)]) & shell
        c.flat(m & (c.yy < 36), pl[(4, 3, 5, 3, 4)[k]])
        c.flat(c.Ln([(32 + np.cos(a - 0.3) * 8, 36 + np.sin(a - 0.3) * 8), (32 + np.cos(a - 0.3) * 25, 36 + np.sin(a - 0.3) * 21)], 1) & shell, pl[1])
    mouth = c.E(32, 44, 15, 10)
    c.flat(c.E(32, 44, 17, 12), INK)
    c.flat(mouth, (14, 8, 38))
    for rr, cl in ((8, (60, 40, 140)), (5, (110, 80, 220)), (2.4, (180, 160, 255))):
        c.flat(c.E(32, 46, rr + 2, rr * 0.7 + 1) & ~c.E(32, 46, rr, rr * 0.6 - 0.4), cl)
    c.glow(32, 46, 14, (130, 100, 255), 50, 3)
    for k in range(9):                                                         # teeth ringing the maw
        a = np.pi + k * np.pi / 8
        x, y = 32 + np.cos(a) * 15, 44 + np.sin(a) * 10
        c.flat(c.Pg([(x - 1.6, y), (x + 1.6, y), (32 + np.cos(a) * 9, 44 + np.sin(a) * 6)]), (248, 244, 255))
        x2, y2 = 32 + np.cos(a + np.pi) * 15, 44 - np.sin(a) * 10 * -1
    for k in range(7):
        a = k * np.pi / 6
        x, y = 32 + np.cos(a) * 14.5, 46 + np.sin(a) * 9
        c.flat(c.Pg([(x - 1.5, y), (x + 1.5, y), (32 + np.cos(a) * 8, 46 + np.sin(a) * 5)]), (230, 226, 250))
    for sx in (-1, 1):
        c.flat(c.Ln([(32 + sx * 12, 24), (32 + sx * 13, 17)], 2), pl[2])
        c.eye(32 + sx * 13, 15, 3.4, iris=(120, 255, 255), look=(0, 0.6))
    return c.done()


# ----------------------------------------------------------------------------- FROSTSPIRE
def frostling():
    c = C()
    sn = rp("#d6ecfa", dark=0.42)
    ic = rp("#8fd0f0", dark=0.5)
    c.shadow(32, 58, 15, 3)
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 6, 50), (32 + sx * 7, 57), 3.4, 2.8) | c.E(32 + sx * 8, 58, 4.6, 2.2), ic, 0, 4)
    c.vol(c.E(32, 43, 13, 12), sn, 0, 5, dome=1.1)
    c.vol(c.limb((21, 38), (15, 46), 2.8, 2.4), sn, 0, 4); c.vol(c.limb((43, 38), (49, 46), 2.8, 2.4), sn, 0, 4)
    c.flat(c.R(23, 34, 41, 37), (60, 150, 200)); c.flat(c.R(23, 34, 41, 35), (110, 200, 240)); c.flat(c.R(36, 36, 40, 46), (60, 150, 200))   # scarf
    c.vol(c.E(32, 26, 12, 11), sn, 0, 5)
    for (x, h, w) in ((22, 9, 3), (27, 13, 3.4), (32, 16, 3.8), (37, 13, 3.4), (42, 9, 3)):               # ice crown
        c.vol(c.Pg([(x - w, 20), (x, 18 - h * 0.3 - 2), (x + w, 20)]) | c.Pg([(x - w * 0.8, 21), (x, 21 - h), (x + w * 0.8, 21)]), ic, 0, 5, dome=0.7)
    for sx in (-1, 1):
        c.eye(32 + sx * 5, 27, 3.4, iris=(70, 150, 220), look=(0, 0.6))
        c.flat(c.E(32 + sx * 8.4, 32, 2.2, 1.4), (150, 200, 245))
    c.flat(c.E(32, 31, 1.2, 1), (240, 140, 120))
    c.flat(c.Ln([(28, 34), (32, 36), (36, 34)], 1), INK)
    for (x, y, r) in ((46, 30, 3), (52, 24, 2.4), (50, 34, 1.6)):                     # cold breath
        c.flat(c.E(x, y, r, r) & (((c.xx + c.yy) % 2) == 0), (230, 248, 255))
    return c.done()


def whiteout_owl():
    c = C()
    fe = rp("#b8cce0", dark=0.5)
    wh = rp("#eef4fa", dark=0.4)
    c.shadow(32, 60, 14, 2.6)
    for sx in (-1, 1):
        for k in (-2, 0, 2):
            c.flat(c.Ln([(32 + sx * 5 + k, 54), (32 + sx * 5 + k * 1.4, 58)], 1), (240, 200, 90))
    for sx in (-1, 1):                                                         # wings
        w = c.Pg([(32 + sx * 12, 28), (32 + sx * 26, 36), (32 + sx * 24, 56), (32 + sx * 16, 52), (32 + sx * 12, 44)])
        c.vol(w, fe, 0, 5, dome=0.7)
        for k in range(4):
            c.flat(c.Ln([(32 + sx * (14 + k * 3), 40), (32 + sx * (16 + k * 2.4), 54)], 1), fe[1])
    body = c.E(32, 40, 15, 18)
    c.vol(body, wh, 0, 5, dome=1.1)
    for (x, y) in ((28, 44), (32, 46), (36, 44), (30, 50), (34, 50), (26, 50), (38, 50)):
        c.flat(c.Pg([(x - 2, y), (x + 2, y), (x, y + 3)]), fe[3])
    for sx in (-1, 1):                                                         # ear tufts
        c.vol(c.Pg([(32 + sx * 6, 22), (32 + sx * 13, 8), (32 + sx * 12, 24)]), fe, 0, 5)
    disc = c.E(32, 27, 14, 11)
    c.vol(disc, wh, 1, 5, dome=0.8)
    for sx in (-1, 1):
        c.flat(c.E(32 + sx * 6.4, 27, 6.4, 6.4), fe[1])
        c.eye(32 + sx * 6.4, 27, 5.0, iris=(255, 200, 40), look=(0, 0.6))
    c.flat(c.Pg([(30, 29), (34, 29), (32, 35)]), (240, 170, 60)); c.flat(c.Pg([(31, 29), (32, 29), (31.6, 32)]), (255, 220, 120))
    for (x, y, r) in ((8, 14, 2), (54, 10, 2.4), (12, 50, 1.8), (56, 44, 2), (6, 30, 1.6)):                  # snowflakes
        c.flat(c.Ln([(x - r, y), (x + r, y)], 1), (240, 250, 255)); c.flat(c.Ln([(x, y - r), (x, y + r)], 1), (240, 250, 255)); c.flat(c.Ln([(x - r * .7, y - r * .7), (x + r * .7, y + r * .7)], 1), (240, 250, 255))
    return c.done()


def glacier_tortoise():
    c = C()
    ic = rp("#9ccae8", dark=0.5)
    sk = rp("#7a9ab4", dark=0.55)
    c.shadow(30, 59, 25, 3.4)
    for (x, tone) in ((14, sk), (22, ic), (40, ic), (48, sk)):
        c.vol(c.R(x - 4, 46, x + 4, 56) | c.E(x, 56, 5, 3), sk, 0, 4)
    c.vol(c.limb((46, 44), (56, 40), 6, 5), sk, 0, 4)
    head = c.E(58, 38, 6.4, 5.6)
    c.vol(head, sk, 0, 5)
    c.eye(60.4, 36.6, 2.4, iris=(60, 120, 180), look=(0.6, 0.4))
    c.flat(c.Ln([(58, 41.5), (63, 41)], 1), INK)
    shell = c.E(30, 36, 22, 17) & ~c.R(0, 46, 64, 64)
    c.vol(shell, ic, 0, 5, dome=1.2)
    for (x, y, rr) in ((30, 22, 6), (19, 30, 6), (41, 30, 6), (12, 40, 5), (30, 38, 7), (48, 40, 5)):             # ice plates
        m = c.E(x, y, rr, rr * 0.85) & shell
        c.flat(m & ~c.E(x, y, rr - 1.6, rr * 0.85 - 1.4), ic[1])
        c.flat(m & c.E(x - 1, y - 1, rr * 0.5, rr * 0.4), ic[5] if (x + y) % 2 else ic[4])
    for (x, y, h) in ((22, 21, 12), (32, 18, 16), (40, 21, 11)):                                              # crystal spikes
        c.vol(c.Pg([(x - 2.4, y + 3), (x, y - h), (x + 2.4, y + 3)]), rp("#e4f6ff", dark=0.4), 0, 5, dome=0.8)
    c.flat(c.R(8, 46, 52, 48) & c.E(30, 46, 23, 4), ic[1])
    for (x, y, r) in ((60, 26, 2.4), (56, 20, 2), (62, 16, 1.6)):
        c.flat(c.E(x, y, r, r) & (((c.xx + c.yy) % 2) == 0), (230, 248, 255))
    return c.done()


B = {
    "cinder_imp": cinder_imp, "slag_crawler": slag_crawler, "ash_hound": ash_hound,
    "fracture_wraith": fracture_wraith, "sentry_drone": sentry_drone, "void_maw": void_maw,
    "frostling": frostling, "rime_hound": rime_hound, "whiteout_owl": whiteout_owl, "glacier_tortoise": glacier_tortoise,
}
