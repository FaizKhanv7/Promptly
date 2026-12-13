import { useCallback, useEffect, useRef, useState } from 'react';
import { useCourseGeneration } from '../context/ProgressContext';
import { COURSE_PROGRESS_KEY, isCourseSessionKey, readProgressSession } from './deviceData';
import type { Stored } from './gameLogic';

/**
 * useState that survives tab switches, remounts and refreshes for the length of
 * a browser tab (sessionStorage). Used for in-progress game attempts: the
 * question order, answers and score are saved after every change, so coming
 * back lands on the same game, same questions, same score.
 *
 * Entries expire after `maxAgeMs` and are discarded if `validate` rejects
 * them. `reset()` clears the entry and starts again from `init()`.
 */
export function usePersistentState<S>(
  key: string,
  init: () => S,
  validate: (value: unknown) => value is S,
  maxAgeMs?: number,
): readonly [S, React.Dispatch<React.SetStateAction<S>>, (next?: S) => void, number | null] {
  const courseGeneration = useCourseGeneration();
  const generation = isCourseSessionKey(key) ? courseGeneration : 0;
  const restoredAt = useRef<number | null>(null);
  const [session, setSession] = useState(() => {
    try {
      const stored = readProgressSession(window.sessionStorage.getItem(key), generation, Date.now(), maxAgeMs);
      if (stored && validate(stored.state)) {
        restoredAt.current = stored.savedAt;
        return { generation, state: stored.state, shouldSave: true };
      }
    } catch {
      // Session storage unavailable: fall through to a fresh state.
    }
    return { generation, state: init(), shouldSave: generation === 0 };
  });

  let current = session;
  if (session.generation !== generation) {
    restoredAt.current = null;
    current = { generation, state: init(), shouldSave: false };
    setSession(current);
  }

  const latest = useRef({ key, init, ...current });
  latest.current = { key, init, ...current };
  const setState: React.Dispatch<React.SetStateAction<S>> = useCallback((action) => {
    const generationAtCall = latest.current.generation;
    setSession((previous) => {
      if (previous.generation !== generationAtCall) return previous;
      const state = typeof action === 'function' ? (action as (value: S) => S)(previous.state) : action;
      return Object.is(state, previous.state) ? previous : { ...previous, state, shouldSave: true };
    });
  }, []);

  const write = useCallback(() => {
    try {
      const { key, generation, state, shouldSave } = latest.current;
      if (!shouldSave) return;
      if (isCourseSessionKey(key)) {
        const raw = window.localStorage.getItem(COURSE_PROGRESS_KEY);
        const saved = raw ? JSON.parse(raw).generation ?? 0 : 0;
        if (saved !== generation) return;
      }
      const payload: Stored<S> & { courseGeneration: number } = {
        v: 1, savedAt: Date.now(), state, courseGeneration: generation,
      };
      window.sessionStorage.setItem(key, JSON.stringify(payload));
    } catch {
      // Quota / private mode: persistence is best-effort.
    }
  }, []);

  useEffect(() => {
    write();
  }, [current, write]);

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
    setState(next ?? latest.current.init());
  }, [setState]);

  return [current.state, setState, reset, restoredAt.current] as const;
}

