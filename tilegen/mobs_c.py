"""Mobs, batch C: Undercity, Sanctum."""
from __future__ import annotations

import numpy as np

from .mobkit import C, INK, rp


def mirror_glass(c, mask, seed, a=(90, 220, 255), b=(176, 130, 255), n=14):
    """Faceted mirror glass: Voronoi shards, each a tone on a cyan->violet gradient, light edges, a few streak highlights."""
    rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(mask)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    pts = np.stack([rng.uniform(x0, x1, n), rng.uniform(y0, y1, n)], 1)
    d = (c.xx[..., None] - pts[:, 0]) ** 2 + (c.yy[..., None] - pts[:, 1]) ** 2
    cell = np.argmin(d, axis=2)
    t = ((c.xx - x0) / max(1, x1 - x0) * 0.55 + (c.yy - y0) / max(1, y1 - y0) * 0.45)
    tone = rng.uniform(-0.18, 0.18, n)[cell]
    f = np.clip(t + tone, 0, 1)
    col = (np.array(a)[None, None, :] * (1 - f[..., None]) + np.array(b)[None, None, :] * f[..., None])
    shade = (0.78 + 0.34 * rng.random(n))[cell][..., None]
    col = np.clip(col * shade, 0, 255).astype(np.uint8)
    edge = np.zeros_like(mask)
    for dx, dy in ((1, 0), (0, 1)):
        edge |= mask & (cell != np.roll(np.roll(cell, -dy, 0), -dx, 1))
    c.sp.a[mask, :3] = col[mask]
    c.sp.a[mask, 3] = 255
    c.sp.a[edge & mask, :3] = np.clip(col[edge & mask] * 0.55 + 120, 0, 255).astype(np.uint8)
    for k in range(1):                                                         # glare streak
        sx = int(rng.uniform(x0, x1))
        c.flat(c.Ln([(sx, y0 + 1), (sx - 6, y1 - 1)], 1) & mask, (250, 252, 255))


# ----------------------------------------------------------------------------- UNDERCITY
def gloom_moth():
    c = C()
    wg = rp("#9b8ac4", dark=0.55)
    fu = rp("#6c6890", dark=0.55)
    c.shadow(32, 60, 10, 2, 40)
    c.glow(32, 32, 28, (255, 190, 90), 24, 3)
    for sx in (-1, 1):
        up = c.Pg([(32 + sx * 4, 28), (32 + sx * 27, 6), (32 + sx * 30, 26), (32 + sx * 22, 36), (32 + sx * 6, 36)])
        lo = c.Pg([(32 + sx * 4, 34), (32 + sx * 22, 38), (32 + sx * 25, 56), (32 + sx * 12, 54), (32 + sx * 5, 44)])
        c.vol(up, wg, 0, 5, dome=0.5); c.vol(lo, wg, 0, 4, dome=0.5)
        for (ex, ey, rr) in ((21, 20, 5.2), (17, 45, 3.8)):
            c.flat(c.E(32 + sx * ex, ey, rr, rr), (60, 40, 90)); c.flat(c.E(32 + sx * ex, ey, rr - 1.4, rr - 1.4), (255, 190, 70)); c.flat(c.E(32 + sx * ex, ey, rr - 3, rr - 3), INK)
            c.flat(c.E(32 + sx * ex - 1, ey - 1, 0.9, 0.9), (255, 255, 255))
        for k in range(5):
            c.flat(c.Ln([(32 + sx * 6, 32), (32 + sx * (14 + k * 3.4), 10 + k * 6)], 1), wg[1])
    c.vol(c.E(32, 36, 5.4, 13), fu, 0, 5)
    c.vol(c.E(32, 22, 7, 6.4), fu, 0, 5)
    for k in range(5):
        c.flat(c.E(32, 29 + k * 4, 5, 1), fu[1])
    for sx in (-1, 1):
        c.flat(c.Ln([(32 + sx * 3, 17), (32 + sx * 8, 7), (32 + sx * 12, 5)], 1), fu[3])
        c.flat(c.Pg([(32 + sx * 8, 8), (32 + sx * 15, 4), (32 + sx * 11, 11)]), fu[4])
        c.eye(32 + sx * 3.4, 22, 2.6, iris=(255, 190, 60), look=(0, 0.4))
    for (x, y) in ((10, 44), (52, 40), (6, 26), (56, 18), (46, 56)):
        c.flat(c.E(x, y, 1.1, 1.1), (255, 220, 130))
    return c.done()


