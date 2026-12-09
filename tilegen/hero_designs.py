"""The hero concepts (see heroes.py). Each design = identity + face + hair + outfit callbacks."""
from __future__ import annotations

import numpy as np

from .heroes import (CHIN, CX, E, FEET, H, INK, Ln, Pg, R, SH, WAIST, W, XX, YY, arms, band, brow, eye, limb, mouth, nose, rp, torso)


def finish(D):
    D["skin_r"] = rp(D["skin"], 6, dark=0.42)
    D["hair_r"] = rp(D["hair"], 6, dark=0.55)
    D["top_r"] = rp(D["top"], 6, dark=0.58)
    D["sleeve_r"] = rp(D.get("sleeve", D["top"]), 6, dark=0.58)
    D["cuff_r"] = rp(D.get("cuff", D["trim"]), 6)
    D["glove_r"] = rp(D.get("glove", D["skin"]), 6, dark=0.42)
    D["pants_r"] = rp(D["pants"], 6, dark=0.55)
    D["boots_r"] = rp(D["boots"], 6, dark=0.55)
    D["sole_r"] = rp(D.get("sole", "#3a3040"), 6, dark=0.45)
    D["trim_r"] = rp(D["trim"], 6)
    D["glow_r"] = rp(D["glow"], 6)
    D["X"] = {k: rp(v, 6) for k, v in D.get("ramps", {}).items()}
    e = rp(D["eyes"], 6, dark=0.5)
    s, h = D["skin_r"], D["hair_r"]
    D["cols"] = {"B": h[2], "E": INK, "W": (240, 240, 250), "I": e[3], "J": e[5], "N": s[2], "n": s[4], "X": s[1], "M": s[1],
                 "R": (205, 112, 118), "k": (232, 140, 140), "c": s[5], "d": s[2], "D": s[1], "F": s[2], "S": (240, 200, 190),
                 "V": D["glow_r"][4], "v": D["glow_r"][2], "T": h[2], "g": h[1], "L": h[4]}
    return D


# =============================================================================================== KAEL
def kael_body(sp, D, view):
    T, G, X = D["top_r"], D["glow_r"], D["X"]
    sw = 11.0
    m = torso(sp, D, view, sw=sw, ww=8.0, drop=3)
    skirt = Pg([(CX - 8.4, WAIST - 6), (CX + 8.4, WAIST - 6), (CX + 10.2, WAIST + 7), (CX - 10.2, WAIST + 7)])
    if view == "f":
        band(sp, skirt, T, 2, 3, 1, 4, 0)
        sp.fill(Pg([(CX - 4.0, SH - 1), (CX + 4.0, SH - 1), (CX + 1.4, SH + 17), (CX - 1.4, SH + 17)]), X["under"][3])
        sp.fill(R(CX - 0.7, SH + 4, CX + 0.7, WAIST + 7), T[0])
        sp.fill(Pg([(CX - 7.6, SH - 3), (CX - 1.6, SH - 3), (CX - 1.6, SH + 8), (CX - 7.0, SH + 2)]), T[5])
        sp.fill(Pg([(CX + 7.6, SH - 3), (CX + 1.6, SH - 3), (CX + 1.6, SH + 8), (CX + 7.0, SH + 2)]), T[3])
        for x in (CX - 7.2, CX + 6.2):
            sp.fill(R(x, SH + 8, x + 1.6, WAIST - 2), G[3]); sp.fill(R(x, SH + 8, x + 0.8, WAIST - 2), G[5])
        sp.fill(R(CX - 8.2, WAIST - 6, CX + 8.4, WAIST - 3), X["belt"][2]); sp.fill(R(CX - 2.2, WAIST - 6.6, CX + 2.4, WAIST - 2.4), D["trim_r"][4])
        sp.fill(R(CX + 4, WAIST - 3, CX + 9.4, WAIST + 4), X["belt"][3]); sp.fill(R(CX + 4, WAIST - 3, CX + 9.4, WAIST - 1.6), X["belt"][5])
    elif view == "b":
        band(sp, skirt, T, 2, 3, 1, 4, 0)
        sp.fill(R(CX - 0.7, SH + 2, CX + 0.7, WAIST + 7), T[1])
        sp.fill(R(CX - 10.2, WAIST - 6, CX + 10.4, WAIST - 3), X["belt"][2])
        for x in (CX - 7.2, CX + 6.2):
            sp.fill(R(x, SH + 8, x + 1.6, WAIST - 2), G[3])
        sp.fill(Pg([(CX - 5, SH + 3), (CX + 5, SH + 3), (CX + 3.8, SH + 16), (CX - 3.8, SH + 16)]), T[1])
        sp.fill(E(CX, SH + 10, 2.6, 2.6), G[4]); sp.fill(E(CX, SH + 10, 1.2, 1.2), (255, 255, 255))
    else:
        sp.fill(Pg([(CX - 7.4, WAIST - 5), (CX + 7.4, WAIST - 5), (CX + 8.6, WAIST + 7), (CX - 8.6, WAIST + 7)]), T[2])
        sp.fill(R(CX - 7, WAIST - 6, CX + 7.4, WAIST - 3), X["belt"][2])
        sp.fill(R(CX + 4.5, WAIST - 3, CX + 10.5, WAIST + 4), X["belt"][3])
        sp.fill(R(CX - 8.2, SH + 9, CX - 6.6, WAIST - 5), G[3])
    arms(sp, D, view, sw=sw)


