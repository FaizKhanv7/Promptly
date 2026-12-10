"""Step 1 of the wizard pipeline: cut the supplied sheets into clean native-resolution sprites.

The supplied art is pixel art drawn at about 2x, so each sheet is first brought back to its true pixel grid (the most common colour in
every 2x2 block), the black backdrop is removed by flood-filling in from the corners, and each outfit / wig is cut out on its own.
Outputs go to art-src/wizard/gen/ and are read by build_wizard.py.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "wizard"
GEN = SRC / "gen"
GEN.mkdir(exist_ok=True)


def mode_down(rgb: np.ndarray, k: int = 2) -> np.ndarray:
    """Most common colour in each k x k block."""
    h, w, _ = rgb.shape
    h2, w2 = h // k, w // k
    out = np.zeros((h2, w2, 3), np.uint8)
    q = (rgb // 8).astype(np.int32)
    for y in range(h2):
        for x in range(w2):
            blk = q[y * k:(y + 1) * k, x * k:(x + 1) * k].reshape(-1, 3)
            keys = blk[:, 0] * 1024 + blk[:, 1] * 32 + blk[:, 2]
            vals, counts = np.unique(keys, return_counts=True)
            best = vals[np.argmax(counts)]
            sel = np.flatnonzero(keys == best)[0]
            out[y, x] = rgb[y * k + sel // k, x * k + sel % k]
    return out


def cut_background(rgb: np.ndarray, thr: int = 16) -> np.ndarray:
    """RGBA with the near-black backdrop made transparent (flood fill from the four corners)."""
    dark = rgb.max(axis=2) <= thr
    lab, _ = ndi.label(dark, structure=np.ones((3, 3)))
    ids = {lab[0, 0], lab[0, -1], lab[-1, 0], lab[-1, -1]} - {0}
    bg = np.isin(lab, list(ids))
    # the backdrop also fills holes inside the sprite only if connected; keep those (they are shadow / outline)
    a = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([rgb, a])


def main():
    for n in (32, 33, 34):
        im = np.array(Image.open(SRC / f"src{n}.png").convert("RGB"))
        nat = mode_down(im, 2)
        rgba = cut_background(nat)
        Image.fromarray(rgba).save(GEN / f"sheet{n}.png")
        a = rgba[..., 3] > 0
        cols = np.flatnonzero(a.any(0))
        runs = []
        s = None
        for x in range(a.shape[1]):
            if a[:, x].any():
                if s is None:
                    s = x
            elif s is not None:
                runs.append((s, x - 1))
                s = None
        if s is not None:
            runs.append((s, a.shape[1] - 1))
        rows = np.flatnonzero(a.any(1))
        print(n, rgba.shape[:2], "rows", rows.min(), rows.max(), "runs", runs)


if __name__ == "__main__":
    main()
