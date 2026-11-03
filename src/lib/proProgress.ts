import { accountStorageKey } from './accountStorage';

export const PRO_PROGRESS_KEY = 'neuron-pro-progress-v1';
export const PRO_PROGRESS_UPDATED_EVENT = 'promptly:pro-progress-updated';

export type LessonProgress = {
  visited: boolean;
  checkpointPassed: boolean;
  completed: boolean;
  completedAt?: string;
};

export type ProProgressMap = Record<string, LessonProgress>;

export type MasteryLevel = 'introduced' | 'practiced' | 'mastered';

export function loadProProgress(): ProProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(accountStorageKey(PRO_PROGRESS_KEY));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProProgress(progress: ProProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(accountStorageKey(PRO_PROGRESS_KEY), JSON.stringify(progress));
    window.dispatchEvent(new CustomEvent(PRO_PROGRESS_UPDATED_EVENT, { detail: progress }));
  } catch {
    // Private mode / storage quota exceeded
  }
}

export function markProLessonVisited(lessonId: string): ProProgressMap {
  const current = loadProProgress();
  const existing = current[lessonId] || { visited: false, checkpointPassed: false, completed: false };
  if (!existing.visited) {
    const updated: ProProgressMap = {
      ...current,
      [lessonId]: {
        ...existing,
        visited: true,
      },
    };
    saveProProgress(updated);
    return updated;
  }
  return current;
}

export function markProCheckpointPassed(lessonId: string): ProProgressMap {
  const current = loadProProgress();
  const existing = current[lessonId] || { visited: true, checkpointPassed: false, completed: false };
  const updated: ProProgressMap = {
    ...current,
    [lessonId]: {
      ...existing,
      visited: true,
      checkpointPassed: true,
    },
  };
  saveProProgress(updated);
  return updated;
}

export function markProLessonComplete(lessonId: string): ProProgressMap {
  const current = loadProProgress();
  const existing = current[lessonId] || { visited: true, checkpointPassed: false, completed: false };
  const updated: ProProgressMap = {
    ...current,
    [lessonId]: {
      ...existing,
      visited: true,
      completed: true,
      completedAt: existing.completedAt || new Date().toISOString(),
    },
  };
  saveProProgress(updated);
  return updated;
}

export function getMastery(lessonId: string, progressMap?: ProProgressMap): MasteryLevel | null {
  const progress = progressMap ?? loadProProgress();
  const item = progress[lessonId];
  if (!item) return null;

  if (item.completed && item.checkpointPassed) {
    return 'mastered';
  }
  if (item.checkpointPassed) {
    return 'practiced';
  }
  if (item.visited) {
    return 'introduced';
  }
  return null;
}
