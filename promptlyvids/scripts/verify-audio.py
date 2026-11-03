"""Cross-correlates the audio track of the rendered MP4 with the source narration, in several windows,
to measure offset (ms) and drift. usage: python verify-audio.py <ffmpeg> <video.mp4> <narration16k.wav> <tmp.wav>
"""
import subprocess
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve

ff, video, ref_path, tmp = sys.argv[1:5]
subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", tmp, "-y"], check=True)
sr, a = wavfile.read(tmp)
sr2, b = wavfile.read(ref_path)
assert sr == sr2 == 16000
a = a.astype(np.float64)
b = b.astype(np.float64)
print(f"video audio {len(a)/sr:.3f}s, source narration {len(b)/sr:.3f}s")

def best_lag(ref, test):
    """lag (samples) by which `test` is delayed relative to `ref`"""
    ref = ref - ref.mean()
    test = test - test.mean()
    c = fftconvolve(test, ref[::-1], mode="full")
    k = int(np.argmax(c)) - (len(ref) - 1)
    return k, float(c.max() / (np.linalg.norm(ref) * np.linalg.norm(test) + 1e-9))

print("window            offset(ms)  correlation")
# five windows spread across the whole narration (adapts to its length)
total = len(b) / sr
dur = 20
wins = [(round(f * (total - dur)), dur) for f in (0, 0.25, 0.5, 0.75, 1.0)]
for start, dur in wins:
    i0, i1 = start * sr, (start + dur) * sr
    # take the reference window, search for it in a slightly padded window of the video audio
    pad = sr // 2
    ref = b[i0:i1]
    test = a[max(0, i0 - pad): i1 + pad]
    lag, corr = best_lag(ref, test)
    off = (lag - (i0 - max(0, i0 - pad))) / sr * 1000
    print(f"{start:>4}-{start+dur:<4}s        {off:8.1f}     {corr:.3f}")
