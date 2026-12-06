import { useEffect } from 'react';
import { accountStorageKey } from '../lib/accountStorage';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Brain, Wrench, Scale, Globe, Palette, Rocket, Leaf, Undo2, Zap } from 'lucide-react';
import { useLearner } from '../lib/useLearner';
import { MODULES, getModule, XP, STEP_ORDER, STEP_LABELS, type StepId } from '../data/modules';
import { useProgress } from '../context/ProgressContext';
import StepSidebar from '../components/lesson/StepSidebar';
import ArticleStep from '../components/lesson/ArticleStep';
import FlashcardsStep from '../components/lesson/FlashcardsStep';
import VideoStep from '../components/lesson/VideoStep';
import GameStep from '../components/lesson/GameStep';
import BlastGame from '../components/lesson/BlastGame';
import LiveRaceGame from '../components/lesson/LiveRaceGame';
import MatchRaceGame from '../components/lesson/MatchRaceGame';
import RoyaleGame from '../components/lesson/RoyaleGame';
import GameModeSelect, { GAME_MODES, type GameMode } from '../components/lesson/GameModeSelect';
import QuizStep from '../components/lesson/QuizStep';
import GoDeeper from '../components/lesson/GoDeeper';

const ICONS = { brain: Brain, wrench: Wrench, scale: Scale, globe: Globe, palette: Palette, rocket: Rocket, leaf: Leaf };

