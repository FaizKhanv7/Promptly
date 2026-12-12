"""The site footer's landscape: a piece of the real Driftfall map, floating in the map's void.

    footer-island.png   the south edge of Waystation Shelf and Lumen South, cut from the baked map
                        (public/assets/arena/ground.png) with the same trees, boulders and props the
                        overworld draws on it, and the void around it made transparent. Its top and
                        sides are broken off with a ragged rim so it reads as a floating island.
    footer-space.png    the map's void (the same starfield and nebula as the overworld), as a strip
                        that repeats sideways behind the island

Trees, rocks and props are placed exactly as src/arena/world/Overworld.tsx places them (same hash,
same frames, same offsets). The world map is 32 px a tile; FooterScene.tsx shows this art at
--k CSS pixels per pixel and walks the drifters along WALK_Y.

    python -m tilegen.footer_map       writes both PNGs to public/assets/footer
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

from .engine import fbm, ink_of
from .terrain import void_background

ROOT = Path(__file__).resolve().parents[1]
ARENA = ROOT / "public" / "assets" / "arena"
T = 32

# The slice of the world, in tiles: x X0..X1 (exclusive), rows Y0..Y1 (exclusive).
X0, X1, Y0, Y1 = 23, 81, 64, 76
TOP_ROW = 65.55          # the island's broken top edge sits about here (just under row 65's tree line)
PAD = 24                 # transparent room above the crop for the tree line to stand in
WALK_Y = 69.0            # the row the drifters walk along (grass below the path), in tiles
SPACE_W = 1024           # the void strip repeats every this many pixels

TREE_SHEET = ["tree-green", "tree-shard", "tree-amber", "tree-ember", "tree-breach", "tree-tundra", "tree-green", "tree-sanctum"]
BIOME_FRAME = [0, 1, 2, 3, 4, 1, 3, 2]
VOID_RGB = {(10, 8, 30), (36, 20, 76), (16, 36, 92), (58, 34, 108), (235, 245, 255), (110, 235, 245), (200, 235, 255)}


def load_world() -> dict:
    s = (ROOT / "src" / "arena" / "world" / "overworldData.ts").read_text()
    return json.loads(s[s.index("{", s.index("export const WORLD")):].rstrip().rstrip(";"))


def load_sprites() -> dict:
    d: dict = {}
    for name in ("manifest", "manifest.extra", "manifest.mobs", "manifest.hero", "manifest.arenas", "manifest.book", "manifest.pets"):
        f = ROOT / "src" / "arena" / "sprites" / f"{name}.json"
        if f.exists():
            j = json.loads(f.read_text())
            d.update(j.get("sprites", j))
    return d


def jhash(x: int, y: int, s: int = 0) -> float:
    """Overworld.tsx's hash(), bit for bit."""
    m = 0xFFFFFFFF
    n = ((x + 1) * 374761393 + (y + 1) * 668265263 + (s + 1) * 982451653) & m
    n = (n ^ (n >> 13)) & m
    n = (n * 1274126177) & m
    return ((n ^ (n >> 16)) & m) / 4294967295


class Sheets:
    def __init__(self, defs):
        self.defs = defs
        self.cache: dict[str, Image.Image] = {}

    def frame(self, sid: str, i: int = 0) -> tuple[Image.Image, float]:
        d = self.defs[sid]
        if sid not in self.cache:
            self.cache[sid] = Image.open(ROOT / "public" / d["src"].lstrip("/")).convert("RGBA")
        im = self.cache[sid]
        fw, fh = d["frameW"] * 2, d["frameH"] * 2
        return im.crop((i * fw, 0, (i + 1) * fw, fh)), d.get("dx", 0) * 2


