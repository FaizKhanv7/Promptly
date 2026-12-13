import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { MODULES, STEP_ORDER, XP, stepId, type StepId } from '../data/modules';
import { BADGES, type ModuleProgress } from '../data/badges';
import { accountStorageKey } from '../lib/accountStorage';
import { earnedOptionalXp, getLevel, isProAward, OPTIONAL_XP_MAX, PRO_XP_MAX, STANDARD_XP_MAX, type Level } from '../lib/level';
import { markStudyDay } from '../lib/studyDays';
import { TRAINING_CATEGORIES } from '../data/training';
import { COMPANION_UPDATED_EVENT, getMasteredCompanionCount } from '../lib/companion';
import { ARENA_SAVE_KEY, ARENA_UPDATED_EVENT } from '../arena/lib/saveEvents';
import { trainerLevel } from '../arena/data/pets';
import { PRO_PROGRESS_UPDATED_EVENT } from '../lib/proProgress';
import {
  BADGE_DATES_KEY, BONUS_XP_KEY, clearCourseSessions, COURSE_PROGRESS_KEY,
  decodeCourseProgress, DEVICE_PROGRESS_CHANGED, downloadBackupWithProgress, emptyCourseProgress,
  mergeCourseProgress, nextCourseGeneration, persistenceFailure, PRO_PROGRESS_KEY, replaceStorageEntries,
  saveCourseProgressWithStatus, withCourseStep, withQuizAttempt,
  type CourseProgress, type PersistenceStatus, type StepStatus,
} from '../lib/deviceData';
import type { QuizResponse } from '../components/lesson/QuizStep';

export type { QuizAttempt } from '../lib/deviceData';
export type XpCelebration = { id: string; amount: number; label: string };
type BonusXpAwards = Record<string, number>;
type WriteTarget = 'course' | 'optional' | 'badges' | 'pro';

type ProgressContextValue = {
  completedSteps: Set<string>;
  getStepStatus: (moduleId: string, step: StepId) => StepStatus;
  isStepComplete: (moduleId: string, step: StepId) => boolean;
  completeStep: (moduleId: string, step: StepId) => boolean;
  isModuleUnlocked: (moduleId: string) => boolean;
  quizAttempts: CourseProgress['quizzes'];
  quizHistory: CourseProgress['history'];
  submitQuiz: (moduleId: string, score: number, total: number, passingScore: number, responses?: QuizResponse[], testOut?: boolean) => boolean;
  xp: number;
  totalXpPossible: number;
  courseCompletion: number;
  bestAssessmentAccuracy: number | null;
  optionalXp: number;
  optionalXpMax: number;
  proXp: number;
  proXpMax: number;
  explorerXp: number;
  explorerLevel: ReturnType<typeof trainerLevel>;
  courseGeneration: number;
  persistenceStatus: PersistenceStatus;
  backupProgress: () => void;
  awardXp: (awardId: string, amount: number, label: string) => boolean;
  xpCelebration: XpCelebration | null;
  dismissXpCelebration: (id: string) => void;
  level: Level;
  moduleProgress: ModuleProgress;
  earnedBadgeIds: string[];
  badgeEarnedAt: Record<string, string>;
  resetProgress: () => void;
  resetProProgress: () => void;
};

function readRecord<T>(key: string, valid: (value: unknown) => value is T, storage = window.localStorage) {
  const raw: unknown = JSON.parse(storage.getItem(key) ?? '{}');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, T] => valid(entry[1])));
}

function readBonusXp(storage?: Storage) {
  return readRecord(BONUS_XP_KEY, (amount): amount is number =>
    typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0, storage);
}

function readBadgeDates() {
  return readRecord(BADGE_DATES_KEY, (date): date is string =>
    typeof date === 'string' && Number.isFinite(Date.parse(date)));
}

function readArenaProgress() {
  try {
    const arena = JSON.parse(window.localStorage.getItem(accountStorageKey(ARENA_SAVE_KEY)) ?? '{}');
    return {
      cleared: Array.isArray(arena?.cleared) ? arena.cleared.filter((id: unknown) => typeof id === 'string') as string[] : [],
      xp: typeof arena?.xp === 'number' && Number.isFinite(arena.xp) ? Math.max(0, arena.xp) : 0,
    };
  } catch { return { cleared: [], xp: 0 }; }
}

function readInitialProgress() {
  try {
    const raw = window.localStorage.getItem(COURSE_PROGRESS_KEY);
    return { progress: decodeCourseProgress(raw), status: 'saved' } as const;
  } catch { return { progress: emptyCourseProgress(), status: 'unavailable' } as const; }
}

