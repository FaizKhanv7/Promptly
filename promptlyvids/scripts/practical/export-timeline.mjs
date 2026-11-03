// Exports the aligned words for the app and prints a sentence-level timeline.
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('scripts/practical/words-final.json', 'utf8'));
const w = src.map((x) => ({text: x.text, start: x.start, end: x.end, para: x.para}));
fs.writeFileSync('src/practical/words.json', JSON.stringify(w));
console.log(w.length, 'words -> src/practical/words.json');
let cur = [], t0 = null, i0 = 0;
w.forEach((x, i) => {
  if (t0 === null) { t0 = x.start; i0 = i; }
  cur.push(x.text);
  if (/[.?!:;][’”"']?$/.test(x.text)) {
    console.log(`${String(i0).padStart(3)} ${(t0 / 1000).toFixed(2).padStart(7)}-${(x.end / 1000).toFixed(2)}  ${cur.join(' ')}`);
    cur = []; t0 = null;
  }
});
