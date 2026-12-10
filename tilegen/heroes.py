"""Driftfall hero concepts, v3: each face has its own skull, jaw, ears, brow, eyes, nose and mouth, authored on
a 22x24 px head grid, on a ~3.7-head body with real shoulders, waist, limbs and boots (64x112 px canvas).

Head space: columns 0..21 (centre line between 10 and 11), rows 0..hh-1, chin on the last row.
A design supplies
  hw_pts   (row, half-width) anchors: the skull / cheekbone / jaw outline is interpolated, never an ellipse
  feature generators (brow / eye / nose / mouth / marks) positioned in head space
  hair polygons in head space (hand-cut silhouettes)
and side anchors (back / front edge per row) for the profile.
"""
from __future__ import annotations

import numpy as np

from .engine import Sprite, ell_m, line_m, make_ramp, poly_m, rect_m

W, H = 64, 112
CX = 32
CHIN = 42                  # canvas y of the chin (bottom edge of the last head row)
SH, WAIST, FEET = 47, 70, 108
HC = 11.0                  # head-space centre column (front view)
YY, XX = np.mgrid[0:H, 0:W]
INK = (30, 22, 40)


def E(cx, cy, rx, ry):
    return ell_m(W, H, cx, cy, rx, ry)


def R(x0, y0, x1, y1):
    return rect_m(W, H, x0, y0, x1, y1)


def Pg(pts):
    return poly_m(W, H, pts)


def Ln(pts, w=1):
    return line_m(W, H, pts, w)


def rp(hexcol, n=6, **kw):
    return make_ramp(hexcol, n=n, **kw)


def limb(p0, p1, r0, r1):
    n = int(max(abs(p1[0] - p0[0]), abs(p1[1] - p0[1])) * 2) + 2
    m = np.zeros((H, W), bool)
    for t in np.linspace(0, 1, n):
        m |= E(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, r0 + (r1 - r0) * t, r0 + (r1 - r0) * t)
    return m


def band(sp, m, ramp, base=3, lit=4, dark=2, hi=5, deep=1, lx=0.30, dx=0.70, top=True, bottom=True):
    """Left-lit banding inside one part, rim light on top, dark underside."""
    if not m.any():
        return
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    u = (XX - x0 + 0.5) / max(1, x1 - x0)
    idx = np.full((H, W), base)
    idx = np.where(u < lx, lit, idx)
    idx = np.where(u > dx, dark, idx)
    if top:
        idx = np.where(YY < y0 + 1.5, np.minimum(idx + 1, hi), idx)
    if bottom:
        idx = np.where(YY >= y1 - 1.5, np.maximum(idx - 1, deep), idx)
    sp.paint(m, np.clip(idx, 0, ramp.n - 1), ramp)


def interp(pts, n):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return [float(np.interp(r, xs, ys)) for r in range(n)]


def put(sp, ox, oy, items, cols):
    for c, r, code in items:
        x, y = ox + c, oy + r
        if 0 <= x < W and 0 <= y < H:
            sp.a[y, x] = (*cols[code][:3], 255)


def hpoly(ox, oy, pts):
    return Pg([(ox + x, oy + y) for x, y in pts])


