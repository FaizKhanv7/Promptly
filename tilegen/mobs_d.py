"""Bosses (128x128): Charge Thief, Breach Warden, Frost Vortex, Iron Golem, Mirror Hydra."""
from __future__ import annotations

import numpy as np

from .mobkit import C, INK, rp
from .mobs_c import mirror_glass


def charge_thief():
    c = C(128, 128)
    cl = rp("#5a2f48", dark=0.6)
    tr = rp("#e0603a", dark=0.5)
    c.shadow(60, 118, 40, 6)
    for sx in (-1, 1):                                                         # boots
        c.vol(c.limb((60 + sx * 11, 104), (60 + sx * 13, 116), 7, 6) | c.E(60 + sx * 15, 117, 10, 5), rp("#2f2230"), 0, 4)
    sack = c.E(98, 86, 22, 24)
    c.glow(98, 80, 30, (120, 240, 255), 36, 3)
    c.vol(sack, rp("#b08a58", dark=0.6), 0, 5, dome=1.1)
    c.flat(c.Pg([(90, 64), (106, 64), (102, 72), (94, 72)]), rp("#8a6a42")[2]); c.flat(c.R(88, 70, 108, 73), (210, 170, 70))
    for (x, y) in ((94, 80), (104, 88), (96, 96), (106, 76)):                      # stolen charges leaking out
        c.flat(c.E(x, y, 3, 3), (120, 240, 255)); c.flat(c.E(x - 0.8, y - 0.8, 1, 1), (255, 255, 255))
    for k, (x, y) in enumerate(((92, 56), (102, 50), (108, 58), (96, 46))):
        c.flat(c.Pg([(x, y - 4), (x + 1.4, y), (x, y + 4), (x - 1.4, y)]), (255, 240, 130))
    robe = c.Pg([(36, 50), (84, 50), (96, 112), (24, 112)])
    c.vol(robe, cl, 0, 5, dome=0.7)
    for k in range(7):
        c.flat(c.Ln([(42 + k * 6, 60), (36 + k * 9, 108)], 1) & robe, cl[1])
    c.flat(c.R(34, 82, 88, 88) & robe, rp("#2a1a28")[2]); c.flat(c.R(56, 80, 66, 90), (232, 196, 90))
    c.vol(c.limb((38, 60), (24, 78), 6, 5), cl, 0, 4)                             # dagger arm
    c.flat(c.E(22, 80, 5.6, 5.6), rp("#4a2c3a")[3])
    c.flat(c.Pg([(20, 76), (24, 76), (24, 56), (22, 50)]), (210, 220, 232)); c.flat(c.Pg([(20, 76), (22, 76), (22, 54)]), (255, 255, 255))
    c.flat(c.R(16, 76, 28, 79), (232, 196, 90))
    c.vol(c.limb((84, 62), (92, 78), 6, 5), cl, 0, 4); c.flat(c.E(93, 80, 5.6, 5.6), rp("#4a2c3a")[3])
    hood = c.E(60, 38, 25, 27)
    c.vol(hood, cl, 0, 5, dome=1.0)
    c.vol(c.Pg([(52, 14), (60, 0), (70, 16)]) , cl, 0, 5)
    c.flat(c.Pg([(60, 6), (64, 16), (70, 16)]) & hood, tr[2]) if False else None
    face = c.E(60, 42, 16, 17)
    c.flat(face, (16, 10, 24))
    for sx in (-1, 1):
        c.flat(c.Pg([(60 + sx * 3, 38), (60 + sx * 13, 33), (60 + sx * 13, 40), (60 + sx * 4, 44)]), (255, 150, 50))
        c.flat(c.Pg([(60 + sx * 4, 39), (60 + sx * 11, 35.4), (60 + sx * 11, 39), (60 + sx * 5, 41.6)]), (255, 240, 150))
        c.glow(60 + sx * 8, 38, 8, (255, 160, 60), 70, 2)
    c.flat(c.Pg([(48, 52), (60, 58), (72, 52), (68, 58), (60, 62), (52, 58)]), (220, 50, 70))
    for x in (52, 56, 60, 64, 68):
        c.flat(c.Pg([(x - 1.4, 53), (x + 1.4, 53), (x, 58)]), (250, 244, 225))
    c.flat(c.Ln([(44, 48), (76, 48)], 1), cl[5]) if False else None
    c.flat(c.Pg([(38, 54), (82, 54), (86, 62), (34, 62)]), tr[3]); c.flat(c.Pg([(38, 54), (82, 54), (83, 56), (37, 56)]), tr[5])     # scarf
    c.flat(c.Pg([(74, 60), (84, 60), (90, 78), (82, 76)]), tr[2])
    return c.done(0.5)


