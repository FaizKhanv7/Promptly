"""Animate the flame inside the lamp lanterns.

    python scripts/props/animate_lamp.py            # writes public/assets/arena/prop-lamp.png (4 frames) and updates manifest.extra.json
    python scripts/props/animate_lamp.py --preview  # also writes art-src/props/lamp-preview.png

The still lamp (art-src/props/prop-lamp-still.png, drawn at 2x) has a painted flame in its glass. This redraws just that flame in four frames, the tip
leaning one way, then the other, with a flicker in between, and leaves every other pixel alone. The game plays the four frames as an idle loop.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
STILL = ROOT / "art-src" / "props" / "prop-lamp-still.png"
OUT = ROOT / "public" / "assets" / "arena" / "prop-lamp.png"
MANIFEST = ROOT / "src" / "arena" / "sprites" / "manifest.extra.json"

X0, X1, Y0, Y1 = 16, 22, 14, 23          # the glass, in the 2x sheet (inclusive)
BG = (236, 128, 52)                      # orange behind the flame
BG_TOP = (250, 170, 66)                  # the lighter top of the glass
PAL = {"m": (168, 38, 62), "p": (232, 84, 40), "r": (252, 150, 50), "v": (255, 206, 92), "y": (255, 238, 160)}
FLAME_PIXELS = {(168, 38, 62), (232, 84, 40), (252, 150, 50), (255, 206, 92)}

# one flame per frame, 7 columns x 10 rows (the glass). 'm' outline, 'p' body, 'r' warm, 'v' hot core, 'y' the brightest point.
FRAMES = [
    [  # upright
        "...m...",
        "...m...",
        "..mpm..",
        "..mpm..",
        ".mpppm.",
        ".mprpm.",
        ".mprrm.",
        ".mrvrm.",
        ".mrvvm.",
        "..mmm..",
    ],
    [  # leans right, a little taller
        "....m..",
        "...mpm.",
        "...mpm.",
        "..mppm.",
        "..mprpm",
        ".mpprpm",
        ".mprrpm",
        ".mrvrm.",
        ".mrvvm.",
        "..mmm..",
    ],
    [  # flicker: low and wide
        "...m...",
        "..mpm..",
        "..mpm..",
        ".mpppm.",
        ".mpppm.",
        ".mprrpm",
        "mprvrpm",
        "mprvvrm",
        ".mrvvm.",
        "..mmm..",
    ],
    [  # leans left
        "..m....",
        ".mpm...",
        ".mpm...",
        ".mppm..",
        "mpprm..",
        "mprppm.",
        "mprrpm.",
        ".mrvrm.",
        ".mrvvm.",
        "..mmm..",
    ],
]


def frame(img: np.ndarray, shape: list[str]) -> np.ndarray:
    out = img.copy()
    # clear the old flame back to the glass colour (lighter at the top, like the painted one)
    for y in range(Y0, Y1 + 1):
        for x in range(X0, X1 + 1):
            if tuple(out[y, x, :3]) in FLAME_PIXELS:
                out[y, x, :3] = BG_TOP if y < Y0 + 3 else BG
    for r, row in enumerate(shape):
        for c, ch in enumerate(row):
            if ch != ".":
                out[Y0 + r, X0 + c, :3] = PAL[ch]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    img = np.array(Image.open(STILL).convert("RGBA"))
    frames = [frame(img, s) for s in FRAMES]
    sheet = np.concatenate(frames, axis=1)
    Image.fromarray(sheet).save(OUT)
    m = json.loads(MANIFEST.read_text(encoding="utf8"))
    e = m["sprites"]["prop-lamp"]
    fw = img.shape[1] // 2
    e.update({"frameW": fw, "frameH": img.shape[0] // 2, "sheetW": fw * 4, "sheetH": img.shape[0] // 2, "anims": {"idle": {"row": 0, "frames": 4, "fps": 6}}})
    MANIFEST.write_text(json.dumps(m), encoding="utf8")
    print("wrote", OUT.name, sheet.shape)
    if args.preview:
        bg = Image.new("RGBA", (sheet.shape[1], sheet.shape[0]), (60, 90, 60, 255))
        bg.alpha_composite(Image.fromarray(sheet))
        bg.crop((0, 0, sheet.shape[1], 40)).resize((sheet.shape[1] * 6, 240), Image.NEAREST).save(ROOT / "art-src" / "props" / "lamp-preview.png")


if __name__ == "__main__":
    main()
