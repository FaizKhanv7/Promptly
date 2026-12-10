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

function studyDaysFrom(events: LearningEvent[], marked: string[]) {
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

/**
 * How much the learner did each day, oldest first and ending today: learning
 * events counted per day, and at least 1 on any day marked as studied.
 */
export function studyActivity(days: number, events = loadLearningEvents(), marked = loadMarked(), now = new Date()): number[] {
  const counts = new Map<string, number>();
  for (const e of events) {
    const k = localDay(new Date(e.at));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const markedSet = new Set(marked);
  const out: number[] = [];
  const day = new Date(now);
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() - (days - 1));
  for (let i = 0; i < days; i++) {
    const k = localDay(day);
    out.push(Math.max(counts.get(k) ?? 0, markedSet.has(k) ? 1 : 0));
    day.setDate(day.getDate() + 1);
  }
  return out;
}

/** `studyActivity` for the last year, kept up to date as the learner studies. */
export function useStudyActivity(days = 371) {
  const [series, setSeries] = useState(() => studyActivity(days));
  useEffect(() => {
    const refresh = () => setSeries(studyActivity(days));
    window.addEventListener(EVENT, refresh);
    window.addEventListener(LEARNING_UPDATED, refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener(LEARNING_UPDATED, refresh);
    };
  }, [days]);
  return series;
}
