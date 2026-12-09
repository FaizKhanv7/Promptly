"""Pixel-art shading toolkit (NumPy + Pillow only).

Everything here is resolution independent and nearest-neighbour only:
  * make_ramp()      hue-shifted colour ramps (shadows cooler, lights warmer)
  * tnoise()/fbm()   seamless (periodic) value noise
  * shade_idx()      inflate-and-light a mask: top-left light, ramp indices out
  * Sprite           a small RGBA canvas with fill / shade / bevel / outline
Light always comes from the TOP-LEFT.
"""
from __future__ import annotations

import colorsys
import numpy as np
from PIL import Image, ImageDraw

# --------------------------------------------------------------------------- dither
def _bayer(n):
    m = np.array([[0]])
    while m.shape[0] < n:
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return m


B4 = (_bayer(4) + 0.5) / 16 - 0.5   # values in (-0.5, 0.5)
B8 = (_bayer(8) + 0.5) / 64 - 0.5


def bayer(shape, ox=0, oy=0, n=4):
    h, w = shape
    ys = (np.arange(h) + oy)[:, None]
    xs = (np.arange(w) + ox)[None, :]
    m = B4 if n == 4 else B8
    return m[ys % n, xs % n]


# --------------------------------------------------------------------------- colour
COOL, WARM = 0.70, 0.12          # hue targets (violet-blue shadows, yellow lights)


def hx(c):
    if isinstance(c, (tuple, list)):
        return tuple(int(v) for v in c[:3])
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def to_hsv(rgb):
    return colorsys.rgb_to_hsv(*(v / 255 for v in rgb[:3]))


def from_hsv(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h % 1.0, min(max(s, 0), 1), min(max(v, 0), 1))
    return (int(round(r * 255)), int(round(g * 255)), int(round(b * 255)))


def toward(h, target, f):
    d = ((target - h + 0.5) % 1.0) - 0.5
    return (h + d * f) % 1.0


class Ramp:
    """Ordered dark -> light colours. ramp[i] clamps; ramp.arr is an (n,4) LUT."""

    def __init__(self, colors):
        self.c = [tuple(hx(c)) for c in colors]
        self.n = len(self.c)
        self.arr = np.array([(*c, 255) for c in self.c], np.uint8)

    def __getitem__(self, i):
        return self.c[max(0, min(self.n - 1, int(i)))]

    def __len__(self):
        return self.n


def make_ramp(base, n=5, dark=0.58, light=0.42, cool=0.16, warm=0.10,
              sat_dark=0.18, sat_light=0.30):
    """Build an n-tone ramp around `base` (the middle tone).

    Shadows lose value, gain saturation and slide toward violet-blue; lights gain
    value, lose saturation and slide toward warm yellow. Never plain RGB scaling.
    """
    h, s, v = to_hsv(hx(base))
    mid = (n - 1) / 2
    out = []
    for i in range(n):
        t = (i - mid) / mid
        if t < 0:
            k = -t
            out.append(from_hsv(toward(h, COOL, cool * k), s * (1 + sat_dark * k), v * (1 - dark * k)))
        else:
            out.append(from_hsv(toward(h, WARM, warm * t), s * (1 - sat_light * t), v + (1 - v) * light * t))
    return Ramp(out)


def jitter_ramp(ramp, rng, dh=0.012, dv=0.05):
    """Slightly different tones per sprite so repeated species never look cloned."""
    dh_, dv_ = rng.uniform(-dh, dh), rng.uniform(-dv, dv)
    out = []
    for c in ramp.c:
        h, s, v = to_hsv(c)
        out.append(from_hsv(h + dh_, s, v * (1 + dv_)))
    return Ramp(out)


_DARK_CACHE = {}


def ink_of(rgb, amount=0.34):
    """Outline colour for a neighbour colour: much darker, shifted cool."""
    key = (tuple(rgb[:3]), amount)
    if key not in _DARK_CACHE:
        h, s, v = to_hsv(rgb)
        _DARK_CACHE[key] = from_hsv(toward(h, COOL, 0.16), min(1, s * 1.05 + 0.04), v * amount)
    return _DARK_CACHE[key]


