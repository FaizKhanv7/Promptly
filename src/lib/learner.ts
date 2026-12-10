// The learner profile: a nickname and a few answers that shape the course.
// Students and teachers both make one; a teacher answers questions about
// their class instead of their own studies.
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

export const ROLES = [
  { id: 'student', label: 'I’m a student', detail: 'Learn how AI works and how to use it well.' },
  { id: 'teacher', label: 'I’m a teacher', detail: 'Teach AI literacy and follow your class.' },
] as const;

export const SUBJECTS = [
  { id: 'cs', label: 'Computer science' },
  { id: 'english', label: 'English' },
  { id: 'science', label: 'Science' },
  { id: 'math', label: 'Math' },
  { id: 'social', label: 'Social studies' },
  { id: 'business', label: 'Business or CTE' },
  { id: 'library', label: 'Library or media' },
  { id: 'other', label: 'Something else' },
] as const;

export const TEACHER_GOALS = [
  { id: 'basics', label: 'Teach how AI works', short: 'teach how AI works' },
  { id: 'rules', label: 'Set fair rules for AI in class', short: 'set fair rules for AI in class' },
  { id: 'lessons', label: 'Find ready-to-use lessons and labs', short: 'find ready-to-use lessons and labs' },
  { id: 'progress', label: 'See how my students are doing', short: 'see how their students are doing' },
] as const;

// How Pip and the lesson helpers explain things.
export const STYLES = [
  { id: 'simple', label: 'Short and simple', detail: 'Plain words, the main idea first.', forPip: 'short and simple, in plain words' },
  { id: 'steps', label: 'Step by step', detail: 'Broken into small numbered steps.', forPip: 'step by step, in small numbered steps' },
  { id: 'technical', label: 'More technical', detail: 'Real terms and how it works inside.', forPip: 'with real technical terms and how it works inside' },
] as const;

// Avatars: your initial, or one of Pip's six moods (the art in public/*pip.png).
export const LEARNER_ICONS = ['letter', 'pip-jolly', 'pip-cheer', 'pip-reading', 'pip-computer', 'pip-music', 'pip-grad'] as const;
export const PIP_AVATARS: Record<Exclude<(typeof LEARNER_ICONS)[number], 'letter'>, { src: string; label: string }> = {
  'pip-jolly': { src: '/jollypip.png', label: 'Happy Pip' },
  'pip-cheer': { src: '/cheerpip.png', label: 'Cheering Pip' },
  'pip-reading': { src: '/readingpip.png', label: 'Reading Pip' },
  'pip-computer': { src: '/computerpip.png', label: 'Laptop Pip' },
  'pip-music': { src: '/musicpip.png', label: 'Music Pip' },
  'pip-grad': { src: '/edupip.png', label: 'Graduate Pip' },
};
// Profiles saved before the Pip avatars picked a line icon; each maps to the closest Pip.
const LEGACY_ICONS: Record<string, (typeof LEARNER_ICONS)[number]> = {
  bot: 'pip-computer', code: 'pip-computer', rocket: 'pip-jolly', sparkles: 'pip-cheer', palette: 'pip-cheer',
  brain: 'pip-grad', flask: 'pip-reading', music: 'pip-music', gamepad: 'pip-jolly',
};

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
export type Role = (typeof ROLES)[number]['id'];
type SubjectId = (typeof SUBJECTS)[number]['id'];
type TeacherGoalId = (typeof TEACHER_GOALS)[number]['id'];

export type Learner = {
  role: Role;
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
  /** Teachers only: what they teach, the grades they teach, and what they want from Promptly. */
  subject: SubjectId | null;
  gradesTaught: Grade[];
  teacherGoal: TeacherGoalId | null;
};

export const MAX_NAME = 24;
export const MAX_INTERESTS = 3;

export const emptyLearner = (): Learner => ({ role: 'student', subject: null, gradesTaught: [], teacherGoal: null, name: '', color: LEARNER_COLORS[0], grade: null, interests: [], goal: null, experience: null, style: null, icon: 'letter', blob: null, weeklyGoal: null });

