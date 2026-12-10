import { useMemo } from 'react';
import { useProgress } from '../context/ProgressContext';
import { MODULES } from '../data/modules';
import { STUDY_STEPS, type Learned } from './lib/knowledge';

/** What the player has studied, read from their real course progress (the same steps the module pages complete). */
export function useLearned(): Learned {
  const { isStepComplete } = useProgress();
  // A plain string key, so the object only changes when progress does.
  const key = MODULES.map((m) => STUDY_STEPS.map((s) => (isStepComplete(m.id, s) ? '1' : '0')).join('')).join('|');
  return useMemo(() => {
    const parts = key.split('|');
    return Object.fromEntries(
      MODULES.map((m, i) => [m.id, Object.fromEntries(STUDY_STEPS.map((s, j) => [s, parts[i][j] === '1']))]),
    ) as Learned;
  }, [key]);
}
