#!/usr/bin/env python
"""Turn the two supplied book illustrations into game art. Nothing is drawn from scratch except the new title.

    python scripts/book/build_book.py            # writes public/assets/arena/book-*.png and src/arena/sprites/manifest.book.json
    python scripts/book/build_book.py --preview  # also art-src/book/preview.png

closed.webp -> book-closed.png : background removed; the eye medallion, the small sigils and the sub-title lines painted out of the
               leather; the title replaced with DRIFTFALL; then reduced to a chunky pixel version (nearest-neighbour blocks).
open.webp   -> book-left.png / book-right.png : background removed; the page ornaments and the clasp painted out; each page cut
               out as its own frame so the game can stretch the middle of it (9-slice) to any height.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "book"
OUT = ROOT / "public" / "assets" / "arena"
MANIFEST = ROOT / "src" / "arena" / "sprites" / "manifest.book.json"
FONT = "C:/Windows/Fonts/OLDENGL.TTF"


def cut_background(rgb: np.ndarray, tol: int = 14) -> np.ndarray:
    """RGBA from an image on white: flood fill from the corners only, so white inside the art is left alone."""
    diff = np.abs(rgb.astype(int) - 255).max(axis=2)
    cand = diff <= tol
    lab, _ = ndi.label(cand, structure=np.ones((3, 3)))
    bg = np.isin(lab, list({int(lab[0, 0]), int(lab[0, -1]), int(lab[-1, 0]), int(lab[-1, -1])} - {0}))
    # one pixel of soft edge so the outline doesn't carry a white fringe
    bg = ndi.binary_dilation(bg, iterations=1)
    a = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([rgb, a])


def _design(shape, box):
    ys, xs = np.mgrid[0:shape[0], 0:shape[1]].astype(float)
    x0, y0, x1, y1 = box
    u, v = (xs - x0) / (x1 - x0) * 2 - 1, (ys - y0) / (y1 - y0) * 2 - 1
    return np.stack([np.ones_like(u), u, v, u * u, v * v, u * v], -1)


def flat_fill(rgb: np.ndarray, boxes=(), circles=(), sample=None, lo=60, hi=210, grain=3.0, seed=3) -> np.ndarray:
    """Paint the masked parts with the colour of the surface around them. The inpainting runs at 1/8 size (so it can only produce
    soft colour, no streaks), is scaled back up and feathered into the edge, and a little grain is added so it reads as leather or
    paper and not as a smooth hole. `sample`, `lo` and `hi` are kept for older callers and ignored."""
    m = np.zeros(rgb.shape[:2], np.uint8)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = 255
    for cx, cy, r in circles:
        cv2.circle(m, (cx, cy), r, 255, -1)
    k = 8
    small = cv2.resize(rgb, (rgb.shape[1] // k, rgb.shape[0] // k), interpolation=cv2.INTER_AREA)
    sm = cv2.resize(cv2.dilate(m, np.ones((15, 15), np.uint8)), (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
    fill = cv2.inpaint(small, sm, 6, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(fill, (0, 0), 2.0)
    fill = cv2.resize(fill, (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_CUBIC).astype(float)
    rng = np.random.default_rng(seed)
    g = cv2.GaussianBlur(rng.normal(0, grain, rgb.shape[:2]), (0, 0), 1.0)
    w = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9), np.uint8)).astype(float) / 255, (0, 0), 6)[..., None]
    out = rgb.astype(float) * (1 - w) + (fill + g[..., None]) * w
    return out.clip(0, 255).astype(np.uint8)


def pixelate(rgba: np.ndarray, width: int, colors: int = 28) -> Image.Image:
    """Block-average down to `width` pixels, then a small palette, keeping the cut-out edge hard."""
    im = Image.fromarray(rgba, "RGBA")
    h = round(im.height * width / im.width)
    small = im.resize((width, h), Image.BOX)
    from PIL import ImageEnhance
    rgb_only = ImageEnhance.Contrast(small.convert("RGB")).enhance(1.35)
    small = Image.merge("RGBA", (*rgb_only.split(), small.getchannel("A")))
    a = np.array(small)
    alpha = (a[..., 3] > 110)
    q = Image.fromarray(a[..., :3]).quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).convert("RGB")
    out = np.dstack([np.array(q), np.where(alpha, 255, 0).astype(np.uint8)])
    return Image.fromarray(out, "RGBA")


def closed() -> Image.Image:
    rgb = np.array(Image.open(SRC / "closed.webp").convert("RGB"))
    alpha0 = cut_background(rgb)[..., 3]
    # the eye medallion, the sigils, the runes, the sub-title lines and the small stars come out
    rgb = flat_fill(
        rgb,
        boxes=[(520, 700, 690, 850), (1365, 670, 1515, 835), (520, 1135, 690, 1315), (1355, 1130, 1510, 1315), (598, 350, 648, 408), (1390, 358, 1435, 412),
               (590, 1395, 1445, 1560), (895, 1580, 1175, 1690), (860, 262, 915, 318), (1120, 258, 1170, 314), (1185, 278, 1232, 316), (645, 395, 1395, 680)],
        circles=[(1020, 986, 400)],
        sample=(470, 430, 1380, 1560), lo=70, hi=150,
    )
    im = Image.fromarray(rgb)
    d = ImageDraw.Draw(im)
    # the new title, in the same near-black as the old one, with the thin lighter edge the old lettering had
    font = ImageFont.truetype(FONT, 250)
    text = "Driftfall"
    w = d.textlength(text, font=font)
    x, y = 1020 - w / 2, 760
    for ox, oy in ((-3, -3), (3, 3)):
        d.text((x + ox, y + oy), text, font=font, fill=(150, 98, 70))
    d.text((x, y), text, font=font, fill=(24, 16, 10), stroke_width=5, stroke_fill=(24, 16, 10))
    # a rule above and below, with a diamond, to hold the title
    for yy in (720, 1090):
        d.line((690, yy, 1350, yy), fill=(24, 16, 10), width=7)
        d.polygon([(1020, yy - 22), (1042, yy), (1020, yy + 22), (998, yy)], fill=(24, 16, 10))
    rgba = np.dstack([np.array(im), alpha0])
    ys, xs = np.nonzero(rgba[..., 3])
    rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return pixelate(rgba, 128, 34)


def paper(rgb: np.ndarray, box, gutter: str) -> np.ndarray:
    """Plain parchment over a page: the page's own colour, darker towards the gutter and the outer edge, with a little grain."""
    x0, y0, x1, y1 = box
    reg = rgb[y0:y1, x0:x1].astype(float)
    luma = reg.mean(axis=2)
    base = np.median(reg[luma > np.percentile(luma, 70)], axis=0)
    ys, xs = np.mgrid[0:y1 - y0, 0:x1 - x0].astype(float)
    u = xs / (x1 - x0)
    v = ys / (y1 - y0)
    g = u if gutter == "right" else 1 - u                       # 1 at the gutter
    shade = 1 - 0.13 * g ** 2.2 - 0.07 * (1 - g) ** 3 - 0.05 * (np.abs(v - 0.5) * 2) ** 3
    rng = np.random.default_rng(5)
    grain = cv2.GaussianBlur(rng.normal(0, 2.0, reg.shape[:2]), (0, 0), 1.1)
    out = base[None, None, :] * shade[..., None] + grain[..., None]
    rgb[y0:y1, x0:x1] = out.clip(0, 255).astype(np.uint8)
    return rgb


