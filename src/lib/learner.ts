// The learner profile: a nickname and a few answers that shape the course.
// There are no accounts, so it lives only in this browser's localStorage.

export const INTERESTS = [
  { id: 'sports', label: 'Sports' },
  { id: 'music', label: 'Music' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'art', label: 'Art & design' },
  { id: 'science', label: 'Science' },
  { id: 'business', label: 'Business' },
  { id: 'writing', label: 'Writing' },
  { id: 'coding', label: 'Coding' },
] as const;

export const GOALS = [
  { id: 'curious', label: 'Understand how AI works', short: 'understand how AI works' },
  { id: 'school', label: 'Use AI well for school', short: 'use AI well for school' },
  { id: 'career', label: 'Get ready for a future job', short: 'get ready for a future job' },
  { id: 'create', label: 'Make things with AI', short: 'make things with AI' },
] as const;

export const EXPERIENCE = [
  { id: 'new', label: 'Barely', detail: 'I’ve hardly used AI tools.' },
  { id: 'some', label: 'Sometimes', detail: 'I use chatbots now and then.' },
  { id: 'lots', label: 'A lot', detail: 'I use AI most weeks.' },
] as const;

export const GRADES = ['9', '10', '11', '12', 'Other'] as const;

// How Pip and the lesson helpers explain things.
export const STYLES = [
  { id: 'simple', label: 'Short and simple', detail: 'Plain words, the main idea first.', forPip: 'short and simple, in plain words' },
  { id: 'steps', label: 'Step by step', detail: 'Broken into small numbered steps.', forPip: 'step by step, in small numbered steps' },
  { id: 'technical', label: 'More technical', detail: 'Real terms and how it works inside.', forPip: 'with real technical terms and how it works inside' },
] as const;

export const LEARNER_ICONS = ['letter', 'bot', 'rocket', 'brain', 'sparkles', 'music', 'gamepad', 'palette', 'flask', 'code'] as const;

// Blobatar seeds the learner can pick from. Each always draws the same face.
export const LEARNER_BLOBS = ['moss', 'ember', 'tide', 'pebble', 'comet', 'fern', 'biscuit', 'nova', 'puddle', 'maple', 'pixel', 'clover'] as const;

export const LEARNER_COLORS = ['#1FB85A', '#0EA5E9', '#8B5CF6', '#EC4899', '#F97316', '#EAB308', '#14B8A6', '#64748B'];

type InterestId = (typeof INTERESTS)[number]['id'];
type GoalId = (typeof GOALS)[number]['id'];
type ExperienceId = (typeof EXPERIENCE)[number]['id'];
export type Grade = (typeof GRADES)[number];
type StyleId = (typeof STYLES)[number]['id'];
type LearnerIcon = (typeof LEARNER_ICONS)[number];
export type LearnerBlob = (typeof LEARNER_BLOBS)[number];

export type Learner = {
  name: string;
  color: string;
  grade: Grade | null;
  interests: InterestId[];
  goal: GoalId | null;
  experience: ExperienceId | null;
  style: StyleId | null;
  icon: LearnerIcon;
  /** A blobatar face, or null to show the initial or icon instead. */
  blob: LearnerBlob | null;
  /** Study days per week the learner is aiming for. */
  weeklyGoal: number | null;
};

export const MAX_NAME = 24;
export const MAX_INTERESTS = 3;

export const emptyLearner = (): Learner => ({ name: '', color: LEARNER_COLORS[0], grade: null, interests: [], goal: null, experience: null, style: null, icon: 'letter', blob: null, weeklyGoal: null });

const oneOf = <T extends string>(ids: readonly T[], value: unknown): T | null => (ids.includes(value as T) ? (value as T) : null);
const INTEREST_IDS = INTERESTS.map((i) => i.id);
const GOAL_IDS = GOALS.map((g) => g.id);
const EXPERIENCE_IDS = EXPERIENCE.map((e) => e.id);
const STYLE_IDS = STYLES.map((t) => t.id);

/** Anything read back from storage (or a restored backup) passes through here. */
export function cleanLearner(value: unknown): Learner | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, MAX_NAME) : '';
  if (!name) return null;
  const interests = Array.isArray(v.interests) ? v.interests.map((i) => oneOf(INTEREST_IDS, i)).filter((i): i is InterestId => i !== null) : [];
  return {
    name,
    color: typeof v.color === 'string' && LEARNER_COLORS.includes(v.color) ? v.color : LEARNER_COLORS[0],
    grade: oneOf(GRADES, v.grade),
    interests: [...new Set(interests)].slice(0, MAX_INTERESTS),
    goal: oneOf(GOAL_IDS, v.goal),
    experience: oneOf(EXPERIENCE_IDS, v.experience),
    style: oneOf(STYLE_IDS, v.style),
    icon: oneOf(LEARNER_ICONS, v.icon) ?? 'letter',
    blob: oneOf(LEARNER_BLOBS, v.blob),
    weeklyGoal: Number.isInteger(v.weeklyGoal) && (v.weeklyGoal as number) >= 1 && (v.weeklyGoal as number) <= 7 ? (v.weeklyGoal as number) : null,
  };
}

export const interestLabel = (id: InterestId) => INTERESTS.find((i) => i.id === id)?.label ?? id;
export const goalShort = (id: GoalId) => GOALS.find((g) => g.id === id)?.short ?? '';

// The order each goal walks the seven modules in. Fundamentals always comes
// first: everything else builds on it.
const ORDER: Record<GoalId, string[]> = {
  curious: ['fundamentals', 'tools', 'ethics', 'future', 'creativity', 'real-world', 'sustainability'],
  school: ['fundamentals', 'tools', 'ethics', 'real-world', 'creativity', 'future', 'sustainability'],
  career: ['fundamentals', 'real-world', 'tools', 'future', 'ethics', 'sustainability', 'creativity'],
  create: ['fundamentals', 'creativity', 'tools', 'ethics', 'real-world', 'future', 'sustainability'],
};

// Which module each interest connects to most directly.
const SPOTLIGHT: Record<InterestId, string> = {
  sports: 'real-world',
  music: 'creativity',
  gaming: 'fundamentals',
  art: 'creativity',
  science: 'sustainability',
  business: 'real-world',
  writing: 'ethics',
  coding: 'fundamentals',
};

export type Plan = {
  order: string[];
  next: string | null;
  spotlight: { interest: InterestId; moduleId: string } | null;
  /** Someone who already uses AI a lot gets pointed at the technical extras. */
  stretch: boolean;
};

export function planFor(learner: Learner | null, done: (moduleId: string) => boolean): Plan {
  const order = ORDER[learner?.goal ?? 'curious'];
  const next = order.find((id) => !done(id)) ?? null;
  const interest = learner?.interests[0];
  return {
    order,
    next,
    spotlight: interest ? { interest, moduleId: SPOTLIGHT[interest] } : null,
    stretch: learner?.experience === 'lots',
  };
}

/** What Pip is told about the learner: never more than they typed in here. */
export function learnerForPip(learner: Learner | null) {
  if (!learner) return undefined;
  return {
    name: learner.name,
    ...(learner.grade && learner.grade !== 'Other' ? { grade: `Grade ${learner.grade}` } : {}),
    ...(learner.interests.length ? { interests: learner.interests.map(interestLabel) } : {}),
    ...(learner.goal ? { goal: goalShort(learner.goal) } : {}),
    ...(learner.style ? { style: STYLES.find((t) => t.id === learner.style)!.forPip } : {}),
  };
}
