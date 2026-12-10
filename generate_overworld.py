"""Render the full connected Driftfall overworld (Reach + Frostspire + Undercity + Sanctum).

    python generate_overworld.py                 # art renders -> overworld-output/
    python generate_overworld.py --export-game   # ...and update the GAME: world data, ground bake, island props
    python generate_overworld.py --seed 9        # a different (still repeatable) variation

All geometry (land outlines, fractures, routes, bridges, terraces, landmarks) lives in tilegen/overworld.py.
--export-game writes src/arena/world/overworldData.ts, public/assets/arena/ground.png, the new prop-*.png
sprites and src/arena/sprites/manifest.extra.json, then fails loudly if the gates could be bypassed.
"""
import argparse
import time
from pathlib import Path

from tilegen import overworld

HERE = Path(__file__).resolve().parent

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out-dir", type=Path, default=HERE / "overworld-output")
    ap.add_argument("--map", type=Path, default=HERE / "arena_map.json")
    ap.add_argument("--seed", type=int, default=overworld.SEED)
    ap.add_argument("--export-game", action="store_true", help="write the world data, ground and prop sprites into the game")
    a = ap.parse_args()
    t0 = time.time()
    img, mp = overworld.main(a.out_dir, a.map, a.seed, export_root=HERE if a.export_game else None)
    print(f"overworld {img.width}x{img.height}px in {time.time() - t0:.1f}s -> {a.out_dir}")
