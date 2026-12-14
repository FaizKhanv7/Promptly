#!/usr/bin/env python
"""Export the full-resolution battle backdrops.

    python -m scripts.arenas.export_hd

Each art-src/arenas/<region>.webp (1024 x 576) is scaled up smoothly to 1920 x 1080 and written to
public/assets/arena/arena-<region>-hd.webp. The battle draws these behind the fighters instead of the 256 x 144 pixel scene,
which is what made the backdrop look blocky next to the finer fighter sprites.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "arenas"
OUT = ROOT / "public" / "assets" / "arena"

for src in sorted(SRC.glob("*.webp")):
    im = Image.open(src).convert("RGB").resize((1920, 1080), Image.LANCZOS)
    dest = OUT / f"arena-{src.stem}-hd.webp"
    im.save(dest, "WEBP", quality=88, method=6)
    print(dest.name, dest.stat().st_size // 1024, "KB")
