"""Checks, on the RENDERED MP4, that the mint 'spoken word' highlight changes on the exact frame each word starts.

For every frame of the caption band we find the mint-highlight pixels and track their horizontal centre. A change
in that centre (or the highlight appearing/disappearing) is an observed "word event". Expected events come from the
forced-alignment word start times. usage: python verify-captions.py <ffmpeg> <video.mp4> <words.json>
"""
import json
import subprocess
import sys
from collections import Counter

import numpy as np

ff, video, words_path = sys.argv[1:4]
FPS = 30
W, H = 850, 75  # caption band 1700x150 at (110, 884), downscaled 2x
cmd = [ff, "-hide_banner", "-loglevel", "error", "-i", video, "-vf", "crop=1700:150:110:884,scale=850:75", "-f", "image2pipe", "-c:v", "rawvideo", "-pix_fmt", "rgb24", "-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
frame_bytes = W * H * 3
cx, cnt = [], []
xs = np.arange(W)[None, :]
while True:
    buf = p.stdout.read(frame_bytes)
    if len(buf) < frame_bytes:
        break
    f = np.frombuffer(buf, dtype=np.uint8).reshape(H, W, 3).astype(np.int16)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = (r < 110) & (g > 200) & (b > 130) & (b < 225) & (g - r > 110)
    n = int(m.sum())
    cnt.append(n)
    cx.append(float((m * xs).sum() / n) if n > 30 else -1.0)
p.wait()
n_frames = len(cnt)
print(f"analysed {n_frames} frames ({n_frames/FPS:.2f}s)")

on = np.array(cnt) > 30
cx = np.array(cx)
observed = []
for i in range(1, n_frames):
    if on[i] != on[i - 1] or (on[i] and on[i - 1] and abs(cx[i] - cx[i - 1]) > 6):
        observed.append(i)
observed = np.array(observed)

json.dump([int(x) for x in observed], open("out/observed-events.json", "w"))
words = json.load(open(words_path, encoding="utf-8"))
# the caption lights word i on the first frame where t >= start - 5ms
expected = np.array([int(np.ceil((w["start"] / 1000 - 0.005) * FPS)) for w in words])

def match(a, b, tol):
    """for each a, distance (in frames) to the nearest b"""
    d = np.abs(a[:, None] - b[None, :]).min(axis=1)
    return d, (d <= tol).mean()

d_obs, frac_obs = match(observed, expected, 1)
d_exp, frac_exp = match(expected, observed, 1)
print(f"observed highlight changes: {len(observed)}   expected word starts: {len(expected)}")
print(f"  observed changes that land on a word start (±1 frame): {frac_obs*100:.1f}%")
print(f"  word starts that show a highlight change (±1 frame):   {frac_exp*100:.1f}%")
signed = []
for e in expected:
    j = np.argmin(np.abs(observed - e))
    signed.append(int(observed[j] - e))
print("  frame offset (observed - expected) histogram:", dict(sorted(Counter(signed).items())))
miss = [(int(e), words[i]["text"], round(e / FPS, 2)) for i, e in enumerate(expected) if np.abs(observed - e).min() > 1]
print(f"  word starts with no highlight change within ±1 frame: {len(miss)}")
for m_ in miss[:25]:
    print("    frame %d  t=%.2fs  '%s'" % (m_[0], m_[2], m_[1]))

# captions should be on screen whenever someone is speaking: report the longest speech stretch with no highlight
spoken_frames = np.zeros(n_frames, bool)
for w in words:
    a = int(w["start"] / 1000 * FPS); b = min(n_frames, int(w["end"] / 1000 * FPS) + 1)
    spoken_frames[a:b] = True
blank = spoken_frames & ~on
print(f"frames during speech with NO highlighted word: {int(blank.sum())} of {int(spoken_frames.sum())} ({blank.sum()/max(1,spoken_frames.sum())*100:.1f}%)")


