"""Heroes 2-5 (see hero_designs.py for Kael). Each has its own skull/jaw outline, ears, brows, eyes, nose,
mouth, hair cut and outfit."""
from __future__ import annotations

import numpy as np

from .hero_designs import finish
from .heroes import (CHIN, CX, E, FEET, H, INK, Ln, Pg, R, SH, WAIST, W, XX, YY, arms, band, brow, eye, limb, mouth, nose, rp, torso)


def profile(hh=24, nose_out=1.0, chin=0.0, brow_out=0.0, lip=0.0, back=0.0, eye_c="I"):
    """Side-view skull edges + features, scaled from one base profile: nose_out/chin/brow_out/lip push the front edge out."""
    k = hh / 24.0
    r = lambda v: v * k
    fr = [(0, 0), (r(1), 12), (r(3), 18), (r(5), 19.5 + brow_out * 0.5), (r(8), 20 + brow_out), (r(10), 21 + brow_out), (r(11), 20.5), (r(13), 21),
          (r(15), 22.6 + nose_out), (r(17), 23.6 + nose_out * 1.4), (r(18), 22), (r(19), 21.6 + lip), (r(20), 22 + lip), (r(21), 21 + chin), (r(22), 21 + chin), (hh - 1, 19 + chin)]
    bk = [(0, 0), (r(1), 6), (r(3), 2), (r(6), 0), (r(14), 0), (r(17), 3), (r(19), 6 + back), (r(22), 10), (hh - 1, 13)]
    n = int(round(nose_out * 1.4))
    nx = int(round(22.6 + nose_out))
    feat = dict(
        brow=[(17, int(r(8)), "B"), (18, int(r(8)), "B"), (19, int(r(8)), "B"), (20, int(r(8)), "B"), (21 + int(brow_out), int(r(9)), "B"), (18, int(r(9)), "B"), (19, int(r(9)), "B"), (20, int(r(9)), "B")],
        eye=[(17, int(r(11)), "E"), (18, int(r(11)), "E"), (19, int(r(11)), "E"), (20, int(r(11)), "E"), (17, int(r(11)) + 1, "W"), (18, int(r(11)) + 1, "J"),
             (19, int(r(11)) + 1, "I"), (20, int(r(11)) + 1, "I"), (18, int(r(11)) + 2, "I"), (19, int(r(11)) + 2, "E"), (20, int(r(11)) + 2, "E"),
             (18, int(r(11)) + 3, "I"), (19, int(r(11)) + 3, "I"), (20, int(r(11)) + 3, "I"), (18, int(r(11)) + 4, "N"), (19, int(r(11)) + 4, "N")],
        nose=[(21, int(r(13)), "n"), (22, int(r(14)), "n"), (nx - 1, int(r(15)), "N"), (nx, int(r(16)), "N"), (nx, int(r(17)), "X"), (nx - 1, int(r(17)), "X")],
        mouth=[(19, int(r(19)), "M"), (20, int(r(19)), "M"), (21 + int(lip), int(r(19)), "M"), (20, int(r(20)), "R"), (21, int(r(20)), "R"), (20, int(r(21)), "N")],
        cheek=[(14, int(r(15)), "k"), (15, int(r(15)), "k")])
    return dict(bk_pts=bk, fr_pts=fr, feat_s=feat)


# =============================================================================================== ROOK (mechanic)
def rook_back(sp, D, view):
    X = D["X"]
    if view == "s":
        pk = Pg([(CX - 15, SH + 1), (CX - 6, SH + 1), (CX - 6, WAIST - 2), (CX - 15, WAIST - 2)])
        band(sp, pk, X["pack"], 3, 4, 2, 5, 1)
        sp.fill(R(CX - 15, SH + 7, CX - 6, SH + 9), X["pack"][1])
        sp.fill(R(CX - 17, SH + 4, CX - 15, WAIST - 4), X["metal"][3]); sp.fill(R(CX - 17, SH + 4, CX - 16, WAIST - 4), D["glow_r"][4])


