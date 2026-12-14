#!/usr/bin/env python
"""Slice the mob art sheets into game sprites. No sprite is drawn here: this only cuts, cleans and scales supplied art.

    python scripts/mobs/build_mobs.py                 # cut + clean + write game assets and manifest
    python scripts/mobs/build_mobs.py --preview       # also write art-src/mobs/preview.png
    python scripts/mobs/build_mobs.py --tol 20 --keep-shadow

Pipeline, per sheet (art-src/mobs/<sheet>):
  1. Background: flood-fill from the four corners through near-black pixels (tolerance --tol, default 18). Pixels inside a
     creature are never touched, because only the region connected to a corner is removed (not a global colour replace).
     Baked ground shadows (flat, thick, wide dark-purple ellipses touching the background) are removed too, since the game
     draws its own shadows; --keep-shadow leaves them in.
  2. Slice: columns with no pixels are gaps; the N-1 widest gaps split the row into the N named mobs, left to right.
     Each cut is saved at full resolution to art-src/mobs/cut/<name>.png.
  3. Pixel grid: the source art's own pixel size is detected (edge periodicity), then the sprite is sampled once per art
     pixel with Image.NEAREST (block centres), so the pixel art stays crisp instead of being smeared by a resize.
  4. Defringe: a one-pixel dark outline is rebuilt around the silhouette (the flood fill eats the outer black outline) and
     very dark boundary pixels are snapped to it, which removes JPG halos.
  5. Scale: Image.NEAREST only. Integer scale where it fits; feet aligned to a shared bottom-centre baseline in a 128 px
     (144 px for bosses) battle frame, and a 48 px (80 px) world frame.
Then it writes 4x4 idle/walk/attack/hurt sheets at public/assets/arena/enemy-<id>-battle.png and -world.png and src/arena/sprites/manifest.mobs.json.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sprite_motion import sheet as motion_sheet

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "mobs"
CUT = SRC / "cut"
OUT = ROOT / "public" / "assets" / "arena"
MANIFEST = ROOT / "src" / "arena" / "sprites" / "manifest.mobs.json"

# sheet file -> the mobs on it, left to right
SHEETS = [
    ("undercity.png", ["gloom_moth", "crate_mimic", "iron_golem"]),
    ("sanctum.png", ["veil_pangolin", "mossbound_sloth", "mirror_shade", "pillar_sentinel"]),
    ("shardwood.png", ["shard_hopper", "echo_bat", "facet_beetle"]),
    ("breach.png", ["fracture_wraith", "sentry_drone", "void_maw", "breach_warden"]),
    ("ember.png", ["slag_crawler", "ash_hound", "charge_thief"]),
    ("lumen.png", ["static_wisp", "surge_bot", "hiss_serpent"]),
    ("sanctum-boss.webp", ["mirror_hydra"]),
    ("deck.png", ["scrap_crab", "rust_gremlin"]),
]
FROSTSPIRE_ART = ("frostling", "rime_hound", "whiteout_owl")
FLYING = {"gloom-moth", "echo-sprite", "whiteout-owl", "static-sprite", "sentry-drone"}
CRAWLING = {"void-maw", "mirror-hydra", "noise-sprite", "slag-crawler", "mossbound-sloth", "crate-mimic"}
# art name -> game enemy id. Existing drifters keep their ids so saves, quests and gates keep working.
GAME_ID = {
    "scrap_crab": "data-gremlin", "static_wisp": "static-sprite", "rust_gremlin": "cache-gremlin", "hiss_serpent": "noise-sprite",
    "shard_hopper": "bit-blob", "surge_bot": "overflow-gremlin", "echo_bat": "echo-sprite", "charge_thief": "token-thief",
    "breach_warden": "jargon-jester",
}
BIG = {"charge_thief", "breach_warden", "iron_golem", "mirror_hydra", "frost_vortex"}     # mini-boss and bosses: 144 px battle frame
INK = (24, 14, 34)
DEFAULT_PIXEL = 5.0


def game_id(name: str) -> str:
    return GAME_ID.get(name, name.replace("_", "-"))


# ------------------------------------------------------------------ 1. background
def remove_background(img: Image.Image, tol: int, keep_shadow: bool) -> np.ndarray:
    """RGBA array: corner flood fill through near-background pixels, then (optionally) the baked ground shadows."""
    rgb = np.asarray(img.convert("RGB")).astype(np.int16)
    h, w, _ = rgb.shape
    corners = np.concatenate([rgb[:6, :6].reshape(-1, 3), rgb[:6, -6:].reshape(-1, 3), rgb[-6:, :6].reshape(-1, 3), rgb[-6:, -6:].reshape(-1, 3)])
    bg_col = np.median(corners, axis=0)
    near = np.abs(rgb - bg_col).max(-1) <= tol
    lab, _ = ndi.label(near, structure=np.ones((3, 3)))
    seeds = {lab[0, 0], lab[0, -1], lab[-1, 0], lab[-1, -1]} - {0}
    bg = np.isin(lab, list(seeds))
    if not keep_shadow:
        bg = remove_shadows(rgb, bg)
    a = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([rgb.clip(0, 255).astype(np.uint8), a])


def remove_shadows(rgb: np.ndarray, bg: np.ndarray) -> np.ndarray:
    """A baked ground shadow is a flat, thick, wide, dark blob touching the background; outlines are thin, so they stay."""
    dark = (rgb.max(-1) < 130) & ~bg
    q = (rgb // 14).astype(np.int32)
    code = q[..., 0] * 10000 + q[..., 1] * 100 + q[..., 2]
    near_bg = ndi.binary_dilation(bg, iterations=2)
    shadow = np.zeros_like(bg)
    for c in np.unique(code[dark & near_bg]):
        m = dark & (code == c)
        lab, n = ndi.label(m, structure=np.ones((3, 3)))
        if n == 0:
            continue
        sizes = ndi.sum(m, lab, range(1, n + 1))
        for i, sz in enumerate(sizes, start=1):
            if sz < 220:
                continue
            comp = lab == i
            if not (comp & near_bg).any():
                continue
            ys, xs = np.nonzero(comp)
            bw, bh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
            thick = ndi.distance_transform_edt(np.pad(comp, 1)).max()
            if bw / bh >= 2.0 and thick >= 4:
                shadow |= comp
    if shadow.any():
        halo = ndi.binary_dilation(shadow, iterations=3) & (rgb.max(-1) < 150)
        shadow |= halo
        # one more pass of anything dark that now touches the cleared area and looks like the same shadow colour
    return bg | shadow


# ------------------------------------------------------------------ 2. slice
def _group_masks(alpha: np.ndarray, lab: np.ndarray, seeds: list[int], cnt: int) -> list[np.ndarray]:
    objs = ndi.find_objects(lab)

    def box(i):
        sl = objs[i - 1]
        return sl[1].start, sl[0].start, sl[1].stop, sl[0].stop

    owner = {sd: sd for sd in seeds}
    for i in range(1, cnt + 1):
        if i in owner:
            continue
        x0, y0, x1, y1 = box(i)
        best, bd = seeds[0], 1e18
        for sd in seeds:
            sx0, sy0, sx1, sy1 = box(sd)
            dx, dy = max(sx0 - x1, x0 - sx1, 0), max(sy0 - y1, y0 - sy1, 0)
            if dx * dx + dy * dy < bd:
                best, bd = sd, dx * dx + dy * dy
        owner[i] = best
    masks = [np.isin(lab, [i for i, o in owner.items() if o == sd]) & alpha for sd in seeds]
    return sorted(masks, key=lambda m: np.nonzero(m)[1].mean())


def split_components(alpha: np.ndarray, n: int) -> list[np.ndarray]:
    """N masks, left to right. Blobs are grown by the smallest dilation that leaves N real sprites (each at least 6% of the
    ink), then every small piece (crystals, sparks, thin tails) goes to the nearest sprite."""
    total = alpha.sum()
    for it in (1, 2, 3, 4, 6, 8):
        lab, cnt = ndi.label(ndi.binary_dilation(alpha, iterations=it), structure=np.ones((3, 3)))
        if cnt < n:
            continue
        area = np.array(ndi.sum(alpha, lab, range(1, cnt + 1)))
        order = np.argsort(area)[::-1]
        if area[order[n - 1]] < 0.06 * total / n * 1.0:
            continue
        return _group_masks(alpha, lab, [int(i) + 1 for i in order[:n]], cnt)
    sys.exit(f"could not split the sheet into {n} sprites")


def trim(rgba: np.ndarray) -> np.ndarray:
    ys, xs = np.nonzero(rgba[..., 3])
    return rgba[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]


# ------------------------------------------------------------------ 3. the art's own pixel grid
def _profile(rgba: np.ndarray, axis: int) -> np.ndarray:
    rgb = rgba[..., :3].astype(np.int16)
    op = rgba[..., 3] > 0
    if axis == 1:
        d = np.abs(np.diff(rgb, axis=1)).sum(-1) * (op[:, 1:] & op[:, :-1])
        e = d.sum(0).astype(float)
    else:
        d = np.abs(np.diff(rgb, axis=0)).sum(-1) * (op[1:] & op[:-1])
        e = d.sum(1).astype(float)
    if len(e) < 40:
        return np.zeros(len(e))
    return e - np.convolve(e, np.ones(9) / 9, mode="same")


def _lag(e: np.ndarray) -> tuple[float, float]:
    """Pixel size from the autocorrelation of the edge profile: the smallest strong peak (harmonics are bigger)."""
    if not e.any():
        return 0.0, 0.0
    ac = np.correlate(e, e, mode="full")[len(e) - 1:]
    ac = ac / (ac[0] + 1e-9)
    lags = np.arange(3, min(40, len(ac) - 1))
    top = max(ac[l] for l in lags)
    for l in lags:
        if ac[l] >= 0.8 * top and ac[l] >= ac[l - 1] and ac[l] >= ac[l + 1]:
            return float(l), float(ac[l])
    return 0.0, 0.0


def _refine(e: np.ndarray, p0: float):
    x = np.arange(len(e)) + 1
    tot = np.abs(e).sum() + 1e-9
    best = (-1, p0, 0.0)
    for p in np.arange(p0 * 0.92, p0 * 1.08, 0.01):
        z = (e * np.exp(-2j * np.pi * x / p)).sum()
        if abs(z) / tot > best[0]:
            best = (abs(z) / tot, p, (-np.angle(z) * p / (2 * np.pi)) % p)
    return best[1], best[2], best[0]


def detect_grid(rgba: np.ndarray):
    """(px, phase_x, py, phase_y, score): the source art's pixel blocks (about 5 source pixels each in the supplied sheets)."""
    ex, ey = _profile(rgba, 1), _profile(rgba, 0)
    (lx, sx), (ly, sy) = _lag(ex), _lag(ey)
    score = min(sx, sy)
    ok = lx and ly and score >= 0.12 and 4.0 <= lx <= 16.0 and 4.0 <= ly <= 16.0 and abs(lx - ly) <= 1.2
    px, py = (lx, ly) if ok else (DEFAULT_PIXEL, DEFAULT_PIXEL)         # the supplied sheets are drawn on a ~5 px grid
    px, fx, _ = _refine(ex, px)
    py, fy, _ = _refine(ey, py)
    return px, fx, py, fy, score if ok else -score


