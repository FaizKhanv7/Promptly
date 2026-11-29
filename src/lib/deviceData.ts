// Everything Promptly saves lives in this browser's localStorage, under keys
// that start with "promptly-" or "neuron-". With no accounts, a backup file is
// how a learner moves their progress to another device.

import { STEP_ORDER, stepId } from '../data/modules';
import { accountStorageKey } from './accountStorage';
import type { LearningEvent } from './learningEvents';

const JUDGE_BACKUP = 'promptly-judge-backup';
const SKIP = ['promptly-judge-', 'neuron-news-cache'];

const isAppKey = (key: string) => /^(promptly|neuron)-/.test(key) && !SKIP.some((prefix) => key.startsWith(prefix));

function appEntries(): Record<string, string> {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && isAppKey(key)) data[key] = localStorage.getItem(key) ?? '';
  }
  return data;
}

function replaceAppEntries(data: Record<string, string>) {
  Object.keys(appEntries()).forEach((key) => localStorage.removeItem(key));
  for (const [key, value] of Object.entries(data)) if (isAppKey(key)) localStorage.setItem(key, value);
}

export function downloadBackup() {
  const file = JSON.stringify({ app: 'promptly', version: 1, savedAt: new Date().toISOString(), data: appEntries() }, null, 2);
  const url = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `promptly-progress-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Replaces this device's progress with a backup file. Returns an error message, or null. */
export async function restoreBackup(file: File): Promise<string | null> {
  if (file.size > 2_000_000) return 'That file is too large to be a Promptly backup.';
  let parsed: unknown;
  try { parsed = JSON.parse(await file.text()); } catch { return 'That file isn’t a Promptly backup.'; }
  const backup = parsed as { app?: unknown; data?: unknown };
  if (backup?.app !== 'promptly' || !backup.data || typeof backup.data !== 'object') return 'That file isn’t a Promptly backup.';
  const data = Object.fromEntries(Object.entries(backup.data as Record<string, unknown>).filter(([key, value]) => isAppKey(key) && typeof value === 'string')) as Record<string, string>;
  try { replaceAppEntries(data); } catch { return 'This browser blocked saving. Check that site storage is allowed.'; }
  return null;
}

export function eraseDeviceData() {
  try { replaceAppEntries({}); } catch { /* nothing saved, nothing to erase */ }
}

// ── Sample progress for the TSA judge guide ────────────────────────────────

export const hasSampleProgress = () => {
  try { return localStorage.getItem(JUDGE_BACKUP) !== null; } catch { return false; }
};

/**
 * Sets the learner's own progress aside and fills the site with a realistic
 * sample: three modules mastered, a fourth started, two weeks of activity.
 * restoreOwnProgress() puts everything back exactly as it was.
 */
export function loadSampleProgress() {
  if (!hasSampleProgress()) localStorage.setItem(JUDGE_BACKUP, JSON.stringify(appEntries()));
  const mastered = ['fundamentals', 'tools', 'ethics'];
  const steps = [
    ...mastered.flatMap((id) => STEP_ORDER.map((step) => stepId(id, step))),
    stepId('real-world', 'article'),
    stepId('real-world', 'flashcards'),
  ];
  const now = Date.now();
  const day = 86_400_000;
  const quizzes = Object.fromEntries(mastered.map((id, i) => [id, { score: 9 - i, total: 10, passed: true, attemptedAt: new Date(now - (10 - i * 4) * day).toISOString() }]));

  // Two weeks of practice, with a few misses so the analytics have something to say.
  const events: LearningEvent[] = [];
  const concepts = [...mastered, 'real-world'];
  for (let d = 13; d >= 0; d--) {
    if (d === 9 || d === 6) continue; // a couple of rest days
    for (let k = 0; k < 3; k++) {
      const concept = concepts[(d + k) % concepts.length];
      events.push({
        id: `sample-${d}-${k}`,
        concept,
        activity: k === 0 ? 'Checkpoint question' : k === 1 ? 'Flashcard review' : 'Mini-game round',
        correct: (d * 3 + k) % 5 !== 0,
        source: k === 0 ? 'quiz' : 'lesson',
        at: new Date(now - d * day - k * 3_600_000).toISOString(),
      });
    }
  }

  localStorage.setItem(accountStorageKey('promptly-guest-progress-v1'), JSON.stringify({ steps, quizzes }));
  localStorage.setItem(accountStorageKey('promptly-learning-v1'), JSON.stringify(events));
  localStorage.removeItem(accountStorageKey('neuron-badge-dates-v1'));
}

export function restoreOwnProgress() {
  try {
    const raw = localStorage.getItem(JUDGE_BACKUP);
    if (raw === null) return;
    replaceAppEntries(JSON.parse(raw));
    localStorage.removeItem(JUDGE_BACKUP);
  } catch { /* leave things as they are */ }
}
