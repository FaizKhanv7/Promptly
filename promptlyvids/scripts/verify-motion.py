"""Looks for blank or overly static stretches in the rendered MP4 (stage area only, captions excluded).
usage: python verify-motion.py <ffmpeg> <video.mp4>
"""
import subprocess
import sys

import numpy as np

ff, video = sys.argv[1:3]
FPS = 30
W, H = 480, 190  # stage band y=118..872 (754px tall) downscaled 4x -> 480x188
cmd = [ff, "-hide_banner", "-loglevel", "error", "-i", video, "-vf", "crop=1920:760:0:116,scale=480:190", "-f", "image2pipe", "-c:v", "rawvideo", "-pix_fmt", "gray", "-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
fb = W * H
prev = None
motion, dark = [], []
while True:
    buf = p.stdout.read(fb)
    if len(buf) < fb:
        break
    f = np.frombuffer(buf, dtype=np.uint8).astype(np.int16).reshape(H, W)
    dark.append(float((f < 90).mean()))
    motion.append(0.0 if prev is None else float(np.abs(f - prev).mean()))
    prev = f
p.wait()
motion = np.array(motion)
dark = np.array(dark)
n = len(motion)
print(f"{n} frames, {n/FPS:.1f}s")

# 1-second windows: how much moves, how much content (dark ink) there is
secs = n // FPS
mot = motion[: secs * FPS].reshape(secs, FPS).mean(1)
ink = dark[: secs * FPS].reshape(secs, FPS).mean(1)
print(f"motion per second: median {np.median(mot):.3f}  p5 {np.percentile(mot,5):.3f}  min {mot.min():.3f}")
print(f"ink (dark pixel fraction) per second: median {np.median(ink)*100:.2f}%  min {ink.min()*100:.2f}%")

print("\nlowest-motion seconds (candidate static stretches):")
for s in np.argsort(mot)[:12]:
    print(f"  {s:>3}s  motion {mot[s]:.3f}  ink {ink[s]*100:.2f}%")

# a stretch is 'static' if motion stays under a floor (the drifting grid alone gives a small constant) for >= 2s
floor = max(0.02, np.percentile(mot, 5) * 0.8)
runs, start = [], None
for s in range(secs):
    if mot[s] < floor:
        start = s if start is None else start
    else:
        if start is not None and s - start >= 2:
            runs.append((start, s))
        start = None
if start is not None and secs - start >= 2:
    runs.append((start, secs))
print(f"\nstretches >=2s with motion below {floor:.3f}: {runs if runs else 'none'}")

print("\nseconds with very little content on stage (<0.5% dark ink):")
low = [int(s) for s in range(secs) if ink[s] < 0.005]
print("  ", low if low else "none")