def sample_grid(rgba: np.ndarray, px, fx, py, fy) -> np.ndarray:
    """One pixel per art pixel, taken from the block centre with NEAREST sampling."""
    h, w = rgba.shape[:2]
    kx = np.arange(int(np.ceil((w - fx) / px)) + 1)
    ky = np.arange(int(np.ceil((h - fy) / py)) + 1)
    xs = np.clip((fx + (kx + 0.5) * px).astype(int), 0, w - 1)
    ys = np.clip((fy + (ky + 0.5) * py).astype(int), 0, h - 1)
    keep_x = (fx + kx * px) > -px * 0.5
    keep_y = (fy + ky * py) > -py * 0.5
    out = rgba[ys[keep_y]][:, xs[keep_x]]
    return out


# ------------------------------------------------------------------ 4. defringe / outline
def clean_edges(rgba: np.ndarray, outline: bool) -> np.ndarray:
    a = rgba[..., 3] > 0
    # drop 1-pixel specks that are almost black: leftover JPG fringe
    lone = a & ~ndi.binary_erosion(ndi.binary_dilation(a, iterations=0), structure=np.ones((3, 3)))
    lum = rgba[..., :3].astype(int).sum(-1)
    specks = a & (lum < 120) & (ndi.convolve(a.astype(int), np.ones((3, 3)), mode="constant") <= 2)
    a &= ~specks
    out = rgba.copy()
    out[..., 3] = np.where(a, 255, 0)
    edge = a & ~ndi.binary_erosion(a, structure=ndi.generate_binary_structure(2, 1))
    dark = edge & (lum < 150)
    out[dark, :3] = INK
    if outline:
        ring = ndi.binary_dilation(a, structure=ndi.generate_binary_structure(2, 1)) & ~a
        pad = np.zeros((out.shape[0] + 2, out.shape[1] + 2, 4), np.uint8)
        pad[1:-1, 1:-1] = out
        rp = np.pad(ring, 1)
        pad[rp, :3] = INK
        pad[rp, 3] = 255
        ys, xs = np.nonzero(pad[..., 3])
        return pad[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]
    return out


