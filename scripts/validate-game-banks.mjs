// Validates the curated mini-game question banks (src/data/gameBanks/*.ts).
//
//   node scripts/validate-game-banks.mjs            # all modules
//   node scripts/validate-game-banks.mjs fundamentals tools
//
// Needs Node >= 22.18 / 24 (runs the .ts data files directly). Exit code 1 on any error.
// Errors include missing banks, duplicate choices, and answer-length patterns.
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT_FILE = {
  fundamentals: 'promptlyvids/scripts/script.txt',
  tools: 'promptlyvids/scripts/practical/script.txt',
  ethics: 'promptlyvids/scripts/ethical/script.txt',
  'real-world': 'promptlyvids/scripts/real/script.txt',
  creativity: 'promptlyvids/scripts/creative/script.txt',
  future: 'promptlyvids/scripts/future/script.txt',
  sustainability: 'promptlyvids/scripts/sustain/script.txt',
};

const norm = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, ' ')
    .replace(/[^a-z0-9%$]+/g, ' ')
    .trim();
const words = (s) => norm(s).split(' ').filter(Boolean);
const jaccard = (a, b) => {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (!A.size || !B.size) return 0;
  let i = 0;
  for (const w of A) if (B.has(w)) i++;
  return i / (A.size + B.size - i);
};

const errors = [];
const warnings = [];
const err = (m, msg) => errors.push(`[${m}] ${msg}`);

const { MODULES } = await import(pathToFileURL(path.join(root, 'src/data/modules.ts')).href);
const { getSource } = await import(pathToFileURL(path.join(root, 'src/data/sources.ts')).href);

const want = process.argv.slice(2);
const targets = MODULES.filter((m) => !want.length || want.includes(m.id));
const summary = [];

