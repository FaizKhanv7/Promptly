"""Procedural pixel-art tile sheet for Driftfall (Shattered Reach). Needs Pillow + NumPy.

    python generate_tilesheet.py                 # everything -> tilesheet-output/
    python generate_tilesheet.py --no-world      # sheet + previews only (fast)
    python generate_tilesheet.py --tree-seed 7   # re-roll every tree

Outputs (in --out-dir):
    tilesheet.png             clean 1x atlas on a strict 32px grid (index JSON embedded)
    tilesheet_index.json      coordinate -> name / x / y / w / h / anchor
    preview_sheet_4x.png      4x nearest-neighbour, labelled A1/B2 grid + name index
    sections/<name>_4x.png    the same preview, one section per file (easier to read)
    preview_mockup_4x.png     Waystation Deck from the real map, 4x
    world_map_1x.png          the whole 72x44 world, 1x (2304x1408)

Environment only (terrain, trees, props, buildings). Characters/monsters are a
separate pass. Code lives in tilegen/: engine (shading), palette (all colours),
terrain, trees (TREE_ROSTER), props, sheet (packing/previews), world (map render).
To fix one tile, edit its function and re-run; nothing else needs touching.
Refresh the map data with:  node tilegen/dump_map.mjs   (writes arena_map.json)
"""
import argparse
import time
from pathlib import Path

from tilegen import sheet, world

HERE = Path(__file__).resolve().parent
MOCKUP_TILES = (1, 28, 24, 41)         # x0, y0, x1, y1 (tiles) of the crop: Waystation Deck


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out-dir", type=Path, default=HERE / "tilesheet-output")
    ap.add_argument("--map", type=Path, default=HERE / "arena_map.json")
    ap.add_argument("--tree-seed", type=int, default=0, help="offset added to every tree seed")
    ap.add_argument("--no-world", action="store_true", help="skip the map render + mockup")
    args = ap.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    t0 = time.time()
    atlas, index, placed = sheet.save_all(args.out_dir, args.tree_seed)
    print(f"sheet: {atlas.width}x{atlas.height}px, {len(index)} sprites  ({time.time() - t0:.1f}s)")

    if not args.no_world:
        lib = {name: sp for _, name, sp, _, _ in placed}
        mp = world.load_map(args.map)
        img = world.render_world(lib, mp)
        img.convert("RGB").save(args.out_dir / "world_map_1x.png")
        x0, y0, x1, y1 = MOCKUP_TILES
        crop = img.crop((x0 * 32, y0 * 32, x1 * 32, y1 * 32))
        crop.resize((crop.width * 4, crop.height * 4), 0).convert("RGB").save(args.out_dir / "preview_mockup_4x.png")
        print(f"world: {img.width}x{img.height}px  ({time.time() - t0:.1f}s)")
    print("wrote", args.out_dir)


if __name__ == "__main__":
    main()
