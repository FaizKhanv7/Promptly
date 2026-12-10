"""Hair layers, skin masks and sheets for the overworld walk art. Run through build_walk.py."""
from __future__ import annotations

import argparse
import json

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

import build_walk as B

FW, FH, OUT, SRC, ROOT = B.FW, B.FH, B.OUT, B.SRC, B.ROOT
OUTFITS, STYLES, OUTLINE = B.OUTFITS, B.STYLES, B.OUTLINE
sat, half, head_mask = B.sat, B.half, B.head_mask


def hands_mask(f, head):
    """Light neutral blobs of hand size outside the head (found on the outfit with no fur or silver, then reused for all four)."""
    L = f[..., :3].astype(int).mean(axis=2)
    cand = (f[..., 3] > 0) & (sat(f[..., :3]) < 26) & (L > 110) & ~ndi.binary_dilation(head, iterations=2)
    lab, k = ndi.label(cand)
    m = np.zeros(f.shape[:2], bool)
    for j in range(1, k + 1):
        if (lab == j).sum() >= 20:
            m |= lab == j
    return ndi.binary_dilation(m, iterations=1)


def paint(layer, mask, y0, h):
    """Hair grey: light on top, darker lower, with a little texture."""
    ys, xs = np.where(mask)
    for y, x in zip(ys, xs):
        g = int(max(120, min(232, 218 - 62 * (y - y0) / max(1, h))))
        if (x * 7 + y * 13) % 11 == 0:
            g -= 16
        layer[y, x] = (g, g, g, 255)


def outline(layer, extra, keep):
    ring = ndi.binary_dilation(extra, iterations=1) & ~extra & ~keep & (layer[..., 3] == 0)
    layer[ring] = (*OUTLINE, 255)


