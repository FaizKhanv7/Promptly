// Refines whisper word boundaries against the waveform energy envelope.
//  - word starts after a pause snap to the real speech onset
//  - word ends before a pause snap to the real speech offset
//  - boundaries between connected words snap to the nearest energy valley
import fs from 'node:fs';

const wav = fs.readFileSync('scripts/narration16k.wav');
const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) >> 1);
const SR = 16000, HOP = 160; // 10 ms frames
const frames = Math.floor(pcm.length / HOP);
const db = new Float64Array(frames);
for (let f = 0; f < frames; f++) {
  let s = 0;
  for (let i = 0; i < 320 && f * HOP + i < pcm.length; i++) { const v = pcm[f * HOP + i] / 32768; s += v * v; }
  db[f] = 10 * Math.log10(s / 320 + 1e-10);
}
// smooth over 3 frames
const env = new Float64Array(frames);
for (let f = 0; f < frames; f++) {
  let a = 0, n = 0;
  for (let k = -1; k <= 1; k++) if (db[f + k] !== undefined) { a += db[f + k]; n++; }
  env[f] = a / n;
}
const sorted = [...env].sort((a, b) => a - b);
const floor = sorted[Math.floor(frames * 0.1)];
const peak = sorted[Math.floor(frames * 0.95)];
const speechThresh = floor + (peak - floor) * 0.28;
console.log(`noise floor ${floor.toFixed(1)} dB, speech peak ${peak.toFixed(1)} dB, threshold ${speechThresh.toFixed(1)} dB`);

const words = JSON.parse(fs.readFileSync('scripts/words.json', 'utf8'));
const fr = (ms) => Math.max(0, Math.min(frames - 1, Math.round(ms / 10)));
const shifts = [];

const PAUSE = 120; // ms gap that counts as a real pause
for (let i = 0; i < words.length; i++) {
  const w = words[i], prev = words[i - 1], next = words[i + 1];
  const origS = w.start, origE = w.end;
  // start boundary
  if (!prev || w.start - prev.end >= PAUSE) {
    // find speech onset within +-200ms of whisper start: first frame above threshold, scanning from -200
    let f = fr(w.start - 200); const lim = fr(w.start + 200);
    while (f < lim && env[f] < speechThresh) f++;
    if (f < lim) w.start = f * 10;
  }
  // end boundary
  if (!next || next.start - w.end >= PAUSE) {
    let f = fr(w.end + 200); const lim = fr(w.end - 200);
    while (f > lim && env[f] < speechThresh) f--;
    if (f > lim) w.end = Math.min(f * 10 + 20, next ? next.start : 1e9);
  }
  shifts.push({i, ds: w.start - origS, de: w.end - origE});
}
// valleys between connected words
for (let i = 0; i < words.length - 1; i++) {
  const a = words[i], b = words[i + 1];
  if (b.start - a.end >= PAUSE) continue;
  const mid = Math.round((a.end + b.start) / 2);
  const lo = Math.max(a.start + 80, mid - 90), hi = Math.min(b.end - 80, mid + 90);
  if (hi <= lo) continue;
  let best = fr(mid), bv = Infinity;
  for (let f = fr(lo); f <= fr(hi); f++) if (env[f] < bv) { bv = env[f]; best = f; }
  const t = best * 10;
  a.end = t; b.start = t;
}
for (const w of words) { if (w.end - w.start < 60) w.end = w.start + 60; }

const big = shifts.filter((s) => Math.abs(s.ds) >= 60 || Math.abs(s.de) >= 60);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
console.log(`edge words moved >=60ms: ${big.length}; mean |start shift| ${mean(shifts.map((s) => Math.abs(s.ds))).toFixed(0)}ms`);
fs.writeFileSync('scripts/words-refined.json', JSON.stringify(words, null, 1));

// energy sanity: every word should contain real speech energy
const quiet = words.filter((w) => {
  let mx = -99; for (let f = fr(w.start); f <= fr(w.end); f++) mx = Math.max(mx, env[f]);
  return mx < speechThresh;
});
console.log(`words whose window is below speech threshold: ${quiet.length}`);
for (const w of quiet.slice(0, 20)) console.log(' ', w.start, w.text);