def reduce_palette(rgba: np.ndarray, colors: int = 64) -> np.ndarray:
    """Merge JPG-noise variants of the same colour (alpha untouched)."""
    a = rgba[..., 3] > 0
    if not a.any():
        return rgba
    img = Image.fromarray(rgba[..., :3]).quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = rgba.copy()
    out[..., :3] = np.asarray(img)
    return out


# ------------------------------------------------------------------ 5. scale + place
def nearest(img: Image.Image, w: int, h: int) -> Image.Image:
    return img.resize((max(1, w), max(1, h)), Image.NEAREST)


def place(sprite: Image.Image, frame: int, bottom: int, pad: int = 1, n_want: int = 2, min_fit: float = 0.8) -> tuple[Image.Image, int]:
    """Whole-number scale so every mob shares one pixel size; if that overflows the frame by a little, a NEAREST shrink to fit
    (never below 80% of the wanted scale). Feet on a shared baseline, centred horizontally."""
    w, h = sprite.size
    rw, rh = frame - 2 * pad, frame - bottom - pad
    s_fit = min(rw / (w * n_want), rh / (h * n_want))
    if s_fit >= 1:
        n, big = n_want, nearest(sprite, w * n_want, h * n_want)
    elif s_fit >= min_fit or n_want == 1:
        n, big = 0, nearest(sprite, int(w * n_want * s_fit), int(h * n_want * s_fit))
    else:
        n, big = 1, nearest(sprite, w, h)
        if big.width > rw or big.height > rh:
            f = min(rw / w, rh / h)
            n, big = 0, nearest(sprite, int(w * f), int(h * f))
    canvas = Image.new("RGBA", (frame, frame), (0, 0, 0, 0))
    canvas.paste(big, ((frame - big.width) // 2, frame - bottom - big.height), big)
    return canvas, n


# ------------------------------------------------------------------ main
def process(args) -> tuple[dict, list[tuple[str, Image.Image, Image.Image, dict]]]:
    CUT.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    manifest: dict = {"sprites": {}}
    done: list = []
    for sheet, names in SHEETS:
        path = SRC / sheet
        if not path.exists():
            print(f"  skip {sheet}: not supplied ({', '.join(names)})")
            continue
        rgba = remove_background(Image.open(path), args.tol, args.keep_shadow)
        masks = split_components(rgba[..., 3] > 0, len(names))
        for name, mask in zip(names, masks):
            one_ = rgba.copy()
            one_[..., 3] = np.where(mask, 255, 0)
            cut = trim(one_)
            Image.fromarray(cut, "RGBA").save(CUT / f"{name}.png")
            px, fx, py, fy, score = detect_grid(cut)
            native = sample_grid(cut, px, fx, py, fy)
            mode = f"grid {px:.2f}x{py:.2f}px ({'measured' if score > 0 else 'default 5px'})"
            native = reduce_palette(clean_edges(native, not args.no_outline))
            spr = Image.fromarray(native, "RGBA")
            big = name in BIG
            bf, wf = (144, 80) if big else (128, 48)
            battle, nb = place(spr, bf, round(bf * 0.05), 1, 2, 0.7 if big else 0.8)
            world, nw = place(spr, wf, 2, 1, 1)
            gid = game_id(name)
            battle.save(OUT / f"enemy-{gid}-battle.png")
            world.save(OUT / f"enemy-{gid}-world.png")
            one = {"idle": {"row": 0, "frames": 1, "fps": 0}, "attack": {"row": 0, "frames": 1, "fps": 0}, "hurt": {"row": 0, "frames": 1, "fps": 0}}
            def ink(img):  # where the drawing sits in its frame (fractions, top/bottom): the code animation splits it into bands
                bb = img.getbbox()
                return [round(bb[1] / img.height, 4), round(bb[3] / img.height, 4)]
            manifest["sprites"][f"enemy-{gid}-battle"] = {"src": f"/assets/arena/enemy-{gid}-battle.png", "frameW": bf, "frameH": bf, "sheetW": bf, "sheetH": bf, "anims": one, "ink": ink(battle)}
            manifest["sprites"][f"enemy-{gid}-world"] = {"src": f"/assets/arena/enemy-{gid}-world.png", "frameW": wf // 2, "frameH": wf // 2, "sheetW": wf // 2, "sheetH": wf // 2, "anims": one, "ink": ink(world)}
            done.append((name, battle, world, {"id": gid, "native": spr.size, "scale": nb, "mode": mode}))
            print(f"  {name:16s} -> {gid:18s} native {spr.size[0]}x{spr.size[1]}  x{nb or 'shrunk'}  {mode}")
    # Frostspire art is supplied as individual transparent PNGs. Sample it to a
    # small native grid before scaling, preserving the game's hard pixel edges.
    for name in FROSTSPIRE_ART:
        path = SRC / "frostspire" / f"{name}.png"
        if not path.exists():
            print(f"  skip {name}: not supplied")
            continue
        source = Image.open(path).convert("RGBA")
        alpha = source.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
        source.putalpha(alpha)
        source = source.crop(source.getbbox())
        width, height = source.size
        factor = 48 / max(width, height)
        native = nearest(source, round(width * factor), round(height * factor))
        native = Image.fromarray(reduce_palette(np.asarray(native).copy(), 48), "RGBA")
        battle, nb = place(native, 128, 6, 1, 2)
        world, nw = place(native, 48, 2, 1, 1)
        gid = game_id(name)
        battle.save(OUT / f"enemy-{gid}-battle.png")
        world.save(OUT / f"enemy-{gid}-world.png")
        one = {state: {"row": 0, "frames": 1, "fps": 0} for state in ("idle", "attack", "hurt")}
        for view, frame, image in (("battle", 128, battle), ("world", 24, world)):
            box = image.getbbox()
            manifest["sprites"][f"enemy-{gid}-{view}"] = {
                "src": f"/assets/arena/enemy-{gid}-{view}.png",
                "frameW": frame, "frameH": frame, "sheetW": frame, "sheetH": frame,
                "anims": one, "ink": [round(box[1] / image.height, 4), round(box[3] / image.height, 4)],
            }
        done.append((name, battle, world, {"id": gid, "native": native.size, "scale": nb, "mode": "transparent source"}))
        print(f"  {name:16s} -> {gid:18s} native {native.width}x{native.height}  x{nb or 'shrunk'}  transparent source")
    # Give every enemy, including bosses, actual idle, attack and hurt frames.
    for key, meta in manifest["sprites"].items():
        path = OUT / Path(meta["src"]).name
        base = Image.open(path).convert("RGBA")
        gid = key.removeprefix("enemy-").removesuffix("-battle").removesuffix("-world")
        motion = "fly" if gid in FLYING else "crawl" if gid in CRAWLING else "walk"
        animated, anims = motion_sheet(base, step=2, fps=4, motion=motion, creature=gid)
        animated.save(path)
        meta["sheetW"] = meta["frameW"] * 4
        meta["sheetH"] = meta["frameH"] * 4
        meta["anims"] = anims
    return manifest, done


def preview(done) -> None:
    cols = 6
    cell = 160
    rows = (len(done) + cols - 1) // cols
    bd = Image.open(ROOT / "public" / "assets" / "arena" / "backdrop-day.png").convert("RGBA")
    board = Image.new("RGBA", (cols * cell, rows * (cell + 56)), (30, 24, 44, 255))
    for i, (name, battle, world, info) in enumerate(done):
        x, y = (i % cols) * cell, (i // cols) * (cell + 56)
        tile = bd.crop((200, 90, 200 + cell, 90 + cell)).copy()
        tile.alpha_composite(battle, ((cell - battle.width) // 2, cell - battle.height - 2))
        board.paste(tile, (x, y))
        board.alpha_composite(world, (x + 4, y + cell + 4))
    board.convert("RGB").save(SRC / "preview.png")
    print(f"preview -> {SRC / 'preview.png'}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--tol", type=int, default=18, help="background tolerance for the corner flood fill (15-20)")
    ap.add_argument("--keep-shadow", action="store_true", help="keep the baked ground shadows")
    ap.add_argument("--no-outline", action="store_true", help="don't rebuild the 1px outline")
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    manifest, done = process(args)
    MANIFEST.write_text(json.dumps(manifest), encoding="utf8")
    print(f"{len(done)} mobs -> {OUT}  |  manifest -> {MANIFEST.relative_to(ROOT)}")
    if args.preview:
        preview(done)


if __name__ == "__main__":
    main()
