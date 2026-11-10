// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mulberry32,
  seededShuffle,
  nextBank,
  EMPTY_ROTATION,
  shuffleChoices,
  buildQuestionAttempt,
  buildSortAttempt,
  blastLayout,
  blastReducer,
  blastRemaining,
  blastStars,
  initialBlastState,
  BLAST_SECONDS,
  BLAST_MISS_PENALTY_MS,
  BLAST_MAX_MISSES,
  BLAST_CARD_COUNT,
  buildBlastQuestions,
  parseStored,
  hostOf,
  rankPlayers,
  uniqueName,
  type BankId,
  type BlastState,
  type RoomPlayer,
} from '../src/lib/gameLogic.ts';
import { keepIfSameUser } from '../src/lib/sessionIdentity.ts';

// ── randomness ────────────────────────────────────────────────────────────
test('mulberry32 is deterministic per seed and differs across seeds', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const seqA = Array.from({ length: 5 }, a);
  const seqB = Array.from({ length: 5 }, b);
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, Array.from({ length: 5 }, mulberry32(43)));
  assert.ok(seqA.every((n) => n >= 0 && n < 1));
});

test('seededShuffle is a permutation and varies with the seed', () => {
  const items = Array.from({ length: 10 }, (_, i) => i);
  const orders = new Set<string>();
  for (let seed = 1; seed <= 20; seed++) {
    const out = seededShuffle(items, mulberry32(seed));
    assert.deepEqual([...out].sort((x, y) => x - y), items);
    orders.add(out.join(','));
  }
  assert.ok(orders.size >= 15, `expected many distinct orders, got ${orders.size}`);
  assert.deepEqual(seededShuffle(items, mulberry32(7)), seededShuffle(items, mulberry32(7)));
});

// ── bank rotation (regression: Sort showed the same questions every time) ─
test('nextBank never repeats a bank before all banks were used and never twice in a row', () => {
  const available: BankId[] = ['A', 'B', 'C'];
  const rand = mulberry32(99);
  let state = EMPTY_ROTATION;
  const picks: BankId[] = [];
  for (let i = 0; i < 60; i++) {
    const r = nextBank(state, available, rand);
    picks.push(r.bank);
    state = r.state;
  }
  for (let i = 1; i < picks.length; i++) assert.notEqual(picks[i], picks[i - 1], `repeat at ${i}`);
  for (let c = 0; c < 20; c++) assert.equal(new Set(picks.slice(c * 3, c * 3 + 3)).size, 3, `cycle ${c} not a full rotation: ${picks.slice(c * 3, c * 3 + 3)}`);
  const counts = { A: 0, B: 0, C: 0 };
  picks.forEach((p) => counts[p]++);
  assert.deepEqual(counts, { A: 20, B: 20, C: 20 });
});

test('nextBank copes with a single bank and with a bank removed mid-cycle', () => {
  assert.equal(nextBank(EMPTY_ROTATION, ['A'], Math.random).bank, 'A');
  const r = nextBank({ cycle: ['A', 'B', 'C'], last: 'C' }, ['A', 'B'], mulberry32(1));
  assert.ok(['A', 'B'].includes(r.bank));
});

// ── answer shuffling keeps the right answer right ─────────────────────────
test('shuffleChoices keeps correctIndex pointing at the same answer text', () => {
  const q = { id: 'q', choices: ['alpha', 'beta', 'gamma', 'delta'], correctIndex: 2 };
  const positions = new Set<number>();
  for (let seed = 0; seed < 300; seed++) {
    const s = shuffleChoices(q, mulberry32(seed));
    assert.equal(s.choices[s.correctIndex], 'gamma');
    assert.deepEqual([...s.choices].sort(), [...q.choices].sort());
    positions.add(s.correctIndex);
  }
  assert.equal(positions.size, 4, 'correct answer should land in every position');
  assert.equal(q.correctIndex, 2, 'input must not be mutated');
});