def dock_raccoon():
    c = C()
    gr = rp("#8a8a96", dark=0.58)
    wd = rp("#a8723c", dark=0.55)
    c.shadow(32, 60, 17, 3)
    tail = c.chain([(40, 50), (50, 52), (54, 42), (50, 30)], 6, 4)
    c.vol(tail, gr, 0, 5)
    for k, (cx, cy) in enumerate(((50, 50), (53, 44), (52, 38), (50, 32))):
        c.flat(c.E(cx, cy, 4.6, 1.6) & tail, INK)
    for sx in (-1, 1):
        c.vol(c.E(32 + sx * 7, 57, 5, 3), gr, 0, 4)
    c.vol(c.E(32, 43, 12, 14), gr, 0, 5)
    c.flat(c.E(32, 47, 7, 9), gr[5])
    crate = c.R(20, 38, 44, 54)
    c.band(crate, wd, 3, 4, 2, 5, 1)
    for x in (24, 32, 40):
        c.flat(c.R(x, 38, x + 0.8, 54), wd[1])
    c.flat(c.R(20, 38, 44, 40), wd[5]); c.flat(c.R(20, 44, 44, 46), rp("#8b94a6")[3]); c.flat(c.R(20, 44, 44, 45), rp("#8b94a6")[5])
    for sx in (-1, 1):                                                         # hugging arms
        c.vol(c.limb((32 + sx * 11, 36), (32 + sx * 12, 44), 3.2, 2.8), gr, 0, 4)
        c.vol(c.E(32 + sx * 11, 45, 3.4, 3), INK and rp("#4a4a56"), 0, 4)
    c.vol(c.E(32, 25, 12, 10), gr, 0, 5)
    for sx in (-1, 1):
        c.vol(c.E(32 + sx * 9, 17, 4.6, 4.6), gr, 0, 4); c.flat(c.E(32 + sx * 9, 17.5, 2.4, 2.4), INK)
    c.flat(c.Pg([(21, 22), (43, 22), (42, 29), (36, 27), (32, 29), (28, 27), (22, 29)]), INK)            # bandit mask
    for sx in (-1, 1):
        c.flat(c.Pg([(32 + sx * 3, 25), (32 + sx * 7.4, 24), (32 + sx * 7.4, 27.4), (32 + sx * 3.4, 27.6)]), (255, 250, 230)); c.flat(c.E(32 + sx * 5.4, 26, 1.3, 1.3), INK)
    c.flat(c.E(32, 31, 4.6, 3.6), gr[5]); c.flat(c.E(32, 29.6, 1.8, 1.2), INK)
    c.flat(c.Ln([(29, 33), (32, 34.6), (35, 33)], 1), INK)
    return c.done()


def coolant_axolotl():
    c = C()
    sk = rp("#e8a0b8", dark=0.5)
    fr = rp("#ff7a9e", dark=0.5)
    c.shadow(32, 59, 24, 3.6, 50)
    c.glow(32, 58, 26, (90, 210, 255), 36, 3)
    c.flat(c.E(32, 58, 22, 4), (60, 160, 220)); c.flat(c.E(30, 57.4, 16, 2.4), (130, 220, 255))
    c.flat(c.chain([(42, 52), (54, 54), (59, 48)], 4, 2) & c.R(0, 0, 64, 60), sk[2])
    c.vol(c.E(32, 50, 17, 10), sk, 0, 5)
    for sx in (-1, 1):
        c.vol(c.E(32 + sx * 15, 55, 5, 3) | c.limb((32 + sx * 12, 47), (32 + sx * 16, 54), 3.2, 2.6), sk, 0, 4)
    c.vol(c.E(32, 34, 17, 12), sk, 0, 5, dome=1.1)
    for sx in (-1, 1):                                                         # feathery gills
        for k, (ex, ey) in enumerate(((27, 16), (30, 26), (27, 36))):
            base = (32 + sx * 14, 30 + (k - 1) * 3)
            tip = (32 + sx * ex, ey)
            c.vol(c.limb(base, tip, 2.4, 1.4), fr, 0, 5, dome=0.6)
            c.flat(c.E(tip[0], tip[1], 2.2, 2.2), fr[5])
    for sx in (-1, 1):
        c.flat(c.E(32 + sx * 8, 32, 3.2, 3.2), INK); c.flat(c.E(32 + sx * 8 - 0.9, 31, 1.1, 1.1), (255, 255, 255))
        c.flat(c.E(32 + sx * 12, 38, 2.2, 1.4), (255, 110, 140))
    c.flat(c.Ln([(21, 38), (26, 42), (38, 42), (43, 38)], 1), INK); c.flat(c.E(32, 41, 3, 1.4), (255, 120, 140))
    for (x, y) in ((16, 44), (47, 40), (24, 28)):                              # coolant drips
        c.flat(c.Pg([(x - 1.4, y), (x + 1.4, y), (x, y + 4)]), (100, 220, 255)); c.flat(c.E(x, y, 1.4, 1.4), (100, 220, 255))
    return c.done()


