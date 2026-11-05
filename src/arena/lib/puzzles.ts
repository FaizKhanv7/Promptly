// Puzzle rooms: small machines the player repairs with what they've learned.
// Answers change the machine directly instead of dealing damage. Pure rules
// only, so they're easy to test; questions arrive from pick.ts and the screen
// lives in ../world/PuzzleRoom.tsx.
//
//   power-grid     Each right answer powers the next node; a wrong one surges
//                  and knocks one node back out.
//   security-door  Judge claims true or false. A wrong call resets the lock.
//   blackout       The lamp shows only two of four answers. Pick one of them,
//                  or decide the right answer must be in the dark.

export type PuzzleId = 'power-grid' | 'security-door' | 'blackout';
export const PUZZLE_IDS: PuzzleId[] = ['power-grid', 'security-door', 'blackout'];

export type PuzzleDef = { name: string; blurb: string; solved: string; rule: string; steps: number; credits: number; xp: number };

export const PUZZLES: Record<PuzzleId, PuzzleDef> = {
  'power-grid': {
    name: 'Power Grid',
    blurb: 'The deck’s power line is dead. Five relays need waking up, one right answer at a time.',
    solved: 'The relays hum along the whole line.',
    rule: 'Each right answer powers the next relay. A wrong answer surges and knocks one back out.',
    steps: 5,
    credits: 40,
    xp: 15,
  },
  'security-door': {
    name: 'Security Door',
    blurb: 'A sealed door with a four-pin lock. It only opens for someone who can tell true from false.',
    solved: 'The door stands open, its lock glowing green.',
    rule: 'Decide whether each claim is true. Four in a row opens the lock; one mistake resets every pin.',
    steps: 4,
    credits: 45,
    xp: 15,
  },
  blackout: {
    name: 'Blackout Corridor',
    blurb: 'The corridor is pitch dark, and your partner’s glow only reaches so far.',
    solved: 'Warm light runs the length of the corridor now.',
    rule: 'Your light reveals two answers. Pick one, or say the right answer is still in the dark.',
    steps: 3,
    credits: 50,
    xp: 20,
  },
};

/** Applies one right or wrong answer and returns the new progress. */
export function advance(id: PuzzleId, progress: number, correct: boolean): number {
  if (correct) return Math.min(PUZZLES[id].steps, progress + 1);
  if (id === 'power-grid') return Math.max(0, progress - 1);
  if (id === 'security-door') return 0;
  return progress;
}

export const isSolved = (id: PuzzleId, progress: number) => progress >= PUZZLES[id].steps;

/** A true/false claim built from a question: shows the right answer or a wrong one. */
export function buildClaim(order: number[], correctDisplay: number, showTrue: boolean, roll: number): { display: number; isTrue: boolean } {
  if (showTrue) return { display: correctDisplay, isTrue: true };
  const wrong = order.map((_, i) => i).filter((i) => i !== correctDisplay);
  return { display: wrong[Math.floor(roll * wrong.length) % wrong.length], isTrue: false };
}

/** The two answers the lamp lights. About half the time the right one stays dark. */
export function litAnswers(count: number, correctDisplay: number, lightCorrect: boolean, roll: number): number[] {
  const wrong = Array.from({ length: count }, (_, i) => i).filter((i) => i !== correctDisplay);
  const first = wrong[Math.floor(roll * wrong.length) % wrong.length];
  if (lightCorrect) return [first, correctDisplay].sort((a, b) => a - b);
  const second = wrong[(wrong.indexOf(first) + 1) % wrong.length];
  return [first, second].sort((a, b) => a - b);
}

/** Whether a blackout pick is right. `pick` is an answer index, or 'dark'. */
export function blackoutCorrect(correctDisplay: number, lit: number[], pick: number | 'dark'): boolean {
  return pick === 'dark' ? !lit.includes(correctDisplay) : pick === correctDisplay;
}
