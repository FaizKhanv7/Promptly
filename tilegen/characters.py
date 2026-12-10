"""Driftfall character concepts: a small parametric pixel rig (32x48 px, front / back / side) with a
per-design spec for hair, outfit, accessories and carried tool. Pure Pillow + NumPy, seeded by nothing:
every design is deterministic, so editing one spec value re-draws just that look.

    from tilegen import characters; characters.DESIGNS  # name -> spec
    characters.draw(spec, "f" | "b" | "s")              # -> Sprite (32x48)
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, bayer, ell_m, hx, line_m, make_ramp, poly_m, rect_m

W, H = 32, 52
_YY0, XX = np.mgrid[0:H, 0:W]
YY = _YY0
OFF = 0.0
INK = (34, 27, 52)
UPPER_LIFT = -2.0     # upper body sits 2px lower than authored (negative = down); legs 4px lower
LEG_DROP = -4.0


def set_off(o):
    """Everything above the hips is drawn `o` px higher than its authored position (longer legs, same code)."""
    global OFF, YY
    OFF = float(o)
    YY = _YY0 + OFF


def E(cx, cy, rx, ry):
    return ell_m(W, H, cx, cy - OFF, rx, ry)


def R(x0, y0, x1, y1):
    return rect_m(W, H, x0, y0 - OFF, x1, y1 - OFF)


def Pg(pts):
    return poly_m(W, H, [(x, y - OFF) for x, y in pts])


def L(pts, w=1):
    return line_m(W, H, [(x, y - OFF) for x, y in pts], w)


def ramp(hexcol, n=5, **kw):
    return make_ramp(hexcol, n=n, **kw)


def shade(sp, m, rp, base=2, lit=3, dark=1, hi=4, deep=0, lx=0.34, dx=0.72, top=True, bottom=True):
    """Left-lit banded shading inside one part: light band left, shadow band right, rim light on top, dark under."""
    if not m.any():
        return
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    u = (XX - x0 + 0.5) / max(1, x1 - x0)
    idx = np.full((H, W), base)
    idx = np.where(u < lx, lit, idx)
    idx = np.where(u > dx, dark, idx)
    if top:
        idx = np.where((YY < y0 + 1.2), np.minimum(idx + 1, hi), idx)
    if bottom:
        idx = np.where((YY >= y1 - 1.2), np.maximum(idx - 1, deep), idx)
    # dither the band edges a touch
    bd = bayer((H, W), n=4)
    idx = np.where((np.abs(u - lx) < 0.07) & (bd > 0.1), np.minimum(idx + 0, base), idx)
    sp.paint(m, np.clip(idx, 0, rp.n - 1), rp)


def lit_ramp_idx(rp):
    return rp.n - 1


# ------------------------------------------------------------------ the spec
def spec(**kw):
    base = dict(
        name="", tag="", skin="#e8b090", eyes="#3a8fb7", hair="#7a4a2e", hair_style="swept",
        top="#3fae6a", top_style="jacket", trim="#e8d27a", under="#d8d2c4", pants="#3b4a8a", pants_style="cargo", boots="#a8693f",
        sole="#e8e8f0", belt=None, extras=(), tool=None, tool_col="#f3c24f", glow="#7ff3ff", cape=None, hat=None, scale_head=1.0,
    )
    base.update(kw)
    return base


# ------------------------------------------------------------------ parts
def _head_masks(view, hs):
    """(head, hair_cap_extent) for a view."""
    if view == "s":
        return E(15.4, 11.7, 7.5 * hs, 7.9 * hs)
    return E(16, 11.7, 8.3 * hs, 7.9 * hs)


def draw_legs(sp, S, view):
    pr = ramp(S["pants"], 5, dark=0.55)
    bt = ramp(S["boots"], 5, dark=0.55)
    sl = ramp(S["sole"], 5, dark=0.4)
    st = S["pants_style"]
    if view == "s":
        back = R(13.5, 33, 17.4, 42.4)
        front = R(14.6, 33, 18.6, 42.4)
        shade(sp, back, pr, 1, 2, 0, 3)
        shade(sp, front, pr, 2, 3, 1, 4)
        for (a, b, c) in ((back, 14.2, 18.6), (front, 15.2, 20.2)):
            pass
        sp.paint(R(12.4, 41.4, 18.2, 46.2) & ~R(0, 0, 0, 0), np.full((H, W), 2), bt)
        shade(sp, R(14.0, 41.4, 21.2, 46.2), bt, 2, 3, 1, 4)
        sp.fill(R(14.0, 45.2, 21.4, 46.6), sl[3]); sp.fill(R(14.0, 45.2, 21.4, 45.8), sl[4])
        return
    left = R(10.8, 33, 15.4, 42.2) if st != "baggy" else R(10.2, 33, 15.6, 42.6)
    right = R(16.6, 33, 21.2, 42.2) if st != "baggy" else R(16.4, 33, 21.8, 42.6)
    shade(sp, left, pr, 2, 3, 1, 4)
    shade(sp, right, pr, 2, 3, 1, 4)
    sp.fill(R(15.4, 33, 16.6, 42), pr[0])                                     # gap shadow
    if st == "cuffed":
        for m in (left, right):
            sp.fill(m & (YY >= 39.2) & (YY < 40.4), pr[4])
    # boots
    bl = R(10.2, 41.2, 15.6, 46.2)
    br = R(16.4, 41.2, 21.8, 46.2)
    shade(sp, bl, bt, 2, 3, 1, 4)
    shade(sp, br, bt, 2, 3, 1, 4)
    for m in (bl, br):
        sp.fill(m & (YY >= 45.0), sl[3]); sp.fill(m & (YY >= 45.0) & (YY < 45.6), sl[4])
    if st in ("cargo", "baggy"):                                                 # knee pads / patches
        sp.fill(R(11.2, 37.2, 14.8, 39.2), pr[4] if st == "cargo" else pr[3])
        sp.fill(R(17.2, 37.2, 20.8, 39.2), pr[4] if st == "cargo" else pr[3])


def draw_torso(sp, S, view):
    tp = ramp(S["top"], 6, dark=0.58)
    tr = ramp(S["trim"], 5)
    un = ramp(S["under"], 5, dark=0.4)
    st = S["top_style"]
    # silhouettes
    if st == "coat":
        body = Pg([(10, 20.4), (22, 20.4), (23.6, 38.5), (8.4, 38.5)]) if view != "s" else Pg([(11.6, 20.4), (20, 20.4), (21.4, 38.5), (10.2, 38.5)])
    elif st == "cloak":
        body = Pg([(8.8, 19.5), (23.2, 19.5), (26.4, 42), (5.6, 42)]) if view != "s" else Pg([(10.4, 19.5), (21.2, 19.5), (23.6, 42), (8.4, 42)])
    elif st == "hoodie":
        body = Pg([(9.2, 20.2), (22.8, 20.2), (23.6, 35.2), (8.4, 35.2)]) if view != "s" else Pg([(10.6, 20.2), (20.6, 20.2), (21.6, 35.2), (9.8, 35.2)])
    elif st == "suit":
        body = Pg([(10.4, 20.4), (21.6, 20.4), (21.2, 34), (10.8, 34)]) if view != "s" else Pg([(12, 20.4), (20, 20.4), (19.8, 34), (12.2, 34)])
    else:                                                                          # jacket / vest
        body = Pg([(10, 20.4), (22, 20.4), (22.4, 34.4), (9.6, 34.4)]) if view != "s" else Pg([(11.4, 20.4), (20.4, 20.4), (20.8, 34.4), (11, 34.4)])
    shade(sp, body, tp, 3, 4, 2, 5, deep=1)
    if view == "f":
        if st == "jacket":
            sp.fill(Pg([(14.2, 20.4), (17.8, 20.4), (16, 27)]), un[3])                       # shirt V
            sp.fill(R(15.6, 25, 16.4, 34.4), tp[1])                                          # zip line
            sp.fill(R(15.6, 25, 16.0, 34.4), tr[3])
            sp.fill(Pg([(10, 20.4), (14, 20.4), (15.2, 25), (12.4, 22.6)]), tp[5])            # collar left
            sp.fill(Pg([(22, 20.4), (18, 20.4), (16.8, 25), (19.6, 22.6)]), tp[2])
            sp.fill(R(9.6, 33.2, 22.4, 34.6), tp[1])
        elif st == "coat":
            sp.fill(R(15.7, 21, 16.4, 38.5), tp[1])
            for y in (24, 28, 32, 36):
                sp.fill(E(14.6, y, 0.9, 0.9), tr[4]); sp.fill(E(17.4, y, 0.9, 0.9), tr[4])
            sp.fill(Pg([(10, 20.4), (14.2, 20.4), (15.4, 26), (11.6, 23)]), tp[5])
            sp.fill(Pg([(22, 20.4), (17.8, 20.4), (16.6, 26), (20.4, 23)]), tp[3])
            sp.fill(R(8.4, 37.0, 23.6, 38.6), tp[1])
            sp.fill(R(8.4, 37.0, 23.6, 37.6), tr[2])
        elif st == "hoodie":
            sp.fill(E(16, 21.0, 6.2, 2.4) & ~E(16, 19.2, 5, 3), tp[5])                       # hood roll at neck
            sp.fill(R(14.0, 22.6, 14.6, 26.4), un[4]); sp.fill(R(17.4, 22.6, 18.0, 26.4), un[4])   # strings
            sp.fill(E(14.3, 26.9, 0.8, 0.8), un[5]); sp.fill(E(17.7, 26.9, 0.8, 0.8), un[5])
            sp.fill(Pg([(11, 29), (21, 29), (22, 34), (10, 34)]) & ~Pg([(11.4, 29.6), (20.6, 29.6), (21.4, 34), (10.6, 34)]), tp[1])  # pocket
            sp.fill(R(8.4, 34.4, 23.6, 35.4), tr[3])                                          # ribbed hem
        elif st == "suit":
            sp.fill(Pg([(12.4, 21), (19.6, 21), (19, 27), (13, 27)]), ramp("#dfe6f2", 5)[3])    # chest panel
            sp.fill(E(16, 24, 1.6, 1.6), ramp(S["glow"], 5)[4]); sp.fill(E(15.6, 23.6, 0.7, 0.7), (255, 255, 255))
            sp.fill(L([(12, 28), (12, 33)], 1), ramp(S["glow"], 5)[3]); sp.fill(L([(20, 28), (20, 33)], 1), ramp(S["glow"], 5)[3])
            sp.fill(R(10.8, 31.6, 21.2, 33.0), tp[1])
        elif st == "cloak":
            sp.fill(Pg([(13.6, 22), (18.4, 22), (20.4, 42), (11.6, 42)]), tr[1])                 # teal lining shows at the opening
            sp.fill(Pg([(14.4, 22), (17.6, 22), (18.8, 42), (13.2, 42)]), ramp("#1c1a3a", 5)[1])
            sp.fill(R(13.2, 22, 13.9, 42), tr[3]); sp.fill(R(18.1, 22, 18.8, 42), tr[2])
            sp.fill(Pg([(8.8, 19.5), (23.2, 19.5), (23, 22), (9, 22)]), tp[5])
            for k, x in enumerate(range(6, 26, 3)):                                                # tattered hem
                sp.fill(Pg([(x, 41.4), (x + 3, 41.4), (x + 1.5, 43.4 + (k % 2))]), tp[2])
            for x in (9, 13, 19, 23):                                                              # rune stitches
                sp.fill(R(x, 36, x + 0.9, 39), tr[3])
        elif st == "vest":
            body2 = Pg([(11.6, 20.4), (20.4, 20.4), (20.8, 34), (11.2, 34)])
            sp.fill(R(15.7, 21, 16.3, 34), tp[1])
            sp.fill(Pg([(12, 20.4), (14.4, 20.4), (15.4, 26), (12.6, 24)]), tp[5])
            sp.fill(Pg([(20, 20.4), (17.6, 20.4), (16.6, 26), (19.4, 24)]), tp[3])
            sp.fill(R(12, 28, 15, 31), tp[1]); sp.fill(R(17, 28, 20, 31), tp[1])             # pockets
            sp.fill(R(12, 28, 15, 28.8), tp[4]); sp.fill(R(17, 28, 20, 28.8), tp[4])
    elif view == "b":
        if st in ("jacket", "vest"):
            sp.fill(R(14, 20.6, 18, 22), tp[5])
            sp.fill(R(15.7, 22, 16.3, 34), tp[1])
        elif st == "cloak":
            sp.fill(R(15.6, 20, 16.4, 42), tp[1])
        elif st == "hoodie":
            sp.fill(E(16, 22.2, 5.8, 3.4), tp[4]); sp.fill(E(16, 22.8, 4.4, 2.4), tp[2])        # hood down on the back
        elif st == "coat":
            sp.fill(R(15.7, 21, 16.4, 38.5), tp[1]); sp.fill(R(8.4, 37.0, 23.6, 38.6), tp[1])
        elif st == "suit":
            sp.fill(R(15.7, 21, 16.3, 33), ramp(S["glow"], 5)[3])
    else:
        if st in ("coat", "cloak"):
            sp.fill(R(10.4, 37.2, 21.6, 38.8) if st == "coat" else R(8.6, 40.4, 23.6, 42), tp[1])
    # glow seams
    if "seams" in S["extras"] and view != "b":
        gl = ramp(S["glow"], 5)
        for x in ((10.6, 21.4) if view == "f" else (12.2,)):
            sp.fill(R(x, 22, x + 0.9, 33), gl[3]); sp.fill(R(x, 22, x + 0.5, 33), gl[4])
    if "seams" in S["extras"] and view == "b":
        gl = ramp(S["glow"], 5)
        sp.fill(R(11.4, 23, 12.2, 33), gl[3]); sp.fill(R(19.8, 23, 20.6, 33), gl[3])
    return body


def draw_belt(sp, S, view):
    if not S["belt"]:
        return
    bl = ramp(S["belt"], 5)
    y0 = 31.6 if S["top_style"] != "hoodie" else 33.2
    if view == "s":
        sp.fill(R(11.2, y0, 20.4, y0 + 1.8), bl[2]); sp.fill(R(11.2, y0, 20.4, y0 + 0.7), bl[4])
        sp.fill(R(18, y0 - 0.4, 21, y0 + 3.4), bl[3]); sp.fill(R(18, y0 - 0.4, 21, y0 + 0.4), bl[5])
        return
    sp.fill(R(9.6, y0, 22.4, y0 + 1.8), bl[2]); sp.fill(R(9.6, y0, 22.4, y0 + 0.7), bl[4])
    sp.fill(R(15, y0 - 0.2, 17, y0 + 2), ramp("#f3c24f", 5)[4])
    if view == "f":
        for x in (10, 19.4):                                                              # pouches
            pm = R(x, y0 + 0.5, x + 3.2, y0 + 4.4)
            shade(sp, pm, bl, 2, 3, 1, 4)
            sp.fill(R(x, y0 + 0.5, x + 3.2, y0 + 1.2), bl[5])


def draw_arms(sp, S, view):
    st = S["top_style"]
    sleeve = ramp(S["top"] if st not in ("vest",) else S["under"], 6, dark=0.58)
    cuff = ramp(S["trim"], 5)
    skin = ramp(S["skin"], 5, dark=0.42)
    glove = ramp(S.get("glove", S["skin"]), 5, dark=0.42)
    cloak = st == "cloak"
    if view == "s":
        arm = R(14.0, 21.4, 18.2, 33.2) if not cloak else R(13.6, 21.4, 18.6, 36)
        shade(sp, arm, sleeve, 3, 4, 2, 5, deep=1)
        sp.fill(R(14.0, 31.4, 18.2, 32.7), cuff[3])
        sp.fill(E(16.2, 34.0, 2.1, 2.2), glove[3]); sp.fill(E(15.5, 33.4, 1.2, 1.0), glove[4])
        return
    la = R(6.4, 21, 10.4, 32.6) if not cloak else R(5.8, 21.4, 10.4, 36)
    ra = R(21.6, 21, 25.6, 32.6) if not cloak else R(21.6, 21.4, 26.2, 36)
    for m, flip in ((la, False), (ra, True)):
        shade(sp, m, sleeve, 3, 5 if not flip else 4, 2, 5, deep=1)
        sp.fill(m & (YY >= 30.6) & (YY < 32), cuff[3] if st != "cloak" else sleeve[1])
        sp.fill(m & (YY < 22.6), sleeve[5] if not flip else sleeve[3])
    for (cx, flip) in ((8.5, False), (23.5, True)):
        cy = 34.1 if not cloak else 36.8
        sp.fill(E(cx, cy, 2.2, 2.3), glove[3]); sp.fill(E(cx - 0.6, cy - 0.5, 1.2, 1.0), glove[4]); sp.fill(E(cx + 0.9, cy + 0.9, 1.1, 0.9), glove[2])


def draw_head(sp, S, view):
    sk = ramp(S["skin"], 5, dark=0.42)
    hs = S["scale_head"]
    head = _head_masks(view, hs)
    sp.fill(R(14.4, 18, 17.6, 21.4) if view != "s" else R(13.4, 18, 16.8, 21.4), sk[1])                   # neck
    shade(sp, head, sk, 3, 4, 2, 4, lx=0.28, dx=0.78, top=False, bottom=True)
    if view == "s":
        sp.fill(E(22.9, 13.7, 1.5, 1.3), sk[3]); sp.fill(E(22.5, 13.2, 0.9, 0.7), sk[4])                 # nose / cheek
        sp.fill(E(15.8, 14.2, 1.3, 1.9), sk[2])                                                         # ear
        sp.fill(E(15.6, 14.0, 0.7, 1.2), sk[1])
    return head


def draw_face(sp, S, view):
    if view != "f" and view != "s":
        return
    eye = ramp(S["eyes"], 5, dark=0.5)
    sk = ramp(S["skin"], 5, dark=0.42)
    if view == "f":
        for x0 in (11.4, 18.0):
            e = R(x0, 12.0, x0 + 2.6, 15.2)
            sp.fill(e, INK)
            sp.fill(R(x0, 14.0, x0 + 2.6, 15.2), eye[3]); sp.fill(R(x0 + 0.4, 14.4, x0 + 2.2, 15.0), eye[4])
            sp.fill(R(x0 + 0.2, 12.2, x0 + 1.4, 13.4), (255, 255, 255))
        sp.fill(R(15.2, 17.0, 16.8, 17.7), sk[1]); sp.fill(R(15.8, 17.7, 16.2, 18.1), sk[1])
        sp.fill(R(10.0, 15.6, 11.6, 16.6), (232, 132, 140)); sp.fill(R(20.4, 15.6, 22.0, 16.6), (226, 120, 132))
    else:
        sp.fill(R(20.4, 12.0, 22.6, 15.2), INK)
        sp.fill(R(20.4, 14.0, 22.6, 15.2), eye[3])
        sp.fill(R(20.5, 12.2, 21.6, 13.4), (255, 255, 255))
        sp.fill(R(22.0, 17.0, 23.4, 17.7), sk[1])
        sp.fill(R(19.4, 15.8, 20.8, 16.7), (232, 132, 140))


def _bang(style):
    x = np.arange(W)
    if style == "swept":
        base = 10.6 + 2.4 * np.clip((24 - x) / 13, 0, 1)
        base = base - 1.4 * (((x // 3) % 3) == 1)
    elif style == "messy":
        base = 9.2 + 2.6 * np.abs(np.sin(x * 1.25)) + 0.6 * ((x % 5) == 0)
    elif style == "crop":
        base = 9.4 + 0.9 * np.abs(np.sin(x * 0.7))
    elif style == "curly":
        base = 8.8 + 1.4 * np.abs(np.sin(x * 0.9))
    elif style == "side":
        base = 10.2 + 2.6 * np.clip((x - 8) / 13, 0, 1)
        base = base - 1.0 * (((x // 3) % 3) == 2)
    else:
        base = np.full(W, 9.6)
    return base


def _spikes(style, view):
    if style != "messy":
        return np.zeros((H, W), bool)
    pts = {"f": [(9.6, 2.4, 3.0), (13.6, -0.6, 3.4), (18.4, -0.2, 3.6), (22.6, 2.6, 3.0)],
           "b": [(9.6, 2.4, 3.0), (13.6, -0.2, 3.4), (18.4, -0.6, 3.6), (22.6, 2.6, 3.0)],
           "s": [(10.6, 1.8, 3.2), (14.6, -0.8, 3.6), (19.0, 1.6, 3.2)]}[view]
    m = np.zeros((H, W), bool)
    for x, top, hw in pts:
        m |= Pg([(x - hw, 6.4), (x - 0.4, top), (x + hw * 0.7, 6.4)])
    return m


def draw_hair(sp, S, view):
    hr = ramp(S["hair"], 6, dark=0.55)
    style = S["hair_style"]
    hs = S["scale_head"]
    if style == "none":
        return
    curly = style == "curly"
    if view == "s":
        cap = E(15.6, 10.4, 8.6 * hs + (1.2 if curly else 0), 8.6 * hs + (1.4 if curly else 0))
        face_cut = R(18.6, 11.0, 30, 22) | (E(21.6, 14.8, 4.4, 4.6) & (XX > 18.4))
        bang = _bang(style)
        front_hair = cap & (YY < bang[XX.clip(0, W - 1)] + 0.6) & (XX >= 18.0)
        back = cap & (XX < 18.4)
        m = ((back & (YY < 17.4 if style != "curly" else YY < 18)) | front_hair) & ~(face_cut & (YY >= bang[XX.clip(0, W - 1)]))
        m &= ~(E(15.8, 14.2, 1.4, 2.0))
        m = m | _spikes(style, view)
        shade(sp, m, hr, 3, 4, 2, 5, lx=0.3, dx=0.68, bottom=False)
        return
    cap = E(16, 10.6 if style == "messy" else 10.2, 8.8 * hs + (1.3 if curly else 0), 7.9 * hs if style == "messy" else 8.4 * hs + (1.5 if curly else 0))
    if view == "b":
        low = 17.6 if style not in ("crop", "none") else 15.6
        m = cap & (YY < low) | (E(16, 12, 8.2 * hs, 7.9 * hs) & (YY < low - 0.4))
        m = m | _spikes(style, view)
        shade(sp, m, hr, 3, 4, 2, 5, lx=0.3, dx=0.7, bottom=True)
        sp.fill(m & (YY > 13.6) & (YY < 17.8) & (((XX * 2 + YY) % 5) < 2), hr[2])
        sp.fill(L([(16, 5), (15.4, 11), (16.6, 15)], 1) & m, hr[1])
        sp.fill(L([(11, 6), (13.4, 7.6)], 1) & m, hr[5]); sp.fill(L([(19, 5.6), (22, 8)], 1) & m, hr[4])
        return
    bang = _bang(style)
    xi = XX.clip(0, W - 1)
    front = cap & (YY < bang[xi])
    sides = cap & (np.abs(XX - 16) > 6.7 * hs) & (YY < 15.8)
    m = front | sides | _spikes(style, view)
    shade(sp, m, hr, 3, 4, 2, 5, lx=0.3, dx=0.7, bottom=False)
    # a few light strands on top
    sp.fill(L([(12, 5.6), (15, 4.6)], 1) & m, hr[5])


# ------------------------------------------------------------------ headgear + extras (each takes view)
def hat_goggles_forehead(sp, S, view):
    g = ramp("#c88a3c", 5)
    strap = ramp("#3a3548", 5)
    gl = ramp(S["glow"], 5)
    y = 6.6
    if view == "b":
        sp.fill(R(7.6, y, 24.4, y + 2.0), strap[2]); sp.fill(R(7.6, y, 24.4, y + 0.7), strap[4])
        return
    if view == "s":
        sp.fill(R(8.0, y, 22.0, y + 2.0), strap[2]); sp.fill(R(8.0, y, 22, y + 0.7), strap[4])
        sp.fill(E(19.6, y + 1.2, 2.8, 2.4), g[3]); sp.fill(E(19.6, y + 1.2, 1.7, 1.5), gl[3]); sp.fill(E(19.1, y + 0.7, 0.7, 0.6), (255, 255, 255))
        return
    sp.fill(R(7.0, y, 25.0, y + 2.0), strap[2]); sp.fill(R(7.0, y, 25.0, y + 0.7), strap[4])
    for cx in (12.4, 19.6):
        sp.fill(E(cx, y + 1.2, 3.2, 2.8), g[2]); sp.fill(E(cx, y + 1.2, 2.5, 2.1), g[4]); sp.fill(E(cx, y + 1.3, 1.9, 1.5), gl[3])
        sp.fill(E(cx - 0.5, y + 0.7, 0.8, 0.6), (255, 255, 255))
    sp.fill(R(14.8, y + 0.4, 17.2, y + 2.0), g[3])


def hat_goggles_eyes(sp, S, view):
    g = ramp("#c88a3c", 5)
    gl = ramp(S["glow"], 5)
    strap = ramp("#3a3548", 5)
    y = 12.6
    if view == "b":
        sp.fill(R(7.6, y - 1, 24.4, y + 1.2), strap[2]); return
    if view == "s":
        sp.fill(R(8.0, y - 1, 21, y + 1.0), strap[2])
        sp.fill(E(21.0, y + 1.0, 2.6, 2.8), g[3]); sp.fill(E(21.2, y + 1.0, 1.7, 1.9), gl[3]); sp.fill(E(20.7, y + 0.3, 0.6, 0.6), (255, 255, 255))
        return
    sp.fill(R(7.4, y - 0.4, 24.6, y + 1.4), strap[2])
    for cx in (12.7, 19.3):
        sp.fill(E(cx, y + 1.2, 3.4, 3.2), g[2]); sp.fill(E(cx, y + 1.2, 2.8, 2.6), g[4]); sp.fill(E(cx, y + 1.3, 2.1, 2.0), gl[3])
        sp.fill(E(cx - 0.7, y + 0.6, 0.8, 0.7), (255, 255, 255))


def hat_brim(sp, S, view):
    h = ramp(S.get("hat_col") or "#3b8a86", 6, dark=0.55)
    band = ramp("#c9a14f", 5)
    gem = ramp(S["glow"], 5)
    crown = Pg([(9.2, 8.4), (10.4, 3.6), (21.6, 3.6), (22.8, 8.4)])
    sp_ = E(16, 3.4, 6.4, 2.0)
    brim = E(16, 8.4, 13.6, 3.0) if view != "s" else E(15.4, 8.6, 12.0, 3.0)
    shade(sp, brim, h, 3, 4, 2, 5, lx=0.2, dx=0.8)
    shade(sp, crown | sp_, h, 3, 4, 2, 5, lx=0.3, dx=0.7)
    sp.fill(R(9.2, 6.0, 22.8, 7.8), h[1]); sp.fill(R(9.2, 6.0, 22.8, 7.0), band[3])
    sp.fill(E(15.4 if view == "s" else 16, 6.6, 1.2, 1.4) if view != "b" else R(0, 0, 0, 0), gem[4])
    sp.fill(L([(13, 3.8), (19, 3.8)], 1), h[5])
    sp.fill(L([(3.2, 8.6), (12, 10.4)], 1) & (YY > 9.2), h[1])


def hat_hood(sp, S, view):
    t = ramp(S["top"], 6, dark=0.58)
    if view == "f":
        m = E(16, 11, 11.4, 11.6) & ~E(16, 13.4, 7.4, 8.0)
        m = m & (YY < 22)
        shade(sp, m, t, 3, 4, 2, 5, lx=0.3, dx=0.7)
        sp.fill(E(16, 13.4, 7.5, 8.1) & ~E(16, 13.4, 6.7, 7.4) & (YY < 18), t[1])           # inner shadow
        sp.fill(R(6, 18, 9, 22), t[3]); sp.fill(R(23, 18, 26, 22), t[2])
    elif view == "s":
        m = E(15.2, 10.8, 10.2, 11.2) & ~(E(21.2, 13.4, 5.4, 6.8) & (XX > 17.6))
        shade(sp, m, t, 3, 4, 2, 5, lx=0.3, dx=0.7)
    else:
        m = E(16, 11.2, 11.4, 11.8) & (YY < 24)
        shade(sp, m, t, 3, 4, 2, 5, lx=0.3, dx=0.7)
        sp.fill(R(15.6, 6, 16.4, 22), t[1])


def hat_helmet_up(sp, S, view):
    sh = ramp("#e4ebf5", 6, dark=0.45)
    gl = ramp(S["glow"], 5)
    vis = ramp("#2a8ad0", 5)
    if view == "b":
        m = E(16, 7.6, 9.8, 6.6) & (YY < 11.4)
        shade(sp, m, sh, 3, 4, 2, 5)
        sp.fill(R(15.6, 1.6, 16.4, 11), sh[1]); sp.fill(R(7, 9.8, 25, 11), gl[3])
        sp.fill(L([(26, 11), (27, 4)], 1), sh[3]); sp.fill(E(27, 3.6, 1, 1), gl[4])
        return
    if view == "s":
        m = E(15.2, 7.6, 9.2, 6.8) & (YY < 11.2)
        shade(sp, m, sh, 3, 4, 2, 5)
        sp.fill(E(18.6, 4.8, 5.2, 4.0) & (YY < 8), vis[3]); sp.fill(E(18.0, 4.0, 3.2, 2.2) & (YY < 8), vis[5])   # visor bubble tipped up
        sp.fill(R(7.8, 9.8, 22.6, 11.0), gl[3]); sp.fill(E(8.8, 12.4, 2.2, 3.0), sh[2]); sp.fill(E(8.8, 12.4, 1.0, 1.4), gl[4])
        return
    m = E(16, 7.8, 10.2, 6.6) & (YY < 11.2)
    shade(sp, m, sh, 3, 4, 2, 5)
    sp.fill(E(16, 4.2, 6.8, 4.6) & (YY < 8.2), vis[3]); sp.fill(E(16, 3.4, 5.2, 3.2) & (YY < 8.0), vis[4])      # flipped-up visor bubble
    sp.fill(L([(11.4, 3.8), (14.6, 2.0)], 1), (214, 246, 255))
    sp.fill(R(6.0, 9.8, 26.0, 11.0), gl[3]); sp.fill(R(6.0, 9.8, 26.0, 10.3), gl[5])
    for cx in (6.0, 26.0):
        sp.fill(E(cx, 12.6, 2.2, 3.2), sh[2]); sp.fill(E(cx - 0.3, 12.4, 1.1, 1.8), gl[4])
    sp.fill(L([(26.4, 9.6), (27.6, 3)], 1), sh[3]); sp.fill(E(27.6, 2.6, 1.0, 1.0), gl[4])


def hat_headphones(sp, S, view):
    bd = ramp("#2b2a3a", 5)
    cup = ramp(S["trim"], 5)
    gl = ramp(S["glow"], 5)
    if view == "s":
        sp.fill(L([(15.4, 2.2), (15.4, 4)], 1), bd[3])
        sp.fill(E(15.4, 4.2, 9.2, 5.6) & ~E(15.4, 5.4, 8.0, 5.0) & (YY < 9), bd[3])
        sp.fill(E(15.6, 14.4, 3.2, 3.6), bd[2]); sp.fill(E(15.0, 13.8, 2.3, 2.7), cup[3]); sp.fill(E(15.0, 14.0, 1.2, 1.5), gl[4])
        return
    band = E(16, 5.2, 10.4, 6.2) & ~E(16, 6.6, 9.0, 5.8) & (YY < 11.4)
    shade(sp, band, bd, 3, 4, 2, 5)
    if view == "f":
        for cx in (6.4, 25.6):
            sp.fill(E(cx, 13.2, 2.8, 4.0), bd[2]); sp.fill(E(cx - 0.4, 13.0, 2.0, 3.2), cup[3]); sp.fill(E(cx - 0.6, 12.6, 1.0, 1.6), gl[4])
    else:
        for cx in (6.4, 25.6):
            sp.fill(E(cx, 13.2, 2.8, 4.0), bd[2]); sp.fill(E(cx - 0.4, 13.0, 2.0, 3.2), cup[2])


def extra_scarf(sp, S, view):
    sc = ramp(S.get("scarf", S["trim"]), 5)
    if view == "s":
        sp.fill(E(15.6, 20.6, 4.6, 2.3), sc[3]); sp.fill(R(12.6, 21, 15.8, 28), sc[2]); sp.fill(R(12.6, 27, 15.8, 28), sc[1]); return
    sp.fill(E(16, 20.6, 6.2, 2.5), sc[3]); sp.fill(E(15, 20.0, 4.2, 1.2), sc[4])
    if view == "f":
        sp.fill(R(17.4, 21, 20.4, 29), sc[2]); sp.fill(R(17.4, 28, 20.4, 29.2), sc[1]); sp.fill(R(17.4, 21, 18.2, 29), sc[3])
    else:
        sp.fill(R(18.4, 21, 21.4, 28.6), sc[2])


def extra_satchel(sp, S, view):
    lt = ramp("#a8693f", 5)
    if view == "f":
        sp.fill(L([(21.6, 21), (11, 33)], 1.8), lt[3]); sp.fill(L([(21.6, 21), (11, 33)], 0.9), lt[4])
        bag = R(9.6, 31.4, 15.8, 38.0)
        shade(sp, bag, lt, 3, 4, 2, 5); sp.fill(R(9.6, 31.4, 15.8, 33.4), lt[2]); sp.fill(R(12, 32.6, 13.4, 34.2), ramp("#f3c24f", 5)[4])
    elif view == "b":
        sp.fill(L([(10.4, 21), (21.6, 33)], 1.8), lt[3])
        bag = R(14.6, 29, 24.2, 37.4)
        shade(sp, bag, lt, 3, 4, 2, 5); sp.fill(R(14.6, 29, 24.2, 31.4), lt[2]); sp.fill(R(18.4, 30.4, 20.4, 32.2), ramp("#f3c24f", 5)[4])
        sp.fill(R(11, 36.6, 14.6, 41), ramp("#d9cdb6", 5)[3])                                # bedroll
    else:
        bag = R(8.6, 28.4, 13.4, 36.6)
        shade(sp, bag, lt, 3, 4, 2, 5); sp.fill(R(8.6, 28.4, 13.4, 30.4), lt[2])


def extra_backpack(sp, S, view):
    bp = ramp(S.get("pack", "#d98a3a"), 5)
    mt = ramp("#8b94a6", 5)
    gl = ramp(S["glow"], 5)
    if view == "b":
        m = R(10.4, 20.6, 21.6, 35.4)
        shade(sp, m, bp, 3, 4, 2, 5)
        sp.fill(R(10.4, 24, 21.6, 25), bp[1]); sp.fill(R(11.8, 26.8, 20.2, 33.4), bp[2]); sp.fill(R(11.8, 26.8, 20.2, 27.6), bp[4])
        for x in (9.4, 21.6):
            t = R(x, 23, x + 1.2, 33)
            sp.fill(t, mt[3]); sp.fill(R(x, 23, x + 0.5, 33), gl[3])                            # side tubes
    elif view == "s":
        m = R(7.0, 21.6, 13.0, 35.0)
        shade(sp, m, bp, 3, 4, 2, 5)
        sp.fill(R(8, 25, 12, 26), bp[1]); sp.fill(R(6.0, 23, 7.2, 33), mt[3]); sp.fill(R(6.0, 23, 6.6, 33), gl[3])
    else:
        sp.fill(R(8.2, 21.6, 10.4, 32), bp[2]); sp.fill(R(21.6, 21.6, 23.8, 32), bp[1])         # straps on shoulders
        sp.fill(R(9.2, 21.4, 10.4, 24), bp[4]); sp.fill(R(21.6, 21.4, 22.8, 24), bp[3])


def extra_vials(sp, S, view):
    lt = ramp("#7a4a2e", 5)
    gl = ramp(S["glow"], 5)
    if view == "f":
        sp.fill(L([(10.4, 21), (22, 33)], 1.4), lt[3]); sp.fill(L([(10.4, 21), (22, 33)], 0.7), lt[4])
        for i, (x, y) in enumerate(((12.4, 23.2), (14.8, 25.6), (17.2, 28), (19.6, 30.4))):
            sp.fill(R(x - 0.7, y - 0.4, x + 1.1, y + 2.4), (60, 70, 90)); sp.fill(R(x - 0.4, y, x + 0.8, y + 2.1), gl[3 if i % 2 else 4])
    elif view == "b":
        sp.fill(L([(10.4, 21), (22, 33)], 1.2), lt[3])


def extra_pauldrons(sp, S, view):
    sh = ramp("#e4ebf5", 6, dark=0.45)
    gl = ramp(S["glow"], 5)
    if view == "s":
        m = E(16.2, 21.8, 3.6, 2.6)
        shade(sp, m, sh, 3, 4, 2, 5); sp.fill(R(13.2, 23, 19.2, 23.8), gl[3]); return
    for cx in (7.6, 24.4):
        m = E(cx, 21.8, 3.9, 2.8)
        shade(sp, m, sh, 3, 4, 2, 5); sp.fill(R(cx - 3.2, 23.2, cx + 3.2, 23.9), gl[3])


def extra_thrusters(sp, S, view):
    gl = ramp(S["glow"], 5)
    sh = ramp("#e4ebf5", 6, dark=0.45)
    if view == "b":
        pack = R(11.0, 21.4, 21.0, 33.4)
        shade(sp, pack, sh, 3, 4, 2, 5)
        sp.fill(R(12, 33.4, 14.4, 36), (70, 90, 120)); sp.fill(R(17.6, 33.4, 20, 36), (70, 90, 120))
        sp.fill(R(12.4, 36, 14, 38), gl[3]); sp.fill(R(18, 36, 19.6, 38), gl[3])
        sp.fill(E(16, 27, 3.4, 3.4) & ~E(16, 27, 2.2, 2.2), gl[4]); sp.fill(E(16, 27, 1.2, 1.2), gl[5])
        halo = E(16, 6.4, 10.6, 2.6) & ~E(16, 6.4, 9.2, 1.6)
        sp.fill(halo, gl[3])
    elif view == "s":
        pack = R(8.0, 21.8, 12.6, 33.4)
        shade(sp, pack, sh, 3, 4, 2, 5); sp.fill(R(8.4, 33.4, 11.6, 36), (70, 90, 120)); sp.fill(R(9, 36, 10.8, 38.2), gl[3])
    else:
        sp.fill(R(8.4, 21.6, 10.4, 30), sh[2]); sp.fill(R(21.6, 21.6, 23.6, 30), sh[1])


def extra_wrench_back(sp, S, view):
    mt = ramp("#9aa4b8", 5)
    if view == "b":
        sp.fill(L([(21.6, 20), (11, 36)], 2.2), mt[3]); sp.fill(L([(21.6, 20), (11, 36)], 1.0), mt[5])
        sp.fill(E(22.4, 19.0, 2.4, 2.4), mt[3]); sp.fill(E(22.4, 19.0, 1.0, 1.0), INK)
    elif view == "s":
        sp.fill(L([(12, 20), (11, 36)], 1.8), mt[3])
        sp.fill(E(12.2, 19.2, 2.0, 2.0), mt[3]); sp.fill(E(12.2, 19.2, 0.8, 0.8), INK)
    else:
        sp.fill(E(22.4, 19.4, 1.8, 1.8) & (YY > 17.6), mt[3])


def extra_kneeprot(sp, S, view):
    pass


def extra_cape(sp, S, view):
    """Short mantle over the shoulders (cadet / ranger look)."""
    pass


# ------------------------------------------------------------------ tools (held in the character's right hand)
def tool_lantern(sp, S, view):
    gl = ramp(S["tool_col"], 5)
    mt = ramp("#8b7a6a", 5)
    cx, cy = {"f": (24.0, 36.0), "s": (22.2, 36.4), "b": (8.4, 36.0)}[view]
    sp.fill(L([(cx, cy - 3.2), (cx, cy - 1.2)], 1), mt[3])
    sp.fill(R(cx - 2.4, cy - 1.4, cx + 2.4, cy - 0.2), mt[4])
    body = R(cx - 2.0, cy - 0.2, cx + 2.0, cy + 4.2)
    sp.fill(body, gl[3]); sp.fill(R(cx - 1.4, cy + 0.4, cx + 0.4, cy + 3.4), gl[5]); sp.fill(R(cx + 0.6, cy + 0.4, cx + 2.0, cy + 4.2), gl[2])
    sp.fill(R(cx - 2.4, cy + 4.0, cx + 2.4, cy + 5.0), mt[2])
    sp.a[(E(cx, cy + 1.8, 4.8, 4.8) & ~body & (sp.a[..., 3] == 0) & ~E(cx, cy + 1.8, 3.4, 3.4))] = (*gl[4][:3], 70)


def tool_staff(sp, S, view):
    wd = ramp("#6a4a66", 5)
    cr = ramp(S["tool_col"], 5)
    cx = {"f": 25.4, "s": 21.4, "b": 6.8}[view]
    sp.fill(R(cx - 0.8, 6.6, cx + 0.8, 44.4), wd[3]); sp.fill(R(cx - 0.8, 6.6, cx - 0.1, 44.4), wd[4])
    sp.fill(Pg([(cx, 0.6), (cx + 2.8, 3.6), (cx, 8.4), (cx - 2.8, 3.6)]), cr[3])
    sp.fill(Pg([(cx, 0.6), (cx - 2.8, 3.6), (cx, 8.4)]), cr[5]); sp.fill(Pg([(cx, 0.6), (cx + 2.8, 3.6), (cx + 1.0, 4.4)]), cr[1])
    sp.a[(E(cx, 4.2, 5.0, 5.0) & (sp.a[..., 3] == 0) & ~E(cx, 4.2, 3.6, 3.6))] = (*cr[4][:3], 64)
    sp.fill(R(cx - 1.4, 8.2, cx + 1.4, 9.6), wd[2])


def tool_pole_lantern(sp, S, view):
    wd = ramp("#6a4a2e", 5)
    gl = ramp(S["tool_col"], 5)
    cx = {"f": 25.6, "s": 21.8, "b": 6.6}[view]
    sp.fill(R(cx - 0.8, 8, cx + 0.8, 40.2), wd[3]); sp.fill(R(cx - 0.8, 8, cx - 0.1, 40.2), wd[4])
    sp.fill(L([(cx, 8), (cx + 3, 6), (cx + 3.6, 8.6)], 1), wd[3])
    lx, ly = cx + 3.4, 9.0
    sp.fill(R(lx - 1.8, ly, lx + 1.8, ly + 4.4), gl[3]); sp.fill(R(lx - 1.2, ly + 0.6, lx + 0.2, ly + 3.4), gl[5]); sp.fill(R(lx - 2.2, ly - 0.8, lx + 2.2, ly + 0.2), wd[2])
    sp.a[(E(lx, ly + 2, 4.8, 4.8) & (sp.a[..., 3] == 0) & ~E(lx, ly + 2, 3.2, 3.2))] = (*gl[4][:3], 66)


def tool_gauntlet(sp, S, view):
    st = ramp("#8b94a6", 5)
    gl = ramp(S["glow"], 5)
    if view == "b":
        sp.fill(R(5.8, 28, 10.6, 34.8), st[2]); return
    cx = 8.4 if view == "f" else 16.2
    sp.fill(R(cx - 2.6, 28.2, cx + 2.6, 33.4), st[3]); sp.fill(R(cx - 2.6, 28.2, cx - 1.0, 33.4), st[5]); sp.fill(R(cx + 1.2, 28.2, cx + 2.6, 33.4), st[1])
    sp.fill(R(cx - 1.4, 29.6, cx + 1.4, 30.6), gl[4]); sp.fill(R(cx - 1.4, 31.4, cx + 1.4, 32.2), gl[3])
    sp.fill(E(cx, 35.4, 3.0, 2.6), st[3]); sp.fill(E(cx - 0.8, 34.8, 1.6, 1.2), st[5])
    for k in (-1.6, 0, 1.6):
        sp.fill(R(cx + k - 0.4, 36.2, cx + k + 0.6, 38.4), st[2])


def tool_wrench(sp, S, view):
    mt = ramp("#a8b2c6", 5)
    cx = {"f": 24.2, "s": 21.6, "b": 7.2}[view]
    sp.fill(L([(cx, 34), (cx + 1.5, 26)], 2.2), mt[3]); sp.fill(L([(cx, 34), (cx + 1.5, 26)], 1.0), mt[5])
    sp.fill(E(cx + 1.8, 24.6, 3.0, 3.0), mt[3]); sp.fill(R(cx + 0.9, 21.4, cx + 2.7, 24.4), INK)


def tool_scanner(sp, S, view):
    sh = ramp("#e4ebf5", 6, dark=0.45)
    gl = ramp(S["glow"], 5)
    cx = {"f": 24.2, "s": 22.0, "b": 7.4}[view]
    body = R(cx - 1.8, 28.6, cx + 2.0, 35.2)
    shade(sp, body, sh, 3, 4, 2, 5)
    sp.fill(R(cx - 1.0, 24.8, cx + 1.2, 28.8), sh[2]); sp.fill(E(cx + 0.1, 24.2, 1.8, 1.8), gl[4]); sp.fill(E(cx - 0.3, 23.8, 0.7, 0.7), (255, 255, 255))
    sp.a[(E(cx + 0.1, 24.2, 4.2, 4.2) & (sp.a[..., 3] == 0) & ~E(cx + 0.1, 24.2, 3.0, 3.0))] = (*gl[4][:3], 70)
    sp.fill(R(cx - 1.0, 30.4, cx + 1.2, 31.2), gl[4])


def tool_holo(sp, S, view):
    gl = ramp(S["glow"], 5)
    band = ramp("#2b2a3a", 5)
    cx = {"f": 23.6, "s": 20.8, "b": 8.2}[view]
    sp.fill(R(cx - 1.6, 30.2, cx + 1.8, 31.8), band[3]); sp.fill(R(cx - 0.8, 30.4, cx + 1.0, 31.2), gl[4])
    if view == "b":
        return
    # hovering cube of text
    cube = Pg([(cx, 22.2), (cx + 3.6, 24.2), (cx, 26.2), (cx - 3.6, 24.2)])
    sp.fill(cube, gl[4]); sp.fill(Pg([(cx - 3.6, 24.2), (cx, 26.2), (cx, 29.6), (cx - 3.6, 27.6)]), gl[2]); sp.fill(Pg([(cx, 26.2), (cx + 3.6, 24.2), (cx + 3.6, 27.6), (cx, 29.6)]), gl[1])
    sp.fill(L([(cx - 1.4, 24.0), (cx + 1.4, 24.0)], 1), (255, 255, 255))
    sp.a[(E(cx, 25.8, 6.2, 6.2) & (sp.a[..., 3] == 0) & ~E(cx, 25.8, 5.0, 5.0))] = (*gl[4][:3], 56)


HATS = {"goggles_forehead": hat_goggles_forehead, "goggles_eyes": hat_goggles_eyes, "brim": hat_brim, "hood": hat_hood,
        "helmet": hat_helmet_up, "headphones": hat_headphones}
EXTRAS = {"scarf": extra_scarf, "satchel": extra_satchel, "backpack": extra_backpack, "vials": extra_vials, "pauldrons": extra_pauldrons,
          "thrusters": extra_thrusters, "wrench_back": extra_wrench_back}
TOOLS = {"lantern": tool_lantern, "staff": tool_staff, "pole_lantern": tool_pole_lantern, "gauntlet": tool_gauntlet, "wrench": tool_wrench,
         "scanner": tool_scanner, "holo": tool_holo}


# ------------------------------------------------------------------ compose one view
def draw(S, view="f") -> Sprite:
    sp = Sprite(W, H)
    set_off(0)
    sp.blob_shadow(16.4, 49.6, 9.2, 2.3)
    extras = [e for e in S["extras"] if e in EXTRAS]
    hat = S["hat"] if S["hat"] in HATS else None
    # layer order differs by view: items "behind" the body first
    behind = ("backpack", "thrusters", "wrench_back") if view in ("f", "s") else ()
    for e in extras:
        if e in behind and view == "s":
            set_off(UPPER_LIFT)
            EXTRAS[e](sp, S, view)
    set_off(UPPER_LIFT)
    if S["tool"] in ("staff", "pole_lantern") and view != "f":
        TOOLS[S["tool"]](sp, S, view)
    set_off(LEG_DROP)
    draw_legs(sp, S, view)
    set_off(UPPER_LIFT)
    draw_torso(sp, S, view)
    draw_belt(sp, S, view)
    if view == "b":
        draw_arms(sp, S, view)
        for e in extras:
            if e not in ("scarf",):
                EXTRAS[e](sp, S, view)
        draw_head(sp, S, view)
        draw_hair(sp, S, view)
        if "scarf" in extras:
            EXTRAS["scarf"](sp, S, view)
        if hat:
            HATS[hat](sp, S, view)
        if S["tool"] and S["tool"] not in ("staff", "pole_lantern"):
            TOOLS[S["tool"]](sp, S, view)
    else:
        draw_arms(sp, S, view)
        for e in extras:
            if e not in behind and e != "scarf":
                EXTRAS[e](sp, S, view)
        if view == "f":
            for e in extras:
                if e == "backpack":
                    EXTRAS[e](sp, S, view)
        draw_head(sp, S, view)
        draw_face(sp, S, view)
        draw_hair(sp, S, view)
        if "scarf" in extras:
            EXTRAS["scarf"](sp, S, view)
        if hat:
            HATS[hat](sp, S, view)
        if S["tool"]:
            if S["tool"] in ("staff", "pole_lantern") and view == "f":
                TOOLS[S["tool"]](sp, S, view)
            elif S["tool"] not in ("staff", "pole_lantern"):
                TOOLS[S["tool"]](sp, S, view)
    set_off(0)
    sp.outline(0.55, color=None)
    return sp


# ------------------------------------------------------------------ the concepts
DESIGNS = {
    "scout": spec(
        name="Rift Scout", tag="The current explorer, grown up: field jacket with glowing seams, brass goggles, a Pulse Lamp.",
        skin="#e4a98a", hair="#7a4a2e", hair_style="swept", eyes="#3a8fb7", top="#2f9b63", top_style="jacket", trim="#f0b94a", under="#e9e2d0",
        pants="#34407c", pants_style="cargo", boots="#a8693f", belt="#6a4a30", hat="goggles_forehead", extras=("seams", "satchel"),
        tool="lantern", tool_col="#f6c444", glow="#7ff3ff"),
    "wanderer": spec(
        name="Shard Wanderer", tag="A hooded travel cloak lined in teal, a crystal-tipped staff. Quiet, mysterious, a little ominous.",
        skin="#d9b9a2", hair="#d8dde8", hair_style="messy", eyes="#a46bff", top="#3b3a8c", top_style="cloak", trim="#2fd0c0", under="#2b2a5c",
        pants="#241f45", pants_style="cuffed", boots="#3a2f55", hat="hood", extras=("scarf",), scarf="#2fd0c0", tool="staff", tool_col="#b47ee6",
        glove="#d9b9a2", glow="#b47ee6"),
    "mechanic": spec(
        name="Undercity Mechanic", tag="Messy hair, welding goggles, an orange work vest and a steel gauntlet. Fixes things by hitting them (gently).",
        skin="#c98d63", hair="#d9a441", hair_style="messy", eyes="#6a8a3a", top="#f08a2a", top_style="vest", trim="#8b94a6", under="#5d6578",
        pants="#5a4636", pants_style="baggy", boots="#4a3c34", sole="#c9c2b4", belt="#3a3040", hat="goggles_eyes", extras=("backpack", "wrench_back"),
        pack="#6b7a96", tool="gauntlet", tool_col="#f3c24f", glow="#6af0ff"),
    "drifter": spec(
        name="Frontier Drifter", tag="Wide-brim hat, rust-red duster coat, a bandolier of glowing vials and a lamp on a pole.",
        skin="#a8714f", hair="#1f1a26", hair_style="crop", eyes="#4a3a2a", top="#b5502e", top_style="coat", trim="#e0b25a", under="#3a2f40",
        pants="#3a3550", pants_style="cuffed", boots="#4a3426", hat="brim", extras=("scarf", "vials"), scarf="#2fa59c", tool="pole_lantern", hat_col="#3b8a86",
        tool_col="#ffcf66", glow="#7ff3ff", glove="#a8714f"),
    "diver": spec(
        name="Void Diver", tag="A slim white-and-blue suit, helmet visor flipped up, shoulder plates, a pulse scanner. Sci-fi first.",
        skin="#e9c7a8", hair="#1d3a4a", hair_style="side", eyes="#2a9ad6", top="#e4ebf5", top_style="suit", trim="#2a6fb0", under="#2a6fb0",
        pants="#e4ebf5", pants_style="cuffed", boots="#2a6fb0", sole="#2a2f4a", belt="#2a6fb0", hat="helmet", extras=("pauldrons", "thrusters"),
        tool="scanner", tool_col="#7ff3ff", glow="#59e8ff", glove="#e4ebf5"),
    "runner": spec(
        name="Prompt Runner", tag="Coral hoodie, big headphones and a wrist hologram. Looks like someone you'd sit next to in class.",
        skin="#8a5a3c", hair="#16121c", hair_style="curly", eyes="#3a2a2a", top="#e8604a", top_style="hoodie", trim="#2b2a3a", under="#f3efe6",
        pants="#2b2a3a", pants_style="baggy", boots="#f3efe6", sole="#e8604a", belt=None, hat="headphones", extras=(), tool="holo", tool_col="#59e8ff",
        glow="#59e8ff", glove="#8a5a3c"),
}
