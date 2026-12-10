"""A small software renderer for Driftfall creatures: orthographic, depth-buffered, per-pixel lit.

Parts (ellipsoids, tapered chains, bevelled plates) write depth + normals + material id. A final pass shades each
pixel with a warm key light, a cool fill, hemispheric ambient, ambient occlusion from the depth buffer,
screen-space self-shadowing, fake environment reflections, rim light and bloom on emissive parts.
Coordinates are final-pixel units; z grows toward the viewer. Light comes from the top-left-front.
"""
from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

from .engine import make_ramp

PIXEL = True                      # render creatures as pixel art (palette ramps, clusters, outlines) instead of smooth shading
PIX_SIZE = {160: 128, 256: 192}   # design canvas -> pixel canvas
INK = (30, 22, 42)


def rgb(c):
    if isinstance(c, str):
        h = c.lstrip("#")
        if len(h) == 3:
            h = "".join(ch * 2 for ch in h)
        return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    c = tuple(c)
    return tuple(v / 255.0 if max(c) > 1.0 else v for v in c)


def _unit(v):
    v = np.asarray(v, np.float32)
    return v / np.linalg.norm(v)


def _shift(a, dy, dx, fill):
    """out[y, x] = a[y + dy, x + dx]."""
    R, C = a.shape
    out = np.full_like(a, fill)
    ys, yd = (slice(0, R - dy), slice(dy, R)) if dy >= 0 else (slice(-dy, R), slice(0, R + dy))
    xs, xd = (slice(0, C - dx), slice(dx, C)) if dx >= 0 else (slice(-dx, C), slice(0, C + dx))
    out[ys, xs] = a[yd, xd]
    return out


def _vnoise(h, w, seed, scale):
    rng = np.random.default_rng(seed)
    g = rng.random((int(h / scale) + 3, int(w / scale) + 3)).astype(np.float32)
    return np.asarray(Image.fromarray(g, "F").resize((w, h), Image.BICUBIC), np.float32)


def _fbm(h, w, seed, scale, octs=4):
    out = np.zeros((h, w), np.float32)
    tot = 0.0
    for i in range(octs):
        a = 0.5 ** i
        out += a * _vnoise(h, w, seed + i * 7, max(2.0, scale / (2 ** i)))
        tot += a
    out /= tot
    return np.clip((out - out.min()) / max(1e-6, out.max() - out.min()), 0, 1)


# ------------------------------------------------------------------ materials
class Mat:
    """kind: plain fur scale rock metal chitin slime glass wood cloth bone feather skin glow lava eye"""

    def __init__(self, base, kind="plain", spec=None, shine=None, bump=1.0, emis=None, emis_k=0.0, trans=0.0, env=None,
                 rim=1.0, pattern=None, scale=7.0, tip=0.25, **kw):
        self.base = rgb(base)
        self.kind = kind
        d = dict(plain=(0.08, 14, 0.0), fur=(0.05, 8, 0.0), scale=(0.35, 40, 0.12), rock=(0.06, 10, 0.0), metal=(0.85, 55, 0.45),
                 chitin=(0.7, 70, 0.28), slime=(1.0, 90, 0.35), glass=(1.0, 130, 0.5), wood=(0.08, 12, 0.0), cloth=(0.05, 8, 0.0),
                 bone=(0.3, 30, 0.05), feather=(0.08, 12, 0.0), skin=(0.4, 36, 0.12), glow=(0.0, 1, 0.0), lava=(0.1, 10, 0.0), eye=(1.0, 120, 0.35))
        s0, sh0, e0 = d.get(kind, d["plain"])
        self.spec = s0 if spec is None else spec
        self.shine = sh0 if shine is None else shine
        self.env = e0 if env is None else env
        self.bump = bump
        self.emis = rgb(emis) if emis is not None else None
        self.emis_k = emis_k
        self.trans = trans
        self.rim = rim
        self.pattern = pattern
        self.scale = scale
        self.tip = tip
        self.kw = kw
        TEXD = dict(fur=0.95, rock=0.9, feather=0.75, skin=0.5, cloth=0.6, scale=0.15, chitin=0.15, slime=0.25, wood=0.4, bone=0.3, plain=0.35, metal=0.2, glass=0.1, lava=0.5)
        self.tex = kw.get("tex", TEXD.get(kind, 0.3))


