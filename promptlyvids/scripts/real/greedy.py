import sys, json, re, numpy as np, torch
from scipy.io import wavfile
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
sr, a = wavfile.read(sys.argv[1]); a = a.astype(np.float32)/32768
p = Wav2Vec2Processor.from_pretrained("facebook/wav2vec2-base-960h"); m = Wav2Vec2ForCTC.from_pretrained("facebook/wav2vec2-base-960h").eval()
out=[]
step=16000*30
for i in range(0,len(a),step):
    x=a[i:i+step]
    with torch.no_grad(): lg=m(p(x,sampling_rate=16000,return_tensors="pt").input_values).logits
    out.append(p.batch_decode(torch.argmax(lg,-1))[0])
print(" ".join(out))
