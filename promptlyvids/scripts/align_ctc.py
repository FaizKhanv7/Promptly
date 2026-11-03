"""CTC forced alignment of the exact narration script against the ElevenLabs audio.

wav2vec2 emits per-character probabilities every 20 ms. We run a Viterbi over the
script's own characters, so the words (and their order) are fixed by the script and
only the timings come from the audio.

usage: python align_ctc.py <audio16k.wav> <words.json (script words)> <out.json> [model]
"""
import json
import re
import sys

import numpy as np
import torch
from scipy.io import wavfile
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

wav_path, words_path, out_path = sys.argv[1:4]
model_name = sys.argv[4] if len(sys.argv) > 4 else "facebook/wav2vec2-base-960h"

SPOKEN = {
    "1950": "nineteen fifty",
    "2017": "twenty seventeen",
    "2024": "twenty twenty four",
    "2025": "twenty twenty five",
    "76": "seventy six per cent",
    "2019": "twenty nineteen",
    "2023": "twenty twenty three",
    "2030": "twenty thirty",
    "945": "nine hundred forty five",
    "IEA": "I E A",
    "AAAI": "A A A I",
    "AGI": "A G I",
    "J3016": "J three oh one six",
}


def spoken_chars(word: str) -> str:
    w = word.replace("’", "'")
    w = re.sub(r"[^A-Za-z0-9']", "", w)
    for k, v in SPOKEN.items():
        w = w.replace(k, v)
    w = w.upper().replace(" ", "|")
    # drop leading/trailing apostrophes (quote marks), keep inner ones
    return w.strip("'")


script_words = json.load(open(words_path, encoding="utf-8"))

sr, audio = wavfile.read(wav_path)
assert sr == 16000
audio = audio.astype(np.float32) / 32768.0
print(f"audio {len(audio) / sr:.2f}s")

proc = Wav2Vec2Processor.from_pretrained(model_name)
model = Wav2Vec2ForCTC.from_pretrained(model_name).eval()
vocab = proc.tokenizer.get_vocab()
blank = vocab["<pad>"]
delim = vocab["|"]

# ---- emissions in overlapping chunks (attention is quadratic in length) ----
CHUNK, CTX = 20 * sr, 2 * sr
frames_per_sec = 50
emis = []
pos = 0
with torch.no_grad():
    while pos < len(audio):
        a0 = max(0, pos - CTX)
        a1 = min(len(audio), pos + CHUNK + CTX)
        seg = audio[a0:a1]
        seg = (seg - seg.mean()) / (seg.std() + 1e-7)
        logits = model(torch.from_numpy(seg)[None]).logits[0]
        lp = torch.log_softmax(logits, -1).numpy()
        lead = int(round((pos - a0) / sr * frames_per_sec))
        keep = int(round(min(CHUNK, len(audio) - pos) / sr * frames_per_sec))
        emis.append(lp[lead : lead + keep])
        pos += CHUNK
emission = np.concatenate(emis, 0)
T = emission.shape[0]
print("emission frames", T)

# ---- token sequence: words joined by the word delimiter ----
tokens, word_slices = [], []
for i, w in enumerate(script_words):
    chars = spoken_chars(w["text"])
    start = len(tokens)
    for ch in chars:
        tokens.append(vocab[ch])
    word_slices.append((start, len(tokens)))
    if i < len(script_words) - 1:
        tokens.append(delim)
L = len(tokens)

# ---- CTC Viterbi over blank-interleaved states ----
S = 2 * L + 1
lab = np.full(S, blank, dtype=np.int64)
lab[1::2] = tokens
NEG = -1e9
score = np.full(S, NEG, dtype=np.float32)
score[0] = emission[0, blank]
score[1] = emission[0, lab[1]]
back = np.zeros((T, S), dtype=np.int8)  # 0 stay, 1 from s-1, 2 from s-2
can_skip = np.zeros(S, dtype=bool)
for s in range(3, S, 2):
    can_skip[s] = lab[s] != lab[s - 2]
for t in range(1, T):
    stay = score
    prev1 = np.concatenate(([NEG], score[:-1]))
    prev2 = np.concatenate(([NEG, NEG], score[:-2]))
    prev2 = np.where(can_skip, prev2, NEG)
    stacked = np.stack([stay, prev1, prev2])
    best = stacked.argmax(0)
    back[t] = best
    score = stacked[best, np.arange(S)] + emission[t, lab]
final = S - 1 if score[S - 1] >= score[S - 2] else S - 2
path = np.zeros(T, dtype=np.int64)
s = final
for t in range(T - 1, -1, -1):
    path[t] = s
    s -= int(back[t, s])

# state -> token index (odd states carry tokens)
FRAME_MS = 1000 / frames_per_sec
first = {}
last = {}
for t, s in enumerate(path):
    if s % 2 == 1:
        k = (s - 1) // 2
        first.setdefault(k, t)
        last[k] = t

out = []
for w, (a, b) in zip(script_words, word_slices):
    if b <= a:
        raise SystemExit(f"word with no characters: {w['text']}")
    t0 = first[a] * FRAME_MS
    t1 = (last[b - 1] + 1) * FRAME_MS
    out.append({**w, "ctcStart": round(t0), "ctcEnd": round(t1)})

json.dump(out, open(out_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print("wrote", out_path, "words:", len(out), "final path score/frame: %.3f" % (float(score[final]) / T))
