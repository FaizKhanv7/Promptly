"""Mobs, batch A: Waystation Deck, Shardwood, Lumen Flats."""
from __future__ import annotations

import numpy as np

from .mobkit import C, INK, rp


# ----------------------------------------------------------------------------- WAYSTATION DECK
def murk_blob():
    c = C()
    r = rp("#46624f", dark=0.62)
    c.shadow(32, 57, 23, 4)
    body = c.E(32, 45, 21, 13) | c.E(32, 37, 14, 14) | c.E(21, 49, 8, 8) | c.E(44, 50, 8, 7)
    c.vol(body, r, 0, 5, dome=1.1)
    for x, l in ((18, 7), (29, 9), (41, 6), (48, 4)):                         # drips
        c.vol(c.limb((x, 52), (x, 52 + l), 2.2, 1.4) | c.E(x, 52 + l + 1, 2.2, 2.4), r, 0, 4)
    c.flat(c.E(26, 29, 4.5, 2.2), r[5]); c.flat(c.E(24, 34, 1.8, 1.2), r[5])   # gloss
    for cx in (26.5, 38.5):
        c.glow(cx, 40, 7, (200, 255, 110), 70)
        c.eye(cx, 40, 3.6, iris=(230, 255, 90), look=(0, 1))
    c.flat(c.Pg([(25, 48), (32, 51.5), (39, 48), (37, 51), (32, 54.5), (27, 51)]), INK)
    for x in (28, 32, 36):
        c.flat(c.Pg([(x - 1, 49.5), (x + 1, 49.5), (x, 52)]), (230, 240, 220))
    for bx, by, br in ((46, 30, 2.2), (50, 36, 1.6), (14, 36, 1.8)):           # bubbles
        c.flat(c.E(bx, by, br, br), r[4]); c.flat(c.E(bx - 0.5, by - 0.5, 0.7, 0.7), r[5])
    return c.done()


def mire_jelly():
    c = C()
    r = rp("#3fb8b0", dark=0.5)
    inner = rp("#7ae8d0", dark=0.4)
    c.shadow(32, 60, 14, 2.5, 50)
    for i, x in enumerate((17, 24, 32, 40, 47)):                               # tentacles
        pts = [(x, 33), (x + 2.5 * np.sin(i), 42), (x - 2.5 * np.sin(i + 1), 51), (x + 2 * np.sin(i + 2), 59)]
        c.vol(c.chain(pts, 2.6, 1.0), r, 0, 4, dome=0.8)
        c.flat(c.E(pts[-1][0], pts[-1][1], 1.3, 1.3), (255, 240, 130))        # stinger tips
    c.vol(c.E(32, 40, 17, 5) & ~c.E(32, 33, 14, 3), r, 0, 4)
    bell = c.E(32, 27, 19, 15) & ~c.R(0, 36, 64, 64)
    c.vol(bell, r, 1, 5, dome=1.2)
    core = c.E(32, 28, 10, 8)
    c.vol(core, inner, 1, 5, dome=0.8); c.glow(32, 28, 13, (150, 255, 230), 40, 2)
    c.flat(c.E(22, 17, 6, 2.4), r[5]); c.flat(c.E(18, 22, 1.8, 1.4), (255, 255, 255))
    for cx in (27, 37):
        c.eye(cx, 28, 3.0, iris=(40, 90, 110), look=(0, 1))
    for x, y in ((14, 26), (50, 30), (44, 15), (20, 12)):
        c.flat(c.E(x, y, 1.5, 1.5), (255, 240, 130))
    c.flat(c.Ln([(28, 34), (32, 36), (36, 34)], 1), INK)
    return c.done()


