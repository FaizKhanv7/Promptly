import { useEffect, useState } from 'react';
import { accountStorageKey } from './accountStorage.ts';
import { localDay } from './calendarDate.ts';
import { LEARNING_UPDATED, loadLearningEvents, type LearningEvent } from './learningEvents.ts';

// The days a learner studied: any lesson step, quiz, game or check counts.
// Lesson steps don't create learning events, so those days are kept here.

const KEY = accountStorageKey('promptly-study-days-v1');
const EVENT = 'promptly:study-day';

function loadMarked(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(value) ? value.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
  } catch {
    return [];
  }
}

export function markStudyDay(now = new Date()) {
  const today = localDay(now);
  const days = loadMarked();
  if (days.includes(today)) return;
  try { localStorage.setItem(KEY, JSON.stringify([...days, today].slice(-120))); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(EVENT));
}

export function studyDaysFrom(events: LearningEvent[], marked: string[]) {
  return new Set([...marked, ...events.map((e) => localDay(new Date(e.at)))]);
}

/** Monday to Sunday of the week containing `now`, as local day strings. */
export function weekDays(now = new Date()) {
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return localDay(d);
  });
}

export function useStudyDays() {
  const [days, setDays] = useState(() => studyDaysFrom(loadLearningEvents(), loadMarked()));
  useEffect(() => {
    const refresh = () => setDays(studyDaysFrom(loadLearningEvents(), loadMarked()));
    window.addEventListener(EVENT, refresh);
    window.addEventListener(LEARNING_UPDATED, refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener(LEARNING_UPDATED, refresh);
    };
  }, []);
  return days;
}