for (const mod of targets) {
  const m = mod.id;
  const scriptPath = path.join(root, SCRIPT_FILE[m] ?? '');
  if (!SCRIPT_FILE[m] || !existsSync(scriptPath)) {
    err(m, `no video script found (${SCRIPT_FILE[m]})`);
    continue;
  }
  const scriptText = norm(readFileSync(scriptPath, 'utf8'));
  const articleText = norm(
    [
      ...mod.steps.article.sections.flatMap((s) => [s.heading, ...s.paragraphs, s.checkpoint?.explanation ?? '']),
      ...mod.steps.flashcards.cards.flatMap((c) => [c.term, c.definition]),
      ...mod.steps.quiz.questions.map((q) => q.explanation),
      ...mod.steps.game.cards.map((c) => c.why),
    ].join(' '),
  );

  const bankFile = path.join(root, 'src/data/gameBanks', `${m}.ts`);
  if (!existsSync(bankFile)) {
    err(m, `missing src/data/gameBanks/${m}.ts`);
    continue;
  }
  const data = (await import(pathToFileURL(bankFile).href)).banks;
  if (!data || data.moduleId !== m) {
    err(m, 'file must export `banks` with moduleId === module id');
    continue;
  }

  const checkOrigin = (item, label) => {
    const o = item.origin;
    if (!o || !['video', 'article'].includes(o.kind) || !o.ref || !o.excerpt) return err(m, `${label}: missing origin {kind,ref,excerpt}`);
    const ex = norm(o.excerpt);
    if (ex.split(' ').length < 6) return err(m, `${label}: origin.excerpt must be at least 6 words`);
    const hay = o.kind === 'video' ? scriptText : articleText;
    if (!hay.includes(ex)) err(m, `${label}: origin.excerpt not found verbatim in the ${o.kind === 'video' ? 'video script' : 'article/flashcards'}: "${o.excerpt.slice(0, 70)}…"`);
    if (o.kind === 'video' && o.ref !== `video:${m}`) err(m, `${label}: video origin ref must be "video:${m}"`);
    if (!item.objective || item.objective.length < 8) err(m, `${label}: objective required`);
  };

  const allIds = new Set();
  const dupId = (id, label) => {
    if (allIds.has(id)) err(m, `${label}: duplicate id ${id}`);
    allIds.add(id);
  };
  for (const q of [...mod.steps.game.cards, ...mod.steps.quiz.questions]) allIds.add(`${m}:A:${q.id}`);

  const seenText = []; // {text, label}
  const noteText = (text, label) => {
    for (const s of seenText) {
      if (jaccard(text, s.text) >= 0.62) err(m, `${label} is too similar to ${s.label} ("${text.slice(0, 50)}…")`);
    }
    seenText.push({ text, label });
  };
  for (const c of mod.steps.game.cards) seenText.push({ text: c.text, label: `A/sort/${c.id}` });
  for (const q of mod.steps.quiz.questions) seenText.push({ text: q.prompt, label: `A/mc/${q.id}` });
  for (const c of mod.steps.flashcards.cards) seenText.push({ text: `${c.term} ${c.definition}`, label: `A/pair/${c.term}` });

  const stats = {
    sort: { A: { n: mod.steps.game.cards.length } },
    mc: { A: { n: mod.steps.quiz.questions.length } },
    pairs: { A: { n: mod.steps.flashcards.cards.length } },
  };
  if (stats.sort.A.n < 6) err(m, `sort A: needs at least 6 cards`);
  if (stats.pairs.A.n < 8) err(m, `pairs A: needs at least 8 pairs`);

  // ---- sort / blast cards
  const buckets = mod.steps.game.buckets;
  const target = mod.steps.game.blastTarget;
  for (const bank of ['B', 'C']) {
    const cards = data.sort?.[bank];
    if (!Array.isArray(cards) || cards.length < 8) {
      err(m, `sort ${bank}: needs at least 8 cards (has ${cards?.length ?? 0})`);
      continue;
    }
    const per = Object.fromEntries(buckets.map((b) => [b, 0]));
    for (const c of cards) {
      const label = `sort ${bank}/${c.id}`;
      dupId(`${m}:${bank}:${c.id}`, label);
      if (!buckets.includes(c.bucket)) err(m, `${label}: bucket "${c.bucket}" is not one of ${JSON.stringify(buckets)}`);
      else per[c.bucket]++;
      if (!c.text || c.text.length < 15) err(m, `${label}: text too short`);
      if (!c.why || c.why.length < 30) err(m, `${label}: "why" feedback too short`);
      if (c.sourceId && !getSource(c.sourceId)) err(m, `${label}: unknown sourceId ${c.sourceId}`);
      checkOrigin(c, label);
      noteText(c.text, label);
    }
    for (const b of buckets) if (!per[b]) err(m, `sort ${bank}: no card for bucket "${b}"`);
    if (per[target] < 3) err(m, `sort ${bank}: Blast needs >= 3 cards in target bucket "${target}" (has ${per[target]})`);
    if (cards.length - per[target] < 3) err(m, `sort ${bank}: Blast needs >= 3 decoy cards`);
    stats.sort[bank] = { n: cards.length, perBucket: per, fromVideo: cards.filter((c) => c.origin?.kind === 'video').length };
  }
  if (m === 'tools') {
    for (const bank of ['A', 'B', 'C']) {
      const cards = bank === 'A' ? mod.steps.game.cards : data.sort?.[bank];
      if (!cards?.length) continue;
      const strong = cards.filter((c) => c.bucket === 'Strong prompt').map((c) => c.text.length);
      const weak = cards.filter((c) => c.bucket === 'Weak prompt').map((c) => c.text.length);
      if (!strong.length || !weak.length) continue;
      if (Math.min(...strong) >= Math.min(...weak) || Math.max(...strong) <= Math.max(...weak)) {
        err(m, `sort ${bank}: prompt length predicts the label; include both concise and detailed strong prompts alongside short and long weak prompts`);
      }
    }
  }

  // ---- multiple choice
  const mcStats = (qs) => {
    const longest = qs.filter((q) => {
      const lens = q.choices.map((c) => c.length);
      const max = Math.max(...lens);
      return lens[q.correctIndex] === max && lens.filter((l) => l === max).length === 1;
    }).length;
    const shortest = qs.filter((q) => {
      const lens = q.choices.map((c) => c.length);
      const min = Math.min(...lens);
      return lens[q.correctIndex] === min && lens.filter((l) => l === min).length === 1;
    }).length;
    const pos = [0, 0, 0, 0];
    qs.forEach((q) => (pos[q.correctIndex] = (pos[q.correctIndex] ?? 0) + 1));
    return { n: qs.length, longestIsCorrect: longest, shortestIsCorrect: shortest, pos, diff: ['easy', 'medium', 'hard'].map((d) => qs.filter((q) => q.difficulty === d).length) };
  };
  const originalQuiz = mcStats(mod.steps.quiz.questions.map((q) => ({ ...q, difficulty: 'x' })));
  if (mod.steps.quiz.passingScore !== 0.8) err(m, `mastery quiz must require 80% to complete (found ${mod.steps.quiz.passingScore})`);
  if (mod.steps.quiz.questions.length < 8) err(m, `A/mc: needs at least 8 questions`);
  for (const q of mod.steps.quiz.questions) {
    if (q.choices.length !== 4 || new Set(q.choices.map(norm)).size !== 4) err(m, `A/mc/${q.id}: needs four distinct choices`);
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) err(m, `A/mc/${q.id}: bad correctIndex`);
  }
  if (originalQuiz.longestIsCorrect / originalQuiz.n > 0.3) err(m, `A/mc: correct is the unique longest in ${originalQuiz.longestIsCorrect}/${originalQuiz.n} questions (max 30%)`);
  if (originalQuiz.shortestIsCorrect / originalQuiz.n > 0.3) err(m, `A/mc: correct is the unique shortest in ${originalQuiz.shortestIsCorrect}/${originalQuiz.n} questions (max 30%)`);
  for (const bank of ['B', 'C']) {
    const qs = data.mc?.[bank];
    if (!Array.isArray(qs) || qs.length < 10) {
      err(m, `mc ${bank}: needs at least 10 questions (has ${qs?.length ?? 0})`);
      continue;
    }
    for (const q of qs) {
      const label = `mc ${bank}/${q.id}`;
      dupId(`${m}:${bank}:${q.id}`, label);
      if (!q.prompt || q.prompt.length < 15) err(m, `${label}: prompt too short`);
      if (!Array.isArray(q.choices) || q.choices.length !== 4) {
        err(m, `${label}: exactly 4 choices required`);
        continue;
      }
      if (new Set(q.choices.map(norm)).size !== 4) err(m, `${label}: duplicate choices`);
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) err(m, `${label}: bad correctIndex`);
      const lens = q.choices.map((c) => c.length);
      if (Math.max(...lens) > 2.6 * Math.min(...lens) + 12) err(m, `${label}: answer lengths too unbalanced (${lens.join('/')})`);
      if (!q.explanation || q.explanation.length < 40) err(m, `${label}: explanation too short`);
      if (q.sourceId && !getSource(q.sourceId)) err(m, `${label}: unknown sourceId ${q.sourceId}`);
      if (!['easy', 'medium', 'hard'].includes(q.difficulty)) err(m, `${label}: difficulty`);
      checkOrigin(q, label);
      noteText(q.prompt, label);
    }
    const s = mcStats(qs);
    if (s.longestIsCorrect / s.n > 0.3) err(m, `mc ${bank}: correct answer is the longest option in ${s.longestIsCorrect}/${s.n} questions (max 30%) — rebalance distractors`);
    if (s.shortestIsCorrect / s.n > 0.3) err(m, `mc ${bank}: correct answer is the shortest option in ${s.shortestIsCorrect}/${s.n} questions (max 30%) — rebalance distractors`);
    for (let i = 0; i < 4; i++) if (s.pos[i] < 1 || s.pos[i] > Math.ceil(s.n / 2)) err(m, `mc ${bank}: correctIndex ${i} appears ${s.pos[i]}x of ${s.n} — spread the correct answers across positions`);
    if (s.diff[0] < 2 || s.diff[2] < 2) err(m, `mc ${bank}: need at least 2 easy and 2 hard questions (easy/med/hard = ${s.diff.join('/')})`);
    stats.mc[bank] = { ...s, fromVideo: qs.filter((q) => q.origin?.kind === 'video').length };
  }
  if (stats.mc.B && stats.mc.C) {
    for (let i = 0; i < 3; i++) if (Math.abs(stats.mc.B.diff[i] - stats.mc.C.diff[i]) > 2) err(m, `mc B and C difficulty mixes differ by more than 2 (${stats.mc.B.diff} vs ${stats.mc.C.diff})`);
  }

  // ---- pairs (Match game)
  for (const bank of ['B', 'C']) {
    const ps = data.pairs?.[bank];
    if (!Array.isArray(ps) || ps.length < 8) {
      err(m, `pairs ${bank}: needs at least 8 pairs (has ${ps?.length ?? 0})`);
      continue;
    }
    const terms = new Set();
    for (const p of ps) {
      const label = `pairs ${bank}/${p.id}`;
      dupId(`${m}:${bank}:${p.id}`, label);
      if (!p.term || p.term.length > 40) err(m, `${label}: term required (<= 40 chars)`);
      if (terms.has(norm(p.term))) err(m, `${label}: duplicate term`);
      terms.add(norm(p.term));
      if (!p.definition || p.definition.length < 20 || p.definition.length > 160) err(m, `${label}: definition must be 20-160 chars`);
      checkOrigin(p, label);
      noteText(`${p.term} ${p.definition}`, label);
    }
    stats.pairs[bank] = { n: ps.length, fromVideo: ps.filter((p) => p.origin?.kind === 'video').length };
  }

  summary.push({ module: m, ...stats });
}

console.log('\nGame-bank validation');
for (const s of summary) {
  console.log(`- ${s.module}: sort ${JSON.stringify(Object.fromEntries(Object.entries(s.sort).map(([k, v]) => [k, v.n])))} mc ${JSON.stringify(Object.fromEntries(Object.entries(s.mc).map(([k, v]) => [k, v.n])))} pairs ${JSON.stringify(Object.fromEntries(Object.entries(s.pairs).map(([k, v]) => [k, v.n])))}`);
}
if (warnings.length) console.log(`\n${warnings.length} warning(s):\n  ${warnings.join('\n  ')}`);
if (errors.length) {
  console.error(`\n${errors.length} ERROR(S):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log('\nAll checked banks valid.');
