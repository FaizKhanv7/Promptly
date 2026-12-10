"""Build the wizard customiser's art from the supplied sheets.

    python scripts/wizard/build_wizard.py             # writes public/assets/wizard/*.png and src/arena/wizard/wizardAssets.json
    python scripts/wizard/build_wizard.py --preview   # also writes art-src/wizard/preview.png (a few tinted combinations)

Inputs (art-src/wizard/): src32.png = six wigs, src33.png / src34.png = the four outfits with grey / white spiky hair.
What it makes, all on one 128 x 176 canvas per sprite so the layers line up exactly:
  base.png   four outfits side by side (512 x 176), the original hair removed and a clean bald head put in its place (skull, ear, face)
  skin.png   same layout: white where the pixel is skin (face, ear, neck, hands) - the game tints exactly those
  wigs.png   six wigs side by side (768 x 176), already positioned on the head; grey, ready to tint
The game draws base, recolours skin and wig from the chosen swatches, and scales everything by one integer with nearest-neighbour.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).parent))
import prep  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "wizard"
OUT = ROOT / "public" / "assets" / "wizard"
CELL, Y0, CH = 128, 40, 176          # outfit cell width, first source row kept, canvas height
OUTLINE = (28, 18, 38)

# the face, measured on the supplied outfit (cell coordinates): everything inside is kept; hair around it is removed
FACE = [(40, 94), (42, 90), (47, 86), (49, 82), (60, 82), (72, 81), (80, 82), (80, 90), (79, 100), (76, 106), (70, 111), (62, 113), (56, 111), (50, 107), (44, 105), (40, 100)]
SKULL = dict(cx=58, cy=86, rx=25, ry=24)
HANDS = [(34, 152, 49, 167), (83, 131, 97, 147)]


def load(n: int) -> np.ndarray:
    rgb = np.array(Image.open(SRC / f"src{n}.png").convert("RGB"))
    return np.array(Image.fromarray(prep.cut_background(rgb)))


def poly_mask(h, w, pts) -> np.ndarray:
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return np.array(m) > 0


def sat(rgb):
    return rgb.max(axis=2).astype(int) - rgb.min(axis=2).astype(int)


def outfit(grey: np.ndarray, white: np.ndarray, i: int):
    """-> (RGBA base, skin mask) for outfit i, both on the 128 x 176 canvas."""
    g = grey[:, CELL * i:CELL * (i + 1)].copy()
    w = white[:, CELL * i:CELL * (i + 1)].copy()
    H, W = g.shape[:2]
    alpha = g[..., 3] > 0
    rgb_g = g[..., :3].astype(int)
    L = rgb_g.mean(axis=2)
    neutral = sat(g[..., :3]) < 40
    face = poly_mask(H, W, FACE)
    yy, xx = np.mgrid[0:H, 0:W]
    head_box = (xx >= 10) & (xx < 100) & (yy >= 44) & (yy <= 105)
    # hair = grey, non-skin, non-face pixels in the head box; its outline goes with it
    hair = alpha & neutral & head_box & ~face & (L < 205)
    hair = ndi.binary_opening(hair, iterations=1)
    hair_zone = ndi.binary_dilation(hair, iterations=2) & head_box & ~face
    remove = hair_zone & (neutral | hair) & alpha
    out = w.copy()
    out[remove] = (0, 0, 0, 0)
    # drop stray outline specks left floating above the head
    specks, n_sp = ndi.label(out[..., 3] > 0, structure=np.ones((3, 3)))
    for j in range(1, n_sp + 1):
        ys_, xs_ = np.where(specks == j)
        if len(ys_) < 60 and ys_.max() < 80:
            out[specks == j] = (0, 0, 0, 0)
    # skin colour from the face itself
    skin_px = alpha & face & neutral & (L > 90)
    skin_px |= alpha & neutral & (L > 150) & (xx >= 36) & (xx <= 84) & (yy >= 76) & (yy <= 112) & ~remove   # eyelids, ear and neck shading
    # the skull: a bald head where the hair was, so any wig sits on skin (the face and ear stay as drawn)
    ell = ((xx - SKULL["cx"]) / SKULL["rx"]) ** 2 + ((yy - SKULL["cy"]) / SKULL["ry"]) ** 2 <= 1.0
    fill = ell & ~face & (remove | ~(out[..., 3] > 0)) & (yy <= 104)
    base_skin = np.array([214, 211, 216], np.uint8)
    for y, x in zip(*np.where(fill)):
        shade = 1.0 - 0.16 * max(0.0, (SKULL["cx"] - x) / SKULL["rx"])       # a little darker toward the back of the head
        out[y, x] = (*(base_skin * shade).astype(np.uint8), 255)
    # outline round the new head where it meets empty space
    filled = fill | (out[..., 3] > 0)
    ring = ndi.binary_dilation(fill, iterations=1) & ~filled
    out[ring] = (*OUTLINE, 255)
    skin = np.zeros((H, W), bool)
    skin |= fill | skin_px
    # hands: light neutral pixels inside the two hand boxes
    for (x0, y0, x1, y1) in HANDS:
        hb = np.zeros((H, W), bool)
        hb[y0:y1, x0:x1] = True
        skin |= hb & alpha & neutral & (L > 135)
    skin &= out[..., 3] > 0
    skin_mask = np.zeros((H, W, 4), np.uint8)
    skin_mask[skin] = (255, 255, 255, 255)
    return out[Y0:Y0 + CH], skin_mask[Y0:Y0 + CH]


def wig_cells(sheet: np.ndarray):
    """Six equal cells; returns (cell RGBA crop, bbox in the crop) for each."""
    H, W = sheet.shape[:2]
    cw = W / 6
    cells = []
    for k in range(6):
        x0, x1 = int(round(k * cw)), int(round((k + 1) * cw))
        c = sheet[:, x0:x1]
        a = c[..., 3] > 0
        a = ndi.binary_opening(a, iterations=1)
        ys, xs = np.where(a)
        cells.append((c, (xs.min(), ys.min(), xs.max(), ys.max()), x0))
    return cells


def hair_bbox(grey: np.ndarray):
    g = grey[:, :CELL]
    alpha = g[..., 3] > 0
    L = g[..., :3].astype(int).mean(axis=2)
    neutral = sat(g[..., :3]) < 40
    face = poly_mask(*g.shape[:2], FACE)
    yy, xx = np.mgrid[0:g.shape[0], 0:g.shape[1]]
    m = alpha & neutral & (xx >= 10) & (xx < 100) & (yy >= 44) & (yy <= 105) & ~face & (L < 205) & (L > 60)
    m = ndi.binary_opening(m, iterations=1)
    ys, xs = np.where(m)
    return xs.min(), ys.min(), xs.max(), ys.max()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    grey, white, wigs = load(33), load(34), load(32)

    base = np.zeros((CH, CELL * 4, 4), np.uint8)
    skin = np.zeros((CH, CELL * 4, 4), np.uint8)
    for i in range(4):
        b, s = outfit(grey, white, i)
        base[:, CELL * i:CELL * (i + 1)] = b
        skin[:, CELL * i:CELL * (i + 1)] = s
    hx0, hy0, hx1, hy1 = hair_bbox(grey)
    cells = wig_cells(wigs)
    # calibrate on the first wig: its bounding box lands on the outfit's original hair
    c0, (bx0, by0, bx1, by1), ox0 = cells[0]
    ref_cx = (bx0 + bx1) / 2 - c0.shape[1] / 2
    hair_cx = (hx0 + hx1) / 2
    dy = hy0 - by0 - Y0
    sheet = np.zeros((CH, CELL * 6, 4), np.uint8)
    for k, (c, (x0, y0, x1, y1), ox) in enumerate(cells):
        dx = int(round(hair_cx - ref_cx - c.shape[1] / 2))
        h, w = c.shape[:2]
        for y in range(h):
            ty = y + dy
            if not 0 <= ty < CH:
                continue
            for x in range(w):
                if c[y, x, 3] == 0:
                    continue
                tx = x + dx + CELL * k
                if CELL * k <= tx < CELL * (k + 1):
                    sheet[ty, tx] = c[y, x]
    Image.fromarray(base).save(OUT / "base.png")
    Image.fromarray(skin).save(OUT / "skin.png")
    Image.fromarray(sheet).save(OUT / "wigs.png")
    meta = {"cell": CELL, "height": CH, "outfits": 4, "wigs": 6, "feetY": 170, "headY": int(hy0) - Y0}
    (ROOT / "src" / "arena" / "wizard").mkdir(parents=True, exist_ok=True)
    (ROOT / "src" / "arena" / "wizard" / "wizardAssets.json").write_text(json.dumps(meta), encoding="utf8")
    print("wrote", OUT, meta, "hair bbox", (hx0, hy0, hx1, hy1))

    if args.preview:
        def tint(img, mask_alpha, color, lo=0):
            out = img.copy().astype(float)
            Lm = img[..., :3].astype(float).mean(axis=2) / 214.0
            col = np.array(color, float)
            sel = mask_alpha
            res = np.clip(col[None, :] * Lm[sel][:, None], 0, 255)
            out[sel, :3] = res
            return out.astype(np.uint8)
        combos = [(0, 0, (120, 78, 42), (236, 190, 150)), (1, 1, (232, 196, 90), (150, 100, 70)), (2, 3, (40, 36, 48), (235, 200, 170)), (3, 4, (150, 34, 48), (255, 215, 190)), (1, 5, (40, 50, 110), (92, 60, 40)), (0, 2, (110, 60, 160), (240, 205, 175))]
        canvas = Image.new("RGBA", (CELL * len(combos), CH), (40, 30, 70, 255))
        for n, (o, w_, hair, skincol) in enumerate(combos):
            b = base[:, CELL * o:CELL * (o + 1)].copy()
            sm = skin[:, CELL * o:CELL * (o + 1), 3] > 0
            b = tint(b, sm, skincol)
            wg = sheet[:, CELL * w_:CELL * (w_ + 1)].copy()
            Lw = wg[..., :3].astype(float).mean(axis=2)
            hm = (wg[..., 3] > 0) & (Lw > 62)
            wg = tint(wg, hm, hair)
            layer = Image.fromarray(b)
            layer.alpha_composite(Image.fromarray(wg))
            canvas.alpha_composite(layer, (CELL * n, 0))
        canvas = canvas.resize((canvas.width * 2, canvas.height * 2), Image.NEAREST)
        canvas.save(SRC / "preview.png")
        print("preview", canvas.size)


if __name__ == "__main__":
    main()
