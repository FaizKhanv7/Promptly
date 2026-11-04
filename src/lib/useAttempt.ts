import { useEffect } from 'react';
import { accountStorageKey } from './accountStorage';
import { commitRotation, pickBankForNewAttempt, type Family } from './gameBanks';
import { usePersistentState } from './usePersistentState';
import type { BankId, BankRotation } from './gameLogic';

export type Attempt<P> = { bank: BankId; seed: number; rotation: BankRotation; n: number; progress: P };

const isAttempt = <P,>(v: unknown): v is Attempt<P> => {
  const a = v as Attempt<P>;
  return !!a && ['A', 'B', 'C'].includes(a.bank) && typeof a.seed === 'number' && typeof a.n === 'number' && Array.isArray(a.rotation?.cycle) && a.progress !== undefined;
};

/**
 * One in-progress attempt of a mini-game: which question bank, which shuffle
 * seed, and the player's progress through it. Everything survives tab switches,
 * remounts and refreshes (sessionStorage, per account), and only changes when
 * `newAttempt()` is called. So questions never reshuffle under a player
 * mid-game, yet every genuinely new attempt gets the next bank and a new shuffle.
 */
export function useAttempt<P>(moduleId: string, family: Family, slot: string, initProgress: () => P) {
  const key = accountStorageKey(`promptly-attempt-v1:${moduleId}:${slot}`);
  const [state, setState, reset, restoredAt] = usePersistentState<Attempt<P>>(
    key,
    () => ({ ...pickBankForNewAttempt(moduleId, family), n: 0, progress: initProgress() }),
    isAttempt<P>,
  );

  // Record the rotation once the attempt is real (never during render).
  useEffect(() => {
    commitRotation(moduleId, family, state.rotation);
  }, [moduleId, family, state.n, state.seed, state.rotation]);

  const setProgress = (update: P | ((p: P) => P)) =>
    setState((s) => ({ ...s, progress: typeof update === 'function' ? (update as (p: P) => P)(s.progress) : update }));
  const newAttempt = () => reset({ ...pickBankForNewAttempt(moduleId, family), n: state.n + 1, progress: initProgress() });

  return { attempt: state, progress: state.progress, setProgress, newAttempt, restoredAt };
}