export default function ModulePage() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const mod = moduleId ? getModule(moduleId) : undefined;
  const { isStepComplete, completeStep, isModuleUnlocked, quizAttempts, submitQuiz, moduleProgress } = useProgress();
  const learner = useLearner();
  // The current step and game mode live in the URL (?step=game&mode=blast), not
  // in component state. State here used to be reset to "article" whenever the
  // page remounted (e.g. after a tab refocus triggered an auth refresh), and it
  // was lost on refresh and ignored by the back button. The URL survives all of
  // that and makes every screen linkable.
  const [searchParams, setSearchParams] = useSearchParams();
  const stepParam = searchParams.get('step');
  const currentStep: StepId = (STEP_ORDER as string[]).includes(stepParam ?? '') ? (stepParam as StepId) : 'article';
  const modeParam = searchParams.get('mode');
  const gameMode: GameMode | null = currentStep === 'game' && (GAME_MODES as string[]).includes(modeParam ?? '') ? (modeParam as GameMode) : null;

  // Remember the last lesson so the dashboard and home page can resume it.
  useEffect(() => {
    if (!mod) return;
    try {
      localStorage.setItem(accountStorageKey('promptly-last-lesson'), JSON.stringify({ moduleId: mod.id, step: currentStep }));
    } catch {
      // Storage blocked: resuming just won't work.
    }
  }, [mod, currentStep]);

  const setGameMode = (mode: GameMode | null) => setSearchParams(mode ? { step: 'game', mode } : { step: 'game' });

  const goToStep = (step: StepId) => {
    setSearchParams(step === 'article' ? {} : { step });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!mod) {
    return (
      <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-white/70">That module doesn’t exist.</p>
          <Link to="/modules" className="text-sky-400 text-sm mt-4 inline-block">
            ← Back to modules
          </Link>
        </div>
      </section>
    );
  }

  const Icon = ICONS[mod.icon];
  const progress = moduleProgress[mod.id];
  const modIndex = MODULES.findIndex((m) => m.id === mod.id);
  const nextModule = MODULES[modIndex + 1];
  const stepsDone = isModuleUnlocked(mod.id);
  // Learners who said they already use AI a lot may skip ahead: pass the quiz
  // first and the other four steps count as done.
  const canTestOut = learner?.experience === 'lots' && !stepsDone && !progress?.isComplete;
  const quizUnlocked = stepsDone || canTestOut;
  const bestAttempt = quizAttempts[mod.id];

  const stepComplete = (step: StepId) => isStepComplete(mod.id, step);
  const nextStep = STEP_ORDER[STEP_ORDER.indexOf(currentStep) + 1];
  const nextStepLocked = nextStep === 'quiz' && !quizUnlocked;
  // Steps that finish with their own "continue" action use this, so the
  // user doesn't have to finish a step and then go find the Next button.
  const goNext = nextStep && !nextStepLocked ? () => goToStep(nextStep) : undefined;
  const nextLabel = nextStep ? STEP_LABELS[nextStep] : undefined;
  const xpEarned = STEP_ORDER.reduce((sum, step) => sum + (stepComplete(step) ? XP[step] : 0), 0) + (progress?.isComplete ? XP.moduleBonus : 0);

  return (
    <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <Link to="/modules" className="inline-flex items-center gap-1.5 text-white/50 hover:text-white text-xs mb-6 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          All modules
        </Link>

        <div className="flex items-center gap-2 mb-2">
          <Icon className="w-4 h-4 text-sky-300 shrink-0" strokeWidth={1.5} />
          <div>
            <h1 className="text-white text-2xl sm:text-3xl font-light">{mod.title}</h1>
            <p className="text-white/40 text-sm mt-1">{mod.tagline}</p>
          </div>
        </div>

        {progress?.isComplete && (
          <div className="mt-4 border-l-2 border-sky-400/30 pl-4 py-1 text-sm text-sky-300 max-w-xl">
            Module complete. Its badge is now on your dashboard.
          </div>
        )}

        {canTestOut && currentStep !== 'quiz' && (
          <div className="mt-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#BBF7D2] bg-[#F0FDF5] px-5 py-4">
            <p className="flex items-start gap-2.5 text-sm text-[#0F5230]">
              <Zap className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
              <span><strong className="font-semibold">Already know this?</strong> Test out: pass the quiz now and the other four steps count as done.</span>
            </p>
            <button type="button" onClick={() => goToStep('quiz')} className="keep-white rounded-full bg-[#241814] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D2C24]">
              Take the quiz now
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-col md:flex-row gap-6 md:gap-8">
          <div data-tour="module-steps" className="md:flex-none">
          <StepSidebar
            moduleTitle={mod.title}
            ModuleIcon={Icon}
            currentStep={currentStep}
            onSelectStep={goToStep}
            isStepComplete={stepComplete}
            isQuizUnlocked={quizUnlocked}
            completedCount={progress?.completed ?? 0}
            xpEarned={xpEarned}
          />
          </div>

          <div data-tour="module-content" className="flex-1 min-w-0">
            {/* Keyed by module so moving to the next module remounts these:
                otherwise the old card index can point past the new deck,
                and article audio keeps reading the previous module. */}
            {currentStep === 'article' && (
              <ArticleStep
                key={mod.id}
                moduleId={mod.id}
                sections={mod.steps.article.sections}
                complete={stepComplete('article')}
                onComplete={() => completeStep(mod.id, 'article')}
                onNext={goNext}
                nextLabel={nextLabel}
              />
            )}
            {currentStep === 'flashcards' && (
              <FlashcardsStep
                key={mod.id}
                cards={mod.steps.flashcards.cards}
                complete={stepComplete('flashcards')}
                onComplete={() => completeStep(mod.id, 'flashcards')}
                onNext={goNext}
                nextLabel={nextLabel}
              />
            )}
            {currentStep === 'video' && (
              <VideoStep
                title={mod.steps.video.title}
                embedUrl={mod.steps.video.embedUrl}
                description={mod.steps.video.description}
                complete={stepComplete('video')}
                onComplete={() => completeStep(mod.id, 'video')}
              />
            )}
            {currentStep === 'game' && gameMode === null && <GameModeSelect onSelect={setGameMode} />}
            {currentStep === 'game' && gameMode !== null && (
              <button
                type="button"
                onClick={() => setGameMode(null)}
                className="inline-flex items-center gap-1.5 text-white/40 hover:text-white text-xs mb-5 transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Choose a different mode
              </button>
            )}
            {currentStep === 'game' && gameMode === 'sort' && (
              <GameStep
                module={mod}
                complete={stepComplete('game')}
                onComplete={() => completeStep(mod.id, 'game')}
              />
            )}
            {currentStep === 'game' && gameMode === 'blast' && (
              <BlastGame
                module={mod}
                complete={stepComplete('game')}
                onComplete={() => completeStep(mod.id, 'game')}
                onExit={() => setGameMode(null)}
              />
            )}
            {currentStep === 'game' && gameMode === 'live' && (
              <LiveRaceGame
                module={mod}
                complete={stepComplete('game')}
                onComplete={() => completeStep(mod.id, 'game')}
              />
            )}
            {currentStep === 'game' && gameMode === 'match' && (
              <MatchRaceGame
                module={mod}
                complete={stepComplete('game')}
                onComplete={() => completeStep(mod.id, 'game')}
              />
            )}
            {currentStep === 'game' && gameMode === 'royale' && (
              <RoyaleGame
                module={mod}
                complete={stepComplete('game')}
                onComplete={() => completeStep(mod.id, 'game')}
              />
            )}
            {currentStep === 'quiz' && (
              <QuizStep
                module={mod}
                passingScore={mod.steps.quiz.passingScore}
                unlocked={quizUnlocked}
                bestAttempt={bestAttempt}
                onSubmit={(score, total, responses) => submitQuiz(mod.id, score, total, mod.steps.quiz.passingScore, responses, canTestOut)}
              />
            )}

            {nextStep && (
              <div className="mt-10 flex items-center justify-end gap-3">
                {nextStepLocked && <p className="text-white/40 text-xs">Finish the first four steps to unlock the quiz.</p>}
                <button
                  type="button"
                  onClick={() => goToStep(nextStep)}
                  disabled={nextStepLocked}
                  className="inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full border border-white/15 text-white/80 hover:text-white hover:border-white/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next: {STEP_LABELS[nextStep]}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <GoDeeper moduleId={mod.id} />

        <div className="mt-10 flex justify-between items-center">
          <Link to="/dashboard" className="text-white/50 hover:text-white text-sm transition-colors">
            View my dashboard
          </Link>
          {nextModule && (
            <Link
              to={`/modules/${nextModule.id}`}
              className="inline-flex items-center gap-2 text-sky-300 hover:text-sky-200 text-sm transition-colors"
            >
              Next: {nextModule.title}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
