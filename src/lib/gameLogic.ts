// Pure, framework-free game logic shared by the lesson mini-games. Nothing in
// here touches React, the DOM or storage, so it is unit-tested directly with
// Node's built-in test runner (see gameLogic.test.ts).

export type BankId = 'A' | 'B' | 'C';

// ── Seeded randomness ─────────────────────────────────────────────────────

/** Small, fast, well-distributed PRNG. Same seed → same sequence (multiplayer + restore). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

export function seededShuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── Question-bank rotation ────────────────────────────────────────────────

/**
 * Remembers which banks were used in the current cycle so every bank is
 * played before any repeats, and a new cycle never starts with the bank that
 * just finished the previous one.
 */
export type BankRotation = { cycle: BankId[]; last: BankId | null };

export const EMPTY_ROTATION: BankRotation = { cycle: [], last: null };

export function nextBank(state: BankRotation, available: readonly BankId[], rand: () => number): { bank: BankId; state: BankRotation } {
  if (available.length === 0) throw new Error('No question banks available');
  if (available.length === 1) return { bank: available[0], state: { cycle: [available[0]], last: available[0] } };

  let cycle = state.cycle.filter((b) => available.includes(b));
  let unused = available.filter((b) => !cycle.includes(b));
  if (unused.length === 0) {
    cycle = [];
    unused = available.filter((b) => b !== state.last);
    if (unused.length === 0) unused = [...available];
  }
  const bank = unused[Math.floor(rand() * unused.length)];
  return { bank, state: { cycle: [...cycle, bank], last: bank } };
}

// ── Multiple choice ───────────────────────────────────────────────────────

export type Choice = { choices: string[]; correctIndex: number };

export const canonicalQuestionId = (moduleId: string, questionId: string) => `${moduleId}:${questionId}`;

export function questionSeed(id: string): number {
  let seed = 2166136261;
  for (const character of id) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  return seed >>> 0;
}

/** Shuffles choices while retaining the canonical index of each displayed choice. */
export function shuffleChoices<T extends Choice>(q: T, rand: () => number) {
  const order = seededShuffle(q.choices.map((_, i) => i), rand);
  return {
    ...q,
    choices: order.map((i) => q.choices[i]),
    correctIndex: order.indexOf(q.correctIndex),
    choiceOrder: order,
  };
}

export function evaluateChoice(question: Choice & { choiceOrder: readonly number[] }, index: number) {
  const canonicalIndex = question.choiceOrder[index];
  if (canonicalIndex === undefined) return undefined;
  return { canonicalIndex, correct: index === question.correctIndex };
}

export function buildQuestionAttempt<T extends Choice & { id: string }>(questions: readonly T[], seed: number) {
  const rand = mulberry32(seed);
  return seededShuffle(questions, rand).map((q) => shuffleChoices(q, rand));
}

// ── Sort ──────────────────────────────────────────────────────────────────

export function buildSortAttempt<T extends { id: string }>(cards: readonly T[], buckets: readonly string[], keepBucketOrder: boolean, seed: number) {
  const rand = mulberry32(seed);
  return {
    cards: seededShuffle(cards, rand),
    buckets: keepBucketOrder ? [...buckets] : seededShuffle(buckets, rand),
  };
}

// ── Blast ─────────────────────────────────────────────────────────────────

export const BLAST_SECONDS = 30;
export const BLAST_MISS_PENALTY_MS = 2000;
export const BLAST_MAX_MISSES = 3;
export const BLAST_CARD_COUNT = 6;

/** Six prompts per run, each with one answer and three choices from other categories. */
export function buildBlastQuestions<T extends { id: string; bucket: string }>(cards: readonly T[], seed: number, count = BLAST_CARD_COUNT): { answer: T; choices: T[] }[] {
  const rand = mulberry32(seed ^ 0x1b1a57);
  return seededShuffle(cards, rand).slice(0, count).map((answer) => {
    const decoys = seededShuffle(cards.filter((card) => card.bucket !== answer.bucket), rand).slice(0, 3);
    return { answer, choices: seededShuffle([answer, ...decoys], rand) };
  });
}