def breach_warden():
    c = C(128, 128)
    st = rp("#5870b0", dark=0.6)
    dk = rp("#34406e", dark=0.55)
    c.shadow(64, 120, 44, 5)
    for sx in (-1, 1):
        leg = c.R(64 + sx * 24 - 12, 90, 64 + sx * 24 + 12, 116)
        c.band(leg, dk, 3, 4, 2, 5, 1)
        c.band(c.R(64 + sx * 24 - 15, 112, 64 + sx * 24 + 15, 122), st, 3, 4, 2, 5, 1)
        c.flat(c.R(64 + sx * 24 - 12, 100, 64 + sx * 24 + 12, 103), (255, 200, 60)); [c.flat(c.Pg([(64 + sx * 24 - 12 + k * 6, 100), (64 + sx * 24 - 9 + k * 6, 100), (64 + sx * 24 - 12 + k * 6 - 3, 103), (64 + sx * 24 - 15 + k * 6, 103)]) & c.R(64 + sx * 24 - 12, 100, 64 + sx * 24 + 12, 103), INK) for k in range(0, 5)]
    torso = c.Pg([(28, 40), (100, 40), (94, 96), (34, 96)])
    c.band(torso, st, 3, 4, 2, 5, 1, lx=0.25, dx=0.75)
    c.flat(c.R(34, 84, 94, 96), dk[2]); [c.flat(c.Pg([(34 + k * 12, 84), (40 + k * 12, 84), (34 + k * 12, 96), (28 + k * 12, 96)]) & c.R(34, 84, 94, 96), (255, 200, 60)) for k in range(0, 7, 2)]
    c.flat(c.R(46, 52, 82, 78), dk[1])
    c.flat(c.R(48, 54, 80, 76), dk[2]); c.flat(c.R(48, 54, 80, 56), st[5])
    for y in (60, 68):
        c.flat(c.R(48, y, 80, y + 1.4), dk[0])
    core = c.E(64, 65, 8, 8)
    c.glow(64, 65, 18, (255, 90, 80), 60, 3)
    c.flat(c.E(64, 65, 9, 9), INK); c.vol(core, rp("#e0504a", dark=0.5), 0, 5); c.flat(c.E(64, 65, 3, 3), INK); c.flat(c.E(61.6, 62.6, 1.6, 1.4), (255, 255, 255))
    for pts in ([(34, 56), (42, 66), (38, 78)], [(94, 50), (86, 62), (90, 74)], [(56, 88), (60, 94)]):          # rift cracks
        c.flat(c.Ln(pts, 2), (60, 200, 255)); c.flat(c.Ln(pts, 1), (210, 255, 255))
    for sx in (-1, 1):                                                         # pauldrons with spikes
        p = c.Pg([(64 + sx * 36, 38), (64 + sx * 62, 44), (64 + sx * 58, 64), (64 + sx * 36, 58)])
        c.band(p, st, 3, 4, 2, 5, 1)
        for k in (0, 1, 2):
            c.vol(c.Pg([(64 + sx * (44 + k * 6) - 3, 40), (64 + sx * (44 + k * 6) + 3, 40), (64 + sx * (46 + k * 6), 28 - k)]), dk, 0, 5)
    c.vol(c.limb((26, 60), (14, 90), 9, 8), dk, 0, 4)                                 # shield arm
    shield = c.Pg([(0, 70), (22, 64), (28, 96), (14, 112), (-2, 100)])
    c.band(shield, st, 3, 4, 2, 5, 1); c.flat(c.Ln([(4, 76), (20, 72)], 2), (255, 200, 60)); c.flat(c.E(12, 88, 5, 5), (60, 200, 255))
    c.vol(c.limb((102, 60), (112, 88), 9, 8), dk, 0, 4)                               # piston cannon
    c.band(c.R(102, 84, 124, 108), st, 3, 4, 2, 5, 1); c.flat(c.R(108, 106, 118, 118), INK); c.flat(c.R(110, 108, 116, 116), (255, 120, 90))
    head = c.E(64, 26, 20, 17) & ~c.R(0, 38, 128, 128)
    c.vol(head, st, 0, 5, dome=1.0)
    c.flat(c.R(46, 26, 82, 36), INK)
    c.flat(c.R(48, 28, 80, 34), (255, 100, 80)); c.flat(c.R(48, 28, 80, 30), (255, 190, 150)); c.glow(64, 31, 18, (255, 90, 80), 50, 2)
    c.flat(c.Ln([(64, 10), (64, 0)], 3), dk[2]); c.flat(c.E(64, 2, 4, 4), (255, 100, 80))
    return c.done(0.5)


