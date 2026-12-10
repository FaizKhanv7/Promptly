"""Drawing code for the overworld: terraces with stairs, bridges (towers, cables, under-deck
supports), pipes, labels. Pure functions over the world image; geometry comes from overworld.py."""
from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from .buildings import SHADOW_RGB, quad_uv
from .engine import Sprite, bayer, ell_m, line_m, poly_m, rect_m, shift
from .palette import P

T = 32
STYLES = {
    "wood": dict(deck=P["wood"], dark=P["wood_dark"], cable=(214, 184, 130), trim=P["gold"], stone=P["stone_warm"]),
    "steel": dict(deck=P["metal"], dark=P["metal_dark"], cable=(255, 150, 70), trim=P["orange"], stone=P["stone"]),
    "ice": dict(deck=P["cliff_ice"], dark=P["cliff_ice"], cable=(190, 240, 255), trim=P["glass"], stone=P["cliff_ice"]),
    "stone": dict(deck=P["cliff_sanct"], dark=P["cliff_sanct"], cable=(170, 240, 245), trim=P["crystal_teal"], stone=P["cliff_sanct"]),
    "crystal": dict(deck=P["plum"], dark=P["plum"], cable=(150, 230, 255), trim=P["crystal_teal"], stone=P["cliff_blue"]),
}


def blit(dst, src, x, y):
    x, y = int(x), int(y)
    sx0, sy0 = max(0, -x), max(0, -y)
    sx1, sy1 = min(src.width, dst.width - x), min(src.height, dst.height - y)
    if sx1 > sx0 and sy1 > sy0:
        dst.alpha_composite(src.crop((sx0, sy0, sx1, sy1)), (x + sx0, y + sy0))


# ------------------------------------------------------------------ bridges
def draw_bridge(world, vmask, style, y_tile, x0_tile, x1_tile, rng_seed=1):
    """Horizontal span over void/water: anchored footings, end towers, sagging cables with hangers,
    an under-deck truss and hanging supports. Spans only the void between the two given tiles."""
    S = STYLES[style]
    rng = np.random.default_rng(rng_seed)
    yc = int(y_tile * T + 16)
    xs0, xs1 = int(x0_tile * T), int(x1_tile * T)
    row = vmask[yc, xs0:xs1]
    if row.any():
        xa, xb = xs0 + int(row.argmax()), xs0 + len(row) - int(row[::-1].argmax())
    else:
        xa, xb = xs0, xs1
    xa -= 20
    xb += 20
    L = xb - xa
    pad = 16
    sp = Sprite(L + pad * 2, 150)
    W, H = sp.w, sp.h
    oy = 64                                  # local y of the deck centre line
    d, dk = S["deck"], S["dark"]
    yy, xx = np.mgrid[0:H, 0:W]
    x_a, x_b = pad, pad + L
    # ---- under-deck: truss + hanging supports (drawn first, behind the deck)
    n_sup = max(2, int(L / 70))
    for i in range(n_sup + 1):
        x = int(x_a + 14 + i * (L - 28) / n_sup)
        drop = int(rng.integers(30, 52))
        sp.paint(rect_m(W, H, x - 4, oy + 8, x + 4, oy + 8 + drop), np.where(xx < x - 1, 4, np.where(xx < x + 2, 3, 1)), dk)
        sp.fill(poly_m(W, H, [(x - 4, oy + 8 + drop), (x, oy + 14 + drop), (x + 4, oy + 8 + drop)]), dk[1])
        if i < n_sup:
            x2 = int(x_a + 14 + (i + 1) * (L - 28) / n_sup)
            sp.fill(line_m(W, H, [(x, oy + 12), (x2, oy + 12 + drop - 8)], 2), dk[2])
            sp.fill(line_m(W, H, [(x2, oy + 12), (x, oy + 12 + drop - 8)], 2), dk[1])
    # ---- deck: lit top surface, front face, plank seams
    top = rect_m(W, H, x_a, oy - 12, x_b, oy + 4)
    sp.paint(top, np.where(yy < oy - 8, 5, 4), d)
    for x in range(x_a + 6, x_b, 7):
        sp.fill(top & (xx == x), d[2])
    sp.fill(rect_m(W, H, x_a, oy + 4, x_b, oy + 10), d[1]); sp.fill(rect_m(W, H, x_a, oy + 9, x_b, oy + 10), d[0])
    sp.fill(rect_m(W, H, x_a, oy - 12, x_b, oy - 11), d[5])
    # ---- rails
    for x in range(x_a + 4, x_b, 22):
        sp.fill(rect_m(W, H, x, oy - 24, x + 3, oy - 11), dk[3]); sp.fill(rect_m(W, H, x, oy - 24, x + 1, oy - 11), dk[5])
    sp.fill(line_m(W, H, [(x_a, oy - 22), (x_b, oy - 22)], 1), dk[4])
    # ---- end towers + sagging cables with hangers
    th = 46
    for x in (x_a + 3, x_b - 8):
        sp.paint(rect_m(W, H, x, oy - th, x + 6, oy + 6), np.where(xx < x + 2, 5, np.where(xx < x + 4, 3, 1)), dk)
        sp.fill(rect_m(W, H, x - 2, oy - th - 3, x + 8, oy - th + 1), S["trim"][4]); sp.fill(ell_m(W, H, x + 3, oy - th - 5, 3, 3), S["trim"][5])
    cy0, sag = oy - th + 2, 34
    pts = []
    for x in range(x_a + 6, x_b - 5):
        u = (x - (x_a + x_b) / 2) / ((x_b - x_a) / 2)
        pts.append((x, cy0 + sag * (1 - u * u)))
    sp.fill(line_m(W, H, pts, 1), S["cable"])
    for k, (x, y) in enumerate(pts):
        if k % 11 == 0:
            sp.fill(line_m(W, H, [(x, y), (x, oy - 11)], 1), tuple(int(c * 0.78) for c in S["cable"]))
    # ---- anchor footings on the land at each end
    for x in (x_a - 4, x_b - 12):
        sp.fill(rect_m(W, H, x, oy - 6, x + 16, oy + 12), S["stone"][3]); sp.fill(rect_m(W, H, x, oy - 6, x + 16, oy - 4), S["stone"][5])
        sp.fill(rect_m(W, H, x + 12, oy - 4, x + 16, oy + 12), S["stone"][0])
    sp.outline(0.32)
    if style in ("ice", "stone", "crystal", "steel"):
        from .fx import soft_glow
        for x in (x_a + 6, x_b - 5):
            soft_glow(sp, x, oy - th - 5, 9, 9, S["cable"], 36, tiers=2)
    blit(world, sp.image(), xa - pad, yc - oy + 16)
    return xa, xb


