// Prints the narration as sentences with start/end seconds and first word index.
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('scripts/words-final.json', 'utf8'));
let cur = [], t0 = null, i0 = 0;
w.forEach((x, i) => {
  if (t0 === null) { t0 = x.start; i0 = i; }
  cur.push(`${x.text}`);
  if (/[.?!:;][’”"']?$/.test(x.text)) {
    console.log(`${String(i0).padStart(3)} ${(t0 / 1000).toFixed(2).padStart(7)}-${(x.end / 1000).toFixed(2)}  ${cur.join(' ')}`);
    cur = []; t0 = null;
  }
});
