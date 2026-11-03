import sys, json, numpy as np, torch
from scipy.io import wavfile
from transformers import pipeline
sr, a = wavfile.read(sys.argv[1]); a = a.astype(np.float32)/32768
pipe = pipeline("automatic-speech-recognition", model=sys.argv[2], device=-1, torch_dtype=torch.float32)
out = pipe({"raw": a, "sampling_rate": 16000}, chunk_length_s=28, stride_length_s=5, return_timestamps=True)
open(sys.argv[3], "w", encoding="utf-8").write(out["text"].strip())
print(out["text"])
