"""Measures the clear gap on each side of the highlighted (mint) caption word.
usage: python verify-spacing.py <ffmpeg> <video.mp4> <tmpdir> [every_n_frames=8]
For each sampled frame the caption band is cropped; the mint highlight's outline box is located; then we count the empty
(background-coloured) pixels between the box and the next dark pixel on each side (the neighbouring word or the caption box edge).
A word with a neighbour but only a few empty pixels reads as 'touching'."""
import glob, os, subprocess, sys
import numpy as np
from PIL import Image

ff, mp4, tmp = sys.argv[1:4]
every = int(sys.argv[4]) if len(sys.argv) > 4 else 8
os.makedirs(tmp, exist_ok=True)
for f in glob.glob(os.path.join(tmp, 'c*.png')):
    os.remove(f)
dur = None
probe = subprocess.run([ff, '-i', mp4], capture_output=True, text=True).stderr
for line in probe.splitlines():
    if 'Duration:' in line:
        h, m, sec = line.split('Duration:')[1].split(',')[0].strip().split(':')
        dur = int(h) * 3600 + int(m) * 60 + float(sec)
step = every / 30.0
t = 0.4
k = 0
while t < dur - 0.3:
    k += 1
    subprocess.run([ff, '-y', '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', mp4, '-frames:v', '1', '-vf', 'crop=1920:170:0:874', os.path.join(tmp, f'c{k:05d}.png')], check=True)
    t += step
MINT = np.array([46, 237, 180])
res = []
for f in sorted(glob.glob(os.path.join(tmp, 'c*.png'))):
    a = np.asarray(Image.open(f).convert('RGB')).astype(int)
    mint = (np.abs(a - MINT).sum(axis=2) < 40)
    cols = np.nonzero(mint.sum(axis=0) > 25)[0]   # columns with a tall mint run: the highlight box (not the wash, not the tracker)
    if len(cols) < 20:
        continue
    # largest contiguous run of columns
    runs = np.split(cols, np.nonzero(np.diff(cols) > 3)[0] + 1)
    run = max(runs, key=len)
    x0, x1 = int(run[0]), int(run[-1])
    rows = np.nonzero(mint[:, x0:x1 + 1].sum(axis=1) > (x1 - x0) * 0.2)[0]
    if len(rows) == 0:
        continue
    r0, r1 = int(rows[0]) + 12, int(rows[-1]) - 12          # stay inside the box, away from its rounded corners
    band = a[r0:r1]
    dark = (band.sum(axis=2) < 150).any(axis=0)             # ink pixels (text, outlines)
    # skip the highlight's own 3 px outline
    L = x0 - 5
    gl = 0
    while L - gl >= 0 and not dark[L - gl]:
        gl += 1
    R = x1 + 5
    gr = 0
    while R + gr < dark.shape[0] and not dark[R + gr]:
        gr += 1
    res.append((os.path.basename(f), x0, x1, gl, gr))
if not res:
    print('no highlighted words found'); sys.exit(1)
left = np.array([r[3] for r in res]); right = np.array([r[4] for r in res])
print(f'frames with a highlighted word: {len(res)}')
for name, arr in (('left', left), ('right', right)):
    print(f'  {name:5} clear gap  min {arr.min():3d}px  p5 {int(np.percentile(arr,5)):3d}px  median {int(np.median(arr)):3d}px')
tight = [r for r in res if min(r[3], r[4]) < 14]
print(f'  frames with a gap under 14 px on either side: {len(tight)}')
for r in tight[:8]:
    print('   ', r)
