#!/usr/bin/env python
"""A contact sheet of every pet sprite in the game: 6 species x 3 evolution stages, idle frames plus the hurt pose.

    python scripts/map/pet_sheet.py        # writes art-src/pets/pet_sheet.png
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "assets" / "arena"
OUT = ROOT / "art-src" / "pets" / "pet_sheet.png"
# species id -> (name, the three stage names, role)
SPECIES = [
    ("bitbug", "Glimbug", ["Glimbug", "Glowbeetle", "Lumenback"], "starter, damage"),
    ("datapup", "Cinderpup", ["Cinderpup", "Emberhound", "Blazemane"], "starter, tank"),
    ("neuron-newt", "Voltnewt", ["Voltnewt", "Arcmander", "Stormdrake"], "starter, damage"),
    ("format-ferret", "Prismferret", ["Prismferret", "Shardferret", "Geodeferret"], "common, damage"),
    ("role-chameleon", "Shiftling", ["Shiftling", "Phasecrawler", "Mirageclaw"], "uncommon, hint"),
    ("step-snail", "Orbsnail", ["Orbsnail", "Moonsnail", "Starshell"], "rare, hint"),
]
F, Z = 64, 2                      # battle frame px, preview zoom


def font(size, bold=True):
    for f in ("segoeuib.ttf" if bold else "segoeui.ttf", "arialbd.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


def main() -> None:
    cell_w, cell_h = F * Z * 5 + 20, F * Z + 56          # 4 idle frames + the hurt pose
    W, H = 150 + cell_w * 3, 70 + cell_h * len(SPECIES)
    img = Image.new("RGB", (W, H), (38, 44, 56))
    d = ImageDraw.Draw(img)
    d.text((16, 14), "Driftfall pets: 6 species x 3 stages (idle frames 1-4, then hurt)", font=font(24), fill=(255, 255, 255))
    for r, (sid, name, stages, note) in enumerate(SPECIES):
        y = 60 + r * cell_h
        d.text((16, y + F * Z // 2 - 12), name, font=font(20), fill=(255, 255, 255))
        d.text((16, y + F * Z // 2 + 14), note, font=font(14, False), fill=(170, 180, 195))
        for s in range(3):
            x0 = 150 + s * cell_w
            d.rounded_rectangle((x0 - 6, y - 4, x0 + cell_w - 14, y + F * Z + 44), 8, fill=(52, 60, 76))
            sheet = Image.open(ASSETS / f"pet-{sid}-{s}-battle.png").convert("RGBA")
            for i in range(5):
                col, row = (i, 0) if i < 4 else (0, 1)
                fr = sheet.crop((col * F, row * F, col * F + F, row * F + F)).resize((F * Z, F * Z), Image.NEAREST)
                img.paste(fr, (x0 + i * F * Z, y), fr)
            d.text((x0, y + F * Z + 8), f"Stage {s + 1}: {stages[s]}", font=font(16), fill=(255, 255, 255))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT)
    print(OUT)


if __name__ == "__main__":
    main()