type BlastLayoutItem = { id: string; dx: number; dy: number; size: number; delay: number; dur: number };

/** Per-bubble jitter and float timing. Bubbles sit in a CSS grid; this only nudges them. */
export function blastLayout(ids: readonly string[], seed: number): BlastLayoutItem[] {
  const rand = mulberry32(seed ^ 0x5bd1e995);
  return ids.map((id) => ({
    id,
    dx: Math.round((rand() * 2 - 1) * 14),
    dy: Math.round((rand() * 2 - 1) * 10),
    size: Math.round(88 + rand() * 18),
    delay: +(rand() * 2).toFixed(2),
    dur: +(3.6 + rand() * 2).toFixed(2),
  }));
}

type BlastStatus = 'ready' | 'playing' | 'paused' | 'ended';

export type BlastState = {
  status: BlastStatus;
  attemptId: string;
  bankId: BankId;
  seed: number;
  /** card ids in on-screen order */
  order: string[];
  targets: number;
  totalMs: number;
  /** time left; only authoritative while not playing */
  remainingMs: number;
  /** timestamp the clock last started running (playing only) */
  resumedAt: number | null;
  hit: string[];
  wrong: string[];
  streak: number;
  bestStreak: number;
  score: number;
  lastId: string | null;
  endReason: 'cleared' | 'time' | 'misses' | null;
  mode?: 'category' | 'prompt';
};

export type BlastAction =
  | { type: 'start'; attemptId: string; bankId: BankId; seed: number; order: string[]; targets: number; now: number; mode?: 'category' | 'prompt' }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'blast'; id: string; correct: boolean; now: number }
  | { type: 'restore'; savedAt: number };

export function initialBlastState(): BlastState {
  return {
    status: 'ready',
    attemptId: '',
    bankId: 'A',
    seed: 0,
    order: [],
    targets: 0,
    totalMs: BLAST_SECONDS * 1000,
    remainingMs: BLAST_SECONDS * 1000,
    resumedAt: null,
    hit: [],
    wrong: [],
    streak: 0,
    bestStreak: 0,
    score: 0,
    lastId: null,
    endReason: null,
    mode: 'category',
  };
}

export function blastRemaining(s: BlastState, now: number): number {
  if (s.status === 'playing' && s.resumedAt !== null) return Math.max(0, s.remainingMs - (now - s.resumedAt));
  return Math.max(0, s.remainingMs);
}

function endBlast(s: BlastState, reason: 'cleared' | 'time' | 'misses', remaining: number): BlastState {
  const bonus = reason === 'cleared' && s.mode !== 'prompt' ? Math.floor(remaining / 1000) : 0;
  return { ...s, status: 'ended', endReason: reason, remainingMs: remaining, resumedAt: null, score: s.score + bonus };
}