const oneOf = <T extends string>(ids: readonly T[], value: unknown): T | null => (ids.includes(value as T) ? (value as T) : null);
const INTEREST_IDS = INTERESTS.map((i) => i.id);
const GOAL_IDS = GOALS.map((g) => g.id);
const EXPERIENCE_IDS = EXPERIENCE.map((e) => e.id);
const STYLE_IDS = STYLES.map((t) => t.id);
const ROLE_IDS = ROLES.map((r) => r.id);
const SUBJECT_IDS = SUBJECTS.map((x) => x.id);
const TEACHER_GOAL_IDS = TEACHER_GOALS.map((g) => g.id);

/** Anything read back from storage (or a restored backup) passes through here. */
export function cleanLearner(value: unknown): Learner | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, MAX_NAME) : '';
  if (!name) return null;
  const interests = Array.isArray(v.interests) ? v.interests.map((i) => oneOf(INTEREST_IDS, i)).filter((i): i is InterestId => i !== null) : [];
  const taught = Array.isArray(v.gradesTaught) ? v.gradesTaught.map((g) => oneOf(GRADES, g)).filter((g): g is Grade => g !== null) : [];
  return {
    // Profiles from before teachers could sign up are students.
    role: oneOf(ROLE_IDS, v.role) ?? 'student',
    subject: oneOf(SUBJECT_IDS, v.subject),
    gradesTaught: GRADES.filter((g) => taught.includes(g)),
    teacherGoal: oneOf(TEACHER_GOAL_IDS, v.teacherGoal),
    name,
    color: typeof v.color === 'string' && LEARNER_COLORS.includes(v.color) ? v.color : LEARNER_COLORS[0],
    grade: oneOf(GRADES, v.grade),
    interests: [...new Set(interests)].slice(0, MAX_INTERESTS),
    goal: oneOf(GOAL_IDS, v.goal),
    experience: oneOf(EXPERIENCE_IDS, v.experience),
    style: oneOf(STYLE_IDS, v.style),
    icon: oneOf(LEARNER_ICONS, typeof v.icon === 'string' && v.icon in LEGACY_ICONS ? LEGACY_ICONS[v.icon] : v.icon) ?? 'letter',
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

/** "Grades 9–11", "Grade 10", or nothing: the grades a teacher teaches, short enough for Pip. */
export function gradesTaughtLabel(grades: Grade[]) {
  const years = grades.filter((g) => g !== 'Other');
  if (!years.length) return '';
  if (years.length === 1) return `Grade ${years[0]}`;
  return `Grades ${years[0]}–${years[years.length - 1]}`;
}

/** What Pip is told about the learner: never more than they typed in here. */
export function learnerForPip(learner: Learner | null) {
  if (!learner) return undefined;
  if (learner.role === 'teacher') {
    const grades = gradesTaughtLabel(learner.gradesTaught);
    const subject = SUBJECTS.find((x) => x.id === learner.subject);
    return {
      name: learner.name,
      role: 'teacher' as const,
      ...(grades ? { grade: grades } : {}),
      ...(subject && subject.id !== 'other' ? { subject: subject.label } : {}),
      ...(learner.teacherGoal ? { goal: TEACHER_GOALS.find((g) => g.id === learner.teacherGoal)!.short } : {}),
      ...(learner.style ? { style: STYLES.find((t) => t.id === learner.style)!.forPip } : {}),
    };
  }
  return {
    name: learner.name,
    ...(learner.grade && learner.grade !== 'Other' ? { grade: `Grade ${learner.grade}` } : {}),
    ...(learner.interests.length ? { interests: learner.interests.map(interestLabel) } : {}),
    ...(learner.goal ? { goal: goalShort(learner.goal) } : {}),
    ...(learner.style ? { style: STYLES.find((t) => t.id === learner.style)!.forPip } : {}),
  };
}
