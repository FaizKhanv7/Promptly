export type LearningTask =
  | "tour"
  | "compare"
  | "simplify"
  | "example"
  | "deeper"
  | "feedback"
  | "prompt-review";
export type LearningRequest = {
  task: LearningTask;
  prompt?: string;
  sectionId?: string;
  moduleId?: string;
  questionId?: string;
  choiceIndex?: number;
  temperature?: number;
};
export type LearningResult = {
  text: string;
  detail: string;
  focus: string;
  sourceIds: string[];
  mode: "live" | "reviewed";
  model?: string;
  comparison?: { low: string; high: string; temperature: number };
};

const TASKS: LearningTask[] = [
  "tour",
  "compare",
  "simplify",
  "example",
  "deeper",
  "feedback",
  "prompt-review",
];
export function validLearningRequest(value: unknown): value is LearningRequest {
  if (!value || typeof value !== "object") return false;
  const v = value as LearningRequest;
  if (!TASKS.includes(v.task)) return false;
  if (
    v.prompt !== undefined &&
    (typeof v.prompt !== "string" || v.prompt.length > 600)
  )
    return false;
  if (
    ["tour", "compare", "prompt-review"].includes(v.task) &&
    !v.prompt?.trim()
  )
    return false;
  if (
    v.sectionId !== undefined &&
    (typeof v.sectionId !== "string" || v.sectionId.length > 100)
  )
    return false;
  if (
    v.moduleId !== undefined &&
    (typeof v.moduleId !== "string" || v.moduleId.length > 100)
  )
    return false;
  if (
    ["simplify", "example", "deeper", "feedback"].includes(v.task) &&
    !v.moduleId
  )
    return false;
  if (
    v.questionId !== undefined &&
    (typeof v.questionId !== "string" || v.questionId.length > 100)
  )
    return false;
  if (
    v.choiceIndex !== undefined &&
    (!Number.isInteger(v.choiceIndex) || v.choiceIndex < 0 || v.choiceIndex > 8)
  )
    return false;
  if (
    v.temperature !== undefined &&
    (!Number.isFinite(v.temperature) ||
      v.temperature < 0.2 ||
      v.temperature > 1.6)
  )
    return false;
  return true;
}

export function validLearningResult(value: unknown): value is LearningResult {
  if (!value || typeof value !== "object") return false;
  const v = value as LearningResult;
  return (
    typeof v.text === "string" &&
    v.text.length > 0 &&
    v.text.length <= 6000 &&
    typeof v.detail === "string" &&
    v.detail.length <= 6000 &&
    typeof v.focus === "string" &&
    v.focus.length <= 300 &&
    Array.isArray(v.sourceIds) &&
    v.sourceIds.length <= 10 &&
    v.sourceIds.every((s) => typeof s === "string") &&
    (v.mode === "live" || v.mode === "reviewed") &&
    (v.comparison === undefined ||
      (v.comparison !== null &&
        typeof v.comparison === "object" &&
        typeof v.comparison.low === "string" &&
        typeof v.comparison.high === "string" &&
        v.comparison.low.length <= 6000 &&
        v.comparison.high.length <= 6000 &&
        Number.isFinite(v.comparison.temperature) &&
        v.comparison.temperature >= 0.2 &&
        v.comparison.temperature <= 1.6))
  );
}