# --------------------------------------------------------------------------- noise
def tnoise(w, h, cx, cy, seed):
    """Periodic value noise in 0..1: wraps cleanly at (w, h)."""
    rng = np.random.default_rng(seed)
    lat = rng.random((cy, cx))
    ys = np.arange(h) * cy / h
    xs = np.arange(w) * cx / w
    y0 = np.floor(ys).astype(int)
    x0 = np.floor(xs).astype(int)
    fy = ys - y0
    fx = xs - x0
    fy = (fy * fy * (3 - 2 * fy))[:, None]
    fx = (fx * fx * (3 - 2 * fx))[None, :]
    y1 = (y0 + 1) % cy
    x1 = (x0 + 1) % cx
    y0 %= cy
    x0 %= cx
    a = lat[y0][:, x0]
    b = lat[y0][:, x1]
    c = lat[y1][:, x0]
    d = lat[y1][:, x1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(w, h, cx, cy, seed, octaves=3, gain=0.5):
    out = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        out += amp * tnoise(w, h, cx * 2 ** o, cy * 2 ** o, seed * 31 + o * 7)
        tot += amp
        amp *= gain
    return out / tot


# --------------------------------------------------------------------------- masks
def poly_m(w, h, pts):
    im = Image.new("L", (w, h), 0)
    ImageDraw.Draw(im).polygon([(int(round(x)), int(round(y))) for x, y in pts], fill=1)
    return np.array(im, bool)


def ell_m(w, h, cx, cy, rx, ry):
    yy, xx = np.mgrid[0:h, 0:w]
    return ((xx + 0.5 - cx) / max(rx, 0.01)) ** 2 + ((yy + 0.5 - cy) / max(ry, 0.01)) ** 2 <= 1.0


def rect_m(w, h, x0, y0, x1, y1):
    m = np.zeros((h, w), bool)
    m[max(0, int(y0)):max(0, int(y1)), max(0, int(x0)):max(0, int(x1))] = True
    return m


def line_m(w, h, pts, width=1):
    im = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(im)
    width = max(1, int(round(width)))
    pts = [(int(round(x)), int(round(y))) for x, y in pts]
    d.line(pts, fill=1, width=width)
    if width > 2:                       # round the joints
        r = width // 2
        for x, y in pts:
            d.ellipse((x - r, y - r, x + r, y + r), fill=1)
    return np.array(im, bool)


def _pad(m):
    return np.pad(m, 1)


def erode(m, diag=False):
    p = _pad(m)
    r = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    if diag:
        r &= p[:-2, :-2] & p[:-2, 2:] & p[2:, :-2] & p[2:, 2:]
    return r


def dilate(m, diag=False):
    p = _pad(m)
    r = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    if diag:
        r |= p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
    return r


def shift(m, dx, dy):
    """Shift a 2D array by (dx, dy), filling with False/0."""
    out = np.zeros_like(m)
    h, w = m.shape[:2]
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    out[yd, xd] = m[ys, xs]
    return out


def dist_in(mask):
    """Approximate (octagonal) distance to the outside, in pixels, for pixels inside."""
    d = np.zeros(mask.shape, np.float32)
    cur = mask.copy()
    diag = False
    while cur.any():
        d += cur
        cur = erode(cur, diag)
        diag = not diag
    return d


def blur3(a):
    p = np.pad(a, 1, mode="edge")
    return (p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:] + p[1:-1, :-2] + p[1:-1, 1:-1] +
            p[1:-1, 2:] + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]) / 9.0


LIGHT = np.array([-0.52, -0.62, 0.59])          # points toward the light (top-left, up)
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def shade_idx(mask, lo, hi, dome=1.0, radius=None, gain=2.2, bias=0.0, dither=0.35,
              field=None, ox=0, oy=0, profile=0.5):
    """Inflate `mask` into a dome and light it from the top-left.

    Returns an int array of ramp indices in [lo, hi]. The lit rim (top-left) lands
    on `hi`, the far rim (bottom-right) on `lo`, the flat centre in the middle.
    """
    d = dist_in(mask)
    r = radius or max(float(d.max()), 1.0)
    height = r * dome * np.clip(d / r, 0, 1) ** profile
    height = blur3(height)
    gy, gx = np.gradient(height)
    ln = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / np.sqrt(gx * gx + gy * gy + 1)
    s = np.clip((ln - LIGHT[2]) * gain, -1, 1)
    mid = (lo + hi) / 2
    pos = mid + s * (hi - mid) + bias
    if field is not None:
        pos = pos + field
    if dither:
        pos = pos + dither * bayer(mask.shape, ox, oy)
    return np.clip(np.floor(pos + 0.5), lo, hi).astype(np.int16)


# --------------------------------------------------------------------------- sprite
def c4(c, a=255):
    c = tuple(c)
    return (*c[:3], c[3] if len(c) > 3 else a)


