// What the player has studied, and what drifters may ask them about.
//
// Studying happens in the Library on Waystation Deck (or on the module pages):
// a module's book is its article, and its computer has the video and the
// flashcards. Each region of the map is bound to one book (regionBooks.ts):
// its drifters ask only about that book, and only once it's studied:
//   article read     -> that module's checkpoints and easy and medium questions
//   video watched    -> plus its hard questions (the article has to be read too)
//   flashcards done  -> its term and definition rounds
// Until a region's book is read its drifters have nothing to ask, so they wait.

import { MODULES } from '../../data/modules.ts';
import { booksForEnemy, bookTitle, regionOfEnemy, regionsForBook, REGION_NAMES } from '../data/regionBooks.ts';
import type { Difficulty } from '../types';

export type StudyStep = 'article' | 'flashcards' | 'video';
export const STUDY_STEPS: StudyStep[] = ['article', 'flashcards', 'video'];

/** module id -> which of its three study steps are done. */
export type Learned = Record<string, Partial<Record<StudyStep, boolean>>>;

/** Every book, video and flashcard deck in the Library. */
export const STUDY_TOTAL = MODULES.length * STUDY_STEPS.length;

export function studiedCount(learned: Learned): number {
  let n = 0;
  for (const mod of MODULES) for (const s of STUDY_STEPS) if (learned[mod.id]?.[s]) n++;
  return n;
}

/** A course question counts as studied once its module's article is read; hard ones also need the video. */
export function knowsQuestion(q: { topic: string; difficulty: Difficulty }, learned: Learned): boolean {
  const l = learned[q.topic];
  if (!l?.article) return false;
  return q.difficulty !== 'hard' || !!l.video;
}

/** A term/definition round counts as studied once that module's flashcards are done. */
export const knowsDefinition = (d: { topic: string }, learned: Learned): boolean => !!learned[d.topic]?.flashcards;

/** Titles of the modules whose book has been read: what a drifter can ask about. */
export const studiedModules = (learned: Learned): string[] => MODULES.filter((m) => learned[m.id]?.article).map((m) => m.title);

/** Why no drifter can fight yet (nothing studied means nothing to ask), or null. */
export function studyLock(learned: Learned): string | null {
  return studiedModules(learned).length === 0 ? 'Read a book in the Library on Waystation Deck first, so it has something to ask you about' : null;
}

/** A book counts as finished for unlocking fights only when all three steps are done: the book, its flashcards and its video. */
export const bookDone = (learned: Learned, id: string): boolean => STUDY_STEPS.every((s) => !!learned[id]?.[s]);

/** What is left on one book, in the order to do it: the book first, then its flashcards and video at the computer. */
export const bookLeft = (learned: Learned, id: string): StudyStep[] => STUDY_STEPS.filter((s) => !learned[id]?.[s]);

/** The books of this drifter's region that aren't finished yet. */
export const missingBooks = (enemyId: string, learned: Learned): string[] => booksForEnemy(enemyId).filter((id) => !bookDone(learned, id));

/** "read it, do its flashcards and watch its video", whichever of those are still to do. */
function leftToDo(left: StudyStep[]): string {
  const parts = left.map((s) => (s === 'article' ? 'read it' : s === 'flashcards' ? 'do its flashcards' : 'watch its video'));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
}

/**
 * Why a drifter's spellbook is locked, or null. Each region asks about its own book (see regionBooks.ts); the book has to be
 * finished in the Library (read, flashcards and video) before the spells open. The Sanctum wants every book finished.
 */
export function regionLock(enemyId: string, learned: Learned): string | null {
  const missing = missingBooks(enemyId, learned);
  if (missing.length === 0) return null;
  const region = REGION_NAMES[regionOfEnemy(enemyId)];
  if (booksForEnemy(enemyId).length === 1) return `Drifters in ${region} ask about ${bookTitle(missing[0])}. Finish that book in the Library first: ${leftToDo(bookLeft(learned, missing[0]))}`;
  const left = missing.length === 1 ? `the last one, ${bookTitle(missing[0])},` : `the ${missing.length} you haven’t yet`;
  return `Drifters in ${region} ask about every book. Finish ${left} in the Library first (book, flashcards and video)`;
}

/** What drifters can newly ask about after studying, for the Library's message. */
export function newlyAskable(before: Learned, after: Learned): string[] {
  const out: string[] = [];
  for (const mod of MODULES) {
    const b = before[mod.id] ?? {};
    const a = after[mod.id] ?? {};
    if (a.article && !b.article) out.push(`questions on ${mod.title}`);
    if (a.article && a.video && !(b.article && b.video)) out.push(`harder ${mod.title} questions`);
    if (a.flashcards && !b.flashcards) out.push(`${mod.title} terms`);
  }
  return out;
}

export type StudyTarget = { moduleId: string; step: StudyStep };

/** The next thing to study: the first module (in course order) with a step left, book first, then flashcards, then video. */
export function nextStudy(learned: Learned): StudyTarget | null {
  for (const mod of MODULES) {
    for (const step of STUDY_STEPS) if (!learned[mod.id]?.[step]) return { moduleId: mod.id, step };
  }
  return null;
}

/** The studied module the player answers worst on (at least 3 answers), for Pip to point at. */
export function weakestStudied(learned: Learned, stats: Partial<Record<string, { right: number; total: number }>>): string | null {
  let worst: { id: string; acc: number } | null = null;
  for (const mod of MODULES) {
    const s = stats[mod.id];
    if (!learned[mod.id]?.article || !s || s.total < 3) continue;
    const acc = s.right / s.total;
    if (acc < 0.7 && (!worst || acc < worst.acc)) worst = { id: mod.id, acc };
  }
  return worst?.id ?? null;
}

const STEP_THING: Record<StudyStep, string> = { article: 'book', flashcards: 'flashcards', video: 'video' };

/** What Pip says in the Library: what drifters can ask about now, the player's weak spot, and where to go next. */
export function pipAdvice(learned: Learned, stats: Partial<Record<string, { right: number; total: number }>>): { text: string; target: StudyTarget | null } {
  const target = nextStudy(learned);
  const title = (id: string) => MODULES.find((m) => m.id === id)?.title ?? id;
  const studied = studiedModules(learned);
  const weak = weakestStudied(learned, stats);

  if (studied.length === 0) {
    return {
      text: 'Welcome to the Library! Every region out there asks about its own book, and a drifter won’t fight you until you’ve read it. Read your first book, AI Fundamentals: the drifters on Waystation Deck ask about it.',
      target,
    };
  }
  const now = `Drifters can ask you about ${studied.length === MODULES.length ? 'every module' : studied.join(', ')}.`;
  if (weak && weak !== target?.moduleId) {
    const again = learned[weak]?.video ? 'its book' : 'its video on a computer';
    return { text: `You’ve been missing ${title(weak)} questions in fights. Go over ${again} again: drifters ask about it more until you get it right.`, target: { moduleId: weak, step: learned[weak]?.video ? 'article' : 'video' } };
  }
  if (!target) return { text: `You’ve studied every book, video and deck. ${now} Bosses will throw the hardest of it at you.`, target: null };
  const where = target.step === 'article' ? `the ${title(target.moduleId)} book on the shelf` : `the ${STEP_THING[target.step]} for ${title(target.moduleId)} on a computer`;
  const opens = target.step === 'article' ? regionsForBook(target.moduleId) : [];
  const why = target.step !== 'article' ? '' : opens.length > 0 ? ` Drifters in ${opens.join(' and ')} ask about it.` : ' The Sanctum asks about it, along with every other book.';
  return { text: `${now} Next, try ${where}.${why}`, target };
}
