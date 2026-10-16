import type { ArenaSave } from '../types';
import { GLITCHES_FOR_DEN, regularsCleared } from '../lib/unlock';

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
    blurb: 'Defeat any glitch in the data field.',
    progress: (s) => ({ done: s.cleared.length >= 1, label: `${Math.min(s.cleared.length, 1)} / 1` }),
    reward: { credits: 30, xp: 10 },
  },
  {
    id: 'q-pals',
    title: 'Pet Pals',
    blurb: 'Rescue a second pet by aligning a weakened glitch.',
    progress: (s) => ({ done: s.pets.length >= 2, label: `${Math.min(s.pets.length, 2)} / 2 pets` }),
    reward: { credits: 40, xp: 15 },
  },
  {
    id: 'q-meadow',
    title: 'Clear the Field',
    blurb: 'Debug any 5 glitches to open the north firewall.',
    progress: (s) => {
      const n = Math.min(regularsCleared('basics', s.cleared), GLITCHES_FOR_DEN);
      return { done: n >= GLITCHES_FOR_DEN, label: `${n} / ${GLITCHES_FOR_DEN}` };
    },
    reward: { credits: 60, xp: 30 },
  },
  {
    id: 'q-thief',
    title: 'Thief in the Wires',
    blurb: 'Open the north gate and defeat the Token Thief.',
    progress: (s) => ({ done: s.cleared.includes('token-thief'), label: s.cleared.includes('token-thief') ? '1 / 1' : '0 / 1' }),
    reward: { credits: 80, xp: 35 },
  },
  {
    id: 'q-jester',
    title: 'The Jester’s Riddle',
    blurb: 'Open the east gate and defeat the Jargon Jester.',
    progress: (s) => ({ done: s.cleared.includes('jargon-jester'), label: s.cleared.includes('jargon-jester') ? '1 / 1' : '0 / 1' }),
    reward: { credits: 150, xp: 60 },
  },
];