export function blastReducer(s: BlastState, a: BlastAction): BlastState {
  switch (a.type) {
    case 'start':
      return {
        ...initialBlastState(),
        status: 'playing',
        attemptId: a.attemptId,
        bankId: a.bankId,
        seed: a.seed,
        order: a.order,
        targets: a.targets,
        mode: a.mode ?? 'category',
        resumedAt: a.now,
      };
    case 'pause': {
      if (s.status !== 'playing') return s;
      return { ...s, status: 'paused', remainingMs: blastRemaining(s, a.now), resumedAt: null };
    }
    case 'resume': {
      if (s.status !== 'paused') return s;
      return { ...s, status: 'playing', resumedAt: a.now };
    }
    case 'tick': {
      if (s.status !== 'playing') return s;
      const left = blastRemaining(s, a.now);
      return left <= 0 ? endBlast(s, 'time', 0) : s;
    }
    case 'blast': {
      if (s.status !== 'playing') return s;
      if (!s.order.includes(a.id) || s.hit.includes(a.id) || s.wrong.includes(a.id)) return s;
      if (s.mode === 'prompt' && Number(a.id.slice(0, a.id.indexOf(':'))) !== s.hit.length + s.wrong.length) return s;
      const left = blastRemaining(s, a.now);
      if (left <= 0) return endBlast(s, 'time', 0);
      if (a.correct) {
        const streak = s.streak + 1;
        const next: BlastState = {
          ...s,
          hit: [...s.hit, a.id],
          streak,
          bestStreak: Math.max(s.bestStreak, streak),
          score: s.mode === 'prompt' ? s.score + 1 : s.score + 10 + Math.min(streak - 1, 5) * 2,
          lastId: a.id,
          remainingMs: left,
          resumedAt: a.now,
        };
        return (next.mode === 'prompt' ? next.hit.length + next.wrong.length : next.hit.length) >= next.targets ? endBlast(next, 'cleared', left) : next;
      }
      const afterPenalty = s.mode === 'prompt' ? left : left - BLAST_MISS_PENALTY_MS;
      const next: BlastState = {
        ...s,
        wrong: [...s.wrong, a.id],
        streak: 0,
        score: Math.max(0, s.score - (s.mode === 'prompt' ? 1 : 5)),
        lastId: a.id,
        remainingMs: Math.max(0, afterPenalty),
        resumedAt: a.now,
      };
      if (next.mode !== 'prompt' && next.wrong.length >= BLAST_MAX_MISSES) return endBlast(next, 'misses', next.remainingMs);
      if (next.mode === 'prompt' && next.hit.length + next.wrong.length >= next.targets) return endBlast(next, 'cleared', next.remainingMs);
      return afterPenalty <= 0 ? endBlast(next, 'time', 0) : next;
    }
    case 'restore': {
      // Page was reloaded or the tab was frozen mid-round: never resume a live
      // clock automatically; bank the time that had actually elapsed and wait.
      if (s.status !== 'playing') return s;
      return { ...s, status: 'paused', remainingMs: blastRemaining(s, a.savedAt), resumedAt: null };
    }
    default:
      return s;
  }
}

export function blastStars(s: BlastState): number {
  if (s.status !== 'ended') return 0;
  if (s.endReason === 'cleared') return s.wrong.length === 0 ? 3 : 2;
  return s.hit.length >= Math.ceil(s.targets / 2) ? 1 : 0;
}

// ── Persisted attempts ────────────────────────────────────────────────────

export type Stored<T> = { v: 1; savedAt: number; state: T };

const SESSION_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export function parseStored<T>(raw: string | null, now: number, maxAgeMs = SESSION_MAX_AGE_MS): Stored<T> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Stored<T>;
    if (!parsed || parsed.v !== 1 || typeof parsed.savedAt !== 'number' || parsed.state === undefined) return null;
    if (now - parsed.savedAt > maxAgeMs || parsed.savedAt > now + 60_000) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ── Multiplayer helpers (pure) ────────────────────────────────────────────

export type RoomPlayer = {
  id: string;
  name: string;
  color: string;
  joinedAt: number;
  progress: number;
  finished: boolean;
  /** ms from this player's own race start to finishing (skew-free, unlike wall-clock timestamps) */
  elapsedMs: number | null;
};

/** Host = longest-present player. Deterministic on every client, so host migration needs no messages. */
export function hostOf(players: readonly RoomPlayer[]): RoomPlayer | null {
  if (players.length === 0) return null;
  return [...players].sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1))[0];
}

/** Finished players by elapsed time, then everyone else by progress. */
export function rankPlayers(players: readonly RoomPlayer[]): RoomPlayer[] {
  return [...players].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity) || a.joinedAt - b.joinedAt;
    return b.progress - a.progress || a.joinedAt - b.joinedAt;
  });
}

export function uniqueName(wanted: string, taken: readonly string[]): string {
  const base = wanted.trim().slice(0, 24) || 'Player';
  if (!taken.includes(base)) return base;
  for (let i = 2; i < 100; i++) {
    const candidate = `${base.slice(0, 21)} ${i}`;
    if (!taken.includes(candidate)) return candidate;
  }
  return `${base.slice(0, 18)} ${Math.floor(Math.random() * 900 + 100)}`;
}

export const MAX_ROOM_PLAYERS = 8;
