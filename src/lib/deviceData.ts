// Everything Promptly saves lives in this browser's localStorage, under keys
// that start with "promptly-" or "neuron-". With no accounts, a backup file is
// how a learner moves their progress to another device.

import { MODULES, STEP_ORDER, stepId, type StepId } from '../data/modules.ts';
import { accountStorageKey } from './accountStorage.ts';
import { parseStored } from './gameLogic.ts';
import type { LearningEvent } from './learningEvents.ts';

export const COURSE_PROGRESS_KEY = accountStorageKey('promptly-guest-progress-v1');
export const BONUS_XP_KEY = accountStorageKey('neuron-bonus-xp-v1');
export const BADGE_DATES_KEY = accountStorageKey('neuron-badge-dates-v1');
export const PRO_PROGRESS_KEY = accountStorageKey('neuron-pro-progress-v1');
export const DEVICE_PROGRESS_CHANGED = 'promptly:device-progress-changed';
export const BACKUP_MAX_BYTES = 2_000_000;
const JUDGE_BACKUP = 'promptly-judge-backup';
const LEARNING_KEY = accountStorageKey('promptly-learning-v1');

export type StepStatus = 'completed' | 'mastered-by-assessment' | 'exempted' | 'pending';
export type QuizAttempt = { score: number; total: number; passed: boolean; attemptedAt: string };
type QuizRecord = QuizAttempt & {
  id: string;
  moduleId: string;
  responses?: { questionId: string; selectedIndex: number; isCorrect: boolean }[];
};
export type CourseProgress = {
  version: 2;
  generation: number;
  steps: string[];
  stepStatuses: Record<string, StepStatus>;
  quizzes: Record<string, QuizAttempt>;
  history: QuizRecord[];
};
export type PersistenceStatus = 'saved' | 'saving' | 'unsaved' | 'unavailable';

const MODULE_BY_ID = new Map(MODULES.map((module) => [module.id, module]));
const VALID_STEPS = new Set(MODULES.flatMap((module) => STEP_ORDER.map((step) => stepId(module.id, step))));
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isAppKey = (key: string) => /^(promptly|neuron)-[\w:.-]{1,250}$/.test(key) &&
  !key.startsWith('promptly-judge-') && !key.startsWith('neuron-news-cache');
const isGeneration = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value < Number.MAX_SAFE_INTEGER;
const isTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && Number.isFinite(Date.parse(value));

export function emptyCourseProgress(generation = 0): CourseProgress {
  return { version: 2, generation, steps: [], stepStatuses: {}, quizzes: {}, history: [] };
}

function readAttempt(value: unknown, moduleId: string): QuizAttempt {
  const module = MODULE_BY_ID.get(moduleId);
  if (!module || !isRecord(value)) throw new Error('Invalid quiz attempt');
  const { score, total, attemptedAt } = value;
  if (typeof score !== 'number' || typeof total !== 'number' ||
      !Number.isSafeInteger(score) || !Number.isSafeInteger(total) ||
      total < 1 || score < 0 || score > total || typeof value.passed !== 'boolean' || !isTimestamp(attemptedAt)) {
    throw new Error('Invalid quiz score');
  }
  return { score, total, attemptedAt, passed: score / total >= module.steps.quiz.passingScore };
}

