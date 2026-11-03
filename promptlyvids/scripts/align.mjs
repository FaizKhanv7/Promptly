// Aligns whisper.cpp word timings to the exact narration script.
// Caption text always comes from script.txt; only timings come from the audio.
import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('scripts/whisper-raw.json', 'utf8'));
const scriptText = fs.readFileSync('scripts/script.txt', 'utf8');

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// 1) whisper tokens -> words
const heard = [];
for (const seg of raw.transcription) {
  const t = seg.text;
  if (!t || /^\s*\[.*\]\s*$/.test(t)) continue;
  const startsWord = /^\s/.test(t) || heard.length === 0;
  const piece = t.trim();
  if (!piece) continue;
  if (startsWord) heard.push({text: piece, from: seg.offsets.from, to: seg.offsets.to});
  else {
    const last = heard[heard.length - 1];
    last.text += piece;
    last.to = seg.offsets.to;
  }
}
// pure-punctuation tokens (e.g. a lone "—") attach to the previous word
const heardWords = [];
for (const h of heard) {
  if (!norm(h.text)) {
    if (heardWords.length) heardWords[heardWords.length - 1].to = h.to;
    continue;
  }
  heardWords.push({...h, n: norm(h.text)});
}

// 2) script words, remembering paragraph breaks
const paragraphs = scriptText.trim().split(/\n\s*\n/);
const scriptWords = [];
paragraphs.forEach((p, pi) => {
  p.trim().split(/\s+/).forEach((w, wi) => scriptWords.push({text: w, n: norm(w), para: pi, firstInPara: wi === 0}));
});

// 3) edit-distance alignment
const A = scriptWords, B = heardWords;
const GAP = 1;
const sub = (a, b) => (a === b ? 0 : (a.startsWith(b) || b.startsWith(a)) && Math.min(a.length, b.length) >= 3 ? 0.3 : 0.9);
const dp = Array.from({length: A.length + 1}, () => new Float64Array(B.length + 1));
const bt = Array.from({length: A.length + 1}, () => new Uint8Array(B.length + 1));
for (let i = 1; i <= A.length; i++) { dp[i][0] = i * GAP; bt[i][0] = 1; }
for (let j = 1; j <= B.length; j++) { dp[0][j] = j * GAP; bt[0][j] = 2; }
for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) {
  const d = dp[i - 1][j - 1] + sub(A[i - 1].n, B[j - 1].n);
  const u = dp[i - 1][j] + GAP;
  const l = dp[i][j - 1] + GAP;
  const m = Math.min(d, u, l);
  dp[i][j] = m;
  bt[i][j] = m === d ? 0 : m === u ? 1 : 2;
}
const match = new Array(A.length).fill(-1);
for (let i = A.length, j = B.length; i > 0 || j > 0;) {
  const b = bt[i][j];
  if (i > 0 && j > 0 && b === 0) { match[i - 1] = j - 1; i--; j--; }
  else if (i > 0 && (b === 1 || j === 0)) i--;
  else j--;
}

// 4) timings; interpolate script words with no heard counterpart
const out = A.map((w, i) => ({
  text: w.text, para: w.para, firstInPara: w.firstInPara,
  start: match[i] >= 0 ? B[match[i]].from : null,
  end: match[i] >= 0 ? B[match[i]].to : null,
  heard: match[i] >= 0 ? B[match[i]].text : null,
}));
for (let i = 0; i < out.length; i++) {
  if (out[i].start !== null) continue;
  let a = i - 1; while (a >= 0 && out[a].end === null) a--;
  let b = i + 1; while (b < out.length && out[b].start === null) b++;
  const t0 = a >= 0 ? out[a].end : 0;
  const t1 = b < out.length ? out[b].start : t0 + 400;
  const gapN = b - a - 1;
  const k = i - a - 1;
  out[i].start = Math.round(t0 + ((t1 - t0) * k) / gapN);
  out[i].end = Math.round(t0 + ((t1 - t0) * (k + 1)) / gapN);
  out[i].interpolated = true;
}
// enforce monotonic, non-overlapping
for (let i = 0; i < out.length; i++) {
  if (i > 0 && out[i].start < out[i - 1].end) out[i].start = out[i - 1].end;
  if (out[i].end <= out[i].start) out[i].end = out[i].start + 60;
}

fs.writeFileSync('scripts/words.json', JSON.stringify(out, null, 1));
const bad = out.filter((w) => w.interpolated || norm(w.text) !== norm(w.heard ?? ''));
console.log(`script words: ${A.length}, heard words: ${B.length}, interpolated: ${out.filter((w) => w.interpolated).length}`);
console.log('non-exact matches:');
for (const w of bad) console.log(`  ${w.start}ms "${w.text}" <- ${w.heard ? '"' + w.heard + '"' : '(none, interpolated)'}`);
console.log('last word ends at', out[out.length - 1].end, 'ms');
