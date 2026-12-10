#!/usr/bin/env python
"""Bring the painted arenas to life without redrawing them.

    python -m scripts.arenas.animate_paintings            # writes the layers, manifest.arenas.json and arenaScenes.json
    python -m scripts.arenas.animate_paintings --debug    # also writes art-src/arenas/gen/debug_<id>.png (what was found)

Each art-src/arenas/<id>.webp is sampled to its own 256 x 144 pixels (one sample per 4x4 block, NEAREST). From that:
  * clouds   the painted clouds are cut out as a sprite layer, the sky behind them is filled in from its neighbours, and the game
             slides the cloud layer across the sky (clipped to where the sky is), so the clouds are the painted ones, moving.
  * falls    waterfalls: the water's own pixels scroll down, a step per frame, so it keeps its painted look and visibly runs.
  * water    streams and pools ripple sideways. Lava and glowing cracks pulse in a wave. Stars twinkle.
Everything else is the painting, untouched. A particle recipe per arena is layered on top by the game.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "arenas"
OUT = ROOT / "public" / "assets" / "arena"
MANIFEST = ROOT / "src" / "arena" / "sprites" / "manifest.arenas.json"
DATA = ROOT / "src" / "arena" / "data" / "arenaScenes.json"
GEN = SRC / "gen"
W, H, N = 256, 144, 8

# All boxes are (x0, y0, x1, y1) in the picture's own 256 x 144 pixels.
#   clouds: {"box": where clouds can be, "rule": "blue" (blue sky, white clouds) or "lift" (any sky: cloud = lighter than its row), "lift": n}
#   falls / water / glow: boxes of moving water, rippling water, and pulsing light (lava, cracks, fire)
#   stars: box to look for stars in
SPEC = {
    "waystation_deck": {
        "clouds": {"box": (90, 0, 226, 66), "rule": "blue"}, "seconds": 150,
        "falls": [(102, 17, 110, 44), (192, 14, 200, 42), (145, 38, 151, 62)], "water": [(204, 90, 256, 112)],
        "particles": [{"kind": "leaf", "count": 10, "colors": ["#7FCB63", "#B6E88A", "#F6D98A"]}, {"kind": "mote", "count": 18, "colors": ["#FFFFFF", "#FFF3B0"]}],
    },
    "shardwood": {
        "stars": (96, 0, 256, 44), "glow": [("crystal", (0, 0, 256, 144))],
        "particles": [{"kind": "shootingstar", "count": 1, "colors": ["#FFFFFF"]}, {"kind": "firefly", "count": 24, "colors": ["#E7CCFF", "#C9A8FF", "#FFFFFF"]}, {"kind": "petal", "count": 8, "colors": ["#F6B8E8", "#E78AD0"]}],
    },
    "lumen_flats": {
        "clouds": {"box": (98, 0, 200, 30), "rule": "lift", "lift": 10}, "seconds": 130,
        "water": [(84, 76, 256, 100)],
        "particles": [{"kind": "leaf", "count": 16, "colors": ["#E58A2A", "#FFC24A", "#C0392B", "#8E9A3C"]}, {"kind": "mote", "count": 12, "colors": ["#FFE8A8", "#FFFFFF"]}],
    },
    "ember_reach": {
        "glow": [("lava", (100, 34, 214, 92)), ("lava", (186, 8, 230, 40)), ("lava", (0, 96, 256, 144))],
        "particles": [{"kind": "ember", "count": 34, "colors": ["#FFB04A", "#FF7A2B", "#FFE9A8", "#E2551E"]}, {"kind": "ash", "count": 14, "colors": ["#8A7A82", "#5A4A52"]}],
    },
    "the_breach": {
        "stars": (0, 0, 256, 40), "falls": [(60, 14, 70, 48)], "glow": [("cyan", (0, 84, 256, 144)), ("violet", (150, 0, 230, 66))],
        "particles": [{"kind": "shootingstar", "count": 1, "colors": ["#FFFFFF"]}, {"kind": "spark", "count": 26, "colors": ["#B060FF", "#5AC8FF", "#FFFFFF"]}, {"kind": "mote", "count": 16, "colors": ["#E0C8FF", "#9ADCFF"]}, {"kind": "lightning", "count": 1, "colors": ["#E0C8FF"]}],
    },
    "frostspire": {
        "clouds": {"box": (62, 0, 160, 22), "rule": "lift", "lift": 22}, "seconds": 120,
        "particles": [{"kind": "snow", "count": 70, "colors": ["#FFFFFF", "#DCEBFF"]}, {"kind": "mote", "count": 8, "colors": ["#FFFFFF"]}],
    },
    "the_undercity": {
        "glow": [("lava", (80, 92, 172, 124)), ("lava", (190, 46, 224, 88)), ("lava", (30, 30, 60, 56))],
        "particles": [{"kind": "steam", "count": 10, "colors": ["#C8D0E0", "#9AA6BC"]}, {"kind": "spark", "count": 16, "colors": ["#FFB04A", "#FF8A2A", "#FFE9A8"]}],
    },
    "the_sanctum": {
        "stars": (0, 0, 256, 36), "falls": [(27, 18, 36, 52), (59, 46, 70, 76), (219, 50, 230, 80), (239, 18, 250, 46)], "water": [(0, 84, 90, 106), (190, 86, 256, 106)],
        "particles": [{"kind": "shootingstar", "count": 1, "colors": ["#FFFFFF"]}, {"kind": "mote", "count": 26, "colors": ["#F0E0FF", "#C8A0FF", "#FFFFFF"]}, {"kind": "petal", "count": 10, "colors": ["#F6B8E8", "#FFD0F0"]}],
    },
}


def load(sid: str) -> np.ndarray:
    return np.array(Image.open(SRC / f"{sid}.webp").convert("RGB").resize((W, H), Image.NEAREST))


def lum(a: np.ndarray) -> np.ndarray:
    return a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11


def box_mask(box) -> np.ndarray:
    m = np.zeros((H, W), bool)
    x0, y0, x1, y1 = box
    m[y0:y1, x0:x1] = True
    return m


# ───────────────────────────────────────── clouds ─────────────────────────────────────────
def find_clouds(img: np.ndarray, spec: dict):
    """-> (cloud pixels, the sky they may cross, the plain sky), as boolean arrays."""
    c = spec.get("clouds")
    if not c:
        z = np.zeros((H, W), bool)
        return z, z, z
    region = box_mask(c["box"])
    f = img.astype(int)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    L = lum(f.astype(float))
    if c["rule"] == "blue":
        sky = (b >= 238) & (b - r >= 50)
        cloud = (L >= 188) & ((f.max(axis=2) - f.min(axis=2)) <= 78) & (b >= 214)
        plain = region & sky
        allowed = region & (sky | cloud)
        allowed = ndi.binary_closing(allowed, iterations=1)
        # a pale fall or a lit rock inside the sky must not become cloud: keep only cloud pieces that touch real sky
        lab, n = ndi.label(allowed, structure=np.ones((3, 3)))
        sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
        allowed = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 60])
        cl = cloud & allowed
    else:                                     # a clean box of open sky: cloud = lighter than the row it sits in
        allowed = region.copy()
        med = np.median(L, axis=1, keepdims=True)
        cl = allowed & (L > med + c.get("lift", 12))
        plain = allowed & ~cl
    cl = ndi.binary_opening(cl, iterations=1)
    cl = ndi.binary_dilation(cl, iterations=1) & allowed
    lab, n = ndi.label(cl, structure=np.ones((3, 3)))
    sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s >= 12]
    if c["rule"] == "blue":
        # a cloud that touches an island, a tree or the stall stays where it is, as part of the painting: only clouds out in clear
        # sky are lifted and moved, so there is never a hole to patch against scenery
        clear = ndi.binary_closing(allowed, iterations=4) & region       # painterly specks in the sky don't count as scenery
        dist = ndi.distance_transform_edt(np.pad(clear, 1))[1:-1, 1:-1]   # distance to the nearest scenery pixel
        keep = [i for i in keep if dist[lab == i].min() > 0]
    cl = np.isin(lab, keep)
    return cl, allowed, plain & allowed & ~cl


def fill_sky(img: np.ndarray, cloud: np.ndarray, allowed: np.ndarray, plain: np.ndarray) -> np.ndarray:
    """The picture with its clouds taken out: the sky behind them, filled in from clean sky only (never from islands or trees), softly."""
    target = ndi.binary_dilation(cloud, iterations=2)
    unknown = ~plain | target                                           # the only known pixels are plain sky
    k = 2
    small = cv2.resize(img, (W // k, H // k), interpolation=cv2.INTER_AREA)
    sm = cv2.resize(unknown.astype(np.uint8) * 255, (W // k, H // k), interpolation=cv2.INTER_NEAREST)
    fill = cv2.inpaint(small, sm, 5, cv2.INPAINT_TELEA)
    fill = cv2.resize(cv2.GaussianBlur(fill, (0, 0), 1.0), (W, H), interpolation=cv2.INTER_LINEAR)
    out = img.copy()
    out[target] = (fill[target] // 6 * 6 + 3).astype(np.uint8)
    return out


# ───────────────────────────────────────── moving water, light and stars ─────────────────────────────────────────
def water_pixels(img: np.ndarray, box) -> np.ndarray:
    r, g, b = [img[..., i].astype(int) for i in range(3)]
    return box_mask(box) & (b > r + 35) & (g > r + 20) & (b > 140)


def fall_pixels(img: np.ndarray, box) -> np.ndarray:
    """Only the falling water: each row, the span between the fall's bright edge pixels (never the sky or island rock beside it)."""
    r, g, b = [img[..., i].astype(int) for i in range(3)]
    bright = box_mask(box) & (g >= 236) & (b >= 245) & (r >= 150) & (r <= 235)
    m = np.zeros((H, W), bool)
    for y in range(box[1], box[3]):
        xs = np.flatnonzero(bright[y])
        if len(xs) and xs.max() - xs.min() <= box[2] - box[0]:
            m[y, xs.min():xs.max() + 1] = True
    return ndi.binary_closing(m, structure=np.ones((3, 1))) & box_mask(box)


