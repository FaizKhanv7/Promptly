import { useCallback, useEffect, useRef, useState } from 'react';
import { parseStored, type Stored } from './gameLogic';

/**
 * useState that survives tab switches, remounts and refreshes for the length of
 * a browser tab (sessionStorage). Used for in-progress game attempts: the
 * question order, answers and score are saved after every change, so coming
 * back lands on the same game, same questions, same score.
 *
 * `key` should already include the account (accountStorageKey). Entries expire
 * after `maxAgeMs`, are discarded if `validate` rejects them, and `reset()`
 * clears the entry and starts from `init()` (used for a genuinely new attempt).
 */
export function usePersistentState<S>(
  key: string,
  init: () => S,
  validate: (value: unknown) => value is S,
  maxAgeMs?: number,
): readonly [S, React.Dispatch<React.SetStateAction<S>>, (next?: S) => void, number | null] {
  // savedAt of the entry restored at mount (null when we started fresh)
  const restoredAt = useRef<number | null>(null);
  const [state, setState] = useState<S>(() => {
    try {
      const stored = parseStored<unknown>(window.sessionStorage.getItem(key), Date.now(), maxAgeMs);
      if (stored && validate(stored.state)) {
        restoredAt.current = stored.savedAt;
        return stored.state;
      }
    } catch {
      // sessionStorage unavailable: fall through to a fresh state
    }
    return init();
  });

  const keyRef = useRef(key);
  keyRef.current = key;
  const stateRef = useRef(state);
  stateRef.current = state;

  const write = useCallback(() => {
    try {
      const payload: Stored<S> = { v: 1, savedAt: Date.now(), state: stateRef.current };
      window.sessionStorage.setItem(keyRef.current, JSON.stringify(payload));
    } catch {
      // Quota / private mode: persistence is best-effort.
    }
  }, []);

  useEffect(() => {
    write();
  }, [state, write]);

  // Flush on the way out too (tab hidden, bfcache, refresh) in case a change is still queued.
  useEffect(() => {
    const flush = () => write();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  }, [write]);

  const reset = useCallback((next?: S) => {
    restoredAt.current = null;
    setState(next ?? init());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [state, setState, reset, restoredAt.current] as const;
}

export function clearSession(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}
