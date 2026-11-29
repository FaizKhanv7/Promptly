import { useSyncExternalStore } from 'react';
import { accountStorageKey } from './accountStorage';
import { cleanLearner, type Learner } from './learner';

const KEY = accountStorageKey('promptly-learner-v1');
const EVENT = 'promptly:learner-updated';

let cachedRaw: string | null | undefined;
let cached: Learner | null = null;

function read(): Learner | null {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try { cached = raw ? cleanLearner(JSON.parse(raw)) : null; } catch { cached = null; }
  }
  return cached;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function saveLearner(learner: Learner | null) {
  try {
    if (learner) window.localStorage.setItem(KEY, JSON.stringify(learner));
    else window.localStorage.removeItem(KEY);
  } catch { /* storage blocked: the profile just won't persist */ }
  window.dispatchEvent(new Event(EVENT));
}

export const loadLearner = read;

export function useLearner() {
  return useSyncExternalStore(subscribe, read, () => null);
}