# ------------------------------------------------------------------ feature generators (head space, front)
def eye(c0, r0, w=6, tilt=1, lash=True, flip=False, iris_col=None):
    """Large almond eye (w x 4): dark lid row (outer corner raised by tilt), white corners, a 4px iris with pupil and a
    catch-light, soft lower lid. flip mirrors it for the right-hand eye."""
    out = []
    for i in range(w):
        outer = (i == 0) != flip if w else False
        is_outer = (i == 0) if not flip else (i == w - 1)
        out.append((c0 + i, r0, "E"))
        if is_outer and tilt:
            out.append((c0 + i, r0 - 1, "E"))
    if lash:
        out.append((c0 - 1 if not flip else c0 + w, r0 - tilt, "E"))
    for i in range(w):
        c = c0 + i
        j = i if not flip else w - 1 - i                                  # j: 0 = outer corner .. w-1 = inner corner
        edge = j == 0 or j == w - 1
        if edge:
            out.append((c, r0 + 1, "W")); out.append((c, r0 + 2, "W"))
            continue
        pupil = (j in (w // 2 - 1, w // 2))
        out.append((c, r0 + 1, "J" if j == 1 else "I"))
        out.append((c, r0 + 2, "E" if pupil else "I"))
        out.append((c, r0 + 3, "I"))
        out.append((c, r0 + 4, "N"))
    return out


def brow(c0, r0, w=6, slant=1, thick=1, flip=False, arch=0):
    out = []
    for i in range(w):
        t = i / max(1, w - 1)
        inner = t if not flip else 1 - t                                 # 0 outer .. 1 inner
        r = r0 + int(round(slant * inner)) - (int(round(arch * np.sin(t * np.pi))) if arch else 0)
        for k in range(thick):
            out.append((c0 + i, r + k, "B"))
    return out


def nose(cx, r0, length=5, width=1, tip=True, nostril=2):
    """Bridge shaded lit-left / dark-right, a tip and nostrils. cx = left column of the 2px bridge."""
    out = []
    for r in range(r0, r0 + length):
        out.append((cx, r, "n"))
        out.append((cx + 1, r, "N"))
    if width > 1:
        for r in range(r0 + length - 2, r0 + length):
            out.append((cx - width + 1, r, "n"))
            out.append((cx + width, r, "N"))
    tr = r0 + length
    out.append((cx - width + 1 if width > 1 else cx, tr, "X"))
    out.append((cx + width if width > 1 else cx + 1, tr, "X"))
    if nostril:
        out.append((cx, tr, "X")); out.append((cx + 1, tr, "X"))
    return out


def mouth(cx, r, w=8, style="flat", lip=True):
    out = []
    c0 = int(cx - w / 2)
    for i in range(w):
        dr = 0
        if style == "smirk":
            dr = -1 if i >= w - 2 else 0
        elif style == "smile":
            dr = -1 if (i <= 1 or i >= w - 2) else 0
        elif style == "frown":
            dr = 1 if (i <= 1 or i >= w - 2) else 0
        out.append((c0 + i, r + dr, "M"))
    if lip:
        for i in range(2, w - 2):
            out.append((c0 + i, r + 1, "R"))
    return out


# ------------------------------------------------------------------ head: front
def head_front(sp, D):
    S = D["skin_r"]
    hh = D["hh"]
    ox, oy = CX - 11, CHIN - hh
    hw = interp(D["hw_pts"], hh)
    skull = np.zeros((H, W), bool)
    for r in range(hh):
        if hw[r] <= 0:
            continue
        for c in range(22):
            if abs(c + 0.5 - 11) <= hw[r]:
                skull[oy + r, ox + c] = True
    nk = R(CX - D["neck"], CHIN - 4, CX + D["neck"], SH + 2)
    sp.paint(nk, np.where(XX < CX - 2, 3, 2), S)
    sp.fill(R(CX - D["neck"], CHIN - 1, CX + D["neck"], CHIN + 3) & ~skull, S[1])
    # ears
    for side in (-1, 1):
        for dc, rr in D["ear"]:
            x = ox + (dc if side < 0 else 21 - dc)
            if 0 <= x < W:
                sp.a[oy + rr, x] = (*S[3 if side < 0 else 2][:3], 255)
        for dc, rr in D.get("ear_in", []):
            x = ox + (dc if side < 0 else 21 - dc)
            sp.a[oy + rr, x] = (*S[1][:3], 255)
    idx = np.full((H, W), 3)
    for y in range(H):
        xs = np.nonzero(skull[y])[0]
        if not len(xs):
            continue
        x0, x1 = xs.min(), xs.max()
        for x in xs:
            c, r = x - ox, y - oy
            v = 3
            if x <= x0 + 2 and r >= 5:
                v = 4
            if x >= x1 - 2:
                v = 2
            if r >= hh - 7 and c >= 11:
                v = 2
            if r >= hh - 3:
                v = min(v, 2)
            if 4 <= r <= 8 and 5 <= c <= 10:
                v = 4                                                      # forehead highlight
            if D.get("cheek_hi") and 14 <= r <= 17 and 3 <= c <= 6:
                v = 4
            idx[y, x] = v
    sp.paint(skull, idx, S)
    for key, items in D["feat"].items():
        put(sp, ox, oy, items, D["cols"])
    hm = hair_front(sp, D, ox, oy)
    drop_shadow(sp, hm, skull, S, 2)
    return ox, oy, skull


def drop_shadow(sp, hair_mask, skull, S, n=2):
    """Skin just below the hair is in shadow: contact shadow gives the head depth."""
    for k in range(1, n + 1):
        sh = np.zeros_like(hair_mask)
        sh[k:, :] = hair_mask[:-k, :]
        sp.paint(sh & skull & ~hair_mask, np.full((H, W), 2 if k == 1 else 3), S) if k == 1 else None
    return


def hair_front(sp, D, ox, oy):
    Hr = D["hair_r"]
    allm = np.zeros((H, W), bool)
    for name, (pts, tone) in D["hairp"].items():
        m = hpoly(ox, oy, pts)
        allm |= m
        if tone == "band":
            band(sp, m, Hr, 3, 4, 2, 5, 1, lx=0.28, dx=0.72)
        elif tone == "beard":
            band(sp, m, D["beard_r"], 3, 4, 2, 5, 1, lx=0.28, dx=0.72)
        else:
            sp.fill(m, Hr[tone])
    for pts, tone in D.get("hair_lines", []):
        sp.fill(Ln([(ox + x, oy + y) for x, y in pts], 1) & allm, Hr[tone])
    return allm


# ------------------------------------------------------------------ head: side (faces right, 24 cols)
def head_side(sp, D):
    S = D["skin_r"]
    hh = D["hh"]
    ox, oy = CX - 12, CHIN - hh
    bk = [int(round(v)) for v in interp(D["bk_pts"], hh)]
    fr = [int(round(v)) for v in interp(D["fr_pts"], hh)]
    skull = np.zeros((H, W), bool)
    for r in range(hh):
        if fr[r] <= 0:
            continue
        skull[oy + r, ox + bk[r]: ox + fr[r] + 1] = True
    sp.paint(R(CX - 4, CHIN - 4, CX + 4, SH + 2), np.where(XX < CX - 1, 3, 2), S)
    sp.fill(R(CX - 4, CHIN - 1, CX + 4, CHIN + 3) & ~skull, S[1])
    idx = np.full((H, W), 3)
    for y in range(H):
        xs = np.nonzero(skull[y])[0]
        if not len(xs):
            continue
        r = y - oy
        for x in xs:
            v = 3
            if x >= xs.max() - 2:
                v = 4 if r < hh - 5 else 3
            if x <= xs.min() + 2:
                v = 2
            if r >= hh - 5:
                v = 2 if x < xs.max() - 2 else 3
            idx[y, x] = v
    sp.paint(skull, idx, S)
    for key, items in D["feat_s"].items():
        put(sp, ox, oy, items, D["cols"])
    ec, er = D["ear_s"]
    for dc, rr in D["ear_shape"]:
        put(sp, ox, oy, [(ec + dc, er + rr, "N")], D["cols"])
    put(sp, ox, oy, [(ec + 1, er + 2, "D"), (ec + 1, er + 3, "D")], D["cols"])
    allm = np.zeros((H, W), bool)
    for name, (pts, tone) in D["hairp_s"].items():
        m = hpoly(ox, oy, pts)
        allm |= m
        if tone == "band":
            band(sp, m, D["hair_r"], 3, 4, 2, 5, 1, lx=0.28, dx=0.72)
        elif tone == "beard":
            band(sp, m, D["beard_r"], 3, 4, 2, 5, 1, lx=0.28, dx=0.72)
        else:
            sp.fill(m, D["hair_r"][tone])
    for pts, tone in D.get("hair_lines_s", []):
        sp.fill(Ln([(ox + x, oy + y) for x, y in pts], 1) & allm, D["hair_r"][tone])
    drop_shadow(sp, allm, skull, S, 1)
    return ox, oy, skull


def head_back(sp, D):
    S = D["skin_r"]
    hh = D["hh"]
    ox, oy = CX - 11, CHIN - hh
    hw = interp(D["hw_pts"], hh)
    skull = np.zeros((H, W), bool)
    for r in range(hh):
        for c in range(22):
            if hw[r] > 0 and abs(c + 0.5 - 11) <= hw[r]:
                skull[oy + r, ox + c] = True
    sp.paint(R(CX - D["neck"], CHIN - 5, CX + D["neck"], SH + 2), np.where(XX < CX - 2, 3, 2), S)
    for side in (-1, 1):
        for dc, rr in D["ear"]:
            x = ox + (dc if side < 0 else 21 - dc)
            sp.a[oy + rr, x] = (*S[2][:3], 255)
    Hr = D["hair_r"]
    cap = skull.copy()
    cap[oy + D["back_cut"]:, :] = False
    for name, (pts, tone) in D.get("hairp_b", D["hairp"]).items():
        cap |= hpoly(ox, oy, pts)
    sp.paint(skull & ~cap, np.where(XX < CX, 3, 2), S)
    band(sp, cap, Hr, 3, 4, 2, 5, 1, lx=0.28, dx=0.72)
    sp.fill(cap & (((XX * 3 + YY * 2) % 7) == 0) & (YY > oy + 9), Hr[2])
    for pts, tone in D.get("hair_lines_b", D.get("hair_lines", [])):
        sp.fill(Ln([(ox + x, oy + y) for x, y in pts], 1) & cap, Hr[tone])
    return ox, oy, cap


# ------------------------------------------------------------------ body pieces
KNEE, ANKLE = 89, 100


def legs(sp, D, view):
    P, B, sole = D["pants_r"], D["boots_r"], D["sole_r"]
    style = D["legs"]
    kr = D.get("thigh", 4.2)
    if view == "s":
        far = limb((CX + 1.2, WAIST), (CX + 0.4, KNEE), kr * 0.92, kr * 0.76) | limb((CX + 0.4, KNEE), (CX - 1.6, ANKLE), kr * 0.76, kr * 0.62)
        near = limb((CX - 0.6, WAIST), (CX + 1.8, KNEE), kr, kr * 0.8) | limb((CX + 1.8, KNEE), (CX + 1.0, ANKLE), kr * 0.8, kr * 0.64)
        band(sp, far, P, 2, 3, 1, 4, 0)
        band(sp, near, P, 3, 4, 2, 5, 1)
        bf = Pg([(CX - 4.6, FEET - 10), (CX - 0.5, FEET - 10), (CX + 0.5, FEET - 5), (CX + 7, FEET - 3), (CX + 7, FEET + 0.5), (CX - 5.6, FEET + 0.5)])
        bn = Pg([(CX - 2.4, FEET - 10), (CX + 2.6, FEET - 10), (CX + 3.6, FEET - 5), (CX + 10, FEET - 3), (CX + 10, FEET + 0.5), (CX - 3.4, FEET + 0.5)])
        band(sp, bf, B, 2, 3, 1, 4, 0)
        band(sp, bn, B, 3, 4, 2, 5, 1)
        sp.fill(bn & (YY >= FEET - 2), sole[2]); sp.fill(bf & (YY >= FEET - 2), sole[1])
        return
    for sx in (-1, 1):
        hip = (CX + sx * 4.2, WAIST)
        knee = (CX + sx * 4.6, KNEE)
        ank = (CX + sx * 4.4, ANKLE)
        kr2, ar = (kr + 0.9, kr * 0.9) if style == "baggy" else (kr, kr * 0.72)
        m = limb(hip, knee, kr2, kr2 * 0.88) | limb(knee, ank, kr2 * 0.88, ar)
        band(sp, m, P, 3, 4, 2, 5, 1, lx=0.32, dx=0.7)
        if style in ("slim", "baggy", "work"):
            sp.fill(m & (YY >= 84) & (YY < 89) & (np.abs(XX - knee[0]) < 3.6), P[4] if style == "work" else P[3])
        boot = Pg([(ank[0] - 4.4, FEET - 11), (ank[0] + 4.4, FEET - 11), (ank[0] + 5.8, FEET + 0.5), (ank[0] - 5.8, FEET + 0.5)])
        band(sp, boot, B, 3, 4, 2, 5, 1, lx=0.32, dx=0.68)
        sp.fill(boot & (YY >= FEET - 2), sole[2]); sp.fill(boot & (YY >= FEET - 2) & (XX < ank[0]), sole[3])
        sp.fill(R(ank[0] - 4.4, FEET - 11, ank[0] + 4.4, FEET - 9), B[4])
    sp.fill(R(CX - 0.6, WAIST + 3, CX + 0.6, 88), P[0])


def torso(sp, D, view, sw=11.0, ww=8.0, drop=0):
    T = D["top_r"]
    if view == "s":
        m = Pg([(CX - 5.6, SH - 1), (CX + 5.6, SH - 1), (CX + 5.2, WAIST + drop), (CX - 5.4, WAIST + drop)]) | E(CX, SH + 2, 6.6, 4.0)
    else:
        m = Pg([(CX - sw + 1.5, SH - 1), (CX + sw - 1.5, SH - 1), (CX + ww, WAIST + drop), (CX - ww, WAIST + drop)])
        m |= E(CX - sw + 3.0, SH + 2.0, 4.0, 4.0) | E(CX + sw - 3.0, SH + 2.0, 4.0, 4.0)
    band(sp, m, T, 3, 4, 2, 5, 1, lx=0.3, dx=0.72)
    return m


def arms(sp, D, view, sw=11.0, hang=1.0, hands=True):
    Sl, G = D["sleeve_r"], D["glove_r"]
    if view == "s":
        sh, el, wr = (CX, SH + 3), (CX + 1.0, 57.5), (CX + 2.4, 66.5)
        m = limb(sh, el, 3.8, 3.4) | limb(el, wr, 3.4, 2.9)
        band(sp, m, Sl, 3, 4, 2, 5, 1)
        sp.fill(R(CX - 3, 62, CX + 6, 64), D["cuff_r"][3])
        sp.fill(E(wr[0] + 0.8, 69.6, 3.1, 3.4), G[3]); sp.fill(E(wr[0] - 0.2, 68.8, 1.7, 1.6), G[4])
        return
    for sx in (-1, 1):
        sh = (CX + sx * (sw - 2.0), SH + 3)
        el = (CX + sx * (sw + 0.2 + hang * 0.5), 57.5)
        wr = (CX + sx * (sw + 0.6 + hang * 0.8), 66.5)
        m = limb(sh, el, 4.0, 3.5) | limb(el, wr, 3.5, 2.9)
        band(sp, m, Sl, 3, 4 if sx < 0 else 3, 2, 5, 1)
        sp.fill(R(wr[0] - 3.8, 62, wr[0] + 3.8, 64.2) & m, D["cuff_r"][3])
        if hands:
            sp.fill(E(wr[0], 69.8, 3.2, 3.5), G[3]); sp.fill(E(wr[0] - 0.9, 68.9, 1.7, 1.7), G[4]); sp.fill(E(wr[0] + 1.0, 71.2, 1.5, 1.4), G[2])


# ------------------------------------------------------------------ compose
def draw(D, view="f") -> Sprite:
    sp = Sprite(W, H)
    sp.blob_shadow(CX + 0.8, FEET + 0.5, 16.5, 3.8)
    if D.get("back"):
        D["back"](sp, D, view)
    legs(sp, D, view)
    D["body"](sp, D, view)
    {"f": head_front, "s": head_side, "b": head_back}[view](sp, D)
    if D.get("gear"):
        D["gear"](sp, D, view)
    if D.get("tool"):
        D["tool"](sp, D, view)
    sp.outline(0.60)
    return sp