def crate_mimic():
    c = C()
    wd = rp("#a8723c", dark=0.58)
    mt = rp("#8b94a6", dark=0.55)
    c.shadow(32, 59, 21, 3.2)
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 12, 52), (32 + sx * 15, 58), 3.4, 2.6) | c.E(32 + sx * 16, 59, 4.4, 2), wd, 0, 4)
    lid = c.Pg([(15, 28), (49, 28), (54, 8), (10, 8)])
    c.band(lid, wd, 3, 4, 2, 5, 1, lx=0.2, dx=0.8)
    for x in (22, 32, 42):
        c.flat(c.Ln([(x, 28), (x + (x - 32) * 0.2, 8)], 1), wd[1])
    c.flat(c.Pg([(10, 8), (54, 8), (53, 11), (11, 11)]), mt[3]); c.flat(c.Pg([(15, 28), (49, 28), (49.6, 26), (14.4, 26)]), mt[2])
    box = c.R(14, 28, 50, 56)
    c.band(box, wd, 3, 4, 2, 5, 1)
    mouth = c.R(17, 28, 47, 42)
    c.flat(mouth, (30, 10, 24))
    c.flat(c.E(32, 40, 11, 4), (210, 60, 90)); c.flat(c.E(32, 39, 7, 2), (240, 120, 140))                    # tongue
    for k in range(6):
        x = 19 + k * 5.2
        c.flat(c.Pg([(x - 1.8, 28), (x + 1.8, 28), (x, 34)]), (250, 244, 225))
        c.flat(c.Pg([(x - 1.8, 42), (x + 1.8, 42), (x, 36.4)]), (250, 244, 225))
    for sx in (-1, 1):
        c.flat(c.E(32 + sx * 8, 32, 2.4, 2.4), (255, 224, 70)); c.flat(c.R(32 + sx * 8 - 0.5, 30.6, 32 + sx * 8 + 0.5, 33.4), INK)
    for (x, y) in ((16, 44), (48, 44), (16, 54), (48, 54)):
        c.flat(c.Pg([(x - 3, y - 3), (x + 3, y - 3), (x + 3, y + 3), (x - 3, y + 3)]) & box, mt[3]); c.flat(c.E(x, y, 0.8, 0.8), mt[5])
    c.flat(c.Ln([(22, 49), (42, 49)], 1), wd[1])
    return c.done()