def open_halves() -> tuple[Image.Image, Image.Image]:
    rgb = np.array(Image.open(SRC / "open.webp").convert("RGB"))
    alpha0 = cut_background(rgb)[..., 3].copy()
    alpha0[:, 1818:] = 0                                      # the clasp tab sticks out of the right edge: leave it off
    rgb = paper(rgb, (320, 232, 990, 1252), "right")          # left page
    rgb = paper(rgb, (1010, 232, 1690, 1252), "left")         # right page
    rgba = np.dstack([rgb, alpha0])
    ys, xs = np.nonzero(rgba[..., 3])
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgba = rgba[y0:y1, x0:x1]
    mid = 1000 - x0
    return pixelate(rgba[:, :mid], 70, 22), pixelate(rgba[:, mid:], 70, 22)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    c = closed()
    lft, rgt = open_halves()
    c.save(OUT / "book-closed.png")
    lft.save(OUT / "book-left.png")
    rgt.save(OUT / "book-right.png")
    one = {"idle": {"row": 0, "frames": 1, "fps": 0}}
    sprites = {f"book-{n}": {"src": f"/assets/arena/book-{n}.png", "frameW": im.width, "frameH": im.height, "sheetW": im.width, "sheetH": im.height, "anims": one}
               for n, im in (("closed", c), ("left", lft), ("right", rgt))}
    MANIFEST.write_text(json.dumps({"sprites": sprites}), encoding="utf8")
    print("closed", c.size, " left", lft.size, " right", rgt.size)
    if args.preview:
        k = 3
        pv = Image.new("RGBA", (c.width * k + lft.width * k + rgt.width * k + 40, max(c.height, lft.height) * k + 20), (60, 90, 70, 255))
        pv.alpha_composite(c.resize((c.width * k, c.height * k), Image.NEAREST), (10, 10))
        pv.alpha_composite(lft.resize((lft.width * k, lft.height * k), Image.NEAREST), (c.width * k + 20, 10))
        pv.alpha_composite(rgt.resize((rgt.width * k, rgt.height * k), Image.NEAREST), (c.width * k + lft.width * k + 20, 10))
        pv.save(SRC / "preview.png")


if __name__ == "__main__":
    main()
