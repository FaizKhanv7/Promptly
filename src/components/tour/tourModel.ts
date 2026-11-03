// The data behind the AI Tour. Tokenization is real (gpt-tokenizer, the same
// BPE family as GPT-4o); everything after that is a deliberately simplified,
// hand-built illustration of what a transformer does, small enough to compute
// instantly in the browser and honest about being a toy.

import { decode, encode } from 'gpt-tokenizer';
import { PUBLIC_DOMAIN_CORPUS, buildModel, countsAfter, toDistribution, wordsFrom, type NgramModel } from '../../lib/ngram';

// Pastel chips in Promptly's light palette: soft fill, readable ink, a
// slightly deeper border. `fg` doubles as the token's accent colour.
export const TOKEN_THEME = [
  { bg: '#DEFBE9', fg: '#1B673B', border: '#8BE3AE' },
  { bg: '#EEE9FE', fg: '#5B3FC4', border: '#C9BCF7' },
  { bg: '#FDEBD8', fg: '#9A4A12', border: '#F5C08F' },
  { bg: '#FCE7F0', fg: '#A3245E', border: '#F3B3CE' },
  { bg: '#DDF6F1', fg: '#0F6B5C', border: '#95DCCD' },
  { bg: '#FDF3D3', fg: '#8A6206', border: '#EFD27A' },
];
export const TOKEN_COLORS = TOKEN_THEME.map((t) => t.fg);
export const tokenTheme = (i: number) => TOKEN_THEME[i % TOKEN_THEME.length];

export type TourToken = {
  id: number;
  text: string;
  index: number;
  color: string;
  /** Lowercased, punctuation-free form used for the toy embedding lookup. */
  key: string;
};

export type Category =
  | 'animals'
  | 'nature'
  | 'people'
  | 'feelings'
  | 'actions'
  | 'science'
  | 'food'
  | 'grammar'
  | 'colors'
  | 'unknown';

export type MeaningPoint = {
  label: string;
  x: number;
  y: number;
  z: number;
  category: Category;
  color: string;
  tokenIndex?: number;
};

export type AttentionHead = {
  name: string;
  color: string;
  blurb: string;
  /** weights[i][j]: how much token i looks at token j (j <= i; rows sum to 1). */
  weights: number[][];
};

export type Candidate = { token: string; probability: number };

export type TourData = {
  prompt: string;
  tokens: TourToken[];
  wordCount: number;
  points: MeaningPoint[];
  heads: AttentionHead[];
  /** Raw (temperature 1) next-token distribution for the first token of the reply. */
  candidates: Candidate[];
  /** Reply streamed in the Generation chapter, split into real BPE tokens. */
  reply: string[];
  replySource: 'curated' | 'tiny-model';
};

// ── Presets ────────────────────────────────────────────────────────────────
// Probabilities for presets are illustrative: the kind of spread a real chat
// model produces, written by hand because a real model can't run here.

type Preset = { prompt: string; label: string; candidates: [string, number][]; reply: string };

export const PRESETS: Preset[] = [
  {
    label: 'Sky question',
    prompt: 'Why is the sky blue?',
    candidates: [['The', 0.34], ['Sunlight', 0.22], ['Because', 0.16], ['It', 0.11], ['Light', 0.08], ['Great', 0.05], ['Blue', 0.04]],
    reply: 'The sky looks blue because sunlight bounces off tiny air molecules, and blue light gets scattered the most.',
  },
  {
    label: 'Ocean poem',
    prompt: 'Write a short poem about the ocean',
    candidates: [['Waves', 0.29], ['The', 0.24], ['Beneath', 0.14], ['Salt', 0.1], ['Here', 0.09], ['Blue', 0.08], ['Sure', 0.06]],
    reply: 'Waves fold silver into sand, the tide keeps time with the moon’s slow hand.',
  },
  {
    label: 'Explain like I’m 10',
    prompt: 'Explain photosynthesis to a 10 year old',
    candidates: [['Plants', 0.38], ['Imagine', 0.21], ['Photosynthesis', 0.17], ['Think', 0.1], ['Sure', 0.08], ['Okay', 0.06]],
    reply: 'Plants are like tiny chefs: they mix sunlight, water and air to cook up their own sugary food.',
  },
  {
    label: 'Finish the sentence',
    prompt: 'The cat sat on the',
    candidates: [['mat', 0.41], ['couch', 0.17], ['floor', 0.13], ['roof', 0.09], ['windowsill', 0.08], ['bed', 0.07], ['keyboard', 0.05]],
    reply: ' mat and watched the rain slide down the window.',
  },
];

export const DEFAULT_PROMPT = PRESETS[0].prompt;