function readOrEmpty<T>(read: () => Record<string, T>): Record<string, T> {
  try { return read(); } catch { return {}; }
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readInitialProgress);
  const [course, setCourse] = useState(initial.progress);
  const courseRef = useRef(course);
  const [bonusXp, setBonusXp] = useState<BonusXpAwards>(() => readOrEmpty(readBonusXp));
  const bonusRef = useRef(bonusXp);
  const [badgeEarnedAt, setBadgeEarnedAt] = useState(() => readOrEmpty(readBadgeDates));
  const dateRef = useRef(badgeEarnedAt);
  const [xpCelebration, setXpCelebration] = useState<XpCelebration | null>(null);
  const [writeStatus, setWriteStatus] = useState<Partial<Record<WriteTarget, PersistenceStatus>>>({ course: initial.status });
  const [arena, setArena] = useState(readArenaProgress);
  const [companionMasteredCount, setCompanionMasteredCount] = useState(() => getMasteredCompanionCount(TRAINING_CATEGORIES));

  function setStatus(target: WriteTarget, status: PersistenceStatus) {
    setWriteStatus((previous) => previous[target] === status ? previous : { ...previous, [target]: status });
  }

  function write(target: WriteTarget, persist: () => void) {
    setStatus(target, 'saving');
    try {
      persist();
      setStatus(target, 'saved');
      return true;
    } catch (error) {
      setStatus(target, persistenceFailure(error));
      return false;
    }
  }

  function adoptCourse(next: CourseProgress) {
    if (next.generation !== courseRef.current.generation) {
      try { clearCourseSessions(window.sessionStorage); } catch { /* Also invalidated by generation. */ }
      setXpCelebration(null);
    }
    if (JSON.stringify(next) !== JSON.stringify(courseRef.current)) {
      courseRef.current = next;
      setCourse(next);
    }
  }

  function commitCourse(candidate: CourseProgress) {
    setStatus('course', 'saving');
    const result = saveCourseProgressWithStatus(() => window.localStorage, candidate);
    adoptCourse(result.progress);
    setStatus('course', result.status);
    return result;
  }

  function adoptBonus(next: BonusXpAwards) {
    bonusRef.current = next;
    setBonusXp(next);
  }

  function adoptDates(next: Record<string, string>) {
    dateRef.current = next;
    setBadgeEarnedAt(next);
  }

  useEffect(() => {
    const refreshOtherProgress = () => {
      setArena(readArenaProgress());
      setCompanionMasteredCount(getMasteredCompanionCount(TRAINING_CATEGORIES));
    };
    const synchronize = (event: StorageEvent) => {
      if (event.key === COURSE_PROGRESS_KEY || event.key === null) {
        try {
          // The event may carry a concurrent write already replaced on disk.
          const incoming = decodeCourseProgress(event.newValue);
          commitCourse(mergeCourseProgress(courseRef.current, incoming));
        } catch { setStatus('course', 'unavailable'); }
      }
      if (event.key === BONUS_XP_KEY || event.key === null) adoptBonus(readOrEmpty(readBonusXp));
      if (event.key === BADGE_DATES_KEY || event.key === null) adoptDates(readOrEmpty(readBadgeDates));
      refreshOtherProgress();
    };
    const replace = () => {
      const replacement = readInitialProgress();
      if (replacement.status === 'saved') {
        adoptCourse(mergeCourseProgress(courseRef.current, replacement.progress));
        adoptBonus(readOrEmpty(readBonusXp));
        adoptDates(readOrEmpty(readBadgeDates));
        setStatus('course', 'saved');
        setStatus('optional', 'saved');
        setStatus('badges', 'saved');
        setStatus('pro', 'saved');
      }
      refreshOtherProgress();
    };
    window.addEventListener('storage', synchronize);
    window.addEventListener(DEVICE_PROGRESS_CHANGED, replace);
    window.addEventListener(COMPANION_UPDATED_EVENT, refreshOtherProgress);
    window.addEventListener(ARENA_UPDATED_EVENT, refreshOtherProgress);
    return () => {
      window.removeEventListener('storage', synchronize);
      window.removeEventListener(DEVICE_PROGRESS_CHANGED, replace);
      window.removeEventListener(COMPANION_UPDATED_EVENT, refreshOtherProgress);
      window.removeEventListener(ARENA_UPDATED_EVENT, refreshOtherProgress);
    };
    // The listeners use refs for the latest in-memory progress and write state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completedSteps = new Set(course.steps);
  const getStepStatus = (moduleId: string, step: StepId) => course.stepStatuses[stepId(moduleId, step)] ?? 'pending';
  const isStepComplete = (moduleId: string, step: StepId) => getStepStatus(moduleId, step) !== 'pending';
  const isModuleUnlocked = (moduleId: string) => STEP_ORDER.every((step) => step === 'quiz' || isStepComplete(moduleId, step));

  function completeStep(moduleId: string, step: StepId) {
    const previous = courseRef.current;
    const id = stepId(moduleId, step);
    if (previous.steps.includes(id)) return false;
    const { progress } = commitCourse(withCourseStep(previous, moduleId, step));
    if (progress.generation !== previous.generation || !progress.steps.includes(id)) return false;
    markStudyDay();
    setXpCelebration({ id: `${id}-${Date.now()}`, amount: XP[step], label: 'Lesson complete' });
    return true;
  }

  function submitQuiz(moduleId: string, score: number, total: number, _passingScore: number, responses?: QuizResponse[], testOut = false) {
    const threshold = MODULES.find((module) => module.id === moduleId)?.steps.quiz.passingScore;
    if (threshold === undefined || !Number.isSafeInteger(score) || !Number.isSafeInteger(total) ||
        total < 1 || score < 0 || score > total) return false;
    const previous = courseRef.current;
    const passed = score / total >= threshold;
    const attempt = { moduleId, score, total, passed, responses, attemptedAt: new Date().toISOString(), id: crypto.randomUUID() };
    const { progress } = commitCourse(withQuizAttempt(previous, attempt, testOut));
    if (progress.generation !== previous.generation) return false;
    markStudyDay();
    const newSteps = STEP_ORDER.filter((step) => progress.steps.includes(stepId(moduleId, step)) &&
      !previous.steps.includes(stepId(moduleId, step)));
    if (passed && newSteps.length) {
      const mastered = STEP_ORDER.every((step) => progress.steps.includes(stepId(moduleId, step)));
      setXpCelebration({
        id: attempt.id,
        amount: newSteps.reduce((sum, step) => sum + XP[step], 0) + (mastered ? XP.moduleBonus : 0),
        label: testOut ? 'Tested out! Module mastered' : mastered ? 'Module mastered!' : 'Quiz passed',
      });
    }
    return passed;
  }

  function awardXp(awardId: string, amount: number, label: string) {
    if (!Number.isSafeInteger(amount) || amount <= 0 || Object.hasOwn(bonusRef.current, awardId)) return false;
    let next = { ...bonusRef.current, [awardId]: amount };
    let duplicate = false;
    write('optional', () => {
      const saved = readBonusXp();
      duplicate = Object.hasOwn(saved, awardId);
      next = duplicate ? { ...next, ...saved } : { ...saved, ...next };
      window.localStorage.setItem(BONUS_XP_KEY, JSON.stringify(next));
    });
    adoptBonus(next);
    if (duplicate) return false;
    markStudyDay();
    setXpCelebration({ id: `${awardId}-${Date.now()}`, amount, label });
    return true;
  }

  const moduleProgress: ModuleProgress = {};
  let xp = 0;
  let courseSteps = 0;
  for (const module of MODULES) {
    const steps = STEP_ORDER.filter((step) => isStepComplete(module.id, step) &&
      (step !== 'quiz' || course.quizzes[module.id]?.passed));
    const isComplete = steps.length === STEP_ORDER.length;
    moduleProgress[module.id] = { completed: steps.length, total: STEP_ORDER.length,
      percent: Math.round(steps.length / STEP_ORDER.length * 100), isComplete };
    courseSteps += steps.length;
    xp += steps.reduce((sum, step) => sum + XP[step], 0) + (isComplete ? XP.moduleBonus : 0);
  }

  const assessed = Object.values(course.quizzes);
  const earnedBadgeIds = BADGES.filter((badge) => badge.check({
    completedSteps, moduleProgress, companionMasteredCount, arenaCleared: arena.cleared,
  })).map(({ id }) => id);
  const earnedSignature = earnedBadgeIds.join(',');
  useEffect(() => {
    const newlyEarned = earnedBadgeIds.filter((id) => !dateRef.current[id]);
    if (!newlyEarned.length) return;
    const now = new Date().toISOString();
    const next = { ...dateRef.current, ...Object.fromEntries(newlyEarned.map((id) => [id, now])) };
    write('badges', () => window.localStorage.setItem(BADGE_DATES_KEY, JSON.stringify(next)));
    adoptDates(next);
    // Only changes in earned badges require a timestamp write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [earnedSignature]);

  function resetProgress() {
    const stored = readInitialProgress();
    const generation = nextCourseGeneration(Math.max(courseRef.current.generation, stored.progress.generation));
    const result = commitCourse(emptyCourseProgress(generation));
    if (result.progress.generation !== generation) return;
    const retained = Object.fromEntries(Object.entries(dateRef.current).filter(([id]) =>
      id === 'model-trainer' || id === 'glitch-buster'));
    write('badges', () => window.localStorage.setItem(BADGE_DATES_KEY, JSON.stringify(retained)));
    adoptDates(retained);
  }

  function resetProProgress() {
    let remaining = Object.fromEntries(Object.entries(bonusRef.current).filter(([id]) => !isProAward(id)));
    const saved = write('pro', () => {
      const storage = window.localStorage;
      remaining = Object.fromEntries(Object.entries({ ...readBonusXp(), ...bonusRef.current }).filter(([id]) => !isProAward(id)));
      const keys = [BONUS_XP_KEY, PRO_PROGRESS_KEY, accountStorageKey('promptly-neural-lab-v1')];
      const before = Object.fromEntries(keys.flatMap((key) => {
        const value = storage.getItem(key);
        return value === null ? [] : [[key, value]];
      }));
      replaceStorageEntries(storage, before, { [BONUS_XP_KEY]: JSON.stringify(remaining) });
      window.dispatchEvent(new Event(PRO_PROGRESS_UPDATED_EVENT));
    });
    if (saved) adoptBonus(remaining);
  }

  function backupProgress() {
    const error = downloadBackupWithProgress({
      [COURSE_PROGRESS_KEY]: JSON.stringify(courseRef.current),
      [BONUS_XP_KEY]: JSON.stringify(bonusRef.current),
      [BADGE_DATES_KEY]: JSON.stringify(dateRef.current),
    });
    if (error) window.alert(error);
  }

  const statuses = Object.values(writeStatus);
  const persistenceStatus = (['unavailable', 'unsaved', 'saving', 'saved'] as const).find((status) =>
    statuses.includes(status)) ?? 'saved';

  return <ProgressContext.Provider value={{
    completedSteps, getStepStatus, isStepComplete, completeStep, isModuleUnlocked,
    quizAttempts: course.quizzes, quizHistory: course.history, submitQuiz, xp, totalXpPossible: STANDARD_XP_MAX,
    courseCompletion: Math.round(courseSteps / (MODULES.length * STEP_ORDER.length) * 100),
    bestAssessmentAccuracy: assessed.length
      ? Math.round(assessed.reduce((sum, attempt) => sum + attempt.score / attempt.total, 0) / assessed.length * 100)
      : null,
    optionalXp: earnedOptionalXp(bonusXp), optionalXpMax: OPTIONAL_XP_MAX,
    proXp: earnedOptionalXp(bonusXp, true), proXpMax: PRO_XP_MAX,
    explorerXp: arena.xp, explorerLevel: trainerLevel(arena.xp),
    courseGeneration: course.generation, persistenceStatus, backupProgress,
    awardXp, xpCelebration, dismissXpCelebration: (id) => setXpCelebration((current) => current?.id === id ? null : current),
    level: getLevel(MODULES.filter(({ id }) => moduleProgress[id].isComplete).map(({ id }) => id)),
    moduleProgress, earnedBadgeIds, badgeEarnedAt, resetProgress, resetProProgress,
  }}>{children}</ProgressContext.Provider>;
}

export function courseProgressMeters(progress: ProgressContextValue) {
  const { xp, totalXpPossible, courseCompletion, bestAssessmentAccuracy, optionalXp,
    optionalXpMax, explorerXp, explorerLevel } = progress;
  return [
    { label: 'Standard course completion', percent: courseCompletion, detail: `${courseCompletion}% of course requirements met` },
    { label: 'Standard course XP', percent: xp / totalXpPossible * 100, detail: `${xp} / ${totalXpPossible} XP` },
    { label: 'Best assessment accuracy', percent: bestAssessmentAccuracy, detail: bestAssessmentAccuracy === null
      ? 'No quizzes attempted yet' : `${bestAssessmentAccuracy}% average across each module’s best attempt` },
    { label: 'Optional labs, Pro and challenges', percent: optionalXp / optionalXpMax * 100, detail: `${optionalXp} / ${optionalXpMax} XP` },
    { label: 'Driftfall Explorer XP', percent: explorerLevel.needed ? explorerLevel.into / explorerLevel.needed * 100 : 100,
      detail: explorerLevel.needed
        ? `${explorerXp} XP · ${explorerLevel.into} / ${explorerLevel.needed} XP toward level ${explorerLevel.level + 1}`
        : `${explorerXp} XP · maximum Explorer level` },
  ];
}

export function useCourseGeneration() {
  return useContext(ProgressContext)?.courseGeneration ?? 0;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within a ProgressProvider');
  return ctx;
}
