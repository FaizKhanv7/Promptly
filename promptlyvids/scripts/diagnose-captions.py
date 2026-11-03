"""Where are the speech frames with no highlighted word, and is the caption box itself fading there?
usage: python diagnose-captions.py <ffmpeg> <video.mp4> <words.json>"""
import json
import subprocess
import sys

import numpy as np

ff, video, words_path = sys.argv[1:4]
W, H, FPS = 850, 75, 30
cmd = [ff, "-hide_banner", "-loglevel", "error", "-i", video, "-vf", "crop=1700:150:110:884,scale=850:75", "-f", "image2pipe", "-c:v", "rawvideo", "-pix_fmt", "rgb24", "-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
fb = W * H * 3
on, box = [], []
while True:
    buf = p.stdout.read(fb)
    if len(buf) < fb:
        break
    f = np.frombuffer(buf, dtype=np.uint8).reshape(H, W, 3).astype(np.int16)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    on.append(int(((r < 110) & (g > 200) & (b > 130) & (b < 225) & (g - r > 110)).sum()) > 30)
    box.append(float((f.sum(axis=2) < 150).mean()))  # near-black pixels: the caption's thick border and text
on, box = np.array(on), np.array(box)
words = json.load(open(words_path, encoding="utf-8"))
speech = np.zeros(len(on), bool)
for w in words:
    speech[int(w["start"] / 1000 * FPS): int(w["end"] / 1000 * FPS) + 1] = True
bad = speech & ~on
runs, s = [], None
for i in range(len(on) + 1):
    if i < len(on) and bad[i]:
        s = i if s is None else s
    elif s is not None:
        runs.append((s, i)); s = None
print(f"typical caption darkness (border+text): median {np.median(box[speech & on]):.3f}")
print(f"{len(runs)} runs of speech without a highlighted word; longest {max((b - a for a, b in runs), default=0)} frames")
for a, b in runs[:40]:
    w = next((w["text"] for w in words if w["start"] / 1000 * FPS >= a - 3), "?")
    print(f"  frames {a}-{b}  t={a/FPS:6.2f}s  len {b-a}  caption darkness min {box[a:b].min():.3f}  near word '{w}'")
