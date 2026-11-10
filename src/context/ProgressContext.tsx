import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MODULES, STEP_ORDER, XP, stepId, type StepId } from '../data/modules';
import { BADGES, type ModuleProgress } from '../data/badges';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import { accountStorageKey } from '../lib/accountStorage';
import { getLevel, type Level } from '../lib/level';
import { TRAINING_CATEGORIES } from '../data/training';
import { COMPANION_UPDATED_EVENT, getMasteredCompanionCount } from '../lib/companion';
import { ARENA_SAVE_KEY, ARENA_UPDATED_EVENT } from '../arena/lib/saveEvents';
import type { QuizResponse } from '../components/lesson/QuizStep';

const BADGE_DATES_STORAGE_KEY = 'neuron-badge-dates-v1';
const BONUS_XP_STORAGE_KEY = 'neuron-bonus-xp-v1';
const GUEST_PROGRESS_KEY = 'promptly-guest-progress-v1';

export type XpCelebration = { id: string; amount: number; label: string };
type BonusXpAwards = Record<string, number>;

export type QuizAttempt = { score: number; total: number; passed: boolean; attemptedAt: string };
type QuizAttempts = Record<string, QuizAttempt>; // keyed by moduleId, latest passing (or latest) attempt

type ProgressContextValue = {
  completedSteps: Set<string>;
  isStepComplete: (moduleId: string, step: StepId) => boolean;
  completeStep: (moduleId: string, step: StepId) => boolean;
  isModuleUnlocked: (moduleId: string) => boolean; // quiz gate: other 4 steps done
  quizAttempts: QuizAttempts;
  submitQuiz: (moduleId: string, score: number, total: number, passingScore: number, responses?: QuizResponse[]) => boolean;
  xp: number;
  totalXpPossible: number;
  /** Awards one-time XP for an activity outside the five module steps. */
  awardXp: (awardId: string, amount: number, label: string) => boolean;
  xpCelebration: XpCelebration | null;
  dismissXpCelebration: (id: string) => void;
  level: Level;
  moduleProgress: ModuleProgress;
  earnedBadgeIds: string[];
  /** First-earned ISO timestamp per badge id, recorded the moment each badge's check first passes. */
  badgeEarnedAt: Record<string, string>;
  resetProgress: () => void;
  syncState: 'local' | 'syncing' | 'synced' | 'error';
};