def frost_vortex():
    c = C(128, 128)
    ic = rp("#8fd0f0", dark=0.52)
    c.shadow(64, 118, 36, 5, 50)
    c.glow(64, 70, 56, (150, 220, 255), 30, 4)
    for t in range(26):                                                        # stacked, swaying rings = a tornado
        y = 112 - t * 3.6
        f = t / 25
        rx = 12 + f * 36
        cx = 64 + np.sin(t * 0.55) * (6 + f * 6)
        m = c.E(cx, y, rx, 6.4) & ~c.E(cx, y - 2.6, rx - 4, 5.6) if t % 2 == 0 else c.E(cx, y, rx - 2, 5.4)
        tone = (2, 3, 4, 3, 2)[t % 5]
        c.flat(m, ic[tone] if (t % 3) else ic[5])
    for k in range(10):                                                        # snow streaks spiralling up
        a = k * 0.63
        pts = [(64 + np.cos(a + h * 0.35) * (14 + h * 3.2), 108 - h * 8) for h in range(9)]
        c.flat(c.Ln(pts, 1), (240, 250, 255) if k % 2 else (190, 232, 255))
    core = c.E(64, 52, 20, 24)
    c.vol(core, rp("#cfeeff", dark=0.4), 0, 5, dome=1.0)
    for sx in (-1, 1):
        c.flat(c.Pg([(64 + sx * 4, 44), (64 + sx * 15, 38), (64 + sx * 15, 48), (64 + sx * 6, 52)]), (20, 50, 110))
        c.flat(c.Pg([(64 + sx * 5, 45), (64 + sx * 13, 40.4), (64 + sx * 13, 46), (64 + sx * 7, 49)]), (150, 240, 255))
        c.glow(64 + sx * 10, 44, 9, (130, 230, 255), 80, 3)
    c.flat(c.E(64, 64, 8, 6), (20, 50, 110)); c.flat(c.E(64, 64, 5, 3.4), (120, 190, 255))
    for (x, y, s) in ((14, 30, 6), (112, 40, 7), (10, 76, 5), (118, 84, 6), (96, 14, 5), (30, 12, 6), (104, 100, 5)):
        c.vol(c.Pg([(x, y - s * 1.8), (x + s, y), (x, y + s * 1.8), (x - s, y)]), rp("#e4f6ff", dark=0.4), 0, 5, dome=0.8)
        c.flat(c.Pg([(x, y - s * 1.8), (x - s, y), (x, y)]), (255, 255, 255))
    for (x, y, r) in ((24, 54, 2), (108, 62, 2.4), (44, 20, 1.8), (86, 22, 2), (18, 100, 2.2), (112, 110, 1.8)):
        c.flat(c.E(x, y, r, r), (245, 252, 255))
    return c.done(0.45)


