"""Tiles stills into 3x3 contact sheets (each cell 640x360, labelled with the file stem).
usage: python sheet9.py <out_prefix> <png> [<png> ...]"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

prefix, files = sys.argv[1], sys.argv[2:]
font = ImageFont.truetype("arialbd.ttf", 28)
for n in range(0, len(files), 9):
    sheet = Image.new("RGB", (640 * 3 + 8, 360 * 3 + 8), (30, 30, 30))
    for k, f in enumerate(files[n:n + 9]):
        im = Image.open(f).convert("RGB").resize((640, 360), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        label = Path(f).stem
        d.rectangle((0, 0, 24 + 15 * len(label), 34), fill=(0, 0, 0))
        d.text((6, 2), label, fill=(46, 237, 180), font=font)
        sheet.paste(im, ((k % 3) * 644, (k // 3) * 364))
    out = f"{prefix}-{n // 9 + 1}.png"
    sheet.save(out)
    print(out)
