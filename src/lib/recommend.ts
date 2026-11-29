// "Picked for you": which challenge or Blast to suggest, from the learner's
// weak spots (recent misses), goal and interests. Pure, so it can be tested.

import type { Learner } from './learner.ts';
import type { LearningEvent } from './learningEvents.ts';

export type Pick = { to: string; reason: string };

// The concept each challenge practices most.
const CHALLENGE_CONCEPT: Record<string, string> = {
  '/challenges/hallucination-hunt': 'tools',
  '/challenges/ethics-courtroom': 'ethics',
  '/challenges/bias-detective': 'ethics',
  '/challenges/debug-the-ai': 'fundamentals',
  '/challenges/concept-map': 'fundamentals',
  '/challenges/ethics-story': 'ethics',
};

const FOR_GOAL: Record<NonNullable<Learner['goal']>, Pick> = {
  school: { to: '/challenges/hallucination-hunt', reason: 'Checking AI answers is the habit that matters most for schoolwork.' },
  career: { to: '/challenges/debug-the-ai', reason: 'Finding where an AI system broke is a real job skill.' },
  create: { to: '/challenges/ethics-story', reason: 'Making things with AI comes with choices; see where yours lead.' },
  curious: { to: '/challenges/concept-map', reason: 'Connecting the big ideas shows how AI fits together.' },
};

const FOR_INTEREST: Partial<Record<Learner['interests'][number], Pick>> = {
  coding: { to: '/challenges/debug-the-ai', reason: 'You like coding: trace the bug through an AI pipeline.' },
  writing: { to: '/challenges/hallucination-hunt', reason: 'You like writing: catch the made-up claims in an AI answer.' },
  gaming: { to: '/challenges/duel', reason: 'You like gaming: race a classmate live.' },
  business: { to: '/challenges/bias-detective', reason: 'You like business: trace a biased decision to its cause.' },
};

const MODULE_NAME: Record<string, string> = {
  fundamentals: 'AI fundamentals',
  tools: 'AI tools',
  ethics: 'AI ethics',
};

/** The concept the learner has missed most lately (at least 2 of their last 6 checks). */
export function weakSpot(events: LearningEvent[]): string | null {
  let worst: { concept: string; rate: number } | null = null;
  const concepts = new Set(events.map((e) => e.concept));
  for (const concept of concepts) {
    const recent = events.filter((e) => e.concept === concept && e.correct !== null).slice(-6);
    const misses = recent.filter((e) => e.correct === false).length;
    if (misses < 2) continue;
    const rate = misses / recent.length;
    if (!worst || rate > worst.rate) worst = { concept, rate };
  }
  return worst?.concept ?? null;
}

/** Up to two challenges, most useful first, never the same one twice. */
export function pickChallenges(learner: Learner | null, events: LearningEvent[]): Pick[] {
  const picks: Pick[] = [];
  const weak = weakSpot(events);
  const forWeak = weak && Object.entries(CHALLENGE_CONCEPT).find(([, concept]) => concept === weak);
  if (forWeak) picks.push({ to: forWeak[0], reason: `You’ve missed a few ${MODULE_NAME[weak!] ?? 'recent'} checks; this one practices exactly that.` });
  if (learner?.goal) picks.push(FOR_GOAL[learner.goal]);
  for (const interest of learner?.interests ?? []) {
    const pick = FOR_INTEREST[interest];
    if (pick) picks.push(pick);
  }
  const seen = new Set<string>();
  return picks.filter((p) => !seen.has(p.to) && seen.add(p.to)).slice(0, 2);
}

// Blasts, by id, and the concept each one teaches.
const BLAST_CONCEPT: Record<number, string> = { 1: 'fundamentals', 2: 'fundamentals', 3: 'ethics', 4: 'tools', 5: 'fundamentals' };

/** The Blast to open first: one on the learner's weak spot, or on their path's next idea. */
export function pickBlast(learner: Learner | null, events: LearningEvent[]): { id: number; reason: string } | null {
  const weak = weakSpot(events);
  const forWeak = weak && Object.entries(BLAST_CONCEPT).find(([, concept]) => concept === weak);
  if (forWeak) return { id: Number(forWeak[0]), reason: 'On a topic you’ve been missing lately' };
  if (learner?.goal === 'school' || learner?.goal === 'create') return { id: 4, reason: 'Prompting is the fastest win for your goal' };
  if (learner?.goal === 'career') return { id: 2, reason: 'How AI learns from data, for your goal' };
  if (learner) return { id: 1, reason: 'A quick start on how AI works' };
  return null;
}
