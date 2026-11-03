"""Draws the waveform of the RENDERED video's audio with (green) the frames where the caption highlight really
changed in the video and (blue ticks) the forced-alignment word starts. usage:
python plot-sync.py <video_audio.wav> <observed-events.json> <words.json> <out_prefix> <t0> <t1> [<t0> <t1> ...]
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.io import wavfile

wav, ev_path, words_path, prefix = sys.argv[1:5]
wins = [(float(sys.argv[i]), float(sys.argv[i + 1])) for i in range(5, len(sys.argv), 2)]
sr, a = wavfile.read(wav)
a = a.astype(np.float64) / 32768
env = np.sqrt(np.convolve(a * a, np.ones(160) / 160, mode="same"))  # 10 ms RMS
obs = np.array(json.load(open(ev_path))) / 30.0
words = json.load(open(words_path))
starts = np.array([w["start"] / 1000 for w in words])
try:
    font = ImageFont.truetype("arial.ttf", 22)
    big = ImageFont.truetype("arialbd.ttf", 26)
except OSError:
    font = big = ImageFont.load_default()

PX_PER_S = 150
for k, (t0, t1) in enumerate(wins):
    W, H = int((t1 - t0) * PX_PER_S), 330
    im = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(im)
    mid = 190
    seg = env[int(t0 * sr): int(t1 * sr)]
    seg = seg / (np.percentile(env, 99.5) + 1e-9)
    cols = np.array_split(seg, W)
    for x, c in enumerate(cols):
        h = min(1.0, float(c.mean() if len(c) else 0)) * 150
        d.line((x, mid - h, x, mid + h), fill=(150, 156, 160))
    # forced-alignment word starts (blue, top tick) and observed caption highlight changes in the video (green, full line)
    for s in starts[(starts >= t0) & (starts <= t1)]:
        x = int((s - t0) * PX_PER_S)
        d.line((x, 30, x, 60), fill=(30, 80, 220), width=3)
    for o in obs[(obs >= t0) & (obs <= t1)]:
        x = int((o - t0) * PX_PER_S)
        d.line((x, 62, x, H - 10), fill=(10, 190, 140), width=2)
    for w in words:
        s = w["start"] / 1000
        if t0 <= s <= t1:
            d.text((int((s - t0) * PX_PER_S) + 3, 4 + (hash(w["text"]) % 2) * 0), w["text"], fill=(0, 0, 0), font=font)
    d.text((6, H - 34), f"{t0:.0f}s - {t1:.0f}s   grey = audio of the rendered MP4   blue tick = word start (alignment)   green line = caption highlight changes in the video", fill=(60, 60, 60), font=font)
    out = f"{prefix}-{k+1}.png"
    im.save(out)
    print(out)
