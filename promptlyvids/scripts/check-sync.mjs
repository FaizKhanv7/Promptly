// Cross-checks word timings against the waveform: no word should sit in silence,
// and no stretch of loud speech should fall outside every word window.
import fs from 'node:fs';
const file = process.argv[2] ?? 'scripts/words-ctc.json';
const sKey = process.argv[3] ?? 'ctcStart', eKey = process.argv[4] ?? 'ctcEnd';

const D = process.env.PIPE_DIR ?? 'scripts';
const wav = fs.readFileSync(`${D}/narration16k.wav`);
const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + 78, wav.byteOffset + 78 + ((wav.length - 78) & ~1)));
const HOP = 160, frames = Math.floor(pcm.length / HOP);
const env = new Float64Array(frames);
for (let f = 0; f < frames; f++) {
  let s = 0;
  for (let i = 0; i < 320 && f * HOP + i < pcm.length; i++) { const v = pcm[f * HOP + i] / 32768; s += v * v; }
  env[f] = 10 * Math.log10(s / 320 + 1e-10);
}
const THRESH = -50;
const words = JSON.parse(fs.readFileSync(file, 'utf8'));
const fr = (ms) => Math.max(0, Math.min(frames - 1, Math.round(ms / 10)));

let silentWords = 0, worst = [];
for (const w of words) {
  let loud = 0, n = 0;
  for (let f = fr(w[sKey]); f <= fr(w[eKey]); f++) { n++; if (env[f] > THRESH) loud++; }
  const frac = loud / Math.max(1, n);
  if (frac < 0.5) { silentWords++; worst.push(`${w[sKey]}ms ${w.text} (${(frac * 100).toFixed(0)}% voiced)`); }
}
// speech frames not covered by any word window
const covered = new Uint8Array(frames);
for (const w of words) for (let f = fr(w[sKey]) - 3; f <= fr(w[eKey]) + 3; f++) if (f >= 0 && f < frames) covered[f] = 1;
let uncovered = 0, runs = [], run = 0;
for (let f = 0; f < frames; f++) {
  if (env[f] > THRESH && !covered[f]) { uncovered++; run++; } else { if (run >= 8) runs.push(`${(f - run) * 10}-${f * 10}ms`); run = 0; }
}
console.log(`${file}: words mostly in silence: ${silentWords}/${words.length}; loud frames outside every word: ${uncovered}`);
for (const s of worst.slice(0, 15)) console.log('  silent:', s);
for (const r of runs.slice(0, 15)) console.log('  uncovered speech run:', r);

if (process.argv[5]) {
  const [a, b] = process.argv[5].split('-').map(Number);
  for (const w of words) if (w[eKey] >= a && w[sKey] <= b) console.log(`  ${w[sKey]}-${w[eKey]} ${w.text}`);
}