# ------------------------------------------------------------------ scene
class Scene:
    def __init__(self, size=160, ss=2, seed=1, rim=(0.62, 0.74, 0.95), amb=((0.5, 0.49, 0.52), (0.24, 0.21, 0.27)), key=(1.0, 0.93, 0.82),
                 contour=0.3, grade=(0.0, 0.0, 0.0), pixel=None):
        self.pixel = PIXEL if pixel is None else pixel
        self.design = size
        if self.pixel:
            size, ss = PIX_SIZE.get(size, int(size * 0.8)), 1
        self.n, self.ss = size, ss
        self.k = size / self.design
        self.f = ss * self.k              # design units -> render pixels
        R = self.R = size * ss
        self.seed = seed
        self.z = np.full((R, R), -1e9, np.float32)
        self.nx = np.zeros((R, R), np.float32)
        self.ny = np.zeros((R, R), np.float32)
        self.nz = np.ones((R, R), np.float32)
        self.u = np.zeros((R, R), np.float32)
        self.v = np.zeros((R, R), np.float32)
        self.mid = np.full((R, R), -1, np.int16)
        self.pid = np.full((R, R), -1, np.int32)
        self._npid = 0
        self.mats: list[Mat] = []
        self.yy, self.xx = np.mgrid[0:R, 0:R].astype(np.float32)
        self.rimc, self.amb, self.keyc, self.contour = np.array(rim, np.float32), amb, np.array(key, np.float32), contour
        self.floor = None
        self.lights: list[tuple] = []
        self._tex = None

    # -- registry
    def _mid(self, m):
        for i, x in enumerate(self.mats):
            if x is m:
                return i
        self.mats.append(m)
        return len(self.mats) - 1

    def _newpid(self):
        self._npid += 1
        return self._npid

    def _stamp(self, sl, m, zz, nx, ny, nz, u, v, mid, pid=0):
        upd = m & (zz > self.z[sl])
        if not upd.any():
            return
        for arr, val in ((self.z, zz), (self.nx, nx), (self.ny, ny), (self.nz, nz), (self.u, u), (self.v, v)):
            a = arr[sl]
            a[upd] = val[upd]
        self.mid[sl][upd] = mid
        self.pid[sl][upd] = pid

    # -- primitives
    def ell(self, cx, cy, cz, rx, ry, rz, mat, rot=0.0, ymax=None, ymin=None, _pid=None):
        ss = self.f
        cx, cy, cz, rx, ry, rz = (v * ss for v in (cx, cy, cz, rx, ry, rz))
        rx, ry, rz = max(rx, 0.7), max(ry, 0.7), max(rz, 0.7)
        pid = self._newpid() if _pid is None else _pid
        b = max(rx, ry) + 2
        x0, x1 = int(max(0, cx - b)), int(min(self.R, cx + b + 1))
        y0, y1 = int(max(0, cy - b)), int(min(self.R, cy + b + 1))
        if x1 <= x0 or y1 <= y0:
            return
        sl = (slice(y0, y1), slice(x0, x1))
        dx, dy = self.xx[sl] + 0.5 - cx, self.yy[sl] + 0.5 - cy
        th = np.radians(rot)
        c, s = np.cos(th), np.sin(th)
        a, bb = dx * c + dy * s, -dx * s + dy * c
        q = 1 - (a / rx) ** 2 - (bb / ry) ** 2
        m = q > 0
        if ymax is not None:
            m &= (self.yy[sl] + 0.5) < ymax * ss
        if ymin is not None:
            m &= (self.yy[sl] + 0.5) > ymin * ss
        sq = np.sqrt(np.where(m, q, 0))
        zz = cz + rz * sq
        nlx, nly, nlz = a / rx ** 2, bb / ry ** 2, sq / rz
        nx, ny = nlx * c - nly * s, nlx * s + nly * c
        ln = np.sqrt(nx ** 2 + ny ** 2 + nlz ** 2) + 1e-9
        self._stamp(sl, m, zz, nx / ln, ny / ln, nlz / ln, a / rx, bb / ry, self._mid(mat), pid)

    def chain(self, pts, r0, r1, mat, rz=None, smooth=True, squash=1.0):
        """Tapered tube through 3D points (x, y, z): a run of spheres, radius r0 -> r1."""
        P = np.array(pts, float)
        if smooth and len(P) >= 3:
            P = _catmull(P)
        seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
        cum = np.concatenate([[0], np.cumsum(seg)])
        total = cum[-1]
        if total <= 0:
            return
        step = max(0.35, min(r0, r1) * 0.28)
        n = int(total / step) + 2
        pid = self._newpid()
        for t in np.linspace(0, total, n):
            i = min(np.searchsorted(cum, t, side="right") - 1, len(seg) - 1)
            f = (t - cum[i]) / max(seg[i], 1e-6)
            p = P[i] + (P[i + 1] - P[i]) * f
            r = r0 + (r1 - r0) * (t / total)
            self.ell(p[0], p[1], p[2], r, r, (rz if rz is not None else r) * squash, mat, _pid=pid)

    def plate(self, poly, z, thick, mat, bevel=3.0, slope=(0.0, 0.0), round_=1.0):
        """A flat shape with a rounded bevel: wings, ears, fins, armour plates. slope tilts it in z per px."""
        ss = self.f
        im = Image.new("L", (self.R, self.R), 0)
        ImageDraw.Draw(im).polygon([(x * ss, y * ss) for x, y in poly], fill=255)
        m = np.asarray(im) > 0
        if not m.any():
            return
        ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        sl = (slice(y0, y1), slice(x0, x1))
        mm = m[sl]
        dist = ndi.distance_transform_edt(np.pad(mm, 1))[1:-1, 1:-1]
        d = np.clip(dist / (bevel * ss), 0, 1)
        h = (z + thick * (1 - (1 - d) ** (1 + round_))) * ss
        X, Y = self.xx[sl], self.yy[sl]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        h = h + slope[0] * (X - cx) + slope[1] * (Y - cy)
        hs = ndi.gaussian_filter(np.where(mm, h, h[mm].min()), 0.8)
        gy, gx = np.gradient(hs)
        nx, ny, nz = -gx, -gy, np.ones_like(gx)
        ln = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
        u = (X - cx) / max(1, (x1 - x0) / 2)
        v = (Y - cy) / max(1, (y1 - y0) / 2)
        self._stamp(sl, mm, h, nx / ln, ny / ln, nz / ln, u, v, self._mid(mat), self._newpid())

    def eye(self, cx, cy, cz, r, iris="#3a8fb7", pupil="round", look=(0.0, 0.0), glow=0.0, sclera="#f2efe6", squash=1.0, lid=None, rot=0.0):
        col = rgb(iris)
        sc = rgb(sclera)

        def pat(c, look=look, col=col, sc=sc, pupil=pupil, glow=glow):
            u, v = c["u"] - look[0], c["v"] - look[1]
            rr = np.sqrt(u ** 2 + v ** 2)
            ang = np.arctan2(v, u)
            streak = 0.78 + 0.22 * np.sin(ang * 22 + c["n2"] * 5)
            iris_m = (rr < 0.62).astype(np.float32)[:, None]
            base = np.array(sc, np.float32)[None] * (0.92 + 0.08 * c["n2"])[:, None]
            ic = np.array(col, np.float32)[None] * streak[:, None] * (0.7 + 0.5 * np.clip(1 - rr / 0.62, 0, 1))[:, None]
            rim = np.clip((rr - 0.5) / 0.12, 0, 1)[:, None]
            ic = ic * (1 - 0.5 * rim)
            out = base * (1 - iris_m) + ic * iris_m
            if pupil == "round":
                pm = (rr < 0.28)
            elif pupil == "slit":
                pm = (np.abs(u) < 0.1) & (np.abs(v) < 0.58)
            elif pupil == "hslit":
                pm = (np.abs(v) < 0.1) & (np.abs(u) < 0.58)
            else:
                pm = np.zeros_like(rr, bool)
            out = np.where(pm[:, None], 0.02, out)
            return out, np.ones(len(rr), np.float32)

        em = None
        m = Mat(sc, "eye", pattern=pat, emis=col if glow else None, emis_k=glow)
        self.ell(cx, cy, cz, r, r * squash, r * 0.92, m, rot)
        hl = Mat((1, 1, 1), "glow", emis=(1, 1, 1), emis_k=1.6, rim=0)
        self.ell(cx - r * 0.34, cy - r * 0.38, cz + r * 0.86, r * 0.2, r * 0.2, r * 0.2, hl)
        self.ell(cx + r * 0.3, cy + r * 0.36, cz + r * 0.8, r * 0.09, r * 0.09, r * 0.09, hl)

    def spike(self, base, tip, r, mat, z=0.0, bend=0.0):
        (x0, y0), (x1, y1) = base, tip
        mid = ((x0 + x1) / 2 + bend, (y0 + y1) / 2, z)
        self.chain([(x0, y0, z), mid, (x1, y1, z)], r, max(0.3, r * 0.08), mat)

    def glow(self, cx, cy, r, color, k=1.0):
        self.lights.append((cx, cy, r, rgb(color), k))

    def shadow(self, cx, cy, rx, ry, alpha=0.5):
        self.floor = (cx, cy, rx, ry, alpha)

    # -- noise textures
    def _textures(self):
        if self._tex is not None:
            return self._tex
        R, ss, sd = self.R, self.ss, self.seed
        rng = np.random.default_rng(sd * 7 + 3)
        white = rng.standard_normal((R, R)).astype(np.float32)
        st = ndi.gaussian_filter(white, (3.2 * ss, 0.5 * ss))
        st = (st - st.mean()) / (st.std() + 1e-6)
        shh = ndi.gaussian_filter(rng.standard_normal((R, R)).astype(np.float32), (0.7 * ss, 6.0 * ss))
        shh = (shh - shh.mean()) / (shh.std() + 1e-6)
        n1 = _fbm(R, R, sd, 16 * ss)
        n2 = _fbm(R, R, sd + 40, 5 * ss, 3)
        g1y, g1x = np.gradient(ndi.gaussian_filter(n1, 1.0 * ss))
        self._tex = dict(st=np.clip(st, -2.5, 2.5) * 0.5, sh=np.clip(shh, -2.5, 2.5) * 0.5, n1=n1, n2=n2, g1x=g1x * ss * 6, g1y=g1y * ss * 6, w=white)
        return self._tex

    # -- shading
    def _surface(self, have, flat=False):
        T = self._textures()
        R = self.R
        A = np.zeros((R, R, 3), np.float32)
        EM = np.zeros((R, R, 3), np.float32)
        SP = np.zeros((R, R), np.float32)
        SH = np.ones((R, R), np.float32)
        EV = np.zeros((R, R), np.float32)
        TR = np.zeros((R, R), np.float32)
        RM = np.ones((R, R), np.float32)
        self._TX = np.zeros((R, R), np.float32)
        nx, ny, nz = self.nx.copy(), self.ny.copy(), self.nz.copy()
        for i in np.unique(self.mid[have]):
            m = self.mats[i]
            sel = self.mid == i
            c = dict(x=self.xx[sel], y=self.yy[sel], u=self.u[sel], v=self.v[sel], nx=nx[sel], ny=ny[sel], nz=nz[sel], z=self.z[sel],
                     st=T["st"][sel], sh=T["sh"][sel], n1=T["n1"][sel], n2=T["n2"][sel], g1x=T["g1x"][sel], g1y=T["g1y"][sel], w=T["w"][sel], ss=self.f)
            a, bx, by, em = _shade_mat(m, c, flat)
            if m.pattern is not None:
                pc, pw = m.pattern(c)
                if flat:
                    a = pc if m.kind == "eye" else np.where((pw > 0.5)[:, None], pc, a)
                else:
                    a = a * (1 - pw[:, None]) + pc * pw[:, None] * (a / np.maximum(np.array(m.base)[None], 1e-3)).mean(1, keepdims=True).clip(0.5, 1.5) if m.kind != "eye" else pc
            A[sel] = a
            if em is not None:
                EM[sel] = em
            if m.emis is not None and m.emis_k:
                EM[sel] += np.array(m.emis, np.float32)[None] * m.emis_k
            nxs, nys, nzs = nx[sel] + bx, ny[sel] + by, nz[sel]
            ln = np.sqrt(nxs ** 2 + nys ** 2 + nzs ** 2) + 1e-9
            nx[sel], ny[sel], nz[sel] = nxs / ln, nys / ln, nzs / ln
            SP[sel], SH[sel], EV[sel], TR[sel], RM[sel] = m.spec, m.shine, m.env, m.trans, m.rim
            self._TX[sel] = m.tex
        return A, EM, SP, SH, EV, TR, RM, nx, ny, nz

    def render(self) -> Image.Image:
        return self.render_pixel() if self.pixel else self.render_cgi()

    def render_cgi(self) -> Image.Image:
        R, ss = self.R, self.f
        have = self.mid >= 0
        out = np.zeros((R, R, 4), np.float32)
        if not have.any():
            return Image.fromarray(out.astype(np.uint8), "RGBA")
        A, EM, SP, SH, EV, TR, RM, nx, ny, nz = self._surface(have)
        zbg = float(self.z[have].min()) - 40
        zb = np.where(have, self.z, zbg).astype(np.float32)
        L = _unit((-0.55, -0.62, 0.56))
        occ = np.zeros((R, R), bool)
        for t in (3, 6, 10, 15, 21, 28, 36, 46):
            k = t * ss * 0.6
            sh = _shift(zb, int(round(L[1] * k)), int(round(L[0] * k)), zbg)
            occ |= sh > zb + L[2] * k + 1.2 * ss
        shadow = ndi.gaussian_filter(occ.astype(np.float32), 1.1 * ss) * have
        ao = np.clip((ndi.gaussian_filter(zb, 5.5 * ss) - zb) / (15.0 * ss), 0, 1)
        ao2 = np.clip((ndi.gaussian_filter(zb, 14 * ss) - zb) / (40.0 * ss), 0, 1)
        ao = np.clip(ao * 0.8 + ao2 * 0.6, 0, 1)
        N = np.stack([nx, ny, nz], -1)
        Lf = _unit((0.65, -0.1, 0.72))
        dk = np.clip(N @ L, 0, 1) * (1 - 0.7 * shadow)
        df = np.clip(N @ Lf, 0, 1)
        up = np.clip(-ny * 0.5 + 0.5, 0, 1)[..., None]
        top, bot = np.array(self.amb[0], np.float32), np.array(self.amb[1], np.float32)
        hemi = bot + (top - bot) * up
        col = A * (hemi * (1 - 0.75 * ao)[..., None] + self.keyc * dk[..., None] * 0.98 + np.array([0.45, 0.55, 0.85], np.float32) * df[..., None] * 0.3)
        Hh = _unit(L + np.array([0, 0, 1.0]))
        sp = SP * np.clip(N @ Hh, 0, 1) ** SH * (1 - 0.9 * shadow) * (1 - 0.5 * ao)
        col += sp[..., None] * self.keyc * 1.2
        r_y = 2 * nz * ny * -1.0 * -1.0
        r_y = 2 * nz * ny
        e = np.clip(-r_y * 0.5 + 0.5, 0, 1)
        envc = np.stack([0.35 + 0.65 * e, 0.4 + 0.6 * e, 0.5 + 0.5 * e], -1) * (0.55 + 0.9 * np.exp(-((e - 0.5) * 7) ** 2))[..., None]
        fres = (1 - np.clip(nz, 0, 1)) ** 2.5
        col += EV[..., None] * (0.3 + 0.9 * fres)[..., None] * envc * (1 - 0.6 * ao)[..., None]
        rimf = (1 - np.clip(nz, 0, 1)) ** 2.3
        side = np.clip(0.45 + nx * 0.6 - ny * 0.35, 0, 1)
        col += (rimf * side * RM * (1 - 0.6 * shadow))[..., None] * self.rimc * 0.55
        col += (TR * (1 - np.clip(nz, 0, 1)) ** 1.4 * 0.9)[..., None] * A * 1.2 * (1 - 0.5 * ao)[..., None]
        col += EM
        # bloom from emissive parts
        lum = EM.max(-1)
        bloom = ndi.gaussian_filter(EM, (3.5 * ss, 3.5 * ss, 0)) * 1.1 + ndi.gaussian_filter(EM, (9 * ss, 9 * ss, 0)) * 1.0
        for (cx, cy, rr, cc, kk) in self.lights:
            d2 = ((self.xx - cx * ss) ** 2 + (self.yy - cy * ss) ** 2) / (rr * ss) ** 2
            bloom += (np.exp(-d2 * 2.6) * kk)[..., None] * np.array(cc, np.float32) * 0.9
        col = col + bloom * (1 - 0.0)
        col = col / (1 + 0.16 * col) * 1.06
        luma = col.mean(-1, keepdims=True)
        col = np.clip(luma + (col - luma) * 1.12, 0, 1)
        luma = col.mean(-1, keepdims=True)
        cool = np.array([-0.03, 0.0, 0.07], np.float32)
        col = np.clip(col + cool * np.clip(1 - luma, 0, 1) ** 1.5, 0, 1)
        if self.contour:
            edge = have & ~ndi.binary_erosion(have, iterations=max(1, int(0.9 * ss)))
            col = np.where(edge[..., None], col * (1 - self.contour), col)
        alpha = have.astype(np.float32)
        ba = np.clip(bloom.max(-1) * 0.8, 0, 0.85)
        alpha = np.maximum(alpha, ba * (1 - have))
        if self.floor:
            fx, fy, frx, fry, fa = self.floor
            d = ((self.xx - fx * ss) / (frx * ss)) ** 2 + ((self.yy - fy * ss) / (fry * ss)) ** 2
            fl = ndi.gaussian_filter(np.clip(1 - d, 0, 1) ** 0.7 * fa, 1.5 * ss)
            fl = fl * (1 - alpha)
            col = np.where((fl > 0)[..., None] & (alpha < 0.01)[..., None], np.array([0.06, 0.04, 0.12], np.float32), col)
            alpha = np.maximum(alpha, fl)
        out[..., :3] = col * alpha[..., None]
        out[..., 3] = alpha
        out = out.reshape(self.n, ss, self.n, ss, 4).mean((1, 3))
        a = out[..., 3:4]
        rgbo = np.where(a > 1e-4, out[..., :3] / np.maximum(a, 1e-4), 0)
        res = np.concatenate([np.clip(rgbo, 0, 1) * 255, np.clip(a, 0, 1) * 255], -1).astype(np.uint8)
        return Image.fromarray(res, "RGBA")


    # ------------------------------------------------------------------ pixel art
    def render_pixel(self, levels=5, ncols=14) -> Image.Image:
        """Shade from the 3D model, then turn it into pixel art: one hue-shifted ramp per colour cluster, banded light,
        isolated-pixel cleanup, selective outlines, single-pixel highlights and dithered glow."""
        R, f = self.R, self.f
        have = self.mid >= 0
        if not have.any():
            return Image.new("RGBA", (R, R))
        A, EM, SP, SH, EV, TR, RM, nx, ny, nz = self._surface(have, flat=True)
        zbg = float(self.z[have].min()) - 40
        zb = np.where(have, self.z, zbg).astype(np.float32)
        L = _unit((-0.55, -0.62, 0.56))
        occ = np.zeros((R, R), bool)
        for t in (3, 6, 10, 15, 21, 28, 36):
            k = t * f * 0.6
            sh = _shift(zb, int(round(L[1] * k)), int(round(L[0] * k)), zbg)
            occ |= sh > zb + L[2] * k + 1.2 * f
        shadow = ndi.gaussian_filter(occ.astype(np.float32), 0.6) * have
        ao = np.clip((ndi.gaussian_filter(zb, 5.5 * f) - zb) / (15.0 * f), 0, 1) * 0.8 + np.clip((ndi.gaussian_filter(zb, 14 * f) - zb) / (40.0 * f), 0, 1) * 0.6
        ao = np.clip(ao, 0, 1)
        N = np.stack([nx, ny, nz], -1)
        dk = np.clip(N @ L, 0, 1) * (1 - 0.8 * (shadow > 0.5))
        df = np.clip(N @ _unit((0.65, -0.1, 0.72)), 0, 1)
        up = np.clip(-ny * 0.5 + 0.5, 0, 1)
        top, bot = np.array(self.amb[0]).mean(), np.array(self.amb[1]).mean()
        I = (bot + (top - bot) * up) * (1 - 0.7 * ao) + 0.95 * dk + 0.12 * df
        tt = np.clip((I - 0.2) / 0.85, 0, 1) ** 0.95
        T_ = self._textures()
        mott = T_["n2"]
        TXa = self._TX
        up_ = mott > (1 - 0.34 * TXa)
        dn_ = mott < 0.30 * TXa
        idx = np.clip((tt * levels).astype(int) + up_.astype(int) - dn_.astype(int), 0, levels - 1)
        Hh = _unit(L + np.array([0, 0, 1.0]))
        spec = SP * np.clip(N @ Hh, 0, 1) ** SH * (1 - shadow)
        hl = (spec > 0.42) & have
        # colour clusters -> ramps
        Am = A[have].mean(0)
        Af = np.where(have[..., None], A, Am[None, None])
        qi = Image.fromarray((np.clip(Af, 0, 1) * 255).astype(np.uint8)).quantize(colors=ncols, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        qa = np.asarray(qi)
        pal = np.array(qi.getpalette()[:ncols * 3], np.uint8).reshape(-1, 3)
        ramps = np.zeros((len(pal), levels, 3), np.float32)
        for i, c in enumerate(pal):
            r = make_ramp("#%02x%02x%02x" % tuple(int(v) for v in c), n=levels, dark=0.52, light=0.34, cool=0.2, warm=0.12)
            for j in range(levels):
                ramps[i, j] = np.array(r[j], np.float32)[:3]
        emm = EM.max(-1)
        emis = (emm > 0.22) & have
        keep = emis | hl
        # clean salt-and-pepper: an isolated tone takes the majority of its neighbours
        key = (qa.astype(np.int32) * levels + idx)
        kp = np.pad(key, 1, mode="edge")
        wins = np.stack([kp[dy:dy + R, dx:dx + R] for dy in range(3) for dx in range(3) if (dy, dx) != (1, 1)], -1)
        same = (wins == key[..., None]).sum(-1)
        vals, cnt = np.unique(wins, return_counts=False), None
        maj = np.zeros_like(key)
        best = np.zeros(key.shape, np.int32)
        for cand in range(8):
            c_ = wins[..., cand]
            n_ = (wins == c_[..., None]).sum(-1)
            upd = n_ > best
            best = np.where(upd, n_, best)
            maj = np.where(upd, c_, maj)
        fix = have & ~keep & (same <= 1) & (best >= 3) & ((maj // levels) == qa)
        idx = np.where(fix, maj % levels, idx)
        col = ramps[qa, idx]
        # emissive pixels: a lit ramp of their own colour (dim edge -> hot core), so glows have volume
        if emis.any():
            ec = np.clip(EM / np.maximum(emm[..., None], 1e-3), 0, 1)
            keyc = np.round(ec * 7).astype(int)
            code = keyc[..., 0] * 64 + keyc[..., 1] * 8 + keyc[..., 2]
            ecol = np.zeros((R, R, 3), np.float32)
            for cc in np.unique(code[emis]):
                m_ = emis & (code == cc)
                r_, g_, b_ = (cc // 64) / 7, ((cc // 8) % 8) / 7, (cc % 8) / 7
                er = make_ramp("#%02x%02x%02x" % (int(r_ * 255), int(g_ * 255), int(b_ * 255)), n=levels, dark=0.35, light=0.5, cool=0.05, warm=0.1)
                ev = np.array([np.array(er[j], np.float32)[:3] for j in range(levels)])
                hot = np.clip(np.where(emm > 1.1, idx + 2, idx + 1), 0, levels - 1)
                ecol[m_] = ev[hot[m_]]
                core = m_ & (emm > 1.3) & (idx >= levels - 2)
                ecol[core] = ecol[core] * 0.45 + 255 * 0.55
            col = np.where(emis[..., None], ecol, col)
        if hl.any():
            col = np.where((hl & ~emis)[..., None], ramps[qa, levels - 1] * 0.6 + 255 * 0.4, col)
        # selective inner lines where a nearer part overlaps a farther one
        line = np.zeros((R, R), bool)
        zp = np.pad(self.z, 1, mode="edge")
        pp = np.pad(self.pid, 1, mode="edge")
        hp = np.pad(have, 1, mode="constant")
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            zn = zp[1 + dy:1 + dy + R, 1 + dx:1 + dx + R]
            pn = pp[1 + dy:1 + dy + R, 1 + dx:1 + dx + R]
            hn = hp[1 + dy:1 + dy + R, 1 + dx:1 + dx + R]
            line |= have & hn & (pn != self.pid) & (zn < self.z - 3.0 * f)
        line &= ~emis
        dark0 = ramps[qa, 0] * 0.8 + np.array(INK, np.float32) * 0.2
        col = np.where(line[..., None], np.where((idx >= 3)[..., None], ramps[qa, 1] * 0.85, dark0), col)
        # silhouette outline: darkest tone of the nearest body colour, pulled toward ink
        ring = ~have & ndi.binary_dilation(have, structure=ndi.generate_binary_structure(2, 1))
        iy, ix = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True)
        src_q = qa[iy, ix]
        src_e = emis[iy, ix]
        ocol = ramps[src_q, 0] * 0.62 + np.array(INK, np.float32) * 0.38
        if emis.any():
            ocol = np.where(src_e[..., None], ecol[iy, ix] * 0.5 + np.array(INK, np.float32) * 0.3, ocol)
        out = np.zeros((R, R, 4), np.float32)
        out[..., :3] = np.where(have[..., None], col, 0)
        out[..., 3] = have * 255.0
        out[ring, :3] = ocol[ring]
        out[ring, 3] = 255.0
        # dithered glow halos (translucent) around emissive parts + lights
        bay = _B4[np.arange(R)[:, None] % 4, np.arange(R)[None, :] % 4] / 16.0
        EMf = np.where(emis[..., None], EM, 0)
        glow = ndi.gaussian_filter(EMf, (2.6 * f, 2.6 * f, 0)) * 1.3 + ndi.gaussian_filter(EMf, (6 * f, 6 * f, 0)) * 1.1
        for (cx, cy, rr, cc, kk) in self.lights:
            d2 = ((self.xx - cx * f) ** 2 + (self.yy - cy * f) ** 2) / (rr * f) ** 2
            glow += (np.exp(-d2 * 2.4) * kk)[..., None] * np.array(cc, np.float32) * 0.9
        gl = glow.max(-1)
        gcol = np.clip(glow / np.maximum(gl[..., None], 1e-3), 0, 1) * 255
        free = out[..., 3] == 0
        show = free & (gl > 0.14 + 0.42 * bay)
        out[show, :3] = gcol[show] * 0.9 + 25
        out[show, 3] = np.where(gl[show] > 0.5, 150, 100)
        if self.floor:
            fx, fy, frx, fry, fa = self.floor
            d = ((self.xx - fx * f) / (frx * f)) ** 2 + ((self.yy - fy * f) / (fry * f)) ** 2
            sh_ = (d < 1) & (out[..., 3] == 0) & (np.clip(1 - d, 0, 1) ** 0.6 * fa * 1.4 > 0.12 + 0.55 * bay)
            out[sh_, :3] = (22, 14, 38)
            out[sh_, 3] = 105
        return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


_B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32)


def _catmull(P, per=8):
    ext = np.vstack([P[0] * 2 - P[1], P, P[-1] * 2 - P[-2]])
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for t in np.linspace(0, 1, per, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1])
    return np.array(out)


def _hex(x, y, s):
    ys = y / (s * 0.8660254)
    row = np.floor(ys)
    xo = x / s + 0.5 * (row % 2)
    col = np.floor(xo)
    fx, fy = (xo - col - 0.5) * 2, (ys - row - 0.5) * 2
    h = (np.sin(row * 12.9898 + col * 78.233) * 43758.5453) % 1.0
    return fx, fy, h


def _shade_mat(m: Mat, c, flat=False):
    """-> albedo (N,3), bump dx, dy (N,), emission (N,3) or None for the pixels in ctx c."""
    base = np.array(m.base, np.float32)[None]
    n1, n2, st, sh = c["n1"], c["n2"], c["st"], c["sh"]
    N = len(n1)
    zero = np.zeros(N, np.float32)
    k = m.kind
    em = None
    if flat:
        return _flat_mat(m, c, base, n1, n2, st, sh)
    if k == "fur":
        t = 1 + 0.26 * st + 0.16 * (n1 - 0.5)
        a = base * t[:, None] * (1 + m.tip * (n2 - 0.5))[:, None]
        bx, by = 0.3 * st * m.bump, 0.12 * (n2 - 0.5) * m.bump
    elif k == "feather":
        t = 1 + 0.22 * st + 0.18 * np.sin(c["y"] * 0.55 / c["ss"] + n1 * 5)
        a = base * t[:, None]
        bx, by = 0.22 * st * m.bump, 0.18 * np.sin(c["y"] * 0.55 / c["ss"] + n1 * 5) * m.bump
    elif k == "scale":
        s = m.scale * c["ss"]
        fx, fy, h = _hex(c["x"], c["y"], s)
        dome = np.clip(1 - 0.6 * (fx ** 2 + fy ** 2), 0.15, 1)
        a = base * (0.62 + 0.5 * dome)[:, None] * (1 + 0.16 * (h - 0.5))[:, None] * (1 + 0.1 * (n2 - 0.5))[:, None]
        bx, by = -fx * 0.45 * m.bump, -fy * 0.45 * m.bump
    elif k == "rock":
        t = 0.62 + 0.75 * n1 + 0.2 * (n2 - 0.5)
        a = base * t[:, None]
        bx, by = c["g1x"] * 0.7 * m.bump + 0.2 * (n2 - 0.5) * m.bump, c["g1y"] * 0.7 * m.bump
    elif k == "metal":
        t = 0.9 + 0.2 * sh
        a = base * t[:, None]
        bx, by = 0.06 * sh * m.bump, 0.14 * sh * m.bump
    elif k in ("chitin", "slime", "glass", "bone", "skin"):
        t = 0.95 + 0.1 * (n1 - 0.5) + (0.07 * (n2 - 0.5) if k in ("skin", "bone") else 0)
        a = base * t[:, None]
        amp = {"skin": 0.12, "bone": 0.1, "glass": 0.05}.get(k, 0.0) * m.bump
        bx, by = amp * (n2 - 0.5), amp * (n1 - 0.5)
    elif k == "wood":
        g = 0.82 + 0.2 * np.sin(c["y"] * 0.55 / c["ss"] + n1 * 7 + n2 * 2)
        a = base * g[:, None] * (1 + 0.2 * (n2 - 0.5))[:, None]
        bx, by = 0.05 * (n2 - 0.5) * m.bump, 0.14 * np.cos(c["y"] * 0.55 / c["ss"] + n1 * 7) * m.bump
    elif k == "cloth":
        w = 0.5 + 0.5 * np.sin(c["x"] * 1.5 / c["ss"]) * np.sin(c["y"] * 1.5 / c["ss"])
        a = base * (0.9 + 0.12 * (n1 - 0.5) + 0.05 * w)[:, None]
        bx, by = (c["g1x"] * 0.9 + 0.06 * (w - 0.5)) * m.bump, c["g1y"] * 0.9 * m.bump
    elif k == "lava":
        cr = np.clip((n1 - 0.46) * 6, 0, 1)
        crack = 1 - np.clip(np.abs(n1 - 0.5) * 18, 0, 1)
        a = base * (0.7 + 0.5 * n2)[:, None]
        em = np.stack([1.0 * crack, 0.42 * crack, 0.08 * crack], -1) * (m.emis_k or 1.6)
        bx, by = c["g1x"] * 0.6 * m.bump, c["g1y"] * 0.6 * m.bump
    elif k == "glow":
        a = base * np.ones((N, 1), np.float32)
        bx, by = zero, zero
    elif k == "eye":
        a = base * np.ones((N, 1), np.float32)
        bx, by = zero, zero
    else:
        a = base * (0.95 + 0.1 * (n1 - 0.5))[:, None]
        bx, by = zero, zero
    return a, bx, by, em


def _flat_mat(m, c, base, n1, n2, st, sh):
    """Pixel-art mode: one flat colour per material (patterns aside); only the bump survives, so light makes the texture."""
    N = len(n1)
    zero = np.zeros(N, np.float32)
    k = m.kind
    a = base * np.ones((N, 1), np.float32)
    em = None
    bx, by = zero, zero
    if k == "fur":
        bx, by = 0.10 * st * m.bump, 0.04 * (n2 - 0.5) * m.bump
    elif k == "feather":
        bx, by = 0.12 * st * m.bump, 0.10 * np.sin(c["y"] * 0.55 / max(c["ss"], 0.1) + n1 * 5) * m.bump
    elif k == "scale":
        sz = max(2.5, m.scale * c["ss"])
        fx, fy, h = _hex(c["x"], c["y"], sz)
        bx, by = -fx * 0.5 * m.bump, -fy * 0.5 * m.bump
    elif k == "rock":
        bx, by = c["g1x"] * 0.55 * m.bump, c["g1y"] * 0.55 * m.bump
    elif k == "metal":
        bx, by = 0.0, 0.04 * sh * m.bump
    elif k == "wood":
        bx, by = 0.0, 0.10 * np.cos(c["y"] * 0.55 / max(c["ss"], 0.1) + n1 * 7) * m.bump
    elif k == "cloth":
        bx, by = c["g1x"] * 0.7 * m.bump, c["g1y"] * 0.7 * m.bump
    elif k in ("skin", "slime", "chitin", "bone", "glass"):
        amp = {"skin": 0.10, "bone": 0.06, "glass": 0.03}.get(k, 0.0) * m.bump
        bx, by = amp * (n2 - 0.5), amp * (n1 - 0.5)
    elif k == "lava":
        cr = 1 - np.clip(np.abs(n1 - 0.5) * 14, 0, 1)
        em = np.stack([1.0 * cr, 0.45 * cr, 0.1 * cr], -1) * (m.emis_k or 1.6)
        bx, by = c["g1x"] * 0.5 * m.bump, c["g1y"] * 0.5 * m.bump
    return a, bx, by, em