def stripes(layer, ex):
    for y in np.where(ex.any(axis=1))[0]:
        if (y // 3) % 2 == 0:
            sel = (layer[y, :, 3] > 0) & ex[y]
            layer[y][sel] = (150, 150, 150, 255)


def extras_back(style, cx, y0, y1, H, Wd, shape):
    img = Image.new("L", (shape[1], shape[0]), 0)
    d = ImageDraw.Draw(img)
    if style == "bob":
        d.rounded_rectangle([cx - Wd // 2 - 3, y0 + int(H * 0.45), cx + Wd // 2 + 3, y1 + 7], radius=6, fill=255)
    elif style == "ponytail":
        d.rounded_rectangle([cx - 5, y0 + int(H * 0.3), cx + 5, y1 + int(H * 0.62)], radius=5, fill=255)
    elif style == "braids":
        for s in (-1, 1):
            bx = cx + s * int(Wd * 0.34)
            d.rounded_rectangle([bx - 3, y1 - 8, bx + 3, y1 + int(H * 0.55)], radius=3, fill=255)
    elif style == "spiky":
        for k, fx in enumerate((-0.38, -0.19, 0.0, 0.19, 0.38)):
            sx = cx + int(Wd * fx)
            d.polygon([(sx - 4, y0 + 3), (sx, y0 - 4 - (k % 2) * 2), (sx + 4, y0 + 3)], fill=255)
    elif style == "messy":
        for fx, hh in ((-0.4, 3), (-0.12, 5), (0.15, 4), (0.4, 3)):
            sx = cx + int(Wd * fx)
            d.polygon([(sx - 4, y0 + 3), (sx - 1, y0 - hh), (sx + 3, y0 + 3)], fill=255)
    return np.array(img) > 0


def hair_back(style, head, shape):
    ys, xs = np.where(head)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    cx = (x0 + x1) // 2
    Wd = (x1 - x0) - 6
    H = y1 - y0 + 1
    layer = np.zeros(shape + (4,), np.uint8)
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    dome = head & (np.abs(xx - cx) <= Wd // 2) & (yy <= y1 - 1)
    ex = extras_back(style, cx, y0, y1, H, Wd, shape)
    paint(layer, dome | ex, y0, H)
    if style == "parted":
        for y in range(y0 + 1, y0 + int(H * 0.6)):
            layer[y, cx] = (150, 150, 150, 255)
    outline(layer, ex & ~dome, dome)
    if style == "braids":
        stripes(layer, ex)
    return layer


def hair_side(style, head, shape):
    ys, xs = np.where(head)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    H, W = y1 - y0 + 1, x1 - x0 + 1
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    u = (xx - x0) / W          # 0 = back of the head, 1 = the face
    v = (yy - y0) / H
    hairline = 0.26 + 0.14 * (1 - u)
    region = head & ((v < hairline) | ((u < 0.40) & (v < 0.86)))
    ear = ((xx - (x0 + 0.46 * W)) ** 2 + (yy - (y0 + 0.58 * H)) ** 2) < (0.13 * W) ** 2
    region &= ~ear
    img = Image.new("L", (shape[1], shape[0]), 0)
    d = ImageDraw.Draw(img)
    if style == "bob":
        d.rounded_rectangle([x0 - 3, y0 + int(H * 0.4), x0 + int(W * 0.58), y1 + 5], radius=6, fill=255)
    elif style == "ponytail":
        d.polygon([(x0 + 6, y0 + int(H * 0.3)), (x0 + 12, y0 + int(H * 0.5)), (x0 - 8, y1 + int(H * 0.5)), (x0 - 12, y1 + int(H * 0.2))], fill=255)
    elif style == "braids":
        d.rounded_rectangle([x0 + 2, y0 + int(H * 0.6), x0 + 8, y1 + int(H * 0.55)], radius=3, fill=255)
    elif style == "spiky":
        for k, fu in enumerate((0.05, 0.25, 0.45, 0.65)):
            sx = x0 + int(W * fu)
            d.polygon([(sx - 4, y0 + 4), (sx, y0 - 5 - (k % 2) * 2), (sx + 4, y0 + 4)], fill=255)
    elif style == "messy":
        for fu, hh in ((0.08, 4), (0.3, 5), (0.55, 4)):
            sx = x0 + int(W * fu)
            d.polygon([(sx - 4, y0 + 4), (sx, y0 - hh), (sx + 4, y0 + 4)], fill=255)
    ex = np.array(img) > 0
    layer = np.zeros(shape + (4,), np.uint8)
    paint(layer, region | ex, y0, H)
    if style == "parted":
        for y in range(y0 + 1, y0 + int(H * 0.30)):
            layer[y, x0 + int(W * 0.78)] = (150, 150, 150, 255)
    outline(layer, ex & ~region, region)
    if style == "braids":
        stripes(layer, ex)
    return layer


def hair_front(si, head, shape, wigs, dy):
    """The front wigs from the battle art, fitted onto this head."""
    ys, xs = np.where(head)
    y0, x0, x1 = ys.min(), xs.min(), xs.max()
    cx = (x0 + x1) / 2
    sx = ((x1 - x0) - 4) / 50.0
    cell = wigs[:, si * 128:(si + 1) * 128]
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    sxw = np.floor(58 + (xx - cx) / sx).astype(int)
    syw = np.floor(22 + (yy - (y0 + dy)) / (sx * 0.9)).astype(int)
    ok = (sxw >= 0) & (sxw < 128) & (syw >= 0) & (syw < cell.shape[0])
    out = np.zeros(shape + (4,), np.uint8)
    out[ok] = cell[syw[ok], sxw[ok]]
    return out


def tint(img, mask, col, ref):
    out = img.copy().astype(float)
    Lm = img[..., :3].astype(float).mean(axis=2) / ref
    out[mask, :3] = np.clip(np.array(col, float)[None, :] * Lm[mask][:, None], 0, 255)
    return out.astype(np.uint8)


def run(preview: bool, dy: int = -1):
    sheets = {n: [[half(c) for c in row] for row in B.load_sheet(n)] for n in OUTFITS}
    # centre each frame on the body (not the staff): shift by how far the torso's middle is from the middle of the frame, the same for all outfits
    def shifted(f, dx):
        out = np.zeros_like(f)
        if dx >= 0:
            out[:, dx:] = f[:, :f.shape[1] - dx]
        else:
            out[:, :dx] = f[:, -dx:]
        return out
    for r in range(3):
        for c in range(4):
            f0 = sheets["wayfarer"][r][c]
            ys, xs = np.where(f0[60:115, :, 3] > 0)
            dx = int(round((FW - 1) / 2 - np.median(xs)))
            for name in OUTFITS:
                sheets[name][r][c] = shifted(sheets[name][r][c], dx)
    wigs = np.array(Image.open(OUT / "wigs.png"))
    shape = (FH, FW)
    base = np.zeros((len(OUTFITS) * 3 * FH, 4 * FW, 4), np.uint8)
    skin = np.zeros_like(base)
    hair = np.zeros((len(STYLES) * 3 * FH, 4 * FW, 4), np.uint8)
    for r in range(3):
        for c in range(4):
            f0 = sheets["wayfarer"][r][c]
            head = head_mask(f0)
            hands = hands_mask(f0, head)
            for o, name in enumerate(OUTFITS):
                f = sheets[name][r][c]
                solid = f[..., 3] > 0
                L = f[..., :3].astype(int).mean(axis=2)
                sm = (head | (hands & (sat(f[..., :3]) < 30) & (L > 110))) & solid
                sl = (slice((o * 3 + r) * FH, (o * 3 + r + 1) * FH), slice(c * FW, (c + 1) * FW))
                base[sl] = f
                s = np.zeros(shape + (4,), np.uint8)
                s[sm] = (255, 255, 255, 255)
                skin[sl] = s
            for si, style in enumerate(STYLES):
                lay = hair_front(si, head, shape, wigs, dy) if r == 0 else hair_back(style, head, shape) if r == 1 else hair_side(style, head, shape)
                hair[(si * 3 + r) * FH:(si * 3 + r + 1) * FH, c * FW:(c + 1) * FW] = lay
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(base).save(OUT / "walk-base.png")
    Image.fromarray(skin).save(OUT / "walk-skin.png")
    Image.fromarray(hair).save(OUT / "walk-hair.png")
    meta = {"fw": FW, "fh": FH, "cols": 4, "views": 3, "outfits": len(OUTFITS), "styles": len(STYLES)}
    (ROOT / "src" / "arena" / "wizard" / "walkAssets.json").write_text(json.dumps(meta), encoding="utf8")
    print("wrote walk assets", meta)
    if preview:
        combos = [(0, 0, (120, 78, 42), (236, 190, 150)), (1, 4, (150, 34, 48), (255, 215, 190)), (2, 3, (40, 36, 48), (150, 100, 70)),
                  (3, 5, (110, 60, 160), (235, 200, 170)), (0, 2, (232, 196, 90), (255, 220, 195)), (1, 1, (47, 70, 160), (120, 80, 50))]
        rows = []
        for (o, s, hc, sc) in combos:
            row = []
            for r in range(3):
                sl = (slice((o * 3 + r) * FH, (o * 3 + r + 1) * FH), slice(0, FW))
                b = tint(base[sl], skin[sl][..., 3] > 0, sc, 205.0)
                hl = hair[(s * 3 + r) * FH:(s * 3 + r + 1) * FH, 0:FW]
                h = tint(hl, (hl[..., 3] > 0) & (hl[..., :3].mean(axis=2) > 60), hc, 205.0)
                layer = Image.fromarray(b)
                layer.alpha_composite(Image.fromarray(h))
                row.append(np.array(layer))
            rows.append(np.concatenate(row, axis=1))
        sheet = np.concatenate(rows, axis=0)
        bg = Image.new("RGBA", (sheet.shape[1], sheet.shape[0]), (60, 110, 70, 255))
        bg.alpha_composite(Image.fromarray(sheet))
        bg.resize((bg.width * 2, bg.height * 2), Image.NEAREST).save(SRC / "walk-preview.png")
        print("preview", bg.size)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--dy", type=int, default=-1)
    a = ap.parse_args()
    run(a.preview, a.dy)
