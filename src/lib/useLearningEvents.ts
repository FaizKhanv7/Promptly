import { useEffect, useState } from 'react';
import { LEARNING_UPDATED, loadLearningEvents } from './learningEvents';

export function useLearningEvents() {
  const [events, setEvents] = useState(loadLearningEvents);
  useEffect(() => {
    const refresh = () => setEvents(loadLearningEvents());
    window.addEventListener(LEARNING_UPDATED, refresh);
    return () => window.removeEventListener(LEARNING_UPDATED, refresh);
  }, []);
  return events;
}