def kael_gear(sp, D, view):
    sc, G = D["X"]["scarf"], D["glow_r"]
    if view == "s":
        sp.fill(E(CX - 0.6, CHIN + 2.6, 8.4, 4.0), sc[3]); sp.fill(E(CX - 2.0, CHIN + 1.4, 5.0, 1.8), sc[4])
        tail = Pg([(CX - 8, CHIN + 3), (CX - 1, CHIN + 5), (CX - 4, CHIN + 26), (CX - 12, CHIN + 36), (CX - 17, CHIN + 26), (CX - 11, CHIN + 12)])
        band(sp, tail, sc, 3, 4, 2, 5, 1)
        sp.fill(Ln([(CX - 11, CHIN + 14), (CX - 12, CHIN + 32)], 1), G[3])
        return
    sp.fill(E(CX, CHIN + 3.4, 9.0, 3.6), sc[3]); sp.fill(E(CX - 2.4, CHIN + 2.4, 5.6, 1.8), sc[4]); sp.fill(E(CX + 3, CHIN + 5.2, 6.4, 1.8), sc[2])
    if view == "f":
        tail = Pg([(CX + 3.5, CHIN + 4), (CX + 10, CHIN + 4), (CX + 12.5, CHIN + 20), (CX + 10, CHIN + 34), (CX + 6.5, CHIN + 26), (CX + 5, CHIN + 14)])
        band(sp, tail, sc, 3, 4, 2, 5, 1)
        sp.fill(Ln([(CX + 9, CHIN + 8), (CX + 10, CHIN + 29)], 1), G[3])
    else:
        tail = Pg([(CX - 10, CHIN + 4), (CX - 3.5, CHIN + 4), (CX - 5, CHIN + 18), (CX - 8, CHIN + 33), (CX - 13, CHIN + 24), (CX - 11.5, CHIN + 14)])
        band(sp, tail, sc, 3, 4, 2, 5, 1)
        sp.fill(Ln([(CX - 10.5, CHIN + 8), (CX - 10.5, CHIN + 30)], 1), G[3])


def kael_tool(sp, D, view):
    gl, mt = D["X"]["lamp"], D["X"]["metal"]
    hx = {"f": CX - 12.8, "s": CX + 4.2, "b": CX + 12.8}[view]
    top = 72.0
    sp.fill(Ln([(hx, top - 4), (hx, top)], 1), mt[3])
    sp.fill(R(hx - 3.6, top, hx + 3.8, top + 2), mt[4])
    sp.fill(R(hx - 3, top + 2, hx + 3, top + 12), gl[3]); sp.fill(R(hx - 2.2, top + 3, hx - 0.4, top + 11), gl[5]); sp.fill(R(hx + 1.2, top + 3, hx + 3, top + 12), gl[2])
    sp.fill(R(hx - 3.8, top + 11.4, hx + 4, top + 13.4), mt[2])
    halo = E(hx, top + 7, 9.4, 9.4) & (sp.a[..., 3] == 0) & ~E(hx, top + 7, 6.6, 6.6)
    sp.a[halo] = (*gl[4][:3], 56)