// ── Toy meaning space ──────────────────────────────────────────────────────

const CATEGORY_INFO: Record<Category, { center: [number, number, number]; color: string; label: string }> = {
  animals: { center: [-0.62, -0.42, 0.25], color: '#B7791F', label: 'Animals' },
  nature: { center: [0.6, -0.48, -0.15], color: '#0F766E', label: 'Nature' },
  people: { center: [-0.55, 0.42, -0.3], color: '#BE185D', label: 'People' },
  feelings: { center: [0.05, 0.7, 0.35], color: '#C2410C', label: 'Feelings' },
  actions: { center: [0.62, 0.38, 0.3], color: '#6D28D9', label: 'Actions' },
  science: { center: [0.15, -0.05, 0.7], color: '#1F8549', label: 'Science' },
  food: { center: [-0.2, -0.75, -0.45], color: '#A16207', label: 'Food' },
  grammar: { center: [-0.05, 0.12, -0.72], color: '#6B7280', label: 'Little words' },
  colors: { center: [0.78, -0.05, -0.55], color: '#7C3AED', label: 'Colors' },
  unknown: { center: [0, 0, 0], color: '#75685B', label: 'Other' },
};

export const CATEGORY_LABELS = Object.fromEntries(
  Object.entries(CATEGORY_INFO).map(([key, info]) => [key, { label: info.label, color: info.color, center: info.center }]),
) as Record<Category, { label: string; color: string; center: [number, number, number] }>;

const LEXICON: Record<Exclude<Category, 'unknown'>, string[]> = {
  animals: ['cat', 'cats', 'dog', 'dogs', 'kitten', 'puppy', 'lion', 'tiger', 'bird', 'fish', 'horse', 'rabbit', 'mouse', 'whale', 'animal', 'pet', 'shark', 'dolphin'],
  nature: ['ocean', 'sea', 'sky', 'sun', 'moon', 'wave', 'waves', 'water', 'tide', 'river', 'rain', 'cloud', 'tree', 'plant', 'plants', 'forest', 'light', 'sunlight', 'star', 'stars', 'earth', 'sand', 'air', 'mountain', 'beach', 'weather', 'snow', 'wind', 'flower'],
  people: ['king', 'queen', 'man', 'woman', 'boy', 'girl', 'teacher', 'student', 'doctor', 'child', 'kid', 'kids', 'mother', 'father', 'mom', 'dad', 'friend', 'people', 'person', 'year', 'old', 'i', 'you', 'me', 'we', 'they', 'he', 'she'],
  feelings: ['happy', 'sad', 'love', 'angry', 'fear', 'joy', 'calm', 'excited', 'scared', 'lonely', 'proud', 'hope', 'funny', 'kind'],
  actions: ['run', 'jump', 'write', 'explain', 'make', 'tell', 'sit', 'sat', 'go', 'eat', 'build', 'think', 'learn', 'read', 'play', 'sing', 'help', 'give', 'show', 'describe', 'create', 'draw', 'list', 'summarize', 'translate', 'swim'],
  science: ['photosynthesis', 'science', 'computer', 'ai', 'robot', 'code', 'data', 'energy', 'atom', 'math', 'molecule', 'molecules', 'physics', 'chemistry', 'biology', 'space', 'planet', 'gravity', 'model', 'brain', 'history', 'poem', 'story', 'essay'],
  food: ['pizza', 'apple', 'bread', 'cake', 'food', 'sugar', 'cookie', 'cheese', 'pasta', 'soup', 'fruit', 'chocolate'],
  grammar: ['why', 'what', 'how', 'who', 'when', 'where', 'is', 'are', 'was', 'the', 'a', 'an', 'of', 'to', 'on', 'in', 'and', 'or', 'but', 'about', 'for', 'with', 'it', 'this', 'that', 'can', 'do', 'does', 'short', 'very'],
  colors: ['blue', 'red', 'green', 'yellow', 'color', 'colour', 'purple', 'orange', 'pink', 'black', 'white', 'silver', 'gold'],
};

const WORD_CATEGORY = new Map<string, Category>();
Object.entries(LEXICON).forEach(([category, words]) => {
  words.forEach((word) => WORD_CATEGORY.set(word, category as Category));
});