def light_pixels(img: np.ndarray, kind: str, box) -> np.ndarray:
    r, g, b = [img[..., i].astype(int) for i in range(3)]
    if kind == "lava":
        m = (r > 205) & (g > 85) & (b < 110) & (r - b > 110)
    elif kind == "cyan":
        m = (b > 200) & (g > 150) & (r < 130)
    elif kind == "crystal":
        m = (r > 185) & (g > 135) & (b > 230)
    else:                                       # violet light
        m = (r > 170) & (b > 200) & (g < 140)
    return box_mask(box) & m


def star_pixels(img: np.ndarray, box) -> np.ndarray:
    L = lum(img.astype(float))
    med = ndi.median_filter(L, size=7)
    s = box_mask(box) & (L - med > 55) & (L > 150)
    # a star is a speck: drop anything that is part of a bigger bright shape
    lab, n = ndi.label(s, structure=np.ones((3, 3)))
    sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz <= 3])


def build_frames(img: np.ndarray, spec: dict) -> np.ndarray:
    """N frames side by side (RGBA): only the pixels that move are drawn."""
    sheet = np.zeros((H, W * N, 4), np.uint8)

    def put(f, mask, rgb):
        sl = sheet[:, f * W:(f + 1) * W]
        sl[mask, :3] = rgb[mask]
        sl[mask, 3] = 255

    ys, xs = np.mgrid[0:H, 0:W]
    for box in spec.get("falls", []):
        mask = fall_pixels(img, box)
        if mask.sum() < 8:
            continue
        x0, y0, x1, y1 = box
        for f in range(N):
            fr = img.copy()
            # the fall's own pixels run down their column; nothing outside the fall (island rock, sky, trees) ever moves or is borrowed
            for x in range(x0, x1):
                col = mask[:, x]
                y = y0
                while y < y1:
                    if not col[y]:
                        y += 1
                        continue
                    e = y
                    while e < y1 and col[e]:
                        e += 1
                    run = img[y:e, x]
                    if len(run) > 1:
                        fr[y:e, x] = np.roll(run, (f * 3) % len(run), axis=0)
                    y = e
            put(f, mask, fr)
    for box in spec.get("water", []):
        mask = water_pixels(img, box)
        if mask.sum() < 8:
            continue
        x0, y0, x1, y1 = box
        for f in range(N):
            fr = img.copy()
            reg = img[y0:y1, x0:x1].copy()
            for yy in range(reg.shape[0]):
                reg[yy] = np.roll(reg[yy], int(round(np.sin(f / N * 2 * np.pi + (y0 + yy) * 0.9) * 1.6)), axis=0)
            fr[y0:y1, x0:x1] = reg
            put(f, mask, fr)
    for kind, box in spec.get("glow", []):
        mask = light_pixels(img, kind, box)
        if mask.sum() < 8:
            continue
        for f in range(N):
            k = 1 + 0.22 * np.sin(2 * np.pi * (f / N) + ys / 9.0 + xs / 34.0)
            fr = np.clip(img.astype(float) * k[..., None] + (k[..., None] - 1) * 40, 0, 255).astype(np.uint8)
            put(f, mask, fr)
    if spec.get("stars"):
        mask = star_pixels(img, spec["stars"])
        rng = np.random.default_rng(7)
        pts = np.argwhere(mask)
        for (y, x) in pts:
            ph = int(rng.integers(0, N))
            for f in range(N):
                k = (f + ph) % N
                if k == 0:
                    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                        if 0 <= y + dy < H and 0 <= x + dx < W:
                            sheet[y + dy, f * W + x + dx] = (255, 255, 255, 255 if (dx, dy) == (0, 0) else 170)
                elif k in (1, 7):
                    sheet[y, f * W + x] = (235, 235, 255, 255)
                elif k in (3, 4, 5):
                    sheet[y, f * W + x] = (*(img[y, x] * 0.55).astype(np.uint8), 255)
    return sheet


