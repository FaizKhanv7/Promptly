// usage: node scripts/cue.mjs "phrase one" "phrase two" ...   -> start/end seconds of each phrase (first occurrence, or "phrase#2")
import fs from 'node:fs';
const words = JSON.parse(fs.readFileSync('src/words.json', 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const nw = words.map((w) => norm(w.text));
for (const raw of process.argv.slice(2)) {
  const [phrase, nthRaw] = raw.split('#');
  const nth = Number(nthRaw ?? 1);
  const parts = phrase.split(/\s+/).map(norm);
  let seen = 0, hit = -1;
  for (let i = 0; i + parts.length <= nw.length; i++)
    if (parts.every((p, k) => nw[i + k] === p) && ++seen === nth) { hit = i; break; }
  if (hit < 0) console.log(`NOT FOUND: ${raw}`);
  else console.log(`${(words[hit].start / 1000).toFixed(2).padStart(7)} - ${(words[hit + parts.length - 1].end / 1000).toFixed(2)}  ${phrase}`);
}