test('buildQuestionAttempt shuffles order + choices, preserves ids and answers', () => {
  const qs = Array.from({ length: 8 }, (_, i) => ({ id: `q${i}`, choices: ['a', 'b', 'c', 'd'].map((x) => `${x}${i}`), correctIndex: i % 4 }));
  const first = buildQuestionAttempt(qs, 1);
  const again = buildQuestionAttempt(qs, 1);
  assert.deepEqual(first, again, 'same seed must reproduce the same attempt (tab switch / refresh)');
  assert.notDeepEqual(first.map((q) => q.id), buildQuestionAttempt(qs, 2).map((q) => q.id));
  for (const q of first) {
    const orig = qs.find((o) => o.id === q.id)!;
    assert.equal(q.choices[q.correctIndex], orig.choices[orig.correctIndex]);
  }
});

test('buildSortAttempt can keep ordinal bucket order and shuffles cards', () => {
  const cards = Array.from({ length: 10 }, (_, i) => ({ id: `c${i}` }));
  const buckets = ['Level 0', 'Level 1', 'Level 2'];
  assert.deepEqual(buildSortAttempt(cards, buckets, true, 5).buckets, buckets);
  const shuffledBuckets = new Set(Array.from({ length: 20 }, (_, s) => buildSortAttempt(cards, buckets, false, s).buckets.join('|')));
  assert.ok(shuffledBuckets.size > 1);
  assert.notDeepEqual(buildSortAttempt(cards, buckets, true, 1).cards.map((c) => c.id), buildSortAttempt(cards, buckets, true, 2).cards.map((c) => c.id));
});

test('blastLayout is stable for a seed', () => {
  const ids = ['a', 'b', 'c'];
  assert.deepEqual(blastLayout(ids, 11), blastLayout(ids, 11));
  assert.notDeepEqual(blastLayout(ids, 11), blastLayout(ids, 12));
});

test('Blast questions offer one correct choice and fresh decoys', () => {
  const cards = [
    ...Array.from({ length: 4 }, (_, i) => ({ id: `a${i}`, bucket: 'A' })),
    ...Array.from({ length: 4 }, (_, i) => ({ id: `b${i}`, bucket: 'B' })),
  ];
  const questions = buildBlastQuestions(cards, 28);
  assert.equal(questions.length, BLAST_CARD_COUNT);
  for (const question of questions) {
    assert.equal(question.choices.length, 4);
    assert.equal(question.choices.filter((choice) => choice.bucket === question.answer.bucket).length, 1);
    assert.ok(question.choices.includes(question.answer));
  }
  assert.deepEqual(questions, buildBlastQuestions(cards, 28));
});

test('prompt Blast advances after each answer and fails after three misses', () => {
  let state = blastReducer(initialBlastState(), { type: 'start', attemptId: 'prompt', bankId: 'A', seed: 2, order: ['0:a', '0:b', '1:a', '1:b', '2:a', '2:b'], targets: 3, mode: 'prompt', now: 0 });
  state = blastReducer(state, { type: 'blast', id: '0:a', correct: false, now: 100 });
  assert.equal(state.remainingMs, BLAST_SECONDS * 1000 - 100, 'Quizlet-style wrong answers change points, not time');
  assert.equal(blastReducer(state, { type: 'blast', id: '0:b', correct: true, now: 101 }), state, 'stale shot from previous prompt is ignored');
  state = blastReducer(state, { type: 'blast', id: '1:b', correct: true, now: 200 });
  state = blastReducer(state, { type: 'blast', id: '2:b', correct: true, now: 300 });
  assert.equal(state.status, 'ended');
  assert.equal(state.endReason, 'cleared');
  assert.equal(state.hit.length, 2);
});