def rook_body(sp, D, view):
    T, G, X = D["top_r"], D["glow_r"], D["X"]
    sw = 13.4
    m = torso(sp, D, view, sw=sw, ww=10.2, drop=2)
    if view == "f":
        # grey long-sleeve under an orange vest, vest straps + chest pocket + belt of tools
        sp.fill(Pg([(CX - 5.6, SH - 1), (CX + 5.6, SH - 1), (CX + 3, SH + 8), (CX - 3, SH + 8)]), X["under"][3])
        sp.fill(R(CX - 0.7, SH + 8, CX + 0.7, WAIST), T[1])
        sp.fill(R(CX - 8.4, SH + 11, CX - 3, SH + 18), T[2]); sp.fill(R(CX - 8.4, SH + 11, CX - 3, SH + 12.4), T[5])     # pocket
        sp.fill(R(CX + 3, SH + 11, CX + 8.4, SH + 18), T[2]); sp.fill(R(CX + 3, SH + 11, CX + 8.4, SH + 12.4), T[4])
        sp.fill(R(CX - 10.4, WAIST - 6, CX + 10.4, WAIST - 2.4), X["belt"][2]); sp.fill(R(CX - 2.4, WAIST - 6.4, CX + 2.4, WAIST - 2), X["metal"][4])
        for x in (CX - 9, CX + 5.4):
            sp.fill(R(x, WAIST - 3, x + 4.4, WAIST + 4), X["belt"][3]); sp.fill(R(x, WAIST - 3, x + 4.4, WAIST - 1.6), X["belt"][5])
        sp.fill(R(CX + 1, WAIST - 2, CX + 3.4, WAIST + 8), X["metal"][3])                                              # hanging tool
    elif view == "b":
        pk = Pg([(CX - 9.4, SH + 2), (CX + 9.4, SH + 2), (CX + 9.4, WAIST - 1), (CX - 9.4, WAIST - 1)])
        band(sp, pk, X["pack"], 3, 4, 2, 5, 1)
        sp.fill(R(CX - 9.4, SH + 9, CX + 9.4, SH + 11), X["pack"][1]); sp.fill(R(CX - 7, SH + 14, CX + 7, SH + 21), X["pack"][2]); sp.fill(R(CX - 7, SH + 14, CX + 7, SH + 15.4), X["pack"][4])
        for x in (CX - 11.4, CX + 9.6):
            sp.fill(R(x, SH + 4, x + 2, WAIST - 3), X["metal"][3]); sp.fill(R(x, SH + 4, x + 0.9, WAIST - 3), G[4])
        sp.fill(R(CX - 10.4, WAIST - 6, CX + 10.4, WAIST - 2.4), X["belt"][2])
    else:
        sp.fill(R(CX - 5.6, WAIST - 6, CX + 5.8, WAIST - 2.4), X["belt"][2])
        sp.fill(R(CX - 1, WAIST - 2, CX + 4, WAIST + 6), X["belt"][3])
    arms(sp, D, view, sw=sw)
    if view != "s":                                                       # rolled cuffs at the elbow
        for sx in (-1, 1):
            sp.fill(R(CX + sx * (sw + 0.9) - 4.4, 56, CX + sx * (sw + 0.9) + 4.4, 58.6), D["cuff_r"][3] if False else T[3])
    # steel gauntlet on his left (viewer's right) forearm
    gx = CX + 14.4 if view == "f" else (CX + 14.4 if view == "b" else CX + 1.4)
    if view != "s":
        sp.fill(R(gx - 4.4, 58, gx + 4.4, 67), X["metal"][3]); sp.fill(R(gx - 4.4, 58, gx - 2.4, 67), X["metal"][5]); sp.fill(R(gx + 2.4, 58, gx + 4.4, 67), X["metal"][1])
        sp.fill(R(gx - 2.4, 60, gx + 2.4, 61.6), G[4]); sp.fill(R(gx - 2.4, 63.6, gx + 2.4, 65), G[3])
        sp.fill(E(gx, 70, 4.2, 4.0), X["metal"][3]); sp.fill(E(gx - 1, 69, 2.4, 2.0), X["metal"][5])
    else:
        sp.fill(R(gx - 3.4, 58, gx + 4.4, 66), X["metal"][3]); sp.fill(R(gx - 1.4, 60, gx + 2.4, 61.6), G[4])


def rook_gear(sp, D, view):
    X, G = D["X"], D["glow_r"]
    ox = CX - 11
    oy = CHIN - D["hh"]
    gb = X["strap"]
    # welding goggles resting on the forehead
    if view == "f":
        sp.fill(R(ox + 1, oy + 5, ox + 21, oy + 8), gb[2]); sp.fill(R(ox + 1, oy + 5, ox + 21, oy + 6), gb[4])
        for cx in (ox + 6.4, ox + 15.6):
            sp.fill(E(cx, oy + 6.6, 4.6, 4.2), X["brass"][2]); sp.fill(E(cx, oy + 6.6, 3.6, 3.2), X["brass"][4]); sp.fill(E(cx, oy + 6.8, 2.6, 2.4), G[3]); sp.fill(E(cx - 1, oy + 5.8, 1.1, 0.9), (255, 255, 255))
        sp.fill(R(ox + 9.6, oy + 5.4, ox + 12.4, oy + 7.8), X["brass"][3])
    elif view == "s":
        ox = CX - 12
        sp.fill(R(ox + 2, oy + 5, ox + 21, oy + 8), gb[2]); sp.fill(E(ox + 17, oy + 6.6, 4.4, 4.0), X["brass"][3]); sp.fill(E(ox + 17.4, oy + 6.6, 3.0, 2.8), G[3])
    else:
        sp.fill(R(ox + 0, oy + 5, ox + 22, oy + 8), gb[2]); sp.fill(R(ox + 0, oy + 5, ox + 22, oy + 6), gb[4])


def rook_tool(sp, D, view):
    mt = D["X"]["metal"]
    hx = {"f": CX - 14.6, "s": CX + 8.6, "b": CX + 14.6}[view]
    sp.fill(Ln([(hx, 71), (hx + 0.6, 57)], 3), mt[3]); sp.fill(Ln([(hx - 0.6, 71), (hx, 57)], 1), mt[5])
    sp.fill(E(hx + 0.8, 54.6, 4.4, 4.4), mt[3]); sp.fill(E(hx + 0.2, 53.8, 2.6, 2.2), mt[5]); sp.fill(R(hx - 1.0, 49.4, hx + 2.6, 54.0), INK)


def _stubble(skull_rows, hh, c0=3, c1=18):
    return [(c, r, "T") for r in range(skull_rows, hh - 1) for c in range(c0, c1 + 1) if (c + r) % 2 == 0 and not (9 <= c <= 12 and 18 <= r <= 21)]


