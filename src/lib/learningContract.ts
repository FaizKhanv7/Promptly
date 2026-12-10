export type LearningTask =
  | "tour"
  | "compare"
  | "simplify"
  | "example"
  | "deeper"
  | "feedback"
  | "prompt-review"
  | "tutor"
  | "help";
export type HelpTurn = { role: "user" | "pip"; text: string };
/** Help and lesson explanations: what the learner chose to tell Promptly about themselves. Untrusted, length-limited. */
export type LearnerContext = { name?: string; role?: "student" | "teacher"; grade?: string; subject?: string; interests?: string[]; goal?: string; style?: string };
export type LearningRequest = {
  task: LearningTask;
  prompt?: string;
  sectionId?: string;
  moduleId?: string;
  questionId?: string;
  choiceIndex?: number;
  temperature?: number;
  /** Tutor only: the question's text and choices (never its answer), for
   *  quiz banks the server cannot load itself. Untrusted, length-limited. */
  question?: { prompt: string; choices: string[] };
  history?: HelpTurn[];
  learner?: LearnerContext;
  /** The language the site is set to; replies come back in it. English when absent. */
  language?: ReplyLanguage;
};
export type ReplyLanguage = "es" | "zh" | "hi";
export const REPLY_LANGUAGES: Record<ReplyLanguage, string> = { es: "Spanish", zh: "Simplified Chinese", hi: "Hindi" };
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
  "tutor",
  "help",
];
/** The tasks that may be personalized with the learner's profile. */
const LEARNER_TASKS: LearningTask[] = ["help", "simplify", "example", "deeper"];

const shortText = (value: unknown, max: number) => typeof value === "string" && value.trim().length > 0 && value.length <= max;

function validLearner(value: unknown): value is LearnerContext {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some((key) => !["name", "role", "grade", "subject", "interests", "goal", "style"].includes(key))) return false;
  return (
    (v.name === undefined || shortText(v.name, 24)) &&
    (v.role === undefined || v.role === "student" || v.role === "teacher") &&
    (v.subject === undefined || shortText(v.subject, 40)) &&
    (v.grade === undefined || shortText(v.grade, 12)) &&
    (v.goal === undefined || shortText(v.goal, 60)) &&
    (v.style === undefined || shortText(v.style, 60)) &&
    (v.interests === undefined || (Array.isArray(v.interests) && v.interests.length <= 3 && v.interests.every((i) => shortText(i, 24))))
  );
}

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
    ["tour", "compare", "prompt-review", "tutor", "help"].includes(v.task) &&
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
    ["simplify", "example", "deeper", "feedback", "tutor"].includes(v.task) &&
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
    v.question !== undefined &&
    (v.task !== "tutor" ||
      v.question === null ||
      typeof v.question !== "object" ||
      typeof v.question.prompt !== "string" ||
      v.question.prompt.length > 400 ||
      !Array.isArray(v.question.choices) ||
      v.question.choices.length < 2 ||
      v.question.choices.length > 6 ||
      !v.question.choices.every((c) => typeof c === "string" && c.length <= 200))
  )
    return false;
  if (
    v.history !== undefined &&
    (v.task !== "help" ||
      !Array.isArray(v.history) ||
      v.history.length > 4 ||
      !v.history.every((turn) => turn && ["user", "pip"].includes(turn.role) && typeof turn.text === "string" && turn.text.trim() && turn.text.length <= 350))
  )
    return false;
  if (v.learner !== undefined && (!LEARNER_TASKS.includes(v.task) || !validLearner(v.learner))) return false;
  if (v.language !== undefined && !Object.hasOwn(REPLY_LANGUAGES, v.language)) return false;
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
