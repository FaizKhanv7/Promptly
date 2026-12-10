import type { ArenaSave } from '../types';
import { PUZZLE_IDS } from '../lib/puzzles';
import { GLITCHES_FOR_DEN, regularsCleared } from '../lib/unlock';
import { ELITE } from './enemies';

export type Quest = {
  id: string;
  title: string;
  blurb: string;
  progress: (save: ArenaSave) => { done: boolean; label: string };
  reward: { credits: number; xp: number };
};


export const QUESTS: Quest[] = [
  {
    id: 'q-first',
    title: 'First Steps',
    blurb: 'Defeat any drifter in the Reach.',
    progress: (s) => ({ done: s.cleared.length >= 1, label: `${Math.min(s.cleared.length, 1)} / 1` }),
    reward: { credits: 30, xp: 10 },
  },
  {
    id: 'q-pals',
    title: 'Pet Pals',
    blurb: 'Rescue a second pet by beating a drifter that guards one.',
    progress: (s) => ({ done: s.pets.length >= 2, label: `${Math.min(s.pets.length, 2)} / 2 pets` }),
    reward: { credits: 40, xp: 15 },
  },
  {
    id: 'q-meadow',
    title: 'Clear the Field',
    blurb: 'Defeat any 5 drifters to open the north barrier.',
    progress: (s) => {
      const n = Math.min(regularsCleared('basics', s.cleared), GLITCHES_FOR_DEN);
      return { done: n >= GLITCHES_FOR_DEN, label: `${n} / ${GLITCHES_FOR_DEN}` };
    },
    reward: { credits: 60, xp: 30 },
  },
  {
    id: 'q-thief',
    title: 'Thief in the Dark',
    blurb: 'Open the north gate and defeat the Charge Thief.',
    progress: (s) => ({ done: s.cleared.includes('token-thief'), label: s.cleared.includes('token-thief') ? '1 / 1' : '0 / 1' }),
    reward: { credits: 80, xp: 35 },
  },
  {
    id: 'q-jester',
    title: 'Into the Breach',
    blurb: 'Open the east gate and defeat the Breach Warden.',
    progress: (s) => ({ done: s.cleared.includes('jargon-jester'), label: s.cleared.includes('jargon-jester') ? '1 / 1' : '0 / 1' }),
    reward: { credits: 150, xp: 60 },
  },
  {
    id: 'q-repower',
    title: 'Repower the Deck',
    blurb: 'Solve the Power Grid, Security Door and Blackout Corridor around Waystation Deck.',
    progress: (s) => {
      const n = Math.min(s.puzzlesDone.length, PUZZLE_IDS.length);
      return { done: n >= PUZZLE_IDS.length, label: `${n} / ${PUZZLE_IDS.length}` };
    },
    reward: { credits: 100, xp: 40 },
  },
  {
    id: 'q-elite',
    title: 'Elite Hunter',
    blurb: 'After the Warden falls, beat any drifter again as an Elite.',
    progress: (s) => ({ done: s.elitesCleared.length >= 1, label: `${Math.min(s.elitesCleared.length, 1)} / 1` }),
    reward: { credits: 120, xp: 50 },
  },
  {
    id: 'q-crown',
    title: 'Rift Crown',
    blurb: `Beat ${ELITE.crownAt} different Elites to claim the Rift Crown.`,
    progress: (s) => {
      const n = Math.min(s.elitesCleared.length, ELITE.crownAt);
      return { done: n >= ELITE.crownAt, label: `${n} / ${ELITE.crownAt}` };
    },
    reward: { credits: 250, xp: 100 },
  },
];
