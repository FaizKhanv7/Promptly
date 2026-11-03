// Lists every cue()/cueEnd()/cueWord()/idxOf() phrase in src/ that occurs MORE THAN ONCE in the narration
// while the call relies on the first occurrence — the classic way a visual fires at the wrong time.
import fs from 'node:fs';
import path from 'node:path';

// usage: node scripts/audit-cues.mjs [words.json] [source dir]   (default: the AI Fundamentals video)
const WORDS = process.argv[2] ?? 'src/words.json';
const ROOT = process.argv[3] ?? 'src';
const words = JSON.parse(fs.readFileSync(WORDS, 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const nw = words.map((w) => norm(w.text));
const count = (phrase) => {
  const parts = phrase.split(/\s+/).map(norm).filter(Boolean);
  const hits = [];
  for (let i = 0; i + parts.length <= nw.length; i++) if (parts.every((p, k) => nw[i + k] === p)) hits.push((words[i].start / 1000).toFixed(1));
  return hits;
};

const files = [];
const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) && files.push(path.join(d, e.name))));
walk(ROOT);

const re = /\b(cue|cueEnd|cueWord|idxOf)\(\s*(['"])((?:\\.|(?!\2).)*)\2\s*(?:,\s*([^)]*))?\)/g;
let problems = 0, total = 0, notFound = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(re)) {
    const [, fn, , phrase, rest] = m;
    total++;
    const hits = count(phrase.replace(/\\'/g, "'"));
    // for cueWord the 2nd arg is the word offset, the 3rd (if any) is nth
    const args = (rest ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const nth = fn === 'cueWord' ? Number(args[1] ?? 1) : Number(args[0] ?? 1);
    const line = src.slice(0, m.index).split('\n').length;
    if (hits.length === 0) { notFound++; console.log(`NOT FOUND  ${f}:${line}  ${fn}("${phrase}")`); }
    else if (hits.length > 1 && nth === 1) { problems++; console.log(`AMBIGUOUS  ${f}:${line}  ${fn}("${phrase}") occurs at ${hits.join(', ')}s -> using the first`); }
  }
}
console.log(`\n${total} cue calls checked, ${problems} ambiguous, ${notFound} not found`);
