"""Pulls frames out of the rendered MP4 every <step> seconds and tiles them 3x3 (each 640x360, labelled).
usage: python sample-video.py <ffmpeg> <video.mp4> <outdir> <step_s> <t_start> <t_end>"""
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ff, video, outdir, step, t0, t1 = sys.argv[1], sys.argv[2], Path(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6])
outdir.mkdir(parents=True, exist_ok=True)
times = []
t = t0
while t <= t1:
    times.append(round(t, 2)); t += step
font = ImageFont.truetype("arialbd.ttf", 28)
tiles = []
for t in times:
    png = outdir / f"f{t:07.2f}.png"
    subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1", str(png), "-y"], check=True)
    im = Image.open(png).convert("RGB").resize((640, 360), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 118, 34), fill=(0, 0, 0)); d.text((6, 2), f"{t:.1f}s", fill=(46, 237, 180), font=font)
    tiles.append(im)
for n in range(0, len(tiles), 9):
    sheet = Image.new("RGB", (640 * 3 + 8, 360 * 3 + 8), (30, 30, 30))
    for k, im in enumerate(tiles[n:n + 9]):
        sheet.paste(im, ((k % 3) * 644, (k // 3) * 364))
    out = outdir / f"sheet-{n // 9 + 1}.png"
    sheet.save(out); print(out)
