"""Tiles stills into 2x2 contact sheets (each cell 960x540) with a time label.
usage: python sheet.py <out_prefix> <png> [<png> ...]      (label = file stem)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

prefix, files = sys.argv[1], sys.argv[2:]
try:
    font = ImageFont.truetype("arialbd.ttf", 34)
except OSError:
    font = ImageFont.load_default()

for n in range(0, len(files), 4):
    sheet = Image.new("RGB", (1920 + 12, 1080 + 12), (30, 30, 30))
    for k, f in enumerate(files[n : n + 4]):
        im = Image.open(f).convert("RGB").resize((960, 540), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        label = Path(f).stem
        d.rectangle((0, 0, 20 + 18 * len(label), 46), fill=(0, 0, 0))
        d.text((10, 4), label, fill=(46, 237, 180), font=font)
        sheet.paste(im, ((k % 2) * 966, (k // 2) * 546))
    out = f"{prefix}-{n // 4 + 1}.png"
    sheet.save(out)
    print(out)