def island(world: dict, sheets: Sheets) -> Image.Image:
    ground = np.array(Image.open(ARENA / "ground.png").convert("RGBA"))
    a = ground[Y0 * T:Y1 * T, X0 * T:X1 * T].copy()
    h, w = a.shape[:2]
    grid = world["grid"]

    # 1. the void goes transparent (the cliff faces painted into void tiles stay)
    for ty in range(Y0, Y1):
        for tx in range(X0, X1):
            if grid[ty][tx] in "vK":
                blk = a[(ty - Y0) * T:(ty - Y0 + 1) * T, (tx - X0) * T:(tx - X0 + 1) * T]
                rgb = blk[..., :3]
                kill = np.zeros(rgb.shape[:2], bool)
                for c in VOID_RGB:
                    kill |= np.all(rgb == c, axis=-1)
                blk[kill, 3] = 0

    # 2. break the island off: a ragged top edge and ragged ends, stepped in 2 px like the art
    noise = 0.65 * fbm(w, 8, 7, 2, 21, 3)[0] + 0.35 * fbm(w, 8, 40, 2, 22, 2)[0]
    top = ((TOP_ROW - Y0) * T + (noise - 0.5) * 34).astype(int) // 2 * 2
    yy, xx = np.mgrid[0:h, 0:w]
    keep = yy >= top[None, :]
    # the ends lean outward as they go down, so each end is a broken-off slope rather than a wall
    for flip, seed in ((False, 33), (True, 34)):
        side = 0.6 * fbm(8, h, 2, 4, seed, 3)[:, 0] + 0.4 * fbm(8, h, 2, 16, seed + 5, 2)[:, 0]
        inset = (46 - np.arange(h) * 0.12 + (side - 0.5) * 40).astype(int) // 2 * 2
        inset = np.clip(inset, 0, None)
        keep &= (w - 1 - xx >= inset[:, None]) if flip else (xx >= inset[:, None])
    cut = (a[..., 3] > 0) & ~keep
    a[cut, 3] = 0
    # a dark rim along the broken edge, like every island edge on the map
    solid = a[..., 3] > 0
    rim = np.zeros_like(solid)
    for dx, dy in ((0, 1), (-1, 0), (1, 0)):
        nb = np.roll(np.roll(cut, dy, 0), dx, 1)
        rim |= solid & nb
    rim2 = solid & (np.roll(rim, 1, 0) | np.roll(rim, -1, 1) | np.roll(rim, 1, 1)) & ~rim
    rim3 = solid & np.roll(rim2, 1, 0) & ~rim & ~rim2
    for m, amt in ((rim, 0.66), (rim2, 0.42), (rim3, 0.18)):
        ys, xs = np.nonzero(m)
        for y, x in zip(ys, xs):
            a[y, x, :3] = ink_of(tuple(int(v) for v in a[y, x, :3]), amt)

    out = Image.new("RGBA", (w, h + PAD), (0, 0, 0, 0))
    out.alpha_composite(Image.fromarray(a), (0, PAD))

    # 3. the trees, boulders and props, back to front, placed like the overworld places them
    items = []
    for ty in range(int(TOP_ROW), Y1):
        for tx in range(X0, X1):
            kind = grid[ty][tx]
            if kind not in "Tr":
                continue
            px = (tx - X0) * T
            foot_y = min(h - 1, (ty - Y0 + 1) * T - 4)
            if not keep[foot_y, min(w - 1, px + T // 2)]:
                continue
            biome = int(world["biomes"][ty][tx])
            hsh = jhash(tx, ty, 15)
            if kind == "T":
                sid = TREE_SHEET[biome]
                frames = sheets.defs[sid]["anims"]["idle"]["frames"]
                im, _ = sheets.frame(sid, int(hsh * frames))
                items.append((ty, px - T // 4, (ty - Y0 + 1) * T + PAD - im.size[1], im))
            else:
                sid = "boulder-snow" if biome == 5 else "boulder"
                im, _ = sheets.frame(sid, BIOME_FRAME[biome] if sid == "boulder" else int(hsh * 2))
                items.append((ty, px, (ty - Y0 + 1) * T + PAD - im.size[1], im))
    for p in world["props"]:
        if not (X0 <= p["x"] and p["x"] + p["w"] <= X1 and TOP_ROW <= p["y"] + p["h"] - 1 < Y1):
            continue
        if not keep[min(h - 1, (p["y"] + p["h"] - Y0) * T - 4), min(w - 1, (p["x"] - X0) * T + T // 2)]:
            continue
        sid = f"prop-{p['kind']}"
        if sid not in sheets.defs:
            continue
        im, dx = sheets.frame(sid, 0)
        items.append((p["y"] + p["h"] - 1, (p["x"] - X0) * T + int(dx), (p["y"] + p["h"] - Y0) * T + PAD - im.size[1], im))
    for _, x, y, im in sorted(items, key=lambda t: t[0]):
        out.alpha_composite(im, (int(x), int(y)))
    return out


def space(height: int) -> Image.Image:
    return Image.fromarray(void_background(SPACE_W, height, 3))


def export(root: Path = ROOT):
    world = load_world()
    sheets = Sheets(load_sprites())
    out = root / "public" / "assets" / "footer"
    out.mkdir(parents=True, exist_ok=True)
    isl = island(world, sheets)
    isl.save(out / "footer-island.png", optimize=True)
    sp = space(isl.size[1] + 96)
    sp.save(out / "footer-space.png", optimize=True)
    walk = (WALK_Y - Y0 + 1) * T + PAD
    print(f"island {isl.size}, space {sp.size}, walk line at {walk}px from the island's top, centre tile {(X0 + X1) / 2}")


if __name__ == "__main__":
    export()