def iron_golem():
    c = C(128, 128)
    st = rp("#8090a8", dark=0.58)
    dk = rp("#4a5470", dark=0.55)
    am = rp("#f08a2a", dark=0.5)
    c.shadow(64, 120, 44, 5)
    for k, (px, py) in enumerate(((108, 30), (96, 22), (112, 14))):                  # steam
        c.flat(c.E(px, py, 5 + k, 4 + k) & (((c.xx + c.yy) % 2) == 0), (220, 226, 236))
    c.band(c.R(86, 38, 98, 80), dk, 3, 4, 2, 5, 1); c.band(c.R(94, 26, 104, 44), dk, 3, 4, 2, 5, 1)             # back pipes
    for sx in (-1, 1):
        leg = c.R(64 + sx * 20 - 14, 92, 64 + sx * 20 + 14, 114)
        c.band(leg, dk, 3, 4, 2, 5, 1)
        c.band(c.R(64 + sx * 20 - 17, 110, 64 + sx * 20 + 17, 122), st, 3, 4, 2, 5, 1)
        c.flat(c.R(64 + sx * 20 - 12, 96, 64 + sx * 20 + 12, 98), dk[0])
    torso = c.Pg([(26, 40), (102, 40), (92, 96), (36, 96)])
    c.band(torso, st, 3, 4, 2, 5, 1, lx=0.25, dx=0.75)
    for y in (50, 74):
        c.flat(c.R(32, y, 96, y + 2), dk[1])
    for (x, y) in ((34, 46), (94, 46), (38, 90), (90, 90), (34, 70), (94, 70)):
        c.flat(c.E(x, y, 1.6, 1.6), st[5]); c.flat(c.E(x + 0.6, y + 0.6, 1, 1), dk[1])
    fur = c.R(48, 54, 80, 84)
    c.flat(c.R(46, 52, 82, 86), INK); c.flat(fur, (60, 22, 18))
    c.glow(64, 70, 26, (255, 150, 60), 60, 3)
    for k in range(5):
        c.flat(c.R(50, 56 + k * 5.6, 78, 59 + k * 5.6), am[3 if k % 2 else 4]); c.flat(c.R(50, 56 + k * 5.6, 78, 57 + k * 5.6), am[5])
    for x in (54, 64, 74):
        c.flat(c.R(x, 54, x + 2, 84), dk[1])
    for sx in (-1, 1):                                                         # gear shoulders
        gx, gy = 64 + sx * 42, 48
        g = c.E(gx, gy, 13, 13)
        for k in range(12):
            a = k * np.pi / 6
            g |= c.E(gx + np.cos(a) * 13, gy + np.sin(a) * 13, 3.4, 3.4)
        c.vol(g, st, 0, 5, dome=1.0)
        c.flat(c.E(gx, gy, 8, 8), dk[1]); c.flat(c.E(gx, gy, 4.4, 4.4), am[3]); c.flat(c.E(gx - 1, gy - 1, 1.8, 1.8), am[5])
        c.vol(c.limb((gx, gy + 10), (gx + sx * 3, 86), 10, 9), dk, 0, 4)
        fist = c.E(gx + sx * 3, 96, 12, 11)
        c.vol(fist, st, 0, 5)
        for k in (-1, 0, 1):
            c.flat(c.Ln([(gx + sx * 4 + k * 7, 102), (gx + sx * 4 + k * 7, 106)], 2), dk[1])
    head = c.R(48, 14, 80, 40)
    c.band(head, st, 3, 4, 2, 5, 1)
    c.flat(c.R(46, 12, 82, 17), dk[3]); c.flat(c.R(46, 12, 82, 14), st[5])
    c.flat(c.R(52, 24, 76, 31), INK); c.flat(c.R(54, 26, 74, 29), (255, 160, 50)); c.flat(c.R(54, 26, 74, 27), (255, 235, 150)); c.glow(64, 27, 16, (255, 150, 50), 50, 2)
    c.flat(c.R(56, 33, 72, 38), dk[1]); [c.flat(c.R(57 + k * 3, 33, 58 + k * 3, 38), dk[3]) for k in range(5)]
    for sx in (-1, 1):
        c.flat(c.R(64 + sx * 20, 22, 64 + sx * 26, 30), dk[2])
    for pts in ([(40, 60), (44, 70), (40, 82)], [(86, 60), (84, 72)]):
        c.flat(c.Ln(pts, 1), dk[0])
    return c.done(0.5)


