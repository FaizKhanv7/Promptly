import { canonicalQuestionId, evaluateChoice } from "./gameLogic.ts";
import { accountStorageKey } from "./accountStorage.ts";

export type LearningEvent = {
  version?: 2;
  choiceIndex?: number;
  id: string;
  concept: string;
  activity: string;
  correct: boolean | null;
  source: "tour" | "lesson" | "quiz" | "arena" | "lab";
  at: string;
};
export const LEARNING_UPDATED = "promptly:learning-updated";
const KEY = "promptly-learning-v1";
const CONCEPTS = [
  "fundamentals",
  "tools",
  "ethics",
  "real-world",
  "creativity",
  "future",
  "sustainability",
];
function isLearningEvent(value: unknown): value is LearningEvent {
  if (!value || typeof value !== "object") return false;
  const v = value as LearningEvent;
  return (
    (v.version === undefined || v.version === 2) &&
    typeof v.id === "string" &&
    v.id.length < 80 &&
    CONCEPTS.includes(v.concept) &&
    typeof v.activity === "string" &&
    v.activity.length < 120 &&
    (typeof v.correct === "boolean" || v.correct === null) &&
    ["tour", "lesson", "quiz", "arena", "lab"].includes(v.source) &&
    typeof v.at === "string" &&
    Number.isFinite(Date.parse(v.at))
  );
}
export function normalizeLearningEvents(data: unknown): LearningEvent[] {
  if (!Array.isArray(data)) return [];
  return data.filter(isLearningEvent).map((event): LearningEvent => {
    if (event.version === 2) return event;
    // The old lesson recorder compared displayed positions with the unshuffled key.
    const correct = event.source === "lesson" ? null : event.correct;
    const activity = event.source === "quiz" || event.source === "lesson"
      ? canonicalQuestionId(event.concept, event.activity)
      : event.activity;
    return { ...event, version: 2, correct, activity };
  }).slice(-200);
}

export function loadLearningEvents(): LearningEvent[] {
  try {
    const data = JSON.parse(
      localStorage.getItem(accountStorageKey(KEY)) || "[]",
    );
    return normalizeLearningEvents(data);
  } catch {
    return [];
  }
}
function mergeLearningEvents(incoming: LearningEvent[]) {
  const all = new Map(
    [...loadLearningEvents(), ...incoming.filter(isLearningEvent)].map((e) => [
      e.id,
      e,
    ]),
  );
  const events = [...all.values()]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(-200);
  try {
    localStorage.setItem(accountStorageKey(KEY), JSON.stringify(events));
  } catch {
    /* Reading and practice still work without storage. */
  }
  window.dispatchEvent(new CustomEvent(LEARNING_UPDATED));
}
export function recordLearning(event: Omit<LearningEvent, "id" | "at" | "version">) {
  const value = {
    ...event,
    version: 2 as const,
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
  };
  if (!isLearningEvent(value)) return;
  mergeLearningEvents([value]);
  window.dispatchEvent(
    new CustomEvent("promptly:learning-recorded", { detail: value }),
  );
}

export function recordQuestionAnswer(
  source: "lesson" | "quiz",
  moduleId: string,
  question: Parameters<typeof evaluateChoice>[0] & { canonicalId: string },
  displayedIndex: number,
) {
  const answer = evaluateChoice(question, displayedIndex);
  if (!answer) return;
  recordLearning({
    source,
    concept: moduleId,
    activity: question.canonicalId,
    correct: answer.correct,
    choiceIndex: answer.canonicalIndex,
  });
  return answer;
}

export function recommendConcept(
  events: LearningEvent[],
  now = Date.now(),
): { concept: string; reason: string } | null {
  const byConcept = CONCEPTS.map((concept) => {
    const attempts = events
      .filter((e) => e.concept === concept && e.correct !== null)
      .slice(-6);
    const misses = attempts.filter((e) => e.correct === false).length;
    return { concept, attempts, misses };
  });
  const weakness = byConcept
    .filter((c) => c.misses >= 2)
    .sort(
      (a, b) => b.misses / b.attempts.length - a.misses / a.attempts.length,
    )[0];
  if (weakness)
    return {
      concept: weakness.concept,
      reason: `Revisit this concept: ${weakness.misses} of your last ${weakness.attempts.length} checks here needed another look.`,
    };
  const due = byConcept.find(
    (c) =>
      c.attempts.length >= 2 &&
      c.attempts.slice(-2).every((e) => e.correct) &&
      now - Date.parse(c.attempts.at(-1)!.at) > 3 * 86400000,
  );
  return due
    ? {
        concept: due.concept,
        reason:
          "You answered this well before. A short review after a few days helps you check what you remember.",
      }
    : null;
}