// ── Blast state machine ───────────────────────────────────────────────────
const start = (now = 0, targets = 3): BlastState =>
  blastReducer(initialBlastState(), { type: 'start', attemptId: 'x', bankId: 'B', seed: 1, order: ['t1', 't2', 't3', 'd1', 'd2', 'd3'], targets, now });

test('Blast clock follows a deadline, not setTimeout ticks: hidden-tab time is not lost or charged', () => {
  let s = start(0);
  assert.equal(blastRemaining(s, 10_000), BLAST_SECONDS * 1000 - 10_000);
  s = blastReducer(s, { type: 'pause', now: 10_000 }); // tab hidden
  assert.equal(s.status, 'paused');
  assert.equal(s.remainingMs, 20_000);
  assert.equal(blastRemaining(s, 3_600_000), 20_000, 'an hour away must not burn the clock');
  s = blastReducer(s, { type: 'tick', now: 3_600_000 });
  assert.equal(s.status, 'paused', 'ticks must not end a paused game');
  s = blastReducer(s, { type: 'resume', now: 3_610_000 });
  assert.equal(blastRemaining(s, 3_615_000), 15_000);
  s = blastReducer(s, { type: 'tick', now: 3_630_001 });
  assert.equal(s.status, 'ended');
  assert.equal(s.endReason, 'time');
});

test('Blast scoring: streak bonus, miss penalty, duplicate clicks ignored', () => {
  let s = start(0);
  s = blastReducer(s, { type: 'blast', id: 't1', correct: true, now: 1000 });
  assert.equal(s.score, 10);
  s = blastReducer(s, { type: 'blast', id: 't1', correct: true, now: 1001 });
  assert.equal(s.score, 10, 'double-click must not score twice');
  assert.equal(s.hit.length, 1);
  s = blastReducer(s, { type: 'blast', id: 't2', correct: true, now: 2000 });
  assert.equal(s.score, 22, 'second in a row earns a streak bonus');
  s = blastReducer(s, { type: 'blast', id: 'd1', correct: false, now: 3000 });
  assert.equal(s.streak, 0);
  assert.equal(s.score, 17);
  assert.equal(blastRemaining(s, 3000), BLAST_SECONDS * 1000 - 3000 - BLAST_MISS_PENALTY_MS);
  assert.equal(blastReducer(s, { type: 'blast', id: 'unknown', correct: true, now: 3100 }), s);
});

test('Blast ends as cleared with a time bonus and stars', () => {
  let s = start(0);
  for (const [i, id] of ['t1', 't2', 't3'].entries()) s = blastReducer(s, { type: 'blast', id, correct: true, now: (i + 1) * 1000 });
  assert.equal(s.status, 'ended');
  assert.equal(s.endReason, 'cleared');
  assert.equal(blastStars(s), 3);
  assert.ok(s.score > 30);
  assert.equal(blastReducer(s, { type: 'blast', id: 'd1', correct: false, now: 5000 }), s, 'no input after the end');

  let t = start(0);
  t = blastReducer(t, { type: 'blast', id: 'd1', correct: false, now: 100 });
  for (const [i, id] of ['t1', 't2', 't3'].entries()) t = blastReducer(t, { type: 'blast', id, correct: true, now: 200 + i });
  assert.equal(blastStars(t), 2);
});

test('Blast restore after reload pauses and only banks the time actually played', () => {
  const s = start(1_000);
  const restored = blastReducer(s, { type: 'restore', savedAt: 9_000 });
  assert.equal(restored.status, 'paused');
  assert.equal(restored.remainingMs, BLAST_SECONDS * 1000 - 8_000);
  assert.equal(blastReducer(restored, { type: 'restore', savedAt: 99_999 }), restored);
});

test('a miss that exhausts the clock ends the round', () => {
  let s = start(0);
  s = blastReducer(s, { type: 'tick', now: 0 });
  s = blastReducer(s, { type: 'blast', id: 'd1', correct: false, now: BLAST_SECONDS * 1000 - 500 });
  assert.equal(s.status, 'ended');
  assert.equal(s.endReason, 'time');
});