def scrap_crab():
    c = C()
    shell = rp("#8a5a40", dark=0.6)
    metal = rp("#8b94a6", dark=0.55)
    c.shadow(32, 57, 25, 4)
    for sx in (-1, 1):                                                         # legs
        for k, (ex, ey) in enumerate(((22, 44), (26, 50), (30, 56))):
            c.flat(c.Ln([(32 + sx * 8, 44), (32 + sx * ex * 0.9 * (1 if k < 3 else 1), ey), (32 + sx * (ex + 2), ey + 6)], 2), shell[1])
    c.vol(c.E(32, 42, 19, 12), shell, 0, 5, dome=1.0)
    for (x, y, w, h, tn) in ((20, 36, 9, 6, 3), (33, 33, 10, 7, 4), (25, 44, 12, 5, 2), (40, 41, 8, 6, 3)):    # welded scrap plates
        m = c.R(x, y, x + w, y + h)
        c.band(m, metal, 3, 4, 2, 5, 1)
        c.flat(c.E(x + 1.5, y + 1.5, 0.7, 0.7), metal[5]); c.flat(c.E(x + w - 1.5, y + h - 1.5, 0.7, 0.7), metal[1])
    c.flat(c.R(25, 33, 27, 40), (255, 200, 80))                                  # a bit of warning paint
    for sx in (-1, 1):                                                         # claws
        arm = c.limb((32 + sx * 15, 40), (32 + sx * 22, 28), 3.2, 3.6)
        c.vol(arm, shell, 0, 5)
        top = c.Pg([(32 + sx * 18, 26), (32 + sx * 28, 14), (32 + sx * 30, 24), (32 + sx * 25, 30)])
        bot = c.Pg([(32 + sx * 18, 30), (32 + sx * 26, 30), (32 + sx * 30, 36), (32 + sx * 22, 34)])
        c.vol(top, shell, 0, 5); c.vol(bot, shell, 0, 5)
        c.flat(c.Ln([(32 + sx * 22, 28), (32 + sx * 28, 17)], 1), shell[5])
    for sx in (-1, 1):                                                         # eye stalks
        c.flat(c.Ln([(32 + sx * 6, 34), (32 + sx * 7, 24)], 2), shell[2])
        c.eye(32 + sx * 7, 22, 3.6, iris=(230, 160, 40), look=(sx * 0.6, 0.6))
    c.flat(c.Pg([(26, 47), (32, 50), (38, 47), (36, 50), (32, 52), (28, 50)]), INK)
    return c.done()


def rust_gremlin():
    c = C()
    sk = rp("#b0693c", dark=0.6)
    mt = rp("#8b94a6", dark=0.55)
    c.shadow(32, 58, 15, 3)
    c.flat(c.Ln([(40, 50), (50, 52), (54, 44)], 2), sk[2])                       # tail
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 5, 46), (32 + sx * 7, 56), 3.2, 2.6), sk, 0, 4)
        c.vol(c.E(32 + sx * 8, 57, 4.6, 2.4), sk, 0, 4)
    c.vol(c.E(32, 40, 10, 12), sk, 0, 5)
    c.vol(c.limb((23, 34), (17, 44), 2.8, 2.4), sk, 0, 4); c.vol(c.limb((41, 34), (47, 44), 2.8, 2.4), sk, 0, 4)
    c.band(c.Pg([(20, 31), (30, 29), (30, 36), (21, 38)]), mt, 3, 4, 2, 5, 1)       # scrap pauldron
    c.flat(c.E(24, 33, 0.8, 0.8), mt[5])
    c.flat(c.E(49, 46, 3.6, 3.6), mt[3]); c.flat(c.E(49, 46, 1.4, 1.4), INK)         # stolen gear
    for k in range(8):
        a = k * 0.785
        c.flat(c.Pg([(49 + np.cos(a) * 3.4 - 1, 46 + np.sin(a) * 3.4), (49 + np.cos(a) * 5, 46 + np.sin(a) * 5), (49 + np.cos(a) * 3.4 + 1, 46 + np.sin(a) * 3.4)]), mt[3])
    c.vol(c.E(32, 24, 12, 10), sk, 0, 5)
    for sx in (-1, 1):                                                         # big ears
        c.vol(c.Pg([(32 + sx * 9, 22), (32 + sx * 22, 10), (32 + sx * 21, 25), (32 + sx * 11, 28)]), sk, 0, 4)
        c.flat(c.Pg([(32 + sx * 12, 22), (32 + sx * 19, 14), (32 + sx * 18, 23)]), rp("#6a3a2a")[2])
    for sx in (-1, 1):
        c.slit_eye(32 + sx * 5, 23, 3.0, 1.6, (255, 220, 80), tilt=-sx * 0.8)
    c.flat(c.Pg([(28, 30), (36, 30), (35, 33), (29, 33)]), INK)
    for x in (29.5, 33, 35):
        c.flat(c.Pg([(x - 0.6, 30), (x + 0.6, 30), (x, 32)]), (240, 236, 220))
    c.flat(c.R(31, 26, 33, 28), sk[2])
    return c.done()