def process(sid: str, debug: bool):
    img = load(sid)
    spec = SPEC[sid]
    cloud, allowed, plain = find_clouds(img, spec)
    has_clouds = bool(cloud.any())
    base = fill_sky(img, cloud, allowed, plain) if has_clouds else img.copy()
    sheet = build_frames(img, spec)
    cloud_rgba = np.zeros((H, W, 4), np.uint8)
    cloud_rgba[..., :3] = img
    cloud_rgba[..., 3] = np.where(cloud, 255, 0)
    allow = np.full((H, W, 4), 255, np.uint8)
    allow[..., 3] = np.where(allowed, 255, 0)
    if debug:
        GEN.mkdir(parents=True, exist_ok=True)
        dbg = img.copy()
        dbg[allowed & ~cloud] = (dbg[allowed & ~cloud] * 0.5 + np.array([0, 110, 0]) * 0.5).astype(np.uint8)
        dbg[cloud] = (dbg[cloud] * 0.4 + np.array([255, 0, 0]) * 0.6).astype(np.uint8)
        moving = sheet[..., 3].reshape(H, N, W).any(axis=1)
        dbg2 = img.copy()
        dbg2[moving] = (dbg2[moving] * 0.4 + np.array([255, 0, 255]) * 0.6).astype(np.uint8)
        side = np.concatenate([base, dbg, dbg2], axis=1)
        Image.fromarray(side).resize((side.shape[1] * 2, side.shape[0] * 2), Image.NEAREST).save(GEN / f"debug_{sid}.png")
    return base, cloud_rgba, allow, sheet, has_clouds


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--debug", action="store_true")
    ap.add_argument("--only", default=None)
    args = ap.parse_args()
    manifest = {"sprites": {}}
    data = {}
    for sid, spec in SPEC.items():
        if args.only and sid != args.only:
            continue
        base, clouds, allow, sheet, has_clouds = process(sid, args.debug)
        files = {"scene": Image.fromarray(base, "RGB").convert("RGBA")}
        if has_clouds:
            files["clouds"] = Image.fromarray(clouds, "RGBA")
            files["allow"] = Image.fromarray(allow, "RGBA")
        has_flow = bool(sheet[..., 3].any())
        if has_flow:
            files["anim"] = Image.fromarray(sheet, "RGBA")
        for name, im in files.items():
            im.save(OUT / f"arena-{sid}-{name}.png")
            fw = W if name == "anim" else im.width
            frames = N if name == "anim" else 1
            manifest["sprites"][f"arena-{sid}-{name}"] = {"src": f"/assets/arena/arena-{sid}-{name}.png", "frameW": fw, "frameH": H, "sheetW": im.width, "sheetH": H, "anims": {"idle": {"row": 0, "frames": frames, "fps": 8 if name == "anim" else 0}}}
        data[sid] = {"clouds": has_clouds, "anim": has_flow, "seconds": spec.get("seconds", 150), "particles": spec["particles"]}
        print(f"  {sid:16s} clouds {'yes' if has_clouds else 'no ':3s}  moving water/light/stars {'yes' if has_flow else 'no'}")
    if not args.only:
        MANIFEST.write_text(json.dumps(manifest), encoding="utf8")
        DATA.write_text(json.dumps(data, indent=1), encoding="utf8")


if __name__ == "__main__":
    main()