ROOK = finish(dict(
    name="Rook", tag="Broad and rugged: square jaw, heavy brow, stubble. The one you call when something's on fire.",
    skin="#c98d63", hair="#b58a3c", eyes="#5d7a3a", top="#f08a2a", trim="#8b94a6", glow="#6af0ff", pants="#5a4636", boots="#3d332f",
    sole="#c9c2b4", sleeve="#5d6578", cuff="#8b94a6", glove="#c98d63", legs="work", thigh=4.8, neck=4.2, armr=1.0,
    ramps=dict(under="#5d6578", belt="#3a3040", metal="#9aa4b8", pack="#6b7a96", strap="#3a3548", brass="#c88a3c"),
    hh=24, hw_pts=[(0, 0), (1, 3.8), (3, 7.6), (5, 9.8), (8, 10.4), (13, 10.4), (16, 10.2), (19, 9.6), (22, 8.4), (23, 6.4)],
    ear=[(-1, 12), (-1, 13), (-1, 14), (-1, 15), (-2, 13), (-2, 14)], ear_in=[(-1, 13), (-1, 14)],
    feat=dict(
        brows=brow(2, 8, 8, slant=1, thick=2) + brow(12, 8, 8, slant=1, thick=2, flip=True),
        eyes=eye(3, 11, 5, tilt=0, lash=False) + eye(14, 11, 5, tilt=0, lash=False, flip=True),
        nose=nose(10, 12, 5, 2),
        mouth=mouth(11, 19, 8, "flat", lip=False),
        marks=_stubble(15, 24) + [(10, 21, "N"), (11, 21, "N"), (5, 15, "D"), (16, 15, "D")]),
    hairp=dict(base=([(2, 10), (0, 6), (1, 2), (5, -1), (11, -2), (17, -1), (21, 2), (22, 6), (20, 10), (19, 6), (16, 4), (11, 3), (6, 4), (3, 6)], "band")),
    hair_lines=[([(4, 1), (9, -1)], 5), ([(12, -1), (18, 1)], 4)],
    back_cut=17, hairp_b=dict(base=([(0, 6), (1, 1), (6, -1), (11, -2), (16, -1), (21, 1), (22, 6), (21, 15), (17, 17), (11, 17), (5, 17), (1, 15)], "band")),
    **profile(24, nose_out=1.4, chin=1.0, brow_out=1.0, lip=0.0),
    ear_s=(9, 11), ear_shape=[(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (0, 2), (1, 2), (2, 2), (1, 3)],
    hairp_s=dict(base=([(5, 12), (2, 10), (1, 6), (1, 2), (4, 0), (9, -3), (15, -3), (20, -1), (23, 3), (22, 6), (19, 6), (15, 5), (11, 6), (9, 9)], "band")),
    hair_lines_s=[([(4, 3), (10, 0)], 5), ([(12, 0), (19, 3)], 4)],
    body=rook_body, gear=rook_gear, tool=rook_tool, back=rook_back,
))


# =============================================================================================== IVEN (wanderer)
def iven_back(sp, D, view):
    X = D["X"]
    cl = X["cloak"]
    if view == "f":
        pn = Pg([(CX - 14, SH), (CX + 14, SH), (CX + 17, 100), (CX - 17, 100)])
        band(sp, pn, cl, 2, 3, 1, 4, 0)
        for x in range(CX - 17, CX + 17, 5):
            sp.fill(Pg([(x, 98), (x + 5, 98), (x + 2.5, 102 + (x % 3))]), cl[2])
    elif view == "s":
        pn = Pg([(CX - 12, SH), (CX - 1, SH), (CX - 2, 100), (CX - 17, 100)])
        band(sp, pn, cl, 2, 3, 1, 4, 0)


def iven_body(sp, D, view):
    T, G, X = D["top_r"], D["glow_r"], D["X"]
    cl = X["cloak"]
    sw = 10.0
    m = torso(sp, D, view, sw=sw, ww=7.4, drop=8)
    if view == "f":
        sp.fill(Pg([(CX - 4.4, SH - 1), (CX + 4.4, SH - 1), (CX + 2, SH + 12), (CX - 2, SH + 12)]), X["under"][3])
        sp.fill(R(CX - 8.4, WAIST - 4, CX + 8.4, WAIST - 1.6), X["belt"][2]); sp.fill(E(CX, WAIST - 2.8, 2.4, 2.4), X["gem"][4])
        sp.fill(Pg([(CX - 7.4, WAIST - 2), (CX + 7.4, WAIST - 2), (CX + 9, WAIST + 10), (CX - 9, WAIST + 10)]), T[2])
        sp.fill(R(CX - 0.6, SH + 12, CX + 0.6, WAIST - 4), T[1])
        for k, x in enumerate((CX - 5, CX + 3)):
            sp.fill(R(x, SH + 14, x + 2, SH + 17), X["trim2"][3])
    elif view == "b":
        pn = Pg([(CX - 14, SH), (CX + 14, SH), (CX + 17, 100), (CX - 17, 100)])
        band(sp, pn, cl, 3, 4, 2, 5, 1)
        for x in range(CX - 17, CX + 17, 5):
            sp.fill(Pg([(x, 98), (x + 5, 98), (x + 2.5, 102 + (x % 3))]), cl[2])
        sp.fill(R(CX - 0.7, SH, CX + 0.7, 100), cl[1])
        for x in (CX - 9, CX - 3, CX + 5):
            sp.fill(R(x, 84, x + 1, 90), X["trim"][3]) if False else sp.fill(R(x, 84, x + 1.2, 90), X["trim2"][3])
    else:
        sp.fill(Pg([(CX - 6, WAIST - 2), (CX + 6, WAIST - 2), (CX + 7.4, WAIST + 10), (CX - 7.4, WAIST + 10)]), T[2])
        sp.fill(R(CX - 6, WAIST - 4, CX + 6, WAIST - 1.6), X["belt"][2])
    arms(sp, D, view, sw=sw)
    if view != "b":
        for sx in (-1, 1):                                                  # bracers
            if view == "s" and sx > 0:
                continue
            bx = CX + sx * (sw + 1.4) if view == "f" else CX + 1.4
            sp.fill(R(bx - 3.6, 60, bx + 3.6, 67), X["trim2"][3]); sp.fill(R(bx - 3.6, 60, bx - 1.6, 67), X["trim2"][5]); sp.fill(E(bx, 63.4, 1.2, 1.2), D["glow_r"][4])


def iven_gear(sp, D, view):
    X, G = D["X"], D["glow_r"]
    cl = X["cloak"]
    # hood bundle on the shoulders + crystal clasp
    if view == "f":
        sp.fill(E(CX, SH + 1.6, 12.4, 4.6), cl[3]); sp.fill(E(CX - 3, SH + 0.4, 8, 2.4), cl[4]); sp.fill(E(CX + 4, SH + 3.4, 8, 2.0), cl[2])
        sp.fill(Pg([(CX - 2.4, SH + 1), (CX + 2.4, SH + 1), (CX + 3.4, SH + 7), (CX, SH + 10), (CX - 3.4, SH + 7)]), X["gem"][3]); sp.fill(Pg([(CX - 2.4, SH + 1), (CX, SH + 1), (CX - 1, SH + 7)]), X["gem"][5])
    elif view == "b":
        sp.fill(E(CX, SH + 1.6, 12.8, 4.6), cl[4]); sp.fill(E(CX, SH + 3.4, 10, 3.0), cl[2])
    else:
        sp.fill(E(CX - 3, SH + 1.8, 9.4, 4.6), cl[3]); sp.fill(E(CX - 4.4, SH + 0.6, 6, 2.2), cl[4])
        sp.fill(Pg([(CX + 1, SH + 2), (CX + 5, SH + 2), (CX + 4, SH + 7), (CX + 2, SH + 9)]), X["gem"][3])
    # long hair falling in front of the shoulders
    hr = D["hair_r"]
    if view == "f":
        for sx in (-1, 1):
            lk = Pg([(CX + sx * 9.6, CHIN - 8), (CX + sx * 12.4, CHIN - 8), (CX + sx * 13.6, CHIN + 14), (CX + sx * 11.6, CHIN + 22), (CX + sx * 9.6, CHIN + 14)])
            band(sp, lk, hr, 3, 4 if sx < 0 else 3, 2, 5, 1)
            sp.fill(Ln([(CX + sx * 11.2, CHIN - 4), (CX + sx * 11.8, CHIN + 16)], 1), hr[4 if sx < 0 else 1])
    elif view == "b":
        lk = Pg([(CX - 10.4, CHIN - 6), (CX + 10.4, CHIN - 6), (CX + 11, CHIN + 14), (CX + 6, CHIN + 30), (CX + 1, CHIN + 24), (CX - 5, CHIN + 31), (CX - 11, CHIN + 14)])
        band(sp, lk, hr, 3, 4, 2, 5, 1)
        for x in (CX - 6, CX - 1, CX + 4):
            sp.fill(Ln([(x, CHIN), (x - 1, CHIN + 24)], 1), hr[2])
    else:
        lk = Pg([(CX - 12, CHIN - 8), (CX - 4, CHIN - 8), (CX - 5, CHIN + 12), (CX - 8, CHIN + 28), (CX - 13, CHIN + 18)])
        band(sp, lk, hr, 3, 4, 2, 5, 1)


def iven_tool(sp, D, view):
    X = D["X"]
    wd, cr = X["wood"], X["gem"]
    hx = {"f": CX + 14.8, "s": CX + 11.0, "b": CX - 14.8}[view]
    sp.fill(R(hx - 1, 18, hx + 1.2, 102), wd[3]); sp.fill(R(hx - 1, 18, hx - 0.1, 102), wd[5]); sp.fill(R(hx + 0.6, 18, hx + 1.2, 102), wd[1])
    sp.fill(Pg([(hx, 3), (hx + 4.6, 9), (hx, 20), (hx - 4.6, 9)]), cr[3]); sp.fill(Pg([(hx, 3), (hx - 4.6, 9), (hx, 20)]), cr[5]); sp.fill(Pg([(hx, 3), (hx + 4.6, 9), (hx + 1.6, 11)]), cr[1])
    sp.fill(Ln([(hx - 4, 21), (hx, 17), (hx + 4, 21)], 2), wd[2])
    halo = E(hx, 11, 10, 11) & (sp.a[..., 3] == 0) & ~E(hx, 11, 7, 8)
    sp.a[halo] = (*cr[4][:3], 54)


IVEN = finish(dict(
    name="Iven", tag="Long and fine-boned: narrow face, high cheeks, pointed ears. Calm, a little too knowing.",
    skin="#efd3bf", hair="#d9dde8", eyes="#9a62f0", top="#3a4b78", trim="#2fd0c0", glow="#b47ee6", pants="#2a2748", boots="#3a3050",
    sleeve="#3a4b78", cuff="#2fd0c0", glove="#efd3bf", legs="slim", thigh=3.9, neck=3.0,
    ramps=dict(cloak="#3b3a8c", under="#d9d2e8", belt="#2b2548", gem="#b47ee6", trim2="#2fd0c0", wood="#6a4a66"),
    hh=27, hw_pts=[(0, 0), (1, 2.6), (3, 6.0), (6, 8.0), (11, 8.6), (16, 8.2), (20, 6.9), (23, 5.0), (25, 3.0), (26, 1.2)],
    ear=[(-1, 12), (-1, 13), (-1, 14), (-2, 11), (-2, 12), (-2, 13), (-3, 10), (-3, 11), (-3, 12), (-4, 8), (-4, 9), (-4, 10), (-5, 8)],
    ear_in=[(-2, 12), (-3, 11)],
    feat=dict(
        brows=brow(3, 9, 6, slant=1, thick=1, arch=1) + brow(13, 9, 6, slant=1, thick=1, flip=True, arch=1),
        eyes=eye(3, 12, 6, tilt=2) + eye(13, 12, 6, tilt=2, flip=True),
        nose=nose(10, 13, 6, 1),
        mouth=mouth(11, 21, 4, "flat"),
        marks=[(2, 16, "c"), (3, 17, "c"), (18, 17, "c"), (19, 16, "c"), (10, 24, "N"), (11, 24, "N")]),
    hairp=dict(
        mass=([(1, 12), (0, 7), (1, 3), (4, 0), (8, -2), (11, -3), (14, -2), (18, 0), (21, 3), (22, 7), (21, 12), (20, 9), (17, 7), (14, 6), (11, 5), (8, 6), (5, 7), (3, 9), (2, 13)], "band"),
        part=([(10, -3), (12, -3), (12, 5), (10, 5)], 1),
        strandL=([(2, 7), (1, 14), (0, 20), (2, 22), (4, 14), (4, 8)], 3), strandR=([(19, 7), (20, 14), (21, 20), (19, 22), (18, 14), (17, 8)], 2)),
    hair_lines=[([(4, 1), (9, -1)], 5), ([(13, -1), (19, 2)], 4), ([(3, 9), (2, 19)], 4), ([(18, 9), (19, 19)], 1)],
    back_cut=22, hairp_b=dict(base=([(0, 6), (1, 1), (6, -2), (11, -3), (16, -2), (21, 1), (22, 6), (22, 20), (17, 24), (11, 22), (5, 24), (0, 20)], "band")),
    **profile(27, nose_out=0.6, chin=0.0, brow_out=0.0, lip=0.0),
    ear_s=(8, 11), ear_shape=[(0, 0), (1, 0), (-1, -1), (-2, -3), (-3, -5), (0, 1), (1, 1), (-1, 0), (-2, -2), (0, 2), (1, 2)],
    hairp_s=dict(base=([(8, 22), (4, 18), (1, 10), (1, 4), (4, 0), (9, -3), (15, -3), (20, -1), (23, 3), (23, 7), (21, 8), (18, 6), (15, 6), (12, 9), (10, 14), (9, 22)], "band"),
                 tail=([(3, 14), (1, 24), (3, 33), (7, 30), (9, 22), (8, 14)], 3)),
    hair_lines_s=[([(4, 3), (10, 0)], 5), ([(12, 0), (19, 3)], 4), ([(4, 12), (3, 28)], 4)],
    body=iven_body, gear=iven_gear, tool=iven_tool, back=iven_back,
))


# =============================================================================================== MAREK (drifter)
def marek_body(sp, D, view):
    T, G, X = D["top_r"], D["glow_r"], D["X"]
    sw = 12.2
    m = torso(sp, D, view, sw=sw, ww=9.4, drop=0)
    coat = Pg([(CX - 9.6, WAIST - 4), (CX + 9.6, WAIST - 4), (CX + 13.6, 96), (CX - 13.6, 96)])
    if view == "f":
        band(sp, coat, T, 3, 4, 2, 5, 1, lx=0.3, dx=0.72)
        sp.fill(R(CX - 0.8, SH + 4, CX + 0.8, 96), T[0])
        for y in (SH + 9, SH + 16, SH + 23, SH + 30):
            sp.fill(E(CX - 2.6, y, 1.3, 1.3), X["brass"][4]); sp.fill(E(CX + 2.6, y, 1.3, 1.3), X["brass"][3])
        sp.fill(Pg([(CX - 9.4, SH - 3), (CX - 1.8, SH - 3), (CX - 1.8, SH + 9), (CX - 8.4, SH + 3)]), T[5]); sp.fill(Pg([(CX + 9.4, SH - 3), (CX + 1.8, SH - 3), (CX + 1.8, SH + 9), (CX + 8.4, SH + 3)]), T[3])
        sp.fill(R(CX - 13.6, 93, CX + 13.6, 96), T[1]); sp.fill(R(CX - 13.6, 93, CX + 13.6, 94.4), X["brass"][2])
        sp.fill(Ln([(CX - 9, SH + 2), (CX + 9, WAIST + 2)], 3), X["leather"][3]); sp.fill(Ln([(CX - 9, SH + 2), (CX + 9, WAIST + 2)], 1), X["leather"][5])
        for k, (x, y) in enumerate(((CX - 6, SH + 6), (CX - 2, SH + 11), (CX + 2, SH + 16), (CX + 6, SH + 21))):
            sp.fill(R(x - 1.4, y - 1, x + 1.6, y + 4), (60, 70, 90)); sp.fill(R(x - 0.8, y, x + 1, y + 3), G[3 if k % 2 else 4])
    elif view == "b":
        band(sp, coat, T, 3, 4, 2, 5, 1)
        sp.fill(R(CX - 0.8, SH + 2, CX + 0.8, 96), T[1]); sp.fill(R(CX - 13.6, 93, CX + 13.6, 96), T[1])
        sp.fill(Pg([(CX - 5, SH + 6), (CX + 5, SH + 6), (CX + 6, SH + 20), (CX, SH + 24), (CX - 6, SH + 20)]), T[2]); sp.fill(E(CX, SH + 13, 2.6, 2.6), G[4])
    else:
        sp.fill(Pg([(CX - 8, WAIST - 4), (CX + 8, WAIST - 4), (CX + 11, 96), (CX - 11, 96)]), T[2])
        sp.fill(R(CX - 8, 93, CX + 11, 96), T[1])
    arms(sp, D, view, sw=sw)


def marek_gear(sp, D, view):
    X, G = D["X"], D["glow_r"]
    h = X["hat"]
    oy = CHIN - D["hh"]
    sc = X["scarf"]
    # neckerchief
    if view == "s":
        sp.fill(E(CX - 0.5, CHIN + 3, 8, 3.6), sc[3]); sp.fill(Pg([(CX + 1, CHIN + 4), (CX + 6, CHIN + 4), (CX + 4, CHIN + 14)]), sc[2])
    else:
        sp.fill(E(CX, CHIN + 3.4, 9.6, 3.8), sc[3]); sp.fill(E(CX - 2, CHIN + 2.4, 6, 1.8), sc[4])
        if view == "f":
            sp.fill(Pg([(CX - 3, CHIN + 5), (CX + 3, CHIN + 5), (CX, CHIN + 14)]), sc[2])
    # wide-brim hat
    brim_y = oy + 7.5
    if view == "s":
        brim = E(CX - 1.6, brim_y, 19, 3.6)
        crown = Pg([(CX - 9, brim_y), (CX - 8, oy - 8), (CX + 5, oy - 8), (CX + 7, brim_y)]) | E(CX - 1.4, oy - 8, 6.6, 2.4)
    else:
        brim = E(CX, brim_y, 20, 3.8)
        crown = Pg([(CX - 10, brim_y), (CX - 9, oy - 8), (CX + 9, oy - 8), (CX + 10, brim_y)]) | E(CX, oy - 8, 9.2, 2.6)
    band(sp, brim, h, 3, 4, 2, 5, 1, lx=0.2, dx=0.8)
    band(sp, crown, h, 3, 4, 2, 5, 1)
    sp.fill(crown & (YY >= brim_y - 5) & (YY < brim_y - 1), X["brass"][3]) if False else sp.fill(R(CX - 12, brim_y - 4.6, CX + 12, brim_y - 1.4) & crown, h[1])
    sp.fill(R(CX - 12, brim_y - 4.6, CX + 12, brim_y - 3.4) & crown, X["brass"][4])
    if view != "b":
        sp.fill(E(CX if view == "f" else CX + 1, brim_y - 3, 1.8, 1.8), G[4])
    sp.fill(Ln([(CX - 6, oy - 8), (CX + 5, oy - 8)], 1), h[5])
    if view == "f":
        sp.fill(R(CX - 12, brim_y + 1, CX + 12, brim_y + 4) & brim, h[2])                    # brim shadow falls on the brow


def marek_tool(sp, D, view):
    X = D["X"]
    wd, gl = X["wood"], X["lamp"]
    hx = {"f": CX + 14.6, "s": CX + 11.0, "b": CX - 14.6}[view]
    sp.fill(R(hx - 1, 18, hx + 1.2, 100), wd[3]); sp.fill(R(hx - 1, 18, hx - 0.1, 100), wd[5])
    sp.fill(Ln([(hx, 18), (hx + 5, 15), (hx + 5.6, 20)], 1), wd[3])
    lx, ly = hx + 5.2, 20
    sp.fill(R(lx - 3, ly, lx + 3, ly + 8), gl[3]); sp.fill(R(lx - 2.2, ly + 1, lx - 0.4, ly + 7), gl[5]); sp.fill(R(lx - 3.6, ly - 1.4, lx + 3.6, ly), wd[2]); sp.fill(R(lx - 3.4, ly + 8, lx + 3.4, ly + 9.4), wd[2])
    halo = E(lx, ly + 4, 9, 9) & (sp.a[..., 3] == 0) & ~E(lx, ly + 4, 6.4, 6.4)
    sp.a[halo] = (*gl[4][:3], 56)


MAREK = finish(dict(
    name="Marek", tag="Weathered and stubborn: long nose, scarred cheek, a beard with a story. Walks like he's seen worse.",
    skin="#b0774f", hair="#6a5846", eyes="#5a4a30", top="#b5502e", trim="#e0b25a", glow="#7ff3ff", pants="#3a3550", boots="#4a3426",
    sleeve="#b5502e", cuff="#e0b25a", glove="#6a4a30", legs="slim", thigh=4.3, neck=4.4,
    ramps=dict(hat="#3b8a86", brass="#e0b25a", scarf="#2fa59c", leather="#7a4a2e", wood="#6a4a2e", lamp="#ffcf66", beard="#8a7a68"),
    hh=26, hw_pts=[(0, 0), (1, 3.2), (3, 7.2), (6, 9.4), (9, 10.0), (14, 9.8), (18, 9.0), (21, 8.0), (24, 6.4), (25, 5.0)],
    ear=[(-1, 13), (-1, 14), (-1, 15), (-1, 16), (-2, 14), (-2, 15)], ear_in=[(-1, 14), (-1, 15)],
    feat=dict(
        brows=brow(2, 10, 8, slant=2, thick=2) + brow(12, 10, 8, slant=2, thick=2, flip=True),
        eyes=eye(3, 13, 5, tilt=0, lash=False) + eye(14, 13, 5, tilt=0, lash=False, flip=True),
        nose=nose(10, 14, 7, 2),
        mouth=[],
        marks=[(5, 12, "S"), (4, 13, "S"), (4, 14, "S"), (3, 15, "S"), (3, 16, "S"), (2, 17, "S"), (5, 19, "D"), (6, 20, "D"), (7, 21, "D"), (16, 19, "D"), (15, 20, "D"), (14, 21, "D")]),
    hairp=dict(
        beard=([(2, 17), (1, 22), (3, 27), (8, 29), (11, 30), (14, 29), (19, 27), (21, 22), (20, 17), (18, 20), (15, 21), (13, 20), (11, 21), (9, 20), (7, 21), (4, 20)], "beard"),
        side=([(1, 10), (0, 18), (1, 26), (4, 25), (3, 14), (3, 10)], "band"), sideR=([(21, 10), (22, 18), (21, 26), (18, 25), (19, 14), (19, 10)], "band"),
        mouth=([(7, 21), (10, 20), (13, 20), (15, 21), (14, 22), (11, 22), (8, 22)], 1)),
    hair_lines=[([(4, 20), (4, 27)], 5), ([(8, 23), (9, 29)], 4), ([(15, 23), (14, 29)], 1), ([(18, 20), (19, 26)], 1)],
    back_cut=24, hairp_b=dict(base=([(0, 8), (1, 3), (6, 1), (11, 0), (16, 1), (21, 3), (22, 8), (22, 24), (18, 28), (11, 28), (4, 28), (0, 24)], "band")),
    **profile(26, nose_out=2.0, chin=0.6, brow_out=1.0, lip=0.0),
    ear_s=(9, 12), ear_shape=[(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (0, 2), (1, 2), (2, 2), (1, 3)],
    hairp_s=dict(base=([(6, 24), (2, 20), (1, 12), (1, 8), (5, 6), (10, 5), (14, 6), (16, 9), (11, 12), (9, 17), (8, 24)], "band"),
                 beard=([(11, 19), (9, 24), (12, 29), (17, 28), (21, 25), (22, 21), (21, 19), (18, 21), (14, 21)], "beard")),
    hair_lines_s=[([(4, 12), (4, 22)], 4)],
    body=marek_body, gear=marek_gear, tool=marek_tool, back=None,
))
MAREK["beard_r"] = rp("#8a7a68", 6, dark=0.5)


# =============================================================================================== ZED (cyber)
def zed_body(sp, D, view):
    T, G, X = D["top_r"], D["glow_r"], D["X"]
    sw = 11.4
    m = torso(sp, D, view, sw=sw, ww=8.2, drop=2)
    pl = X["plate"]
    if view == "f":
        sp.fill(Pg([(CX - 6, SH + 1), (CX + 6, SH + 1), (CX + 4.6, SH + 12), (CX - 4.6, SH + 12)]), pl[4]); sp.fill(Pg([(CX - 6, SH + 1), (CX, SH + 1), (CX - 1, SH + 12), (CX - 4.6, SH + 12)]), pl[5])
        sp.fill(E(CX, SH + 7, 3.6, 3.6), G[3]); sp.fill(E(CX, SH + 7, 2.2, 2.2), G[5]); sp.fill(E(CX - 0.6, SH + 6.4, 0.9, 0.9), (255, 255, 255))
        sp.fill(R(CX - 8, SH + 14, CX + 8, SH + 15.4), T[1]); sp.fill(R(CX - 8, WAIST - 5, CX + 8, WAIST - 1.6), pl[3])
        sp.fill(R(CX - 7.4, SH + 16, CX - 6, WAIST - 6), G[3]); sp.fill(R(CX + 6, SH + 16, CX + 7.4, WAIST - 6), G[3])
        sp.fill(R(CX - 1.6, WAIST - 4, CX + 1.8, WAIST - 2), G[4])
    elif view == "b":
        sp.fill(Pg([(CX - 7, SH + 2), (CX + 7, SH + 2), (CX + 5.4, SH + 16), (CX - 5.4, SH + 16)]), pl[2])
        sp.fill(E(CX, SH + 9, 3.6, 3.6) & ~E(CX, SH + 9, 2.2, 2.2), G[4]); sp.fill(E(CX, SH + 9, 1.2, 1.2), G[5])
        for x in (CX - 5.4, CX + 3.4):
            sp.fill(R(x, SH + 17, x + 2.2, SH + 21), pl[1])
        sp.fill(R(CX - 8, WAIST - 5, CX + 8, WAIST - 1.6), pl[3])
    else:
        sp.fill(R(CX - 6, WAIST - 5, CX + 6, WAIST - 1.6), pl[3]); sp.fill(E(CX, SH + 9, 2, 3), G[3])
    arms(sp, D, view, sw=sw)
    for sx in (-1, 1):                                                     # shoulder plates
        if view == "s" and sx > 0:
            continue
        cx = CX + sx * (sw - 2.6) if view != "s" else CX
        pm = E(cx, SH + 1.6, 5.4, 3.6)
        band(sp, pm, pl, 3, 4, 2, 5, 1)
        sp.fill(R(cx - 4.6, SH + 3.2, cx + 4.6, SH + 4.2), G[3])
    # forearm cannon (viewer's right in front view)
    gx = CX + 13.2 if view == "f" else (CX - 13.2 if view == "b" else CX + 1.4)
    sp.fill(R(gx - 4.4, 56, gx + 4.4, 67), pl[3]); sp.fill(R(gx - 4.4, 56, gx - 2.2, 67), pl[5]); sp.fill(R(gx + 2.4, 56, gx + 4.4, 67), pl[1])
    sp.fill(R(gx - 1.8, 59, gx + 1.8, 60.6), G[4]); sp.fill(R(gx - 1.8, 63, gx + 1.8, 64.4), G[3])


def zed_gear(sp, D, view):
    X, G = D["X"], D["glow_r"]
    pl = X["plate"]
    oy = CHIN - D["hh"]
    ox = CX - 11
    if view == "f":
        vis = Pg([(ox + 1, oy + 8), (ox + 21, oy + 8), (ox + 20, oy + 15), (ox + 17, oy + 16), (ox + 5, oy + 16), (ox + 2, oy + 15)])
        sp.fill(vis, X["visor"][2])
        sp.fill(Pg([(ox + 2, oy + 9), (ox + 20, oy + 9), (ox + 19, oy + 14), (ox + 17, oy + 15), (ox + 5, oy + 15), (ox + 3, oy + 14)]), G[3])
        sp.fill(R(ox + 4, oy + 11, ox + 18, oy + 13), G[5]); sp.fill(R(ox + 4, oy + 11, ox + 8, oy + 12), (255, 255, 255))
        sp.fill(R(ox + 10, oy + 9, ox + 12, oy + 15), X["visor"][1])
        for cx in (ox - 2, ox + 24):                                       # ear pods with antennae
            pm = E(cx, oy + 13, 3, 4.6)
            band(sp, pm, pl, 3, 4, 2, 5, 1); sp.fill(E(cx, oy + 13, 1.4, 2.4), G[4])
        sp.fill(Ln([(ox + 24, oy + 9), (ox + 26, oy - 4)], 1), pl[3]); sp.fill(E(ox + 26, oy - 5, 1.6, 1.6), G[5])
        sp.fill(R(ox + 8, oy + 19, ox + 14, oy + 20), X["visor"][1]); [sp.fill(R(ox + 8 + k, oy + 19, ox + 9 + k, oy + 22), X["visor"][1]) for k in (0, 2, 4)]
    elif view == "s":
        ox = CX - 12
        sp.fill(Pg([(ox + 11, oy + 8), (ox + 23, oy + 8), (ox + 22, oy + 15), (ox + 11, oy + 16)]), G[3]); sp.fill(R(ox + 14, oy + 11, ox + 22, oy + 13), G[5])
        pm = E(ox + 9, oy + 13, 3.4, 4.6); band(sp, pm, pl, 3, 4, 2, 5, 1); sp.fill(E(ox + 9, oy + 13, 1.4, 2.4), G[4])
        sp.fill(Ln([(ox + 8, oy + 9), (ox + 6, oy - 4)], 1), pl[3]); sp.fill(E(ox + 6, oy - 5, 1.6, 1.6), G[5])
    else:
        for cx in (ox - 2, ox + 24):
            pm = E(cx, oy + 13, 3, 4.6); band(sp, pm, pl, 3, 4, 2, 5, 1)
        sp.fill(R(ox + 2, oy + 9, ox + 20, oy + 11), G[3])
        sp.fill(Ln([(ox + 24, oy + 9), (ox + 26, oy - 4)], 1), pl[3]); sp.fill(E(ox + 26, oy - 5, 1.6, 1.6), G[5])


def zed_tool(sp, D, view):
    pass


ZED = finish(dict(
    name="Zed", tag="Angular and a little uncanny: flat jaw, a glowing visor, antenna pods. Might not be fully human.",
    skin="#e8eef5", hair="#aebfd4", eyes="#59e8ff", top="#e4ebf5", trim="#2a6fb0", glow="#59e8ff", pants="#e4ebf5", boots="#2a6fb0",
    sole="#2a2f4a", sleeve="#e4ebf5", cuff="#2a6fb0", glove="#2a2f4a", legs="slim", thigh=4.1, neck=3.6,
    ramps=dict(plate="#e4ebf5", visor="#1d4a7a"),
    hh=24, hw_pts=[(0, 0), (1, 4.4), (3, 7.4), (5, 9.0), (8, 9.4), (13, 9.4), (17, 8.8), (20, 7.8), (23, 6.6)],
    ear=[(-1, 12), (-1, 13), (-1, 14)], ear_in=[],
    feat=dict(brows=[], eyes=[], nose=[(10, 15, "n"), (11, 15, "N"), (10, 16, "n"), (11, 16, "N")], mouth=[(8, 20, "M"), (9, 20, "M"), (10, 20, "M"), (11, 20, "M"), (12, 20, "M"), (13, 20, "M")],
              marks=[(2, 14, "D"), (3, 15, "D"), (4, 16, "D"), (5, 17, "D"), (19, 14, "D"), (18, 15, "D"), (17, 16, "D"), (16, 17, "D"), (6, 22, "D"), (15, 22, "D")]),
    hairp=dict(base=([(3, 9), (1, 5), (3, 1), (7, -2), (12, -3), (17, -2), (20, 1), (21, 5), (19, 9), (18, 6), (15, 4), (11, 3), (7, 4), (4, 6)], "band")),
    hair_lines=[([(5, 1), (10, -1)], 5), ([(12, -1), (17, 1)], 4)],
    back_cut=14, hairp_b=dict(base=([(0, 6), (2, 1), (7, -2), (12, -3), (17, -2), (20, 1), (22, 6), (21, 14), (11, 15), (1, 14)], "band")),
    **profile(24, nose_out=0.2, chin=0.4, brow_out=0.0, lip=0.0),
    ear_s=(9, 11), ear_shape=[],
    hairp_s=dict(base=([(5, 12), (2, 9), (1, 5), (3, 1), (8, -2), (14, -3), (19, -1), (22, 2), (22, 6), (18, 6), (14, 5), (10, 7), (9, 11)], "band")),
    hair_lines_s=[([(5, 2), (11, 0)], 5)],
    body=zed_body, gear=zed_gear, tool=zed_tool, back=None,
))

MORE = {"rook": ROOK, "iven": IVEN, "marek": MAREK, "zed": ZED}
