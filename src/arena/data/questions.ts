// Arena questions are the course's own questions, not separate ones. Each
// battle question is a module quiz question or an in-article checkpoint
// (src/data/modules.ts), with its original explanation and source citation.
// The Jargon Jester's term/definition rounds are built from the modules'
// flashcards.
//
// Modules don't tag difficulty, so it is assigned by position: checkpoints
// are easy, and each module's quiz is split into thirds (the course orders
// its quizzes from foundational to more applied).

import { MODULES, type InlineQuestion, type QuizQuestion } from '../../data/modules';
import type { ArenaQuestion, Difficulty, TopicId } from '../types';
import { EXTRA_QUESTIONS } from './questionsExtra';

const tier = (i: number, n: number): Difficulty => (i < n / 3 ? 'easy' : i < (2 * n) / 3 ? 'medium' : 'hard');

// The modules' own quiz and checkpoint questions, plus extra questions
// written from the same articles and sources (see questionsExtra.ts).
const MODULE_QUESTIONS: ArenaQuestion[] = MODULES.flatMap((mod) => {
  const topic = mod.id as TopicId;
  const make = (q: InlineQuestion | QuizQuestion, difficulty: Difficulty): ArenaQuestion => ({
    id: `${mod.id}:${q.id}`,
    zone: 'basics',
    topic,
    difficulty,
    prompt: q.prompt,
    choices: q.choices,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    sourceId: q.sourceId,
  });
  const checkpoints = mod.steps.article.sections.flatMap((s) => (s.checkpoint ? [s.checkpoint] : []));
  const quiz = mod.steps.quiz.questions;
  return [...checkpoints.map((c) => make(c, 'easy')), ...quiz.map((q, i) => make(q, tier(i, quiz.length)))];
});

export const QUESTIONS: ArenaQuestion[] = [...MODULE_QUESTIONS, ...EXTRA_QUESTIONS];

export type Definition = { id: string; term: string; definition: string; sourceId?: string; difficulty: Difficulty; topic: TopicId };

export const DEFINITIONS: Definition[] = MODULES.flatMap((mod) =>
  mod.steps.flashcards.cards.map((c, i, all) => ({
    id: `def:${mod.id}:${i}`,
    term: c.term,
    definition: c.definition.replace(/\.$/, ''),
    sourceId: c.sourceId,
    difficulty: tier(i, all.length),
    topic: mod.id as TopicId,
  })),
);