export function decodeCourseProgress(raw: string | null): CourseProgress {
  if (raw === null) return emptyCourseProgress();
  const data: unknown = JSON.parse(raw);
  if (!isRecord(data) || (data.version !== undefined && data.version !== 2) ||
      !Array.isArray(data.steps) || !data.steps.every((id) => VALID_STEPS.has(id)) || !isRecord(data.quizzes)) {
    throw new Error('Invalid course progress');
  }

  const progress = emptyCourseProgress();
  for (const id of data.steps) progress.stepStatuses[id] = 'completed';
  const legacyAttempts = Object.entries(data.quizzes).map(([moduleId, attempt]) => ({
    ...readAttempt(attempt, moduleId), moduleId, id: `legacy:${moduleId}`,
  }));
  let history: QuizRecord[] = legacyAttempts;
  if (data.version === 2) {
    if (!isGeneration(data.generation) || !isRecord(data.stepStatuses) || !Array.isArray(data.history)) {
      throw new Error('Invalid course progress version');
    }
    progress.generation = data.generation;
    for (const [id, status] of Object.entries(data.stepStatuses)) {
      if (!VALID_STEPS.has(id) || !isStepStatus(status)) throw new Error('Invalid step status');
      progress.stepStatuses[id] = status;
    }
    history = data.history.map((entry: unknown) => {
      if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || typeof entry.moduleId !== 'string') {
        throw new Error('Invalid quiz history');
      }
      const { responses } = entry;
      if (responses !== undefined && (!Array.isArray(responses) || !responses.every(isQuizResponse))) {
        throw new Error('Invalid quiz responses');
      }
      return {
        ...readAttempt(entry, entry.moduleId), id: entry.id, moduleId: entry.moduleId,
        ...(responses === undefined ? {} : { responses }),
      };
    });
  }
  return summarizeProgress(progress.generation, progress.stepStatuses, history);
}

function isStepStatus(value: unknown): value is StepStatus {
  return value === 'pending' || value === 'exempted' ||
    value === 'mastered-by-assessment' || value === 'completed';
}

function isQuizResponse(value: unknown): boolean {
  return isRecord(value) && typeof value.questionId === 'string' &&
    Number.isInteger(value.selectedIndex) && typeof value.isCorrect === 'boolean';
}

const STATUS_ORDER: Record<StepStatus, number> = {
  pending: 0, exempted: 1, 'mastered-by-assessment': 2, completed: 3,
};

function summarizeProgress(
  generation: number, stepStatuses: CourseProgress['stepStatuses'], attempts: QuizRecord[],
): CourseProgress {
  const history = [...new Map(attempts.map((attempt) => [attempt.id, attempt])).values()]
    .sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt) || a.id.localeCompare(b.id));
  const quizzes: CourseProgress['quizzes'] = {};
  for (const { moduleId, score, total, passed, attemptedAt } of history) {
    const best = quizzes[moduleId];
    if (!best || (passed && !best.passed) ||
        (passed === best.passed && score / total >= best.score / best.total)) {
      quizzes[moduleId] = { score, total, passed, attemptedAt };
    }
  }
  const ids = Object.keys(stepStatuses).filter((id) =>
    !id.endsWith('-quiz') || quizzes[id.slice(0, -5)]?.passed,
  ).sort();
  const steps = ids.filter((id) => stepStatuses[id] !== 'pending');
  const orderedStatuses = Object.fromEntries(ids.map((id) => [id, stepStatuses[id]]));
  return { version: 2, generation, steps, stepStatuses: orderedStatuses, quizzes, history };
}

export function mergeCourseProgress(a: CourseProgress, b: CourseProgress): CourseProgress {
  if (a.generation !== b.generation) return a.generation > b.generation ? a : b;
  const statuses = { ...a.stepStatuses };
  for (const [id, status] of Object.entries(b.stepStatuses)) {
    if (STATUS_ORDER[status] > STATUS_ORDER[statuses[id] ?? 'pending']) statuses[id] = status;
  }
  return summarizeProgress(a.generation, statuses, [...a.history, ...b.history]);
}

export function withCourseStep(progress: CourseProgress, moduleId: string, step: StepId): CourseProgress {
  const id = stepId(moduleId, step);
  if (!VALID_STEPS.has(id)) return progress;
  return summarizeProgress(progress.generation, { ...progress.stepStatuses, [id]: 'completed' }, progress.history);
}