# ----------------------------------------------------------------------------- SHARDWOOD
def shard_hopper():
    c = C()
    rock = rp("#6b5d8a", dark=0.6)
    cr = rp("#c08cf0", dark=0.5)
    c.shadow(32, 58, 19, 3.4)
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 9, 46), (32 + sx * 13, 56), 4.6, 3.8) | c.E(32 + sx * 14, 57, 6, 3), rock, 0, 4)
    body = c.E(32, 42, 18, 14) | c.E(26, 36, 10, 10)
    c.vol(body, rock, 0, 5, dome=1.1)
    for (x, y, h, w, a) in ((20, 28, 15, 3.4, -0.3), (30, 25, 20, 4.2, 0.05), (41, 28, 16, 3.6, 0.35), (26, 24, 11, 2.6, -0.1), (36, 24, 12, 2.8, 0.2)):
        tip = (x + np.sin(a) * h, y - np.cos(a) * h)
        c.vol(c.Pg([(x - w, y + 3), (x + w, y + 3), (tip[0], tip[1])]), cr, 0, 5, dome=0.9)
        c.flat(c.Pg([(x - w, y + 3), (x - 0.3, y + 3), (tip[0], tip[1])]), cr[5])
    c.glow(30, 22, 18, (210, 150, 255), 30, 2)
    for sx in (-1, 1):
        c.eye(32 + sx * 6, 41, 2.8, iris=(60, 230, 215), look=(0, 0.4))
    c.flat(c.Ln([(26, 49), (30, 51), (34, 51), (38, 49)], 1), INK)
    c.flat(c.Pg([(29, 49), (31, 50.5), (29.6, 52.4)]), (240, 236, 250)); c.flat(c.Pg([(35, 50.5), (37, 49), (36.4, 52.4)]), (240, 236, 250))
    c.flat(c.Ln([(18, 40), (22, 46)], 1), rock[1]); c.flat(c.Ln([(44, 38), (40, 46)], 1), rock[1])
    return c.done()


def echo_bat():
    c = C()
    fur = rp("#5a4a8a", dark=0.6)
    mem = rp("#8a68c0", dark=0.5)
    c.shadow(32, 60, 10, 2, 40)
    for sx in (-1, 1):                                                         # wings
        w = c.Pg([(32 + sx * 6, 28), (32 + sx * 29, 8), (32 + sx * 31, 24), (32 + sx * 26, 22), (32 + sx * 25, 36), (32 + sx * 18, 30), (32 + sx * 14, 40), (32 + sx * 9, 36)])
        c.vol(w, mem, 0, 5, dome=0.5, profile=0.5)
        for (ex, ey) in ((31, 24), (26, 36), (14, 40)):
            c.flat(c.Ln([(32 + sx * 7, 30), (32 + sx * ex, ey)], 1), fur[1])
    c.vol(c.E(32, 38, 9, 11), fur, 0, 5)
    c.flat(c.E(32, 40, 5, 6), rp("#c9b8ee")[4])
    for sx in (-1, 1):                                                         # feet hanging
        c.flat(c.Ln([(32 + sx * 4, 47), (32 + sx * 5, 53)], 2), fur[2]); c.flat(c.Ln([(32 + sx * 5, 53), (32 + sx * 6, 56)], 1), (230, 230, 240))
    c.vol(c.E(32, 24, 10, 9), fur, 0, 5)
    for sx in (-1, 1):
        c.vol(c.Pg([(32 + sx * 6, 20), (32 + sx * 12, 4), (32 + sx * 14, 20)]), fur, 0, 4)
        c.flat(c.Pg([(32 + sx * 8, 19), (32 + sx * 11, 8), (32 + sx * 12, 19)]), rp("#e8a0d0")[3])
    for sx in (-1, 1):
        c.eye(32 + sx * 4.4, 23, 3.0, iris=(255, 230, 90), look=(0, 0.4))
    c.flat(c.E(32, 29, 4, 3), rp("#e8a0d0")[3])
    c.flat(c.Pg([(28, 30), (36, 30), (35, 36), (29, 36)]), INK); c.flat(c.Pg([(29, 30), (31, 30), (30, 33)]), (240, 236, 250)); c.flat(c.Pg([(33, 30), (35, 30), (34, 33)]), (240, 236, 250))
    for k, rr in enumerate((6, 9.5, 13)):                                       # sound rings
        ring = c.E(32, 40, rr + 6, rr + 6) & ~c.E(32, 40, rr + 5, rr + 5) & (c.yy > 46)
        c.flat(ring & (((c.xx + c.yy) % 3) != 0), (120, 230, 255))
    return c.done()