# ------------------------------------------------------------------ pipes
def draw_pipe(world, pts_tiles, width=12, ramp=None, flange=True):
    """Orange industrial pipe along an axis-aligned polyline (tile coords), with shadow, flanges, elbows."""
    ramp = ramp or P["orange"]
    pts = [(int(x * T + 16), int(y * T + 16)) for x, y in pts_tiles]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    pad = width + 10
    x0, y0, x1, y1 = min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad + 10
    sp = Sprite(x1 - x0, y1 - y0)
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    loc = [(x - x0, y - y0) for x, y in pts]
    h = width // 2
    for (ax, ay), (bx, by) in zip(loc, loc[1:]):                       # shadow first
        sp.a[rect_m(W, H, min(ax, bx) - h + 5, min(ay, by) - h + 7, max(ax, bx) + h + 5, max(ay, by) + h + 7) & (sp.a[..., 3] == 0)] = (*SHADOW_RGB.astype(int), 90)
    for (ax, ay), (bx, by) in zip(loc, loc[1:]):
        if ay == by:
            m = rect_m(W, H, min(ax, bx), ay - h, max(ax, bx), ay + h)
            tone = np.where(yy < ay - h + 3, 5, np.where(yy < ay - 1, 4, np.where(yy < ay + h - 3, 3, 1)))
        else:
            m = rect_m(W, H, ax - h, min(ay, by), ax + h, max(ay, by))
            tone = np.where(xx < ax - h + 3, 5, np.where(xx < ax - 1, 4, np.where(xx < ax + h - 3, 3, 1)))
        sp.paint(m, tone, ramp)
    for (x, y) in loc[1:-1]:                                           # elbows
        e = ell_m(W, H, x, y, h + 1, h + 1)
        sp.paint(e, np.where(xx - x + yy - y < -2, 5, np.where(xx - x + yy - y < 3, 3, 1)), ramp)
    if flange:
        for (ax, ay), (bx, by) in zip(loc, loc[1:]):
            n = max(1, int(np.hypot(bx - ax, by - ay) // 56))
            for k in range(1, n + 1):
                fx, fy = ax + (bx - ax) * k / (n + 1), ay + (by - ay) * k / (n + 1)
                if ay == by:
                    sp.fill(rect_m(W, H, fx - 2, fy - h - 2, fx + 3, fy + h + 2), ramp[5]); sp.fill(rect_m(W, H, fx + 1, fy - h - 2, fx + 3, fy + h + 2), ramp[1])
                else:
                    sp.fill(rect_m(W, H, fx - h - 2, fy - 2, fx + h + 2, fy + 3), ramp[5]); sp.fill(rect_m(W, H, fx - h - 2, fy + 1, fx + h + 2, fy + 3), ramp[1])
    sp.outline(0.30)
    blit(world, sp.image(), x0, y0)


# ------------------------------------------------------------------ terraces
def draw_terrace(wa, poly_px, height, ramp, stairs_px=(), warm=0.09):
    """Raise a plateau: lit top, rock face below its south edge (strata, cracks, lip), a cast shadow on the
    lower ground to the lower-right, and stairs where a route climbs. Operates on the RGBA array."""
    H, W = wa.shape[:2]
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon(poly_px, fill=255)
    m = np.array(im) > 0
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = max(0, ys.min() - 2), min(H, ys.max() + height * 3), max(0, xs.min() - 4), min(W, xs.max() + 4 + height)
    mm = m[y0:y1, x0:x1]
    h_, w_ = mm.shape
    D = np.zeros((h_, w_), np.int32)
    for k in range(1, height + 1):
        newly = shift(mm, 0, k) & ~mm & (D == 0)
        D[newly] = k
    face = D > 0
    ratio = D / float(height)
    xs_ = np.arange(w_)[None, :] + x0
    strata = ((D + (xs_ // 17) * 3) % 7) == 0
    crack = (((xs_ + D // 8) * 7919) % 23) == 0
    var = ((xs_ // 5) * 7 + (D // 6) * 13) % 5
    idx = np.floor(4.4 - 3.2 * ratio + 0.5).astype(int) + np.where(var == 0, -1, np.where(var == 4, 1, 0))
    idx = np.where(strata, idx - 1, idx)
    idx = np.where(crack, idx - 2, idx)
    idx = np.where(D <= 2, idx - 2, idx)
    sub = wa[y0:y1, x0:x1]
    sub[face] = ramp.arr[np.clip(idx, 0, ramp.n - 1)][face]
    # lit top + rim
    top = mm
    rgb = sub[..., :3].astype(np.float32)
    front = top & ~shift(top, 0, -1)                                   # south lip catches the light
    west = top & ~shift(top, 1, 0)
    east = top & ~shift(top, -1, 0)
    rgb[front] = rgb[front] * 0.45 + np.array((255, 244, 214), np.float32) * 0.55
    rgb[west] = rgb[west] * 0.75 + np.array((255, 240, 205), np.float32) * 0.25
    rgb[east] = rgb[east] * 0.8 + SHADOW_RGB * 0.2
    # cast shadow onto the lower ground (down-right), dithered
    sh = np.zeros((h_, w_), bool)
    S = int(height * 0.9)
    for k in range(height + 1, height + S):
        sh |= shift(mm, int((k - height) * 0.55), k)
    sh &= ~mm & ~face
    bay = bayer((h_, w_), n=8) + 0.5
    dist = np.zeros((h_, w_))
    for k in range(S, 0, -1):
        dist[shift(mm, int(k * 0.55), height + k) & ~mm & ~face] = k
    amt = np.clip(1 - dist / max(S, 1), 0, 1) * 0.5
    keep = sh & (bay < amt * 1.6) | (sh & (dist < S * 0.4))
    rgb[keep] = rgb[keep] * 0.62 + SHADOW_RGB * 0.38
    sub[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    # stairs
    for sx in stairs_px:
        col = np.nonzero(m[:, int(sx)])[0]
        if len(col) == 0:
            continue
        ey = int(col.max())
        n = max(3, height // 6)
        sh_ = height / n
        for j in range(n):
            yy0 = int(ey + j * sh_)
            wa[yy0:int(yy0 + sh_ + 1), int(sx) - 30:int(sx) + 30] = (*ramp[3], 255)
            wa[yy0:yy0 + 2, int(sx) - 30:int(sx) + 30] = (*ramp[5], 255)
            wa[int(yy0 + sh_ - 1):int(yy0 + sh_ + 1), int(sx) - 30:int(sx) + 30] = (*ramp[1], 255)
        wa[ey:ey + height + 2, int(sx) - 34:int(sx) - 30] = (*ramp[1], 255)
        wa[ey:ey + height + 2, int(sx) + 30:int(sx) + 34] = (*ramp[0], 255)


# ------------------------------------------------------------------ labels
def label_image(img, labels, size=22):
    """labels: [(text, (x_px, y_px), kind)] kind: zone | side | place | route"""
    out = img.convert("RGBA").copy()
    d = ImageDraw.Draw(out)
    f = {"zone": ImageFont.load_default(size=size + 4), "side": ImageFont.load_default(size=size + 4),
         "place": ImageFont.load_default(size=size - 4), "route": ImageFont.load_default(size=size - 6)}
    col = {"zone": (255, 232, 160), "side": (150, 240, 255), "place": (255, 255, 255), "route": (255, 190, 140)}
    for text, (x, y), kind in labels:
        font = f[kind]
        w = d.textlength(text, font=font)
        pad = 6
        d.rectangle((x - w / 2 - pad, y - 4, x + w / 2 + pad, y + font.size + 6), fill=(12, 10, 26, 214), outline=col[kind])
        d.text((x - w / 2, y), text, font=font, fill=col[kind])
    return out.convert("RGB")


# ------------------------------------------------------------------ Undercity floor + belts
def draw_hazard_rect(world, x0, y0, x1, y1, border=6):
    """A painted loading bay: steel floor plates inside an orange/black hazard border. Cells, inclusive."""
    px0, py0, px1, py1 = x0 * T, y0 * T, (x1 + 1) * T, (y1 + 1) * T
    sp = Sprite(px1 - px0, py1 - py0)
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    outer = rect_m(W, H, 0, 0, W, H)
    inner = rect_m(W, H, border, border, W - border, H - border)
    st = ((xx + yy) // 5) % 2 == 0
    sp.fill(outer & ~inner & st, P["orange"][3])
    sp.fill(outer & ~inner & ~st, P["ink"][1])
    plate = np.where((((xx - border) // T + (yy - border) // T) % 2) == 0, 2, 1)
    sp.paint(inner, plate, P["metal_dark"])
    seam = inner & ((((xx - border) % T) == 0) | (((yy - border) % T) == 0))
    sp.fill(seam, P["metal_dark"][0])
    for cx_ in range(border + 8, W - border, T):                         # rivets on the seams
        for cy_ in range(border + 8, H - border, T):
            sp.px(cx_, cy_, P["metal"][4])
    sp.fill(rect_m(W, H, 0, 0, W, 2), P["ink"][0]); sp.fill(rect_m(W, H, 0, H - 2, W, H), P["ink"][0])
    blit(world, sp.image(), px0, py0)


def draw_assembly_floor(world, cx_cell, cy_cell, r_cells, centrepiece=None):
    """The Assembly Floor: a round steel plate with a hazard ring, radial gratings and a big gear on it."""
    R = int(r_cells * T)
    c = R + 6
    sp = Sprite(2 * c, 2 * c)
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.hypot(xx - c, yy - c)
    ang = np.arctan2(yy - c, xx - c)
    disc = d <= R
    ring = disc & (d > R - 10)
    plate = disc & ~ring
    st = ((xx + yy) // 5) % 2 == 0
    sp.fill(ring & st, P["orange"][3]); sp.fill(ring & ~st, P["ink"][1])
    sector = (np.floor((ang + np.pi) / (np.pi / 12)).astype(int)) % 2
    tone = np.where(sector == 0, 2, 1)
    tone = np.where(plate & ((np.abs(d - R * 0.74) < 1.2) | (np.abs(d - R * 0.46) < 1.2)), 0, tone)   # concentric seams
    sp.paint(plate, tone, P["metal_dark"])
    rv = plate & (np.abs(((ang + np.pi) / (np.pi / 12)) % 1 - 0.5) < 0.04) & (d > R * 0.3)
    sp.fill(rv, P["metal_dark"][0])
    sp.fill(disc & (d > R - 2), P["ink"][0])
    sp.fill(disc & (d <= R - 8) & (d > R - 10), P["metal"][3])
    blit(world, sp.image(), cx_cell * T + 16 - c, cy_cell * T + 16 - c)
    if centrepiece is not None:
        blit(world, centrepiece, cx_cell * T + 16 - centrepiece.width // 2, cy_cell * T + 16 - centrepiece.height // 2)


def draw_conveyor(world, pts_cells, width=22, cargo_every=3):
    """A belt between cells: steel side rails, ribbed belt, amber chevrons showing which way it moves, crates riding on it."""
    pts = [(int(x * T + 16), int(y * T + 16)) for x, y in pts_cells]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    pad = width + 14
    x0, y0, x1, y1 = min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad + 8
    sp = Sprite(x1 - x0, y1 - y0)
    W, H = sp.w, sp.h
    yy, xx = np.mgrid[0:H, 0:W]
    loc = [(x - x0, y - y0) for x, y in pts]
    hw = width // 2
    for (ax, ay), (bx, by) in zip(loc, loc[1:]):                         # soft drop shadow
        sp.a[rect_m(W, H, min(ax, bx) - hw - 1, min(ay, by) - hw + 3, max(ax, bx) + hw + 6, max(ay, by) + hw + 7) & (sp.a[..., 3] == 0)] = (*SHADOW_RGB.astype(int), 90)
    for (ax, ay), (bx, by) in zip(loc, loc[1:]):
        horiz = ay == by
        lo_x, hi_x, lo_y, hi_y = min(ax, bx), max(ax, bx), min(ay, by), max(ay, by)
        if horiz:
            rail = rect_m(W, H, lo_x - hw - 2, ay - hw - 3, hi_x + hw + 2, ay + hw + 3)
            belt = rect_m(W, H, lo_x - hw, ay - hw, hi_x + hw, ay + hw)
            sp.paint(rail, np.where(yy < ay - hw, 5, np.where(yy > ay + hw - 1, 1, 3)), P["metal"])
            sp.paint(belt, np.where(((xx - lo_x) // 4) % 2 == 0, 2, 1), P["ink"])
            sp.fill(belt & (yy < ay - hw + 2), P["ink"][0])
        else:
            rail = rect_m(W, H, ax - hw - 3, lo_y - hw - 2, ax + hw + 3, hi_y + hw + 2)
            belt = rect_m(W, H, ax - hw, lo_y - hw, ax + hw, hi_y + hw)
            sp.paint(rail, np.where(xx < ax - hw, 5, np.where(xx > ax + hw - 1, 1, 3)), P["metal"])
            sp.paint(belt, np.where(((yy - lo_y) // 4) % 2 == 0, 2, 1), P["ink"])
            sp.fill(belt & (xx < ax - hw + 2), P["ink"][0])
    for i, ((ax, ay), (bx, by)) in enumerate(zip(loc, loc[1:])):         # chevrons and cargo along every segment
        L = max(abs(bx - ax), abs(by - ay))
        dx, dy = (np.sign(bx - ax), np.sign(by - ay))
        px_, py_ = -dy, dx
        for k, s in enumerate(range(24, int(L) - 8, 36)):
            cx, cy = ax + dx * s, ay + dy * s
            ch = [(cx + dx * -4 + px_ * -7, cy + dy * -4 + py_ * -7), (cx + dx * 3, cy + dy * 3), (cx + dx * -4 + px_ * 7, cy + dy * -4 + py_ * 7)]
            sp.fill(line_m(W, H, ch, 2), P["orange"][4])
            if cargo_every and (k + i) % cargo_every == 1:
                bw = 14
                crate = rect_m(W, H, cx - bw // 2, cy - bw // 2 - 3, cx + bw // 2, cy + bw // 2 - 3)
                sp.paint(crate, np.where(yy < cy - bw // 2, 5, np.where(xx < cx, 3, 2)), P["wood"])
                sp.fill(rect_m(W, H, cx - bw // 2, cy - 4, cx + bw // 2, cy - 3), P["wood_dark"][1])
                sp.fill(rect_m(W, H, cx - bw // 2, cy - bw // 2 - 3, cx + bw // 2, cy - bw // 2 - 2), P["wood"][5])
    for (x, y) in (loc[0], loc[-1]):                                     # end rollers
        sp.fill(ell_m(W, H, x, y, hw - 2, hw - 2), P["metal"][2]); sp.fill(ell_m(W, H, x - 1, y - 1, hw - 5, hw - 5), P["metal"][4])
    sp.outline(0.30)
    blit(world, sp.image(), x0, y0)