class Sprite:
    """RGBA canvas. Masks are (h, w) bool arrays; colours are (r,g,b) tuples."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)

    # drawing -----------------------------------------------------------------
    def fill(self, mask, color):
        self.a[mask] = c4(color)

    def paint(self, mask, idx, ramp):
        cols = ramp.arr[np.clip(idx, 0, ramp.n - 1)]
        self.a[mask] = cols[mask]

    def shade(self, mask, ramp, lo=0, hi=None, **kw):
        hi = ramp.n - 1 if hi is None else hi
        self.paint(mask, shade_idx(mask, lo, hi, **kw), ramp)

    def solid(self):
        return self.a[..., 3] == 255

    def px(self, x, y, color):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[int(y), int(x)] = c4(color)

    def rect(self, x0, y0, x1, y1, color):
        self.fill(rect_m(self.w, self.h, x0, y0, x1, y1), color)

    def poly(self, pts, color):
        self.fill(poly_m(self.w, self.h, pts), color)

    def ellipse(self, cx, cy, rx, ry, color):
        self.fill(ell_m(self.w, self.h, cx, cy, rx, ry), color)

    def line(self, pts, color, width=1):
        self.fill(line_m(self.w, self.h, pts, width), color)

    def bevel(self, mask, hi, lo, depth=1):
        """1px highlight on top/left inner edges, shadow on bottom/right inner edges."""
        up = mask & ~shift(mask, 0, depth)
        left = mask & ~shift(mask, depth, 0)
        dn = mask & ~shift(mask, 0, -depth)
        rt = mask & ~shift(mask, -depth, 0)
        self.fill(dn | rt, lo)
        self.fill(up | left, hi)

    def stamp(self, other, x, y):
        """Alpha-composite another Sprite (or PIL image) at integer x, y."""
        im = other.image() if isinstance(other, Sprite) else other
        base = self.image()
        base.alpha_composite(im, (int(x), int(y)))
        self.a = np.array(base)

    # post --------------------------------------------------------------------
    def outline(self, amount=0.34, color=None, include_diag=False):
        """Selective outline: ring pixels take a dark, cool version of their neighbour."""
        solid = self.solid()
        ring = dilate(solid, include_diag) & ~solid
        if not ring.any():
            return
        p = np.pad(self.a.astype(np.int32), ((1, 1), (1, 1), (0, 0)))
        sp = np.pad(solid, 1)
        offs = [(0, -1), (0, 1), (-1, 0), (1, 0)]
        if include_diag:
            offs += [(-1, -1), (1, -1), (-1, 1), (1, 1)]
        acc = np.zeros((self.h, self.w, 3), np.int32)
        cnt = np.zeros((self.h, self.w), np.int32)
        for dx, dy in offs:
            nb = p[1 + dy:1 + dy + self.h, 1 + dx:1 + dx + self.w, :3]
            ok = sp[1 + dy:1 + dy + self.h, 1 + dx:1 + dx + self.w]
            acc += nb * ok[..., None]
            cnt += ok
        ys, xs = np.nonzero(ring)
        for y, x in zip(ys, xs):
            if color is not None:
                col = color
            else:
                mean = tuple(int(v) for v in acc[y, x] // max(cnt[y, x], 1))
                col = ink_of(mean, amount)
            self.a[y, x] = c4(col)

    def drop_shadow(self, mask, alpha=80, color=(22, 18, 44)):
        """Flat, semi-transparent contact shadow (drawn first, under everything)."""
        sh = self.a[..., 3] == 0
        self.a[mask & sh] = (*color, alpha)

    def blob_shadow(self, cx, cy, rx, ry, alpha=84, color=(22, 18, 44)):
        """Ground shadow: solid core with an ordered-dither rim."""
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        d = ((xx + 0.5 - cx) / rx) ** 2 + ((yy + 0.5 - cy) / ry) ** 2
        core = d <= 0.62
        rim = (d > 0.62) & (d <= 1.0) & ((bayer((self.h, self.w), n=4) + 0.5) > (d - 0.62) / 0.38 * 0.9)
        self.a[(core | rim) & (self.a[..., 3] == 0)] = (*color, alpha)

    # io ----------------------------------------------------------------------
    def image(self):
        return Image.fromarray(self.a, "RGBA")

    def copy(self):
        s = Sprite(self.w, self.h)
        s.a = self.a.copy()
        return s


def over(dst: Image.Image, src: Image.Image, x, y):
    dst.alpha_composite(src, (int(x), int(y)))