export function withQuizAttempt(progress: CourseProgress, attempt: QuizRecord, testOut = false): CourseProgress {
  const statuses = { ...progress.stepStatuses };
  if (attempt.passed) {
    const quizId = stepId(attempt.moduleId, 'quiz');
    statuses[quizId] = testOut && statuses[quizId] !== 'completed' ? 'mastered-by-assessment' : 'completed';
    if (testOut) {
      for (const step of STEP_ORDER) {
        const id = stepId(attempt.moduleId, step);
        if (!statuses[id] || statuses[id] === 'pending') statuses[id] = 'exempted';
      }
    }
  }
  return summarizeProgress(progress.generation, statuses, [...progress.history, attempt]);
}

export function saveCourseProgress(storage: Storage, progress: CourseProgress): CourseProgress {
  const raw = storage.getItem(COURSE_PROGRESS_KEY);
  let stored: CourseProgress;
  try { stored = decodeCourseProgress(raw); } catch { stored = emptyCourseProgress(); }
  const merged = mergeCourseProgress(stored, progress);
  const encoded = JSON.stringify(merged);
  if (encoded !== raw) storage.setItem(COURSE_PROGRESS_KEY, encoded);
  return merged;
}

export function saveCourseProgressWithStatus(storage: () => Storage, progress: CourseProgress) {
  try {
    return { progress: saveCourseProgress(storage(), progress), status: 'saved' } as const;
  } catch (error) {
    return { progress, status: persistenceFailure(error) } as const;
  }
}

export function persistenceFailure(error: unknown): PersistenceStatus {
  return error instanceof Error && error.name === 'QuotaExceededError' ? 'unsaved' : 'unavailable';
}

export function nextCourseGeneration(previous: number) {
  return Math.max(Date.now(), previous + 1);
}

export function isCourseSessionKey(key: string) {
  return /^promptly-(quiz|sort|blast|royale|live|match)-v\d+:/.test(key);
}

export function readProgressSession(raw: string | null, generation: number, now: number, maxAgeMs?: number) {
  const stored = parseStored<unknown>(raw, now, maxAgeMs);
  if (!stored || raw === null) return null;
  return (JSON.parse(raw).courseGeneration ?? 0) === generation ? stored : null;
}

export function clearCourseSessions(storage: Storage) {
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
  for (const key of keys) if (key && isCourseSessionKey(key)) storage.removeItem(key);
}

export function announceCourseReplacement() {
  if (typeof window === 'undefined') return;
  try { clearCourseSessions(window.sessionStorage); } catch { /* Generation-stamped sessions are also rejected on load. */ }
  window.dispatchEvent(new Event(DEVICE_PROGRESS_CHANGED));
}

function appEntries(storage: Storage): Record<string, string> {
  const data: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key || !isAppKey(key)) continue;
    const value = storage.getItem(key);
    if (value !== null) data[key] = value;
  }
  return data;
}

function knownObject(key: string) {
  return [BONUS_XP_KEY, BADGE_DATES_KEY, PRO_PROGRESS_KEY, accountStorageKey('promptly-arena-v1')].includes(key);
}

function validateEntries(value: unknown): Record<string, string> {
  if (!isRecord(value)) throw new Error('Invalid backup data');
  const entries = new Map<string, string>();
  for (const [key, raw] of Object.entries(value)) {
    if (!isAppKey(key) || typeof raw !== 'string') throw new Error('Invalid backup entry');
    if (key === COURSE_PROGRESS_KEY) decodeCourseProgress(raw);
    if (knownObject(key)) {
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed)) throw new Error('Invalid saved data');
      if (key === BONUS_XP_KEY && !Object.values(parsed).every((amount) =>
        typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0)) throw new Error('Invalid bonus XP');
      if (key === BADGE_DATES_KEY && !Object.values(parsed).every(isTimestamp)) throw new Error('Invalid badge date');
      if (key === PRO_PROGRESS_KEY && !Object.values(parsed).every((lesson) =>
        isRecord(lesson) && typeof lesson.visited === 'boolean' &&
        typeof lesson.checkpointPassed === 'boolean' && typeof lesson.completed === 'boolean' &&
        (lesson.completedAt === undefined || isTimestamp(lesson.completedAt)))) throw new Error('Invalid Pro progress');
      if (key === accountStorageKey('promptly-arena-v1') && (
        parsed.version !== 1 || typeof parsed.xp !== 'number' || !Number.isFinite(parsed.xp) || parsed.xp < 0 ||
        !Array.isArray(parsed.cleared) || !parsed.cleared.every((id) => typeof id === 'string')
      )) throw new Error('Invalid Explorer progress');
    }
    if (key === LEARNING_KEY) {
      const events: unknown = JSON.parse(raw);
      if (!Array.isArray(events) || !events.every((event) => isRecord(event) &&
        typeof event.id === 'string' && typeof event.concept === 'string' &&
        typeof event.activity === 'string' && typeof event.source === 'string' &&
        (typeof event.correct === 'boolean' || event.correct === null) && isTimestamp(event.at))) {
        throw new Error('Invalid learning events');
      }
    }
    entries.set(key, raw);
  }
  return Object.fromEntries(entries);
}