function readArenaCleared(): string[] {
  try {
    const raw = window.localStorage.getItem(accountStorageKey(ARENA_SAVE_KEY));
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed?.cleared) ? parsed.cleared.filter((x: unknown) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadBadgeDates(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(accountStorageKey(BADGE_DATES_STORAGE_KEY));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function loadBonusXp(): BonusXpAwards {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(accountStorageKey(BONUS_XP_STORAGE_KEY));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    const awards: BonusXpAwards = {};
    for (const [id, amount] of Object.entries(parsed)) {
      if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) awards[id] = amount;
    }
    return awards;
  } catch {
    return {};
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [guestSave] = useState(() => {
    if (user) return { steps: [], quizzes: {} };
    try {
      const value = JSON.parse(localStorage.getItem(accountStorageKey(GUEST_PROGRESS_KEY)) || '{}');
      const validSteps = new Set(MODULES.flatMap(m => STEP_ORDER.map(s => stepId(m.id, s))));
      return { steps: Array.isArray(value.steps) ? value.steps.filter((id: unknown) => typeof id === 'string' && validSteps.has(id)) : [], quizzes: value.quizzes && typeof value.quizzes === 'object' ? value.quizzes : {} };
    } catch { return { steps: [], quizzes: {} }; }
  });
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(() => new Set(guestSave.steps));
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempts>(guestSave.quizzes);
  const [bonusXp, setBonusXp] = useState<BonusXpAwards>(loadBonusXp);
  const [xpCelebration, setXpCelebration] = useState<XpCelebration | null>(null);
  const [syncState, setSyncState] = useState<'local' | 'syncing' | 'synced' | 'error'>(user ? 'syncing' : 'local');
  useEffect(() => {
    if (user) return;
    try { localStorage.setItem(accountStorageKey(GUEST_PROGRESS_KEY), JSON.stringify({ steps: [...completedSteps], quizzes: quizAttempts })); } catch { /* Optional device persistence. */ }
  }, [completedSteps, quizAttempts, user]);

  // Companion training state lives in its own localStorage keys (see
  // lib/companion.ts), written directly by the Companion page rather than
  // through this context. So this listens for its "something changed"
  // event to know when to re-derive companionMasteredCount below, instead
  // of that value silently going stale until some unrelated state change
  // happened to re-render this provider.
  const [companionVersion, setCompanionVersion] = useState(0);
  useEffect(() => {
    const bump = () => setCompanionVersion((v) => v + 1);
    window.addEventListener(COMPANION_UPDATED_EVENT, bump);
    window.addEventListener(ARENA_UPDATED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(COMPANION_UPDATED_EVENT, bump);
      window.removeEventListener(ARENA_UPDATED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);
  const companionMasteredCount = useMemo(
    () => getMasteredCompanionCount(TRAINING_CATEGORIES),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [companionVersion],
  );

  // The arena keeps its own save; badges only need which enemies it has beaten.
  const arenaCleared = useMemo(
    () => readArenaCleared(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [companionVersion],
  );

  useEffect(() => {
    window.localStorage.setItem(accountStorageKey(BONUS_XP_STORAGE_KEY), JSON.stringify(bonusXp));
  }, [bonusXp]);

  // Signed-in lesson progress comes only from this account's Supabase rows.
  // Browser caches from older versions must never be uploaded to a new account.
  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    setSyncState('syncing');

    (async () => {
      const [{ data: stepRows, error: stepErr }, { data: quizRows, error: quizErr }] = await Promise.all([
        supabase.from('step_completions').select('step_id').eq('user_id', user.id),
        supabase
          .from('quiz_attempts')
          .select('module_id, score, total, passed, attempted_at')
          .eq('user_id', user.id)
          .order('attempted_at', { ascending: true }),
      ]);

      if (cancelled) return;
      if (stepErr || quizErr) {
        if (stepErr) console.error('Failed to load step completions from Supabase', stepErr);
        if (quizErr) console.error('Failed to load quiz attempts from Supabase', quizErr);
        setSyncState('error');
        return;
      }

      const remoteSteps = new Set((stepRows ?? []).map((row) => row.step_id as string));

      const remoteQuiz: QuizAttempts = {};
      for (const row of quizRows ?? []) {
        remoteQuiz[row.module_id as string] = {
          score: row.score as number,
          total: row.total as number,
          passed: row.passed as boolean,
          attemptedAt: row.attempted_at as string,
        };
      }
      // Keep steps completed while the request was in flight.
      setCompletedSteps((current) => new Set([...remoteSteps, ...current]));
      setQuizAttempts((current) => ({ ...remoteQuiz, ...current }));
      setSyncState('synced');
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const isStepComplete = (moduleId: string, step: StepId) => completedSteps.has(stepId(moduleId, step));

  const completeStep = (moduleId: string, step: StepId) => {
    const id = stepId(moduleId, step);
    if (completedSteps.has(id)) return false;

    const completesModule =
      step === 'quiz' &&
      (['article', 'flashcards', 'video', 'game'] as StepId[]).every((previousStep) => completedSteps.has(stepId(moduleId, previousStep)));

    setCompletedSteps((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);

      if (supabase && user) {
        supabase
          .from('step_completions')
          .upsert({ user_id: user.id, step_id: id, module_id: moduleId })
          .then(({ error }) => {
            if (error) console.error('Failed to sync step completion to Supabase', error);
          });
      }

      return next;
    });

    setXpCelebration({
      id: `${id}-${Date.now()}`,
      amount: XP[step] + (completesModule ? XP.moduleBonus : 0),
      label: completesModule ? 'Module mastered!' : `${step === 'quiz' ? 'Quiz passed' : 'Lesson complete'}`,
    });
    return true;
  };

  const awardXp = (awardId: string, amount: number, label: string) => {
    if (amount <= 0 || bonusXp[awardId]) return false;

    setBonusXp((prev) => {
      if (prev[awardId]) return prev;
      return { ...prev, [awardId]: amount };
    });
    setXpCelebration({ id: `${awardId}-${Date.now()}`, amount, label });
    return true;
  };

  const dismissXpCelebration = (id: string) => {
    setXpCelebration((current) => (current?.id === id ? null : current));
  };

  const isModuleUnlocked = (moduleId: string) =>
    (['article', 'flashcards', 'video', 'game'] as StepId[]).every((s) => isStepComplete(moduleId, s));

  const submitQuiz = (moduleId: string, score: number, total: number, passingScore: number, responses: QuizResponse[] = []) => {
    const passed = total > 0 && score / total >= passingScore;
    const attempt: QuizAttempt = { score, total, passed, attemptedAt: new Date().toISOString() };

    setQuizAttempts((prev) => {
      const existing = prev[moduleId];
      if (existing) {
        // Keep whichever attempt is "better": a pass beats a fail; among
        // two passes or two fails, the higher score ratio wins.
        if (existing.passed && !passed) return prev;
        if (!existing.passed && passed) return { ...prev, [moduleId]: attempt };
        const existingRatio = existing.total > 0 ? existing.score / existing.total : 0;
        const newRatio = total > 0 ? score / total : 0;
        if (existingRatio >= newRatio) return prev;
      }
      return { ...prev, [moduleId]: attempt };
    });

    if (supabase && user) {
      supabase
        .from('quiz_attempts')
        .insert({ user_id: user.id, module_id: moduleId, score, total, passed })
        .then(({ error }) => {
          if (error) console.error('Failed to sync quiz attempt to Supabase', error);
        });
      if (responses.length > 0) {
        supabase
          .from('quiz_question_attempts')
          .insert(
            responses.map((response) => ({
              user_id: user.id,
              module_id: moduleId,
              question_id: response.questionId,
              selected_index: response.selectedIndex,
              is_correct: response.isCorrect,
            })),
          )
          .then(({ error }) => {
            if (error) console.error('Failed to sync quiz question responses to Supabase', error);
          });
      }
    }

    if (passed) completeStep(moduleId, 'quiz');
    return passed;
  };

  const moduleProgress = useMemo<ModuleProgress>(() => {
    const result: ModuleProgress = {};
    for (const mod of MODULES) {
      const total = STEP_ORDER.length;
      const completed = STEP_ORDER.filter((s) => completedSteps.has(stepId(mod.id, s))).length;
      result[mod.id] = {
        completed,
        total,
        percent: total === 0 ? 0 : Math.round((completed / total) * 100),
        isComplete: completed === total,
      };
    }
    return result;
  }, [completedSteps]);

  const xp = useMemo(() => {
    let total = 0;
    for (const mod of MODULES) {
      for (const step of STEP_ORDER) {
        if (completedSteps.has(stepId(mod.id, step))) total += XP[step];
      }
      if (moduleProgress[mod.id]?.isComplete) total += XP.moduleBonus;
    }
    return total + Object.values(bonusXp).reduce((sum, amount) => sum + amount, 0);
  }, [completedSteps, moduleProgress, bonusXp]);

  const totalXpPossible = useMemo(
    () => MODULES.reduce((sum) => sum + STEP_ORDER.reduce((s, step) => s + XP[step], 0) + XP.moduleBonus, 0) + 50,
    [],
  );

  const level = useMemo<Level>(() => getLevel(xp), [xp]);

  const earnedBadgeIds = useMemo(
    () =>
      BADGES.filter((b) => b.check({ completedSteps, xp, moduleProgress, companionMasteredCount, arenaCleared })).map((b) => b.id),
    [completedSteps, xp, moduleProgress, companionMasteredCount, arenaCleared],
  );

  const [badgeEarnedAt, setBadgeEarnedAt] = useState<Record<string, string>>(loadBadgeDates);

  // Records the moment a badge first appears in earnedBadgeIds. A plain
  // derived boolean has no memory of "when", so this is the one place
  // that needs its own persisted state rather than being computed live.
  useEffect(() => {
    setBadgeEarnedAt((prev) => {
      const newlyEarned = earnedBadgeIds.filter((id) => !prev[id]);
      if (newlyEarned.length === 0) return prev;
      const next = { ...prev };
      const now = new Date().toISOString();
      for (const id of newlyEarned) next[id] = now;
      window.localStorage.setItem(accountStorageKey(BADGE_DATES_STORAGE_KEY), JSON.stringify(next));
      return next;
    });
  }, [earnedBadgeIds]);

  const resetProgress = () => {
    setCompletedSteps(new Set());
    setQuizAttempts({});
    setBonusXp({});
    setXpCelebration(null);
    setBadgeEarnedAt({});
    window.localStorage.removeItem(accountStorageKey(BADGE_DATES_STORAGE_KEY));
    window.localStorage.removeItem(accountStorageKey(BONUS_XP_STORAGE_KEY));
    if (supabase && user) {
      supabase
        .from('step_completions')
        .delete()
        .eq('user_id', user.id)
        .then(({ error }) => {
          if (error) console.error('Failed to reset step completions in Supabase', error);
        });
      supabase
        .from('quiz_attempts')
        .delete()
        .eq('user_id', user.id)
        .then(({ error }) => {
          if (error) console.error('Failed to reset quiz attempts in Supabase', error);
        });
    }
  };

  const value: ProgressContextValue = {
    completedSteps,
    isStepComplete,
    completeStep,
    isModuleUnlocked,
    quizAttempts,
    submitQuiz,
    xp,
    totalXpPossible,
    awardXp,
    xpCelebration,
    dismissXpCelebration,
    level,
    moduleProgress,
    earnedBadgeIds,
    badgeEarnedAt,
    resetProgress,
    syncState,
  };

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within a ProgressProvider');
  return ctx;
}