def mirror_hydra():
    c = C(128, 128)
    base = rp("#6a5a98", dark=0.6)
    c.shadow(64, 118, 46, 6)
    c.glow(64, 70, 58, (170, 150, 255), 30, 4)
    pool = c.E(64, 112, 46, 10)
    c.flat(pool, (36, 30, 80)); c.flat(c.E(64, 111, 40, 7), (70, 60, 140)); c.flat(c.E(50, 109, 14, 2), (190, 220, 255))
    coil = c.E(64, 100, 34, 16) | c.E(64, 90, 26, 14)
    c.vol(coil, base, 0, 5, dome=1.1)
    for row, y in enumerate(range(80, 114, 6)):
        for x in range(34 + (row % 2) * 4, 96, 8):
            m = c.E(x, y + 3, 4.4, 3.4) & coil
            c.flat(c.Ln([(x - 4, y + 6), (x, y + 7.4), (x + 4, y + 6)], 1) & coil, base[1])
    necks = [([(46, 88), (34, 72), (30, 54), (28, 40)], (28, 36)), ([(64, 82), (66, 64), (62, 44), (64, 26)], (64, 22)), ([(82, 88), (94, 72), (98, 56), (100, 42)], (100, 38))]
    for pts, (hx, hy) in necks:
        n = c.chain(pts, 9, 7)
        mirror_glass(c, n, 5 + hx, n=10)
    for k, (pts, (hx, hy)) in enumerate(necks):
        big = k == 1
        sc = 1.25 if big else 1.0
        head = c.E(hx, hy, 14 * sc, 10 * sc) | c.Pg([(hx - 4 * sc, hy - 2), (hx + 22 * sc * (1 if k != 0 else -1), hy + 3), (hx + 18 * sc * (1 if k != 0 else -1), hy + 11 * sc), (hx - 2, hy + 10 * sc)]) \
            if k != 1 else c.E(hx, hy, 16, 12) | c.Pg([(hx - 12, hy + 2), (hx, hy + 14), (hx + 12, hy + 2)])
        mirror_glass(c, head, 40 + k, n=12)
        d = 1 if k != 0 else -1
        ex, ey = (hx + 5 * d, hy - 3) if k != 1 else (hx, hy - 1)
        for sx in ((0,) if k == 1 else (0,)):
            c.flat(c.Pg([(ex - 5, ey), (ex, ey - 3.4), (ex + 5, ey), (ex, ey + 3.4)]), INK); c.flat(c.Pg([(ex - 3.6, ey), (ex, ey - 2.2), (ex + 3.6, ey), (ex, ey + 2.2)]), (255, 214, 70)); c.flat(c.R(ex - 0.6, ey - 2, ex + 0.6, ey + 2), INK)
        if k == 1:
            c.flat(c.Pg([(hx - 10, hy + 6), (hx, hy + 12), (hx + 10, hy + 6), (hx + 6, hy + 8), (hx, hy + 11), (hx - 6, hy + 8)]), (30, 20, 60))
            for x in (hx - 6, hx - 2, hx + 2, hx + 6):
                c.flat(c.Pg([(x - 1.2, hy + 7.6), (x + 1.2, hy + 7.6), (x, hy + 11)]), (250, 244, 235))
        else:
            c.flat(c.Ln([(hx + 4 * d, hy + 8), (hx + 18 * d, hy + 8)], 1), INK)
        crown_c = (255, 214, 120)
        c.flat(c.Pg([(hx - 6, hy - 8), (hx - 3, hy - 16), (hx, hy - 9), (hx + 3, hy - 16), (hx + 6, hy - 8)]), crown_c) if k == 1 else None
    for (x, y, s) in ((10, 40, 6), (118, 60, 7), (14, 96, 5), (116, 24, 5), (40, 14, 5), (92, 10, 6)):
        c.flat(c.Pg([(x, y - s * 1.8), (x + s, y), (x, y + s * 1.8), (x - s, y)]), (200, 230, 255)); c.flat(c.Pg([(x, y - s * 1.8), (x - s, y), (x, y)]), (255, 255, 255))
    return c.done(0.5)


D = {"charge_thief": charge_thief, "breach_warden": breach_warden, "frost_vortex": frost_vortex, "iron_golem": iron_golem, "mirror_hydra": mirror_hydra}
