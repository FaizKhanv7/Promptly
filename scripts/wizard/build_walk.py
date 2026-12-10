"""Build the wizard's overworld walk art from the four supplied walk sheets.

    python scripts/wizard/build_walk.py            # writes public/assets/wizard/walk-*.png and src/arena/wizard/walkAssets.json
    python scripts/wizard/build_walk.py --preview  # also writes art-src/wizard/walk-preview.png

Each supplied sheet is 4 walk frames x 3 views (facing the camera, away, to the right) of a bald wizard in one outfit. Per frame this finds the
head, cuts the skin (face, ears, hands) into a mask the game recolours, and makes six hair layers per view that the game recolours too.
Everything is brought down to half size (the supplied art is drawn at about 2x), then the game shrinks the finished frame to map size.

  walk-base.png  the outfits: 4 outfits stacked, each 3 view-rows of 4 frames, hair taken off (the head is a bald skull)
  walk-skin.png  same layout, white where the pixel is skin
  walk-hair.png  6 styles stacked, each 3 view-rows of 4 frames: grey hair ready to tint, drawn over the head
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).parent))
import prep  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "wizard"
OUT = ROOT / "public" / "assets" / "wizard"
OUTFITS = ["wayfarer", "shardweaver", "solar", "frostcloak"]
STYLES = ["messy", "parted", "spiky", "bob", "ponytail", "braids"]
CW, CH = 234, 360          # one frame's canvas on the supplied sheet
FW, FH = CW // 2, CH // 2  # ... and at half size: 117 x 180
OUTLINE = (28, 18, 38)
HAIR_LIGHT = 205


def load_sheet(name: str):
    """-> 12 RGBA frames [row][col], each CW x CH, feet on a common line, as numpy arrays."""
    rgb = np.array(Image.open(SRC / f"walk-{name}.webp").convert("RGB"))
    rgba = prep.cut_background(rgb)
    a = rgba[..., 3] > 0
    lab, _ = ndi.label(ndi.binary_dilation(a, iterations=6))
    boxes = []
    for sl in ndi.find_objects(lab):
        if sl[0].stop - sl[0].start > 80:
            boxes.append((sl[0].start, sl[1].start, sl[0].stop, sl[1].stop))
    boxes.sort()
    rows = [sorted(boxes[i * 4:(i + 1) * 4], key=lambda b: b[1]) for i in range(3)]
    frames = []
    for r in rows:
        line = []
        for (y0, x0, y1, x1) in r:
            cell = np.zeros((CH, CW, 4), np.uint8)
            cx = (x0 + x1) // 2
            sx0, sy1 = cx - CW // 2, y1               # keep the character where it is horizontally, feet on the bottom line
            for yy in range(CH):
                sy = sy1 - 4 - (CH - 8 - yy) if False else sy1 - CH + 20 + yy
                if not 0 <= sy < rgba.shape[0]:
                    continue
                xs0, xs1 = max(0, sx0), min(rgba.shape[1], sx0 + CW)
                if xs1 > xs0:
                    cell[yy, xs0 - sx0:xs1 - sx0] = rgba[sy, xs0:xs1]
            line.append(cell)
        frames.append(line)
    return frames


def half(cell: np.ndarray) -> np.ndarray:
    """Average each 2 x 2 block; a block is solid when at least half of it is."""
    h, w = cell.shape[0] // 2, cell.shape[1] // 2
    out = np.zeros((h, w, 4), np.uint8)
    c = cell[:h * 2, :w * 2].reshape(h, 2, w, 2, 4).astype(float)
    a = (c[..., 3] > 0).astype(float)
    n = a.sum(axis=(1, 3))
    rgb = (c[..., :3] * a[..., None]).sum(axis=(1, 3)) / np.maximum(n, 1)[..., None]
    out[..., :3] = rgb.astype(np.uint8)
    out[..., 3] = np.where(n >= 2, 255, 0)
    return out


def sat(rgb):
    return rgb.max(axis=2).astype(int) - rgb.min(axis=2).astype(int)


def head_mask(f: np.ndarray) -> np.ndarray:
    """The bald head: the light neutral blob that holds the topmost solid pixel (holes for eyes filled in)."""
    rgb = f[..., :3].astype(int)
    L = rgb.mean(axis=2)
    skinish = (f[..., 3] > 0) & (sat(f[..., :3]) < 26) & (L > 110) & (L < 232)
    lab, n = ndi.label(skinish)
    ys = np.where((f[..., 3] > 0).any(axis=1))[0]
    top = ys.min()
    cand = np.where(skinish[top:top + 12].any(axis=0))[0]
    # the topmost light pixels belong to the head
    ids = np.unique(lab[top:top + 14][lab[top:top + 14] > 0])
    if len(ids) == 0:
        return np.zeros(f.shape[:2], bool)
    sizes = [(lab == i).sum() for i in ids]
    m = lab == ids[int(np.argmax(sizes))]
    return ndi.binary_fill_holes(m)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    sheets = {n: [[half(c) for c in row] for row in load_sheet(n)] for n in OUTFITS}
    Image.fromarray(np.concatenate([np.concatenate(r, axis=1) for r in sheets["wayfarer"]], axis=0)).save(SRC / "gen" / "walk_wayfarer_half.png")
    # head masks, per frame, from the first outfit (the heads are the same in all four)
    dbg = []
    for r in range(3):
        row = []
        for c in range(4):
            f = sheets["wayfarer"][r][c]
            m = head_mask(f)
            v = f.copy()
            v[m] = (255, 0, 0, 255)
            row.append(v)
            ys, xs = np.where(m)
            print(r, c, "head bbox", xs.min(), ys.min(), xs.max(), ys.max())
        dbg.append(np.concatenate(row, axis=1))
    Image.fromarray(np.concatenate(dbg, axis=0)).save(SRC / "gen" / "walk_headmask.png")


if __name__ == "__main__":
    main()
