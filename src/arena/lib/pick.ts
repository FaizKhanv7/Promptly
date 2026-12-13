import { loadLearningEvents } from '../../lib/learningEvents.ts';
// Adaptive question selection. The more a player misses a topic, the more
// often it comes up, which is the learning half of the game. Per-topic
// accuracy comes from the saved stats (see ArenaContext).

import { DEFINITIONS, QUESTIONS, type Definition } from '../data/questions';
import type { ArenaQuestion, Difficulty, Enemy, TopicId, TopicStat } from '../types';
import type { Served } from './battle';
import { knowsDefinition, knowsQuestion, type Learned } from './knowledge';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Nearest difficulties first: the wanted tier, then neighbors. */
function tierOrder(wanted: Difficulty): Difficulty[] {
  const i = DIFFICULTIES.indexOf(wanted);
  return [...DIFFICULTIES].sort((a, b) => Math.abs(DIFFICULTIES.indexOf(a) - i) - Math.abs(DIFFICULTIES.indexOf(b) - i));
}

/** Higher weight for topics the player gets wrong more often (Laplace-smoothed). */
function topicWeight(topic: TopicId, stats: Partial<Record<TopicId, TopicStat>>, weakness: TopicId): number {
  const s = stats[topic];
  const shared = typeof window === 'undefined' ? [] : loadLearningEvents().filter(e => e.source !== 'arena' && e.concept === topic && e.correct !== null).slice(-6);
  const sharedRight = shared.filter(e => e.correct).length;
  const accuracy = ((s?.right ?? 0) + sharedRight + 1) / ((s?.total ?? 0) + shared.length + 2);
  return (0.6 + 2 * (1 - accuracy)) * (topic === weakness ? 1.3 : 1);
}

function weightedPick<T>(items: T[], weight: (item: T) => number): T {
  const weights = items.map(weight);
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

function serve(q: ArenaQuestion): Served {
  const order = shuffle(q.choices.map((_, i) => i));
  return { q, order, correctDisplay: order.indexOf(q.correctIndex) };
}

function definitionQuestion(term: Definition): ArenaQuestion {
  // Wrong choices come from the same module first, so they're plausible neighbors rather than random terms.
  const sameModule = shuffle(DEFINITIONS.filter((d) => d.id !== term.id && d.topic === term.topic));
  const elsewhere = shuffle(DEFINITIONS.filter((d) => d.id !== term.id && d.topic !== term.topic));
  const others = [...sameModule, ...elsewhere].slice(0, 3);
  return {
    id: term.id,
    zone: 'basics',
    topic: term.topic,
    difficulty: term.difficulty,
    prompt: `Which definition matches "${term.term}"?`,
    choices: [term.definition, ...others.map((d) => d.definition)],
    correctIndex: 0,
    explanation: `${term.term}: ${term.definition}.`,
    sourceId: term.sourceId,
  };
}

export function pickQuestion(args: {
  enemy: Enemy;
  difficulty: Difficulty;
  stats: Partial<Record<TopicId, TopicStat>>;
  /** Ids to skip: this battle's questions plus recently seen ones. */
  avoid: Set<string>;
  /**
   * What the player has studied. When given, questions come only from that
   * material (see knowledge.ts), from any module, with the drifter's own
   * topics and the player's weak spots coming up more often.
   */
  learned?: Learned;
  /**
   * The books (module ids) of the region the question comes from (see regionBooks.ts). With some of
   * them studied, questions come only from those books, and term rounds only from their decks; with none studied, from any
   * studied book (fights don't start then, but missions and puzzles still do).
   */
  books?: string[];
}): Served {
  const { enemy, difficulty, stats, avoid, learned, books } = args;
  const inBooks = <T extends { topic: string }>(items: T[]): T[] => {
    if (!books) return items;
    const bound = items.filter((i) => books.includes(i.topic));
    return bound.length > 0 ? bound : items;
  };
  // Term rounds stay strictly in the region's decks: with none of them done, the Warden falls back to questions.
  const knownDefs = (learned ? DEFINITIONS.filter((d) => knowsDefinition(d, learned)) : DEFINITIONS).filter((d) => !books || books.includes(d.topic));

  // The Breach Warden asks term/definition rounds: from studied decks, or (with no deck done yet) it falls through to studied questions.
  if (enemy.id === 'jargon-jester' && (!learned || knownDefs.length > 0)) {
    const defs = knownDefs;
    for (const tier of tierOrder(difficulty)) {
      const pool = defs.filter((d) => d.difficulty === tier && !avoid.has(d.id));
      if (pool.length > 0) return serve(definitionQuestion(pool[Math.floor(Math.random() * pool.length)]));
    }
    return serve(definitionQuestion(defs[Math.floor(Math.random() * defs.length)]));
  }

  const studied = inBooks(learned ? QUESTIONS.filter((q) => q.zone === enemy.zone && knowsQuestion(q, learned)) : []);
  const smart = studied.length > 0;
  const inPool = smart ? studied : QUESTIONS.filter((q) => q.zone === enemy.zone && enemy.topics.includes(q.topic));
  const weight = (q: ArenaQuestion) => topicWeight(q.topic, stats, enemy.weakness) * (smart && enemy.topics.includes(q.topic) ? 1.5 : 1);

  // Once some flashcards are done, about one question in five is a term round from those decks.
  if (smart && knownDefs.length > 0 && Math.random() < 0.2) {
    const pool = knownDefs.filter((d) => d.difficulty === difficulty && !avoid.has(d.id));
    if (pool.length > 0) return serve(definitionQuestion(weightedPick(pool, (d) => topicWeight(d.topic, stats, enemy.weakness))));
  }

  for (const strict of [true, false]) {
    for (const tier of tierOrder(difficulty)) {
      const candidates = inPool.filter((q) => q.difficulty === tier && (!strict || !avoid.has(q.id)));
      if (candidates.length > 0) return serve(weightedPick(candidates, weight));
    }
  }
  // Unreachable while the pool is non-empty; fall back to any question.
  return serve(QUESTIONS[0]);
}