def facet_beetle():
    c = C()
    cs = rp("#7a60b8", dark=0.58)
    cr = rp("#9be0f0", dark=0.5)
    c.shadow(32, 58, 21, 3.4)
    for sx in (-1, 1):
        for (y0, y1, xe) in ((40, 50, 28), (46, 54, 26), (52, 58, 22)):
            c.flat(c.Ln([(32 + sx * 12, y0), (32 + sx * xe, y1), (32 + sx * (xe + 1), y1 + 5)], 2), cs[1])
    c.flat(c.Ln([(28, 14), (22, 4), (24, 2)], 1), cs[3]); c.flat(c.Ln([(36, 14), (42, 4), (40, 2)], 1), cs[3])
    c.flat(c.E(24, 2.4, 1.6, 1.6), (150, 240, 255)); c.flat(c.E(40, 2.4, 1.6, 1.6), (150, 240, 255))
    c.vol(c.E(32, 20, 8, 7), cs, 0, 5)
    shell = c.E(32, 40, 17, 19)
    c.vol(shell, cs, 0, 5, dome=1.1)
    facets = [[(32, 24), (22, 32), (32, 36), (42, 32)], [(22, 32), (16, 44), (27, 48), (32, 36)], [(42, 32), (48, 44), (37, 48), (32, 36)], [(27, 48), (37, 48), (32, 58)]]
    for k, pts in enumerate(facets):
        m = c.Pg(pts) & shell
        c.flat(m, cr[(5, 3, 2, 3)[k]])
        c.flat(c.Ln(pts + [pts[0]], 1) & shell, cs[5])
    c.flat(c.Ln([(32, 24), (32, 58)], 1) & shell, cs[1])
    c.glow(32, 38, 16, (150, 240, 255), 30, 2)
    for sx in (-1, 1):
        c.eye(32 + sx * 4, 20, 2.4, iris=(255, 200, 80), look=(0, 0.4))
    for sx in (-1, 1):
        c.flat(c.Pg([(32 + sx * 3, 25), (32 + sx * 8, 28), (32 + sx * 5, 24)]), cs[5])
    return c.done()


# ----------------------------------------------------------------------------- LUMEN FLATS
def static_wisp():
    c = C()
    r = rp("#f2b83a", dark=0.5)
    c.shadow(32, 60, 12, 2.2, 40)
    c.glow(32, 32, 28, (255, 214, 90), 46, 4)
    for k, (ax, ay) in enumerate(((10, 22), (52, 18), (8, 44), (54, 46), (32, 6), (30, 58))):
        pts = [(32, 32)]
        n = 4
        for i in range(1, n + 1):
            t = i / n
            pts.append((32 + (ax - 32) * t + (3 if i % 2 else -3), 32 + (ay - 32) * t + (-3 if i % 2 else 3)))
        c.flat(c.Ln(pts, 1), (255, 250, 190)); c.flat(c.Ln(pts, 2) & ~c.Ln(pts, 1) & (((c.xx + c.yy) % 2) == 0), (255, 214, 90))
    body = c.E(32, 32, 12, 12)
    c.vol(body, r, 1, 5, dome=1.3)
    c.flat(c.E(32, 32, 7, 7) & (((c.xx + c.yy) % 2) == 0), r[5])
    c.flat(c.E(27, 27, 3, 2), (255, 255, 240))
    for sx in (-1, 1):
        c.flat(c.E(32 + sx * 4, 32, 2, 2.6), INK); c.flat(c.E(32 + sx * 4 - 0.6, 31, 0.8, 0.8), (255, 255, 255))
    c.flat(c.Ln([(29, 38), (32, 39.5), (35, 38)], 1), INK)
    c.flat(c.Pg([(28, 45), (32, 55), (36, 45)]), r[3]); c.flat(c.Pg([(30, 45), (32, 52), (34, 45)]), r[5])
    return c.done()


