#!/usr/bin/env python
"""Render the whole Driftfall map with every drifter placed on it, plus a table of where each one stands.

    python scripts/map/render_map.py             # uses overworld-output/overworld.png
    python scripts/map/render_map.py --regen     # re-render that base map first (about a minute)

Reads the live game data (src/arena/world/map.ts, overworldData.ts, data/enemies.ts), so it always matches the game.
Outputs, in overworld-output/:
    map_with_mobs.png      full resolution (32 px per tile): every drifter's sprite, name and 2.5-tile aggro ring
    map_with_mobs_small.png  a size that fits a screen
    mob_placements.md      id, name, kind, region and tile for every drifter
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUTD = ROOT / "overworld-output"
ASSETS = ROOT / "public" / "assets" / "arena"
T = 32                                    # px per tile in overworld.png
AGGRO = 2.5                               # tiles: keep in step with AGGRO_RADIUS in Overworld.tsx
COLORS = {"regular": (255, 96, 84), "miniboss": (176, 122, 230), "boss": (242, 201, 76)}


def world_data() -> dict:
    s = (ROOT / "src/arena/world/overworldData.ts").read_text(encoding="utf8")
    s = s[s.index("export const WORLD"):]
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def enemies() -> dict[str, dict]:
    s = (ROOT / "src/arena/data/enemies.ts").read_text(encoding="utf8")
    out = {}
    for block in re.split(r"\r?\n  \{\r?\n", s)[1:]:
        i = re.search(r"id: '([a-z-]+)'", block)
        k = re.search(r"kind: '(\w+)'", block)
        n = re.search(r"name: '([^']+)'", block)
        if i and k and n:
            out[i.group(1)] = {"kind": k.group(1), "name": n.group(1)}
    return out


def placements(world: dict) -> list[dict]:
    """Every entity in world tiles: the Reach's own list is shifted by the world origin, like map.ts does at load."""
    ox, oy = world["origin"]
    s = (ROOT / "src/arena/world/map.ts").read_text(encoding="utf8")
    base = s[s.index("export const ENTITIES"): s.index("const NEW_MOBS")] if "export const ENTITIES" in s else s
    out = []
    for m in re.finditer(r"\{ type: '(\w+)', id: '([\w-]+)', x: (\d+), y: (\d+)(?:, name: '([^']*)')?", base):
        t, i, x, y, nm = m.groups()
        out.append({"type": t, "id": i, "x": int(x) + ox, "y": int(y) + oy, "name": nm})
    nm = re.search(r"const NEW_MOBS[^=]*=\s*\[(.*?)\n\];", s, re.S)
    for m in re.finditer(r"\['([\w-]+)',\s*(\d+),\s*(\d+)\]", nm.group(1)):
        out.append({"type": "enemy", "id": m.group(1), "x": int(m.group(2)), "y": int(m.group(3))})
    for p in world["pads"]:
        out.append({"type": "pad", "id": p["id"], "x": p["x"], "y": p["y"], "name": p["name"]})
    return out


BIOMES = ["Waystation Deck", "Shardwood", "Lumen Flats", "Ember Reach", "The Breach", "Frostspire", "The Undercity", "The Sanctum"]


def region(world: dict, x: int, y: int) -> str:
    try:
        return BIOMES[int(world["biomes"][y][x])]
    except (IndexError, ValueError):
        return "-"


