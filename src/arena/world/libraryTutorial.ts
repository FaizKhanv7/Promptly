// The Library's first-visit walkthrough: take the AI Fundamentals book off the shelf, turn its pages, finish it (which unlocks questions on it
// out in the world), then use the computer for the flashcards and the video. Where the player is in it comes from what they have studied, so it
// always picks up in the right place, and it can be skipped for good.

import { MODULES } from '../../data/modules';
import { accountStorageKey } from '../../lib/accountStorage';
import type { Learned } from '../lib/knowledge';

const KEY = 'promptly-library-tutorial-v1';

export type TutorialStep = 'book' | 'computer' | 'done';

/** The module the walkthrough teaches with: the first one in the course. */
export const TUTORIAL_MODULE = MODULES[0];

/** Where the walkthrough is: book (not read yet), computer (read, but not both the flashcards and the video), or done. */
export function tutorialStep(learned: Learned): TutorialStep {
  const l = learned[TUTORIAL_MODULE.id] ?? {};
  if (!l.article) return 'book';
  if (!(l.flashcards && l.video)) return 'computer';
  return 'done';
}

export function tutorialSkipped(): boolean {
  try {
    return window.localStorage.getItem(accountStorageKey(KEY)) === 'skipped';
  } catch {
    return false;
  }
}

export function skipTutorial() {
  try {
    window.localStorage.setItem(accountStorageKey(KEY), 'skipped');
  } catch {
    // storage off: the walkthrough just shows again next visit
  }
}

/** The four steps the banner counts through. */
export const TUTORIAL_STEPS = ['Pick the book', 'Turn the pages', 'Finish it', 'Use the computer'] as const;
