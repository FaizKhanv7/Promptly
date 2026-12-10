#!/usr/bin/env python
"""Slice the hero walk sheet into game sprites. Nothing is drawn here: it cuts, cleans and scales the supplied art.

    python scripts/hero/build_hero.py             # writes the game assets + manifest.hero.json
    python scripts/hero/build_hero.py --preview   # also art-src/hero/preview.png

Sheet (art-src/hero/hero.webp): 3 rows x 4 walk frames. Row 0 faces the camera, row 1 faces away, row 2 faces right.
Same method as the mobs (scripts/mobs/build_mobs.py): corner flood-fill background removal, a grid-aware NEAREST sample,
a rebuilt ink outline, then NEAREST-only scaling with every frame's feet on one baseline and its body on one centre line.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "mobs"))
import build_mobs as bm  # noqa: E402

SRC = ROOT / "art-src" / "hero" / "hero.webp"
OUT = ROOT / "public" / "assets" / "arena"
MANIFEST = ROOT / "src" / "arena" / "sprites" / "manifest.hero.json"
ROWS = ["down", "up", "side"]


def cells(alpha: np.ndarray):
    """Four columns per row; row bands come from the empty rows between the three figures."""
    h, w = alpha.shape
    rows = alpha.any(axis=1)
    bands, start = [], None
    for y, on in enumerate(rows):
        if on and start is None:
            start = y
        if not on and start is not None:
            if y - start > 40:
                bands.append((start, y))
            start = None
    if start is not None:
        bands.append((start, h))
    assert len(bands) == 3, f"expected 3 rows, found {len(bands)}"
    out = []
    for y0, y1 in bands:
        out.append([(round(w * c / 4), y0, round(w * (c + 1) / 4), y1) for c in range(4)])
    return out


def cut_frame(rgba: np.ndarray, box) -> np.ndarray:
    x0, y0, x1, y1 = box
    sub = rgba[y0:y1, x0:x1].copy()
    lab, n = ndi.label(sub[..., 3] > 0, structure=np.ones((3, 3)))
    if n > 1:                                            # drop specks: keep what is close to the biggest piece
        sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
        big = int(np.argmax(sizes)) + 1
        near = ndi.binary_dilation(lab == big, iterations=14)
        keep = np.isin(lab, [i for i in range(1, n + 1) if (near & (lab == i)).any() and sizes[i - 1] >= 12])
        sub[..., 3] = np.where(keep, sub[..., 3], 0)
    return bm.trim(sub)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tol", type=int, default=18)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--world-h", type=int, default=71, help="world sprite height in PNG pixels (2 px per game unit); 71 = the art at 1:1")
    ap.add_argument("--battle-h", type=int, default=142, help="battle sprite height in px (1 px per game unit); 142 = the art at 2:1")
    args = ap.parse_args()

    img = Image.open(SRC).convert("RGB")
    rgba = bm.remove_background(img, args.tol, True)
    grid = cells(rgba[..., 3] > 0)
    frames: dict[str, list[Image.Image]] = {}
    pxs = []
    cuts = []
    for r, row in enumerate(grid):
        for c, box in enumerate(row):
            cut = cut_frame(rgba, box)
            px, fx, py, fy, score = bm.detect_grid(cut)
            pxs.append((px, py, score))
            cuts.append((r, c, cut, fx, fy))
    good = [p for p in pxs if p[2] > 0] or pxs
    px = float(np.median([p[0] for p in good]))
    py = float(np.median([p[1] for p in good]))
    print(f"art pixel ~ {px:.2f} x {py:.2f} source px")
    natives: dict[tuple[int, int], Image.Image] = {}
    for r, c, cut, fx, fy in cuts:
        nat = bm.reduce_palette(bm.clean_edges(bm.sample_grid(cut, px, fx, py, fy), True))
        natives[(r, c)] = Image.fromarray(nat, "RGBA")
        print(f"  {ROWS[r]:5s} {c}: native {natives[(r, c)].size}")

    # one scale for the whole sheet, so the walk cycle never pulses in size
    tallest = max(im.height for im in natives.values())

    def build(target_h: int, per_unit: int):
        scale = target_h / tallest
        done: dict[tuple[int, int], Image.Image] = {}
        for k, im in natives.items():
            w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale))
            done[k] = im.resize((w, h), Image.NEAREST) if scale != 1 else im
        return done

    def sheet(done, fw: int, fh: int, anchor_pad: int):
        sh = Image.new("RGBA", (fw * 4, fh * 3))
        for (r, c), im in done.items():
            a = np.array(im)[..., 3] > 0
            ys, xs = np.nonzero(a)
            head = a[: max(1, im.height // 2)]
            hx = np.nonzero(head)[1]
            cx = int(round(hx.mean())) if hx.size else im.width // 2      # body centre = the hat and head, not the swinging lantern
            x = c * fw + fw // 2 - cx
            y = r * fh + fh - anchor_pad - im.height
            sh.alpha_composite(im, (max(c * fw, x), y)) if x < c * fw else sh.alpha_composite(im, (x, y))
        return sh

    world = build(args.world_h, 2)
    wfw = max(im.width for im in world.values()) + 6
    wfw += wfw % 2
    wfh = args.world_h + 6
    wsheet = sheet(world, wfw, wfh, 2)
    wsheet.save(OUT / "hero-world.png")

    battle = build(args.battle_h, 1)
    bfw = max(im.width for im in battle.values()) + 12
    bfw += bfw % 2
    bfh = args.battle_h + 12
    bsheet = sheet(battle, bfw, bfh, 4)
    bsheet.save(OUT / "hero-battle.png")

    def anims(fps_walk):
        return {"down": {"row": 0, "frames": 4, "fps": fps_walk}, "up": {"row": 1, "frames": 4, "fps": fps_walk}, "side": {"row": 2, "frames": 4, "fps": fps_walk}}

    manifest = {
        "sprites": {
            "hero-world": {"src": "/assets/arena/hero-world.png", "frameW": wfw // 2, "frameH": wfh // 2, "sheetW": wfw * 4 // 2, "sheetH": wfh * 3 // 2, "anims": anims(8)},
            "hero-battle": {"src": "/assets/arena/hero-battle.png", "frameW": bfw, "frameH": bfh, "sheetW": bfw * 4, "sheetH": bfh * 3, "anims": anims(6), "hand": {"x": 0.78, "y": 0.52}},
        }
    }
    MANIFEST.write_text(json.dumps(manifest), encoding="utf8")
    print(f"world frame {wfw}x{wfh}px  battle frame {bfw}x{bfh}px  -> {MANIFEST.relative_to(ROOT)}")

    if args.preview:
        pv = Image.new("RGBA", (wsheet.width * 3 + bsheet.width + 60, max(bsheet.height, wsheet.height * 3) + 20), (70, 100, 80, 255))
        big = wsheet.resize((wsheet.width * 3, wsheet.height * 3), Image.NEAREST)
        pv.alpha_composite(big, (10, 10))
        pv.alpha_composite(bsheet, (big.width + 30, 10))
        pv.save(ROOT / "art-src" / "hero" / "preview.png")


if __name__ == "__main__":
    main()