/** Replace changed values only and roll back each successful write if a later write fails. */
export function replaceStorageEntries(storage: Storage, before: Record<string, string>, after: Record<string, string>) {
  const removals = Object.keys(before).filter((key) => !Object.hasOwn(after, key));
  const writes = Object.keys(after).filter((key) => after[key] !== before[key]);
  const applied: string[] = [];
  try {
    // Keep the existing snapshot in place until all incoming values fit.
    for (const key of writes) {
      storage.setItem(key, after[key]);
      applied.push(key);
    }
    for (const key of removals) {
      storage.removeItem(key);
      applied.push(key);
    }
  } catch (originalError) {
    // Free space consumed by the failed transaction before restoring overwritten data.
    for (const key of applied) {
      try { storage.removeItem(key); } catch { /* Attempt the rest of the rollback. */ }
    }
    let recovered = true;
    for (const key of applied) {
      try {
        if (Object.hasOwn(before, key)) storage.setItem(key, before[key]);
        else if (storage.getItem(key) !== null) recovered = false;
      } catch { recovered = false; }
    }
    if (!recovered) throw new Error('Device storage also rejected rollback.', { cause: originalError });
    throw originalError;
  }
}

function replaceDeviceData(storage: Storage, data: Record<string, string>, judgeSnapshot?: string) {
  const previous = appEntries(storage);
  const incoming = decodeCourseProgress(data[COURSE_PROGRESS_KEY] ?? null);
  let previousGeneration = 0;
  try { previousGeneration = decodeCourseProgress(previous[COURSE_PROGRESS_KEY] ?? null).generation; } catch { /* Replace corrupt progress. */ }
  const generation = nextCourseGeneration(Math.max(previousGeneration, incoming.generation));
  const next = { ...data };
  delete next[COURSE_PROGRESS_KEY];
  const priorSample = storage.getItem(JUDGE_BACKUP);
  if (priorSample !== null) previous[JUDGE_BACKUP] = priorSample;
  if (judgeSnapshot !== undefined) next[JUDGE_BACKUP] = judgeSnapshot;
  // Write the generation after every incoming value has been accepted.
  next[COURSE_PROGRESS_KEY] = JSON.stringify({ ...incoming, generation });
  replaceStorageEntries(storage, previous, next);
  announceCourseReplacement();
}