def font(size: int, bold=True):
    for f in ("segoeuib.ttf" if bold else "segoeui.ttf", "arialbd.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default()


def label(d: ImageDraw.ImageDraw, xy, text, f, fill, pad=3):
    l, t, r, b = d.textbbox(xy, text, font=f, anchor="ms")
    d.rounded_rectangle((l - pad - 1, t - pad, r + pad + 1, b + pad), 4, fill=(20, 16, 28, 215))
    d.text(xy, text, font=f, fill=fill, anchor="ms")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--regen", action="store_true")
    args = ap.parse_args()
    if args.regen or not (OUTD / "overworld.png").exists():
        subprocess.run([sys.executable, str(ROOT / "generate_overworld.py")], cwd=ROOT, check=True)

    world = world_data()
    info = enemies()
    ents = placements(world)
    base = Image.open(OUTD / "overworld.png").convert("RGBA")
    W, H = world["W"], world["H"]
    assert base.width == W * T and base.height == H * T, f"map image is {base.size}, expected {W * T}x{H * T}"

    ring = Image.new("RGBA", base.size, (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    mobs = [e for e in ents if e["type"] == "enemy"]
    for e in mobs:
        kind = info.get(e["id"], {}).get("kind", "regular")
        cx, cy = (e["x"] + 0.5) * T, (e["y"] + 0.5) * T
        c = COLORS[kind]
        r = (AGGRO if kind == "regular" else 5.5) * T
        rd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(*c, 38), outline=(*c, 190), width=3)
    img = Image.alpha_composite(base, ring)

    d = ImageDraw.Draw(img)
    small, mid = font(15), font(20)
    for e in ents:                                              # the non-mob landmarks, as small dots
        if e["type"] in ("chest", "pad", "npc", "puzzle", "sign"):
            cx, cy = (e["x"] + 0.5) * T, (e["y"] + 0.5) * T
            col = {"chest": (255, 214, 102), "pad": (120, 255, 235), "npc": (255, 255, 255), "puzzle": (200, 150, 255), "sign": (180, 180, 190)}[e["type"]]
            d.ellipse((cx - 6, cy - 6, cx + 6, cy + 6), fill=col, outline=(20, 16, 28), width=2)
    for dd in world["districts"]:
        label(d, ((dd["x1"] + dd["x2"] + 1) / 2 * T, (dd["y1"] + 0.9) * T), dd["name"].upper(), font(30), (255, 255, 255), pad=7)

    rows = []
    for e in sorted(mobs, key=lambda e: (e["y"] // 12, e["x"])):
        meta = info.get(e["id"], {"kind": "regular", "name": e["id"]})
        spr = ASSETS / f"enemy-{e['id']}-world.png"
        cx, fy = (e["x"] + 0.5) * T, (e["y"] + 1) * T
        if spr.exists():
            s = Image.open(spr).convert("RGBA")
            img.alpha_composite(s, (int(cx - s.width / 2), int(fy - s.height)))
        label(d, (cx, fy - (Image.open(spr).height if spr.exists() else 40) - 4), meta["name"], small, COLORS[meta["kind"]])
        rows.append((e["id"], meta["name"], meta["kind"], region(world, e["x"], e["y"]), e["x"], e["y"]))

    # legend
    items = [("Regular drifter (attacks inside the ring)", COLORS["regular"]), ("Mini-boss", COLORS["miniboss"]), ("Boss", COLORS["boss"]),
             ("Supply cache", (255, 214, 102)), ("Teleport pad", (120, 255, 235)), ("Character", (255, 255, 255)), ("Puzzle", (200, 150, 255))]
    lw = 380
    d.rounded_rectangle((20, H * T - 40 - len(items) * 30, 20 + lw, H * T - 16), 8, fill=(20, 16, 28, 225))
    for i, (txt, col) in enumerate(items):
        y = H * T - 24 - (len(items) - i) * 30 + 8
        d.ellipse((38, y - 2, 54, y + 14), fill=col, outline=(255, 255, 255), width=1)
        d.text((66, y + 6), txt, font=mid, fill=(255, 255, 255), anchor="lm")

    img.convert("RGB").save(OUTD / "map_with_mobs.png")
    w = 2400
    img.convert("RGB").resize((w, round(img.height * w / img.width)), Image.LANCZOS).save(OUTD / "map_with_mobs_small.png")

    md = ["# Drifter placements", "", f"Map is {W} x {H} tiles. Tile (x, y) counts from the top-left. Regulars attack within {AGGRO} tiles.", "",
          "| Drifter | Name | Kind | Region | Tile (x, y) |", "|---|---|---|---|---|"]
    md += [f"| `{i}` | {n} | {k} | {r} | ({x}, {y}) |" for i, n, k, r, x, y in sorted(rows, key=lambda r: (r[3], r[4], r[5]))]
    (OUTD / "mob_placements.md").write_text("\n".join(md) + "\n", encoding="utf8")
    print(f"{len(rows)} drifters placed -> {OUTD / 'map_with_mobs.png'}")


if __name__ == "__main__":
    main()
