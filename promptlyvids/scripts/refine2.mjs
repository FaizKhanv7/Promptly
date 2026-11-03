// Expands CTC word cores to full word boundaries using the waveform:
//  - across a pause, the previous word ends where silence begins and the next starts where it ends
//  - between connected words, the boundary is the energy valley
import fs from 'node:fs';

const D = process.env.PIPE_DIR ?? 'scripts'; // working folder (default: the first video)
const wav = fs.readFileSync(`${D}/narration16k.wav`);
const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + 78, wav.byteOffset + 78 + ((wav.length - 78) & ~1)));
const HOP = 160, frames = Math.floor(pcm.length / HOP);
const env = new Float64Array(frames);
for (let f = 0; f < frames; f++) {
  let s = 0;
  for (let i = 0; i < 320 && f * HOP + i < pcm.length; i++) { const v = pcm[f * HOP + i] / 32768; s += v * v; }
  env[f] = 10 * Math.log10(s / 320 + 1e-10);
}
const QUIET = -62;
const words = JSON.parse(fs.readFileSync(`${D}/words-ctc.json`, 'utf8'));
const fr = (ms) => Math.max(0, Math.min(frames - 1, Math.round(ms / 10)));

const n = words.length;
const start = words.map((w) => w.ctcStart);
const end = words.map((w) => w.ctcEnd);

// leading edge of the first word / trailing edge of the last
{
  let f = fr(words[0].ctcStart); while (f > 0 && env[f - 1] > QUIET) f--; start[0] = f * 10;
  f = fr(words[n - 1].ctcEnd); while (f < frames - 1 && env[f + 1] > QUIET) f++; end[n - 1] = (f + 1) * 10;
}
for (let i = 1; i < n; i++) {
  const gs = fr(end[i - 1] === words[i - 1].ctcEnd ? words[i - 1].ctcEnd : end[i - 1]);
  const ge = fr(words[i].ctcStart);
  // look a little beyond the CTC cores too: tails of the previous word / run-up of the next
  // (the search stays between the two cores so a short word can never be squeezed away)
  let lo = Math.max(gs, fr(words[i - 1].ctcEnd)), hi = ge;
  if (hi < lo) { lo = hi = Math.round((lo + hi) / 2); }
  // longest quiet run in [lo, hi]
  let bestA = -1, bestB = -1, runA = -1;
  for (let f = lo; f <= hi + 1; f++) {
    const q = f <= hi && env[f] < QUIET;
    if (q && runA < 0) runA = f;
    if (!q && runA >= 0) { if (bestA < 0 || f - runA > bestB - bestA) { bestA = runA; bestB = f; } runA = -1; }
  }
  if (bestA >= 0 && bestB - bestA >= 3) { end[i - 1] = bestA * 10; start[i] = bestB * 10; }
  else {
    let m = lo, mv = Infinity;
    for (let f = lo; f <= hi; f++) if (env[f] < mv) { mv = env[f]; m = f; }
    end[i - 1] = m * 10; start[i] = m * 10;
  }
}
const out = words.map((w, i) => {
  const {ctcStart, ctcEnd, ...rest} = w;
  const nextStart = i < n - 1 ? start[i + 1] : Infinity;
  // never let a word overlap the next one; a very short word may stay short
  const e = Math.min(Math.max(end[i], start[i] + 60), nextStart);
  return {...rest, start: start[i], end: Math.max(e, start[i] + 20), core: [ctcStart, ctcEnd]};
});
for (let i = 1; i < n; i++) if (out[i].start < out[i - 1].end) console.warn('overlap at', out[i].text, out[i].start);
fs.writeFileSync(`${D}/words-final.json`, JSON.stringify(out, null, 1));
console.log('wrote words-final.json,', out.length, 'words, ends at', out[n - 1].end, 'ms');