def surge_bot():
    c = C()
    m = rp("#8e98ad", dark=0.55)
    am = rp("#f2a42a", dark=0.5)
    c.shadow(32, 59, 20, 3.4)
    for sx in (-1, 1):                                                         # arms with plug prongs
        c.vol(c.limb((32 + sx * 16, 38), (32 + sx * 23, 46), 3, 2.6), m, 0, 4)
        c.flat(c.R(32 + sx * 23 - 3, 46, 32 + sx * 23 + 3, 50), m[2]); c.flat(c.R(32 + sx * 23 - 2, 50, 32 + sx * 23 - 1, 55), (255, 220, 120)); c.flat(c.R(32 + sx * 23 + 1, 50, 32 + sx * 23 + 2, 55), (255, 220, 120))
    ball = c.E(32, 40, 19, 19)
    c.vol(ball, m, 0, 5, dome=1.2)
    for yb in (30, 50):                                                        # panel seams + amber bands
        c.flat(c.R(13, yb, 51, yb + 1.6) & ball, m[1]); c.flat(c.R(13, yb + 1.6, 51, yb + 2.6) & ball, m[4])
    c.flat(c.R(13, 38, 51, 44) & ball, am[3]); c.flat(c.R(13, 38, 51, 39.4) & ball, am[5]); c.flat(c.R(13, 43, 51, 44) & ball, am[1])
    c.flat(c.Ln([(32, 21), (32, 38)], 1) & ball, m[1])
    lens = c.E(32, 34, 8, 7)
    c.flat(c.E(32, 34, 9, 8), INK); c.vol(lens, am, 0, 5, dome=1.0); c.glow(32, 34, 12, (255, 200, 80), 50, 2)
    c.flat(c.E(32, 34, 3, 3), INK); c.flat(c.E(29.4, 31.6, 1.4, 1.2), (255, 255, 255))
    c.flat(c.Ln([(32, 21), (32, 11)], 2), m[2]); c.flat(c.E(32, 9, 2.6, 2.6), am[4])
    for ax, ay in ((25, 6), (39, 5), (28, 3), (37, 12)):
        c.flat(c.Ln([(32, 9), (ax, ay)], 1), (255, 240, 150))
    for x in (17, 47):
        c.flat(c.E(x, 24, 1, 1), m[5]); c.flat(c.E(x, 52, 1, 1), m[1])
    return c.done()


def hiss_serpent():
    c = C()
    sc = rp("#9aa83a", dark=0.58)
    am = rp("#e0a63a", dark=0.5)
    c.shadow(32, 58, 22, 4)
    for (cy, rx, ry) in ((52, 19, 6), (45, 16, 5.6), (38.5, 13, 5)):             # coils
        m = c.E(32, cy, rx, ry)
        c.vol(m, sc, 0, 5, dome=1.0)
        c.flat(m & (((c.xx // 4 + c.yy // 3) % 2) == 0) & (c.yy > cy - ry * 0.4), am[3])
    c.flat(c.Ln([(46, 50), (54, 52), (56, 58)], 2), sc[2])                         # tail tip
    neck = c.chain([(32, 36), (35, 28), (33, 20), (34, 14)], 6.4, 5.2)
    c.vol(neck, sc, 0, 5)
    for k, y in enumerate(range(18, 36, 4)):
        c.flat(neck & (c.yy >= y) & (c.yy < y + 1.5) & (c.xx > 26), sc[1])
    c.flat(neck & (c.xx < 34) & (c.yy > 16), sc[4]) if False else None
    hood = c.Pg([(34, 26), (19, 16), (21, 7), (34, 10), (47, 7), (49, 16)])
    c.vol(hood, sc, 0, 5, dome=0.7)
    c.flat(c.Pg([(34, 24), (26, 16), (28, 10), (34, 12), (40, 10), (42, 16)]), am[3])
    c.flat(c.Ln([(26, 16), (28, 10)], 1), am[5]); c.flat(c.Ln([(42, 16), (40, 10)], 1), am[1])
    head = c.E(34, 15, 9.5, 7.6)
    c.vol(head, sc, 0, 5)
    c.flat(c.E(34, 19, 6.5, 3.2), sc[5])
    for sx in (-1, 1):
        c.slit_eye(34 + sx * 4.6, 12.6, 2.6, 1.6, (255, 224, 60), tilt=-sx * 0.6)
    c.flat(c.Ln([(29, 18.4), (39, 18.4)], 1), INK)
    c.flat(c.Pg([(30.4, 18.6), (31.8, 18.6), (31.1, 21)]), (250, 250, 240)); c.flat(c.Pg([(36.2, 18.6), (37.6, 18.6), (36.9, 21)]), (250, 250, 240))
    c.flat(c.Ln([(34, 19), (34, 24), (31, 27)], 1), (230, 60, 70)); c.flat(c.Ln([(34, 24), (37, 27)], 1), (230, 60, 70))
    return c.done()


A = {
    "murk_blob": murk_blob, "mire_jelly": mire_jelly, "scrap_crab": scrap_crab, "rust_gremlin": rust_gremlin,
    "shard_hopper": shard_hopper, "echo_bat": echo_bat, "facet_beetle": facet_beetle,
    "static_wisp": static_wisp, "surge_bot": surge_bot, "hiss_serpent": hiss_serpent,
}