export function downloadBackupWithProgress(overrides?: Record<string, string>): string | null {
  let data: Record<string, string> = {};
  try {
    const sampleSnapshot = localStorage.getItem(JUDGE_BACKUP);
    data = sampleSnapshot === null ? { ...appEntries(localStorage), ...overrides } : validateEntries(JSON.parse(sampleSnapshot));
  } catch {
    if (!overrides) return 'The browser blocked access to saved progress.';
    data = overrides;
  }
  const file = JSON.stringify({ app: 'promptly', version: 1, savedAt: new Date().toISOString(), data });
  const blob = new Blob([file], { type: 'application/json' });
  if (blob.size > BACKUP_MAX_BYTES) return 'This backup exceeds the 2 MB restore limit.';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `promptly-progress-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
  return null;
}

export function downloadBackup() {
  const error = downloadBackupWithProgress();
  if (error) window.alert(error);
}

/** Validate the complete backup before replacing any active data. */
export async function restoreBackup(file: File, storage?: Storage): Promise<string | null> {
  if (file.size > BACKUP_MAX_BYTES) return 'That file is too large to be a Promptly backup.';
  let data: Record<string, string>;
  try {
    const backup: unknown = JSON.parse(await file.text());
    if (!isRecord(backup) || backup.app !== 'promptly' || backup.version !== 1 || !isTimestamp(backup.savedAt)) {
      throw new Error('Invalid backup');
    }
    data = validateEntries(backup.data);
  } catch { return 'That file isn’t a valid Promptly backup.'; }
  try { replaceDeviceData(storage ?? localStorage, data); }
  catch (error) {
    return error instanceof Error && error.cause
      ? 'The browser blocked both restoration and recovery. Keep the backup file and retry when storage is available.'
      : 'This browser could not restore the backup. Check device storage and try again.';
  }
  return null;
}

export function eraseDeviceData() {
  try { replaceDeviceData(localStorage, {}); } catch { /* Storage unavailable. */ }
}

export const hasSampleProgress = () => {
  try { return localStorage.getItem(JUDGE_BACKUP) !== null; } catch { return false; }
};

function judgeSample(now = Date.now()) {
  const mastered = ['fundamentals', 'tools', 'ethics'];
  const day = 86_400_000;
  let progress = emptyCourseProgress();
  for (const [index, id] of mastered.entries()) {
    const threshold = MODULE_BY_ID.get(id)!.steps.quiz.passingScore;
    const total = 10;
    const score = Math.max(Math.ceil(total * threshold), 9 - index);
    for (const step of STEP_ORDER) progress = withCourseStep(progress, id, step);
    progress = withQuizAttempt(progress, {
      id: `sample:${id}`, moduleId: id, score, total, passed: score / total >= threshold,
      attemptedAt: new Date(now - (10 - index * 4) * day).toISOString(),
    });
  }
  progress = withCourseStep(progress, 'real-world', 'article');
  progress = withCourseStep(progress, 'real-world', 'flashcards');

  // Two weeks of practice, with a few misses so the analytics have something to say.
  const events: LearningEvent[] = [];
  const concepts = [...mastered, 'real-world'];
  for (let d = 13; d >= 0; d--) {
    if (d === 9 || d === 6) continue; // a couple of rest days
    for (let k = 0; k < 3; k++) {
      const concept = concepts[(d + k) % concepts.length];
      events.push({
        id: `sample-${d}-${k}`,
        version: 2,
        concept,
        activity: k === 0 ? 'Checkpoint question' : k === 1 ? 'Flashcard review' : 'Mini-game round',
        correct: (d * 3 + k) % 5 !== 0,
        source: k === 0 ? 'quiz' : 'lesson',
        at: new Date(now - d * day - k * 3_600_000).toISOString(),
      });
    }
  }

  return { [COURSE_PROGRESS_KEY]: JSON.stringify(progress), [LEARNING_KEY]: JSON.stringify(events) };
}

export function loadSampleProgress(storage: Storage = localStorage) {
  try {
    if (storage.getItem(JUDGE_BACKUP) !== null) return;
    const own = appEntries(storage);
    replaceDeviceData(storage, judgeSample(), JSON.stringify(own));
  } catch {
    if (typeof window !== 'undefined') window.alert('Device storage could not load the judge sample.');
  }
}

export function restoreOwnProgress(storage: Storage = localStorage) {
  try {
    const raw = storage.getItem(JUDGE_BACKUP);
    if (raw !== null) replaceDeviceData(storage, validateEntries(JSON.parse(raw)));
  } catch { /* Leave the recovery snapshot available for retry. */ }
}
