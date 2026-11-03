"""Prints highlight pixel count / centre for a range of frames. usage: python probe-frames.py <ffmpeg> <video> <f0> <f1>"""
import subprocess
import sys

import numpy as np

ff, video, f0, f1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
W, H = 850, 75
cmd = [ff, "-hide_banner", "-loglevel", "error", "-ss", f"{f0/30:.4f}", "-i", video, "-frames:v", str(f1 - f0 + 1),
       "-vf", "crop=1700:150:110:884,scale=850:75", "-f", "image2pipe", "-c:v", "rawvideo", "-pix_fmt", "rgb24", "-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
xs = np.arange(W)[None, :]
for k in range(f1 - f0 + 1):
    buf = p.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    f = np.frombuffer(buf, dtype=np.uint8).reshape(H, W, 3).astype(np.int16)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = (r < 110) & (g > 200) & (b > 130) & (b < 225) & (g - r > 110)
    n = int(m.sum())
    print(f"frame {f0+k}  t={((f0+k)/30):.3f}  mint px {n:5d}  centre x {((m*xs).sum()/n if n else -1):6.1f}")