test('three wrong targets end Blast before click-everything can clear it', () => {
  let s = start(0);
  for (const [index, id] of ['d1', 'd2', 'd3'].entries()) {
    s = blastReducer(s, { type: 'blast', id, correct: false, now: index * 100 });
  }
  assert.equal(s.wrong.length, BLAST_MAX_MISSES);
  assert.equal(s.status, 'ended');
  assert.equal(s.endReason, 'misses');
  assert.equal(blastReducer(s, { type: 'blast', id: 't1', correct: true, now: 400 }), s);
});

// ── persisted sessions ────────────────────────────────────────────────────
test('parseStored rejects garbage, wrong version, stale and future entries', () => {
  const now = 1_000_000_000;
  const ok = JSON.stringify({ v: 1, savedAt: now - 1000, state: { a: 1 } });
  assert.deepEqual(parseStored<{ a: number }>(ok, now)?.state, { a: 1 });
  assert.equal(parseStored(null, now), null);
  assert.equal(parseStored('{nope', now), null);
  assert.equal(parseStored(JSON.stringify({ v: 2, savedAt: now, state: {} }), now), null);
  assert.equal(parseStored(JSON.stringify({ v: 1, savedAt: now - 7 * 3600_000, state: {} }), now), null);
  assert.equal(parseStored(JSON.stringify({ v: 1, savedAt: now + 3600_000, state: {} }), now), null);
});

// ── auth identity guard (regression: tab refocus remounted the module page) ─
test('keepIfSameUser keeps the same object across token refreshes and swaps on real changes', () => {
  const a = { user: { id: 'u1', updated_at: 't1' }, access_token: 'one' };
  const refreshed = { user: { id: 'u1', updated_at: 't1' }, access_token: 'two' };
  assert.equal(keepIfSameUser(a, refreshed), a);
  assert.equal(keepIfSameUser(a, { user: { id: 'u1', updated_at: 't2' }, access_token: 'x' })?.access_token, 'x');
  assert.equal(keepIfSameUser(a, { user: { id: 'u2', updated_at: 't1' }, access_token: 'y' })?.user.id, 'u2');
  assert.equal(keepIfSameUser(a, null), null);
  assert.equal(keepIfSameUser(null, a), a);
});

// ── multiplayer helpers ───────────────────────────────────────────────────
const P = (id: string, joinedAt: number, over: Partial<RoomPlayer> = {}): RoomPlayer => ({ id, name: id, color: '#fff', joinedAt, progress: 0, finished: false, elapsedMs: null, ...over });

test('hostOf is the longest-present player and migrates when the host leaves', () => {
  const players = [P('b', 20), P('a', 10), P('c', 30)];
  assert.equal(hostOf(players)?.id, 'a');
  assert.equal(hostOf(players.filter((p) => p.id !== 'a'))?.id, 'b');
  assert.equal(hostOf([]), null);
  assert.equal(hostOf([P('z', 5), P('y', 5)])?.id, 'y', 'ties break deterministically');
});

test('rankPlayers orders finishers by elapsed time, not by who is first in the list', () => {
  const ranked = rankPlayers([P('slow', 1, { finished: true, elapsedMs: 9000 }), P('mid', 2, { progress: 60 }), P('fast', 3, { finished: true, elapsedMs: 4000 }), P('low', 4, { progress: 20 })]);
  assert.deepEqual(ranked.map((p) => p.id), ['fast', 'slow', 'mid', 'low']);
});

test('uniqueName avoids duplicate display names in a room', () => {
  assert.equal(uniqueName('Sam', []), 'Sam');
  assert.equal(uniqueName('Sam', ['Sam']), 'Sam 2');
  assert.equal(uniqueName('Sam', ['Sam', 'Sam 2']), 'Sam 3');
  assert.equal(uniqueName('   ', []), 'Player');
});