// A few words that always float in the space so the learner's tokens have
// neighbours to land near. king/queen/man/woman form a parallelogram so the
// classic "king − man + woman ≈ queen" analogy is literally true here.
const REFERENCE_WORDS: { label: string; category: Category; offset: [number, number, number] }[] = [
  { label: 'dog', category: 'animals', offset: [0.1, 0.08, 0] },
  { label: 'kitten', category: 'animals', offset: [-0.12, -0.05, 0.06] },
  { label: 'whale', category: 'animals', offset: [0.02, -0.16, -0.1] },
  { label: 'river', category: 'nature', offset: [-0.1, 0.08, 0.05] },
  { label: 'moon', category: 'nature', offset: [0.12, 0.1, -0.05] },
  { label: 'forest', category: 'nature', offset: [0.04, -0.14, 0.08] },
  { label: 'man', category: 'people', offset: [-0.17, 0.1, 0] },
  { label: 'woman', category: 'people', offset: [0.17, 0.1, 0] },
  { label: 'king', category: 'people', offset: [-0.17, -0.2, 0] },
  { label: 'queen', category: 'people', offset: [0.17, -0.2, 0] },
  { label: 'joy', category: 'feelings', offset: [-0.1, 0.02, 0.05] },
  { label: 'calm', category: 'feelings', offset: [0.12, -0.04, -0.06] },
  { label: 'run', category: 'actions', offset: [-0.08, 0.1, 0.02] },
  { label: 'build', category: 'actions', offset: [0.1, -0.08, -0.04] },
  { label: 'atom', category: 'science', offset: [-0.1, 0.07, -0.03] },
  { label: 'robot', category: 'science', offset: [0.1, -0.07, 0.05] },
  { label: 'pizza', category: 'food', offset: [0.1, 0.06, 0.04] },
  { label: 'bread', category: 'food', offset: [-0.1, -0.04, -0.05] },
  { label: 'of', category: 'grammar', offset: [0.08, 0.06, 0.04] },
  { label: 'the', category: 'grammar', offset: [-0.08, -0.05, 0] },
  { label: 'red', category: 'colors', offset: [-0.06, 0.09, 0.05] },
  { label: 'gold', category: 'colors', offset: [0.07, -0.08, -0.04] },
];

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic value in [-1, 1] for a string + salt. */
function jitter(value: string, salt: number): number {
  return ((hash(`${salt}:${value}`) % 10000) / 10000) * 2 - 1;
}

export function categoryOf(key: string): Category {
  if (!key) return 'grammar';
  const direct = WORD_CATEGORY.get(key);
  if (direct) return direct;
  if (key.endsWith('s') && WORD_CATEGORY.has(key.slice(0, -1))) return WORD_CATEGORY.get(key.slice(0, -1))!;
  if (/^\d+$/.test(key)) return 'science';
  // Word fragments (" photos" + "ynthesis") are matched by prefix so subword
  // pieces of a known word still land in its neighbourhood.
  for (const [word, category] of WORD_CATEGORY) {
    if (key.length >= 3 && word.length > key.length && word.startsWith(key)) return category;
    if (key.length >= 4 && word.length > key.length && word.endsWith(key)) return category;
  }
  return 'unknown';
}

function pointFor(label: string, key: string, tokenIndex?: number): MeaningPoint {
  const category = categoryOf(key);
  const info = CATEGORY_INFO[category];
  const spread = category === 'unknown' ? 0.55 : 0.14;
  return {
    label,
    category,
    color: info.color,
    tokenIndex,
    x: info.center[0] + jitter(key || label, 1) * spread,
    y: info.center[1] + jitter(key || label, 2) * spread,
    z: info.center[2] + jitter(key || label, 3) * spread,
  };
}

// ── Attention ──────────────────────────────────────────────────────────────

function softmaxRow(scores: number[]): number[] {
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - max));
  const total = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / total);
}

function buildHeads(tokens: TourToken[], points: MeaningPoint[]): AttentionHead[] {
  const n = tokens.length;
  const isContent = tokens.map((t) => {
    const c = points[t.index]?.category;
    return c !== 'grammar' && c !== 'unknown' && t.key.length > 0;
  });

  const build = (score: (i: number, j: number) => number) =>
    Array.from({ length: n }, (_, i) => {
      const row = Array.from({ length: i + 1 }, (_, j) => score(i, j));
      const probs = softmaxRow(row);
      return Array.from({ length: n }, (_, j) => (j <= i ? probs[j] : 0));
    });

  const dist = (a: MeaningPoint, b: MeaningPoint) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

  return [
    {
      name: 'Neighbour head',
      color: '#26A75C',
      blurb: 'Looks at the words right before it, which helps with grammar.',
      weights: build((i, j) => (j === i - 1 ? 3 : j === i - 2 ? 1.6 : j === i ? 0.6 : -0.6 * (i - j))),
    },
    {
      name: 'Meaning head',
      color: '#7C5CE0',
      blurb: 'Looks for words with related meanings, wherever they are.',
      weights: build((i, j) => (j === i ? 0 : 2.6 - 3 * dist(points[i], points[j]))),
    },
    {
      name: 'Big-picture head',
      color: '#D29922',
      blurb: 'Keeps the key ideas of the whole prompt in view.',
      weights: build((i, j) => (j === i ? -0.5 : (isContent[j] ? 2.2 : 0) + (j === 0 ? 0.8 : 0))),
    },
  ];
}