KAEL = finish(dict(
    name="Kael", tag="Lean and sharp: V-jaw, strong brow, swept black hair. A teen who'd rather act than talk.",
    skin="#e6b08e", hair="#2a2540", eyes="#27a3c9", top="#26406e", trim="#38d6e0", glow="#59e8ff", pants="#2c3149", boots="#4a3a3a",
    sole="#d8d4e4", belt="#5a3f33", sleeve="#26406e", cuff="#38d6e0", glove="#2a2540", legs="slim", thigh=4.2, neck=3.4,
    ramps=dict(under="#e9e2d0", belt="#5a3f33", scarf="#1fb6b6", lamp="#59e8ff", metal="#9aa4b8"),
    hh=24, hw_pts=[(0, 0), (1, 3.2), (3, 7.0), (5, 9.2), (8, 9.9), (12, 9.8), (15, 8.6), (18, 6.2), (21, 3.4), (23, 1.3)],
    ear=[(-1, 12), (-1, 13), (-1, 14), (-1, 15), (-2, 13), (-2, 14)], ear_in=[(-1, 13), (-1, 14)],
    feat=dict(
        brows=brow(2, 8, 7, slant=2, thick=2) + brow(13, 8, 7, slant=2, thick=2, flip=True),
        eyes=eye(3, 11, 6, tilt=1) + eye(13, 11, 6, tilt=1, flip=True),
        nose=nose(10, 12, 5, 1),
        mouth=mouth(11, 19, 6, "smirk"),
        marks=[(2, 15, "k"), (3, 15, "k"), (18, 15, "k"), (19, 15, "k"), (10, 21, "N"), (11, 21, "N")]),
    hairp=dict(
        mass=([(3, 14), (1, 11), (0, 7), (0, 3), (3, 0), (7, -2), (12, -3), (17, -2), (21, 0), (23, 4), (23, 9), (22, 13), (21, 10), (18, 9), (15, 8), (11, 6), (8, 5), (6, 7), (5, 10), (4, 13)], "band"),
        lock1=([(18, 3), (22, 5), (22, 10), (21, 12), (19, 10), (18, 8)], 2),
        lock2=([(10, 2), (16, 3), (17, 9), (13, 8), (9, 6)], 4),
        tuft=([(14, -3), (17, -5), (16, -1)], 3)),
    hair_lines=[([(4, 2), (9, 0)], 5), ([(11, -1), (17, 1)], 5), ([(13, 4), (18, 7)], 1), ([(7, 3), (11, 4)], 4), ([(2, 5), (2, 10)], 1), ([(20, 6), (21, 12)], 1)],
    back_cut=19,
    hairp_b=dict(base=([(0, 5), (2, 1), (6, -1), (11, -2), (16, -1), (20, 1), (22, 5), (22, 18), (19, 22), (11, 22), (3, 22), (0, 18)], "band")),
    bk_pts=[(0, 0), (1, 6), (3, 2), (6, 0), (14, 0), (17, 3), (19, 6), (22, 10), (23, 13)],
    fr_pts=[(0, 0), (1, 12), (3, 18), (5, 19.5), (8, 20), (10, 21), (11, 20.5), (13, 21), (15, 22.6), (17, 23.6), (18, 22), (19, 21.6), (20, 22), (21, 21), (22, 21), (23, 19)],
    feat_s=dict(brow=[(17, 8, "B"), (18, 8, "B"), (19, 8, "B"), (20, 8, "B"), (21, 9, "B"), (18, 9, "B"), (19, 9, "B"), (20, 9, "B")],
                eye=[(17, 11, "E"), (18, 11, "E"), (19, 11, "E"), (20, 11, "E"), (21, 10, "E"), (17, 12, "W"), (18, 12, "J"), (19, 12, "I"), (20, 12, "I"),
                     (18, 13, "I"), (19, 13, "E"), (20, 13, "E"), (18, 14, "I"), (19, 14, "I"), (20, 14, "I"), (18, 15, "N"), (19, 15, "N")],
                nose=[(21, 13, "n"), (22, 14, "n"), (22, 15, "N"), (23, 16, "N"), (23, 17, "X"), (22, 17, "X")],
                mouth=[(19, 19, "M"), (20, 19, "M"), (21, 19, "M"), (20, 20, "R"), (21, 20, "R"), (20, 21, "N")],
                cheek=[(14, 15, "k"), (15, 15, "k")]),
    ear_s=(9, 11), ear_shape=[(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (0, 2), (1, 2), (2, 2), (1, 3)],
    hairp_s=dict(base=([(6, 15), (3, 11), (1, 7), (1, 3), (4, 0), (9, -3), (15, -3), (20, -1), (23, 3), (23, 7), (22, 8), (19, 7), (16, 6), (13, 8), (11, 11), (10, 14)], "band")),
    hair_lines_s=[([(4, 3), (10, 0)], 5), ([(12, 0), (19, 3)], 4), ([(6, 8), (6, 13)], 1)],
    body=kael_body, gear=kael_gear, tool=kael_tool, back=None,
))

DESIGNS = {"kael": KAEL}
from .hero_more import MORE  # noqa: E402

DESIGNS.update(MORE)