# ----------------------------------------------------------------------------- SANCTUM
def veil_pangolin():
    c = C()
    pl = rp("#b4a6c8", dark=0.52)
    sk = rp("#8a7ea0", dark=0.55)
    gold = (232, 200, 120)
    c.shadow(30, 59, 25, 3.4)
    c.vol(c.chain([(12, 46), (5, 50), (3, 58)], 5, 2), pl, 0, 4)                       # tail
    for (x0, x1, t) in ((36, 36, sk), (22, 22, sk)):
        c.vol(c.limb((x0, 44), (x1, 56), 3.4, 2.6) | c.E(x1 + 1, 57, 4, 2), t, 0, 4)
        for k in (-1, 1):
            c.flat(c.Ln([(x1 + 1 + k, 58), (x1 + 2 + k * 2, 60)], 1), (240, 236, 220))
    body = c.E(28, 38, 19, 14)
    c.vol(body, pl, 0, 5, dome=1.1)
    for row, y in enumerate(range(24, 52, 4)):                                       # overlapping scales, top row first
        for x in range(8 + (row % 2) * 3, 48, 6):
            m = c.E(x, y + 2.4, 4.4, 3.8) & body
            c.flat(m, pl[1])
            c.flat(c.E(x, y + 2.0, 3.6, 3.0) & body, pl[4 if (x // 6 + row) % 2 else 3])
            c.flat(c.E(x - 1, y + 0.8, 1.8, 1.0) & body, pl[5])
            c.flat(c.Ln([(x - 3, y + 4.6), (x, y + 5.6), (x + 3, y + 4.6)], 1) & body, gold)
    for (x0, x1) in ((40, 42), (24, 22)):
        c.vol(c.limb((x0, 46), (x1, 57), 3.8, 2.8) | c.E(x1 + 1.5, 58, 4.2, 2.2), pl, 0, 5)
        for k in (-1.4, 0, 1.4):
            c.flat(c.Ln([(x1 + 1 + k, 59), (x1 + 3 + k * 2, 61)], 1), (240, 236, 220))
    c.vol(c.limb((42, 34), (52, 38), 7, 5), sk, 0, 4)
    c.vol(c.Pg([(48, 34), (63, 44), (60, 48), (48, 46)]), sk, 0, 5, dome=0.7)
    c.eye(52, 36, 2.6, iris=(120, 90, 180), look=(0.6, 0.4))
    c.flat(c.E(62, 44, 1.2, 1.2), INK)
    c.flat(c.Ln([(50, 45), (58, 47)], 1), INK)
    for (x, y) in ((8, 20), (14, 14), (50, 20)):                                       # drifting veil motes
        c.flat(c.E(x, y, 1.2, 1.2), (230, 220, 250))
    return c.done()


def mossbound_sloth():
    c = C()
    st = rp("#8f948c", dark=0.55)
    ms = rp("#5fa05a", dark=0.55)
    c.shadow(32, 60, 17, 3)
    for sx in (-1, 1):
        c.vol(c.limb((32 + sx * 6, 50), (32 + sx * 8, 58), 4, 3.4) | c.E(32 + sx * 9, 59, 5, 2.4), st, 0, 4)
    c.vol(c.E(32, 41, 14, 15), st, 0, 5, dome=1.1)
    for sx in (-1, 1):                                                         # long hanging arms and claws
        arm = c.chain([(32 + sx * 11, 32), (32 + sx * 17, 42), (32 + sx * 18, 54)], 4.2, 3)
        c.vol(arm, st, 0, 5)
        for k in (-1.6, 0, 1.6):
            c.flat(c.Pg([(32 + sx * 18 + k - 0.9, 54), (32 + sx * 18 + k + 0.9, 54), (32 + sx * 18 + k * 1.4, 60)]), (240, 236, 220))
    for (x, y, rr) in ((22, 32, 7), (40, 31, 6), (30, 46, 5), (38, 50, 4)):         # moss patches
        m = c.E(x, y, rr, rr * 0.7) & c.E(32, 41, 15, 16)
        c.vol(m, ms, 0, 5, dome=0.8)
    for x in (20, 26, 38, 44):
        c.flat(c.Ln([(x, 36), (x + (1 if x < 32 else -1), 46)], 1), ms[3])
    c.vol(c.E(32, 23, 11, 9.4), st, 0, 5)
    c.vol(c.E(32, 15, 11, 5) & ~c.E(32, 22, 9, 6), ms, 0, 5)
    for sx in (-1, 1):
        c.flat(c.Pg([(32 + sx * 2, 21), (32 + sx * 9, 19), (32 + sx * 10, 26), (32 + sx * 4, 28)]), (50, 50, 60))      # sleepy eye patches
        c.flat(c.Ln([(32 + sx * 4, 24), (32 + sx * 8, 23)], 1), (240, 236, 230)); c.flat(c.E(32 + sx * 6, 24.4, 1.1, 1.1), (255, 220, 120))
    c.flat(c.E(32, 28, 2.6, 1.8), INK)
    c.flat(c.Ln([(29, 31), (32, 32.4), (35, 31)], 1), INK)
    return c.done()


def mirror_shade():
    c = C()
    c.shadow(32, 60, 12, 2, 36)
    c.glow(32, 32, 28, (160, 150, 255), 28, 3)
    body = (c.E(32, 14, 7.4, 8.6) | c.Pg([(22, 22), (42, 22), (47, 30), (44, 46), (38, 62), (32, 56), (26, 62), (20, 46), (17, 30)])
            | c.limb((20, 26), (12, 40), 3, 2) | c.limb((44, 26), (52, 40), 3, 2))
    mirror_glass(c, body, 11)
    for sx in (-1, 1):
        for k in (-1.2, 0, 1.2):
            c.flat(c.Ln([(32 + sx * 20 + (0 if sx < 0 else 0), 40), (32 + sx * 20 + k * 1.4, 47)], 1), (230, 240, 255))
    mask = c.E(32, 14, 6.4, 7.6)
    c.flat(mask, (30, 24, 70)); c.flat(mask & (c.xx < 29), (44, 36, 96))
    for sx in (-1, 1):
        c.flat(c.Pg([(32 + sx * 1.6, 13), (32 + sx * 5, 11.6), (32 + sx * 5, 13.6), (32 + sx * 2, 14.6)]), (255, 255, 255))
        c.glow(32 + sx * 3.4, 13, 4, (200, 240, 255), 70, 2)
    for (x, y, s) in ((8, 20, 3), (56, 28, 3.6), (10, 50, 2.6), (54, 52, 3), (46, 8, 2.4)):
        c.flat(c.Pg([(x, y - s * 1.6), (x + s, y), (x, y + s * 1.6), (x - s, y)]), (200, 230, 255)); c.flat(c.Pg([(x, y - s * 1.6), (x - s, y), (x, y)]), (255, 255, 255))
    return c.done()


def pillar_sentinel():
    c = C()
    st = rp("#b4a6c8", dark=0.52)
    dk = rp("#8a7ea0", dark=0.55)
    gold = (232, 200, 120)
    c.shadow(32, 60, 20, 3.2)
    c.band(c.R(14, 52, 50, 59), dk, 3, 4, 2, 5, 1); c.flat(c.R(14, 52, 50, 53.4), st[5])
    for sx in (-1, 1):
        arm = c.R(32 + sx * 22 - 5, 28, 32 + sx * 22 + 5, 52)
        c.band(arm, st, 3, 4, 2, 5, 1)
        c.band(c.R(32 + sx * 22 - 6, 48, 32 + sx * 22 + 6, 57), dk, 3, 4, 2, 5, 1)
        for y in (34, 42):
            c.flat(c.R(32 + sx * 22 - 5, y, 32 + sx * 22 + 5, y + 1), st[1])
    legs = c.R(22, 40, 42, 52)
    c.band(legs, dk, 3, 4, 2, 5, 1)
    torso = c.R(17, 22, 47, 42)
    c.band(torso, st, 3, 4, 2, 5, 1, lx=0.25, dx=0.75)
    for y in (26, 38):
        c.flat(c.R(17, y, 47, y + 1.4), gold); c.flat(c.R(17, y + 1.4, 47, y + 2.2), st[1])
    c.flat(c.Pg([(32, 28), (37, 32), (32, 36), (27, 32)]), (60, 40, 90)); c.glow(32, 32, 8, (120, 230, 255), 60, 2)
    c.flat(c.Pg([(32, 29.6), (35.4, 32), (32, 34.4), (28.6, 32)]), (140, 240, 255))
    sh = c.Pg([(12, 22), (52, 22), (50, 28), (14, 28)])
    c.band(sh, st, 3, 4, 2, 5, 1); c.flat(c.R(12, 22, 52, 23.4), st[5])
    head = c.R(23, 6, 41, 22)
    c.band(head, st, 3, 4, 2, 5, 1)
    c.flat(c.R(23, 6, 41, 8), gold)
    for sx in (-1, 1):
        c.flat(c.Pg([(32 + sx * 2, 14), (32 + sx * 8, 12), (32 + sx * 8, 14.6), (32 + sx * 3, 16)]), (60, 40, 90))
        c.flat(c.Pg([(32 + sx * 2.6, 14.4), (32 + sx * 7, 13), (32 + sx * 7, 14.2), (32 + sx * 3, 15.2)]), (255, 224, 120))
        c.glow(32 + sx * 5, 14, 4, (255, 220, 120), 60, 2)
    c.flat(c.R(31, 15, 33, 19), dk[1]); c.flat(c.R(27, 19, 37, 20), dk[1])
    for (x, y) in ((20, 30), (44, 36), (26, 46), (36, 8)):
        c.flat(c.Ln([(x, y), (x + 2, y + 4), (x + 1, y + 8)], 1), dk[1])
    return c.done()


C_TABLE = {
    "gloom_moth": gloom_moth, "dock_raccoon": dock_raccoon, "coolant_axolotl": coolant_axolotl, "crate_mimic": crate_mimic,
    "veil_pangolin": veil_pangolin, "mossbound_sloth": mossbound_sloth, "mirror_shade": mirror_shade, "pillar_sentinel": pillar_sentinel,
}