// ── Next-token prediction ──────────────────────────────────────────────────

let cachedNgram: NgramModel | null = null;
function ngram(): NgramModel {
  cachedNgram ??= buildModel(PUBLIC_DOMAIN_CORPUS);
  return cachedNgram;
}

function bpe(text: string): string[] {
  try {
    return encode(text).map((id) => decode([id]));
  } catch {
    return text.split(/(?=\s)/);
  }
}

function tinyModelContinuation(prompt: string): { candidates: Candidate[]; reply: string[] } {
  const model = ngram();
  const first = toDistribution(countsAfter(model, prompt), 1, 7);
  const candidates = first.map((item) => ({ token: item.word, probability: item.probability }));
  // Greedy-ish continuation with a little randomness, seeded by the prompt so
  // revisiting a chapter replays the same text.
  const words = wordsFrom(prompt);
  const out: string[] = [];
  let seed = hash(prompt);
  for (let step = 0; step < 16; step += 1) {
    const dist = toDistribution(countsAfter(model, [...words, ...out].join(' ')), 0.8, 5);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    let marker = (seed % 10000) / 10000;
    let pick = dist[dist.length - 1]?.word ?? 'the';
    for (const item of dist) {
      marker -= item.probability;
      if (marker <= 0) {
        pick = item.word;
        break;
      }
    }
    out.push(pick);
  }
  return { candidates, reply: out.map((w) => ` ${w}`) };
}

export function applyTemperature(candidates: Candidate[], temperature: number): Candidate[] {
  const t = Math.max(temperature, 0.05);
  const weighted = candidates.map((c) => Math.pow(c.probability, 1 / t));
  const total = weighted.reduce((a, b) => a + b, 0) || 1;
  return candidates.map((c, i) => ({ token: c.token, probability: weighted[i] / total }));
}

export function sampleIndex(candidates: Candidate[], random = Math.random()): number {
  let marker = random;
  for (let i = 0; i < candidates.length; i += 1) {
    marker -= candidates[i].probability;
    if (marker <= 0) return i;
  }
  return candidates.length - 1;
}

// ── Entry point ────────────────────────────────────────────────────────────

export const MAX_TOUR_TOKENS = 14;

export function buildTourData(rawPrompt: string): TourData {
  const prompt = rawPrompt.trim().slice(0, 140) || DEFAULT_PROMPT;
  let ids: number[] = [];
  try {
    ids = encode(prompt);
  } catch {
    ids = [];
  }
  const allTokens: TourToken[] = ids.map((id, index) => {
    const text = decode([id]);
    return {
      id,
      text,
      index,
      color: TOKEN_COLORS[index % TOKEN_COLORS.length],
      key: text.toLowerCase().replace(/[^a-z0-9]/g, ''),
    };
  });
  // Later chapters show at most MAX_TOUR_TOKENS so the diagrams stay legible.
  const tokens = allTokens.slice(0, MAX_TOUR_TOKENS);
  const points = tokens.map((t) => pointFor(t.text.trim() || '␣', t.key, t.index));

  const preset = PRESETS.find((p) => p.prompt.toLowerCase() === prompt.toLowerCase());
  let candidates: Candidate[];
  let reply: string[];
  let replySource: TourData['replySource'];
  if (preset) {
    const total = preset.candidates.reduce((a, [, p]) => a + p, 0);
    candidates = preset.candidates.map(([token, p]) => ({ token, probability: p / total }));
    reply = bpe(preset.reply);
    replySource = 'curated';
  } else {
    ({ candidates, reply } = tinyModelContinuation(prompt));
    replySource = 'tiny-model';
  }

  return {
    prompt,
    tokens: allTokens,
    wordCount: prompt.split(/\s+/).filter(Boolean).length,
    points,
    heads: buildHeads(tokens, points),
    candidates,
    reply,
    replySource,
  };
}

export function referencePoints(): MeaningPoint[] {
  return REFERENCE_WORDS.map(({ label, category, offset }) => {
    const info = CATEGORY_INFO[category];
    return {
      label,
      category,
      color: info.color,
      x: info.center[0] + offset[0],
      y: info.center[1] + offset[1],
      z: info.center[2] + offset[2],
    };
  });
}
