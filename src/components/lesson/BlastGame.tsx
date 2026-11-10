import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, CheckCircle2, Circle, RotateCw, Pause, Play, Target, Star, XCircle, Zap, X } from 'lucide-react';
import type { GameCard, Module } from '../../data/modules';
import { getSource } from '../../data/sources';
import { getSortCards } from '../../lib/gameBanks';
import {
  BLAST_SECONDS,
  buildBlastQuestions,
  blastReducer,
  blastRemaining,
  blastStars,
  initialBlastState,
  type BlastAction,
  type BlastState,
} from '../../lib/gameLogic';
import { useAttempt } from '../../lib/useAttempt';
import BlastField from './BlastField';

/** One prompt at a time, four moving choices, and a deadline-based clock. */
export default function BlastGame({ module: mod, complete, onComplete, onExit }: { module: Module; complete: boolean; onComplete: () => void; onExit: () => void }) {
  const { attempt, progress: state, setProgress, newAttempt } = useAttempt<BlastState>(mod.id, 'sort', 'blast', initialBlastState);

  const dispatch = useCallback((action: BlastAction) => setProgress((s) => blastReducer(s, action)), [setProgress]);

  const bankCards = useMemo(() => getSortCards(mod, attempt.bank), [mod, attempt.bank]);
  const questions = useMemo(() => buildBlastQuestions(bankCards, attempt.seed).map((question, index) => ({
    prompt: `Which card belongs in “${question.answer.bucket}”?`,
    answerId: `${index}:${question.answer.id}`,
    choices: question.choices.map((card) => ({ ...card, id: `${index}:${card.id}` })),
  })), [bankCards, attempt.seed]);
  const cardById = useMemo(() => new Map(questions.flatMap((question) => question.choices).map((card) => [card.id, card])), [questions]);
  const answered = state.hit.length + state.wrong.length;
  const currentQuestion = questions[Math.min(answered, questions.length - 1)];
  const roundOrder = useMemo(() => currentQuestion?.choices.map((card) => card.id) ?? [], [currentQuestion]);

  // Leaving Blast (exit, another page, refresh) throws the round away: coming back always lands on
  // a fresh "ready" screen with a new shuffle. `fresh` keeps the stale saved round from flashing.
  const resetOnce = useRef(false);
  const [fresh, setFresh] = useState(state.status === 'ready');
  useEffect(() => {
    if (!resetOnce.current) {
      resetOnce.current = true;
      if (state.status !== 'ready') newAttempt();
    }
    setFresh(true);
    // Only once, for whatever was saved at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hiding the tab (or minimising) pauses; coming back shows "Paused" and waits for Resume.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') dispatch({ type: 'pause', now: Date.now() });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [dispatch]);

  // Time-up detection. One interval, only while playing; cleaned up on every state change/unmount.
  useEffect(() => {
    if (state.status !== 'playing') return;
    const id = window.setInterval(() => dispatch({ type: 'tick', now: Date.now() }), 250);
    return () => window.clearInterval(id);
  }, [state.status, dispatch]);

  // Escape toggles pause.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (state.status === 'playing') dispatch({ type: 'pause', now: Date.now() });
      else if (state.status === 'paused') dispatch({ type: 'resume', now: Date.now() });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.status, dispatch]);

  const start = () => {
    const order = questions.flatMap((question) => question.choices.map((card) => card.id));
    dispatch({ type: 'start', attemptId: `${attempt.bank}-${attempt.seed}`, bankId: attempt.bank, seed: attempt.seed, order, targets: questions.length, mode: 'prompt', now: Date.now() });
  };

  const blast = useCallback(
    (card: GameCard) => dispatch({ type: 'blast', id: card.id, correct: card.id === currentQuestion?.answerId, now: Date.now() }),
    [dispatch, currentQuestion],
  );


  const finishButton = (
    <button
      type="button"
      onClick={onComplete}
      disabled={complete}
      className={`inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full transition-colors ${
        complete ? 'blast-finish-complete cursor-default' : 'blast-primary'
      }`}
    >
      {complete ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
      {complete ? 'Mini-game complete' : 'Finish mini-game'}
    </button>
  );

  if (!fresh) return null;

  if (state.status !== 'ready' && state.mode !== 'prompt') {
    return <section className="blast-arena max-w-5xl p-5"><h2 className="text-2xl font-semibold">Blast has a new format</h2><p className="blast-muted mt-2 text-sm">Start a fresh round to play with moving answer choices.</p><button type="button" onClick={newAttempt} className="blast-primary mt-5 rounded-full px-5 py-2.5 text-sm">Start new Blast</button></section>;
  }

  // ── ready ──────────────────────────────────────────────────────────────
  if (state.status === 'ready') {
    return (
      <section className="blast-arena relative max-w-5xl p-2 sm:p-5">
        <div className="relative z-10">
          <div>
            <p className="blast-eyebrow mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]"><Crosshair className="h-3.5 w-3.5" /> Blast</p>
            <h2 className="max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">Find the answer. Pop the target.</h2>
            <p className="blast-muted mt-3 max-w-lg text-sm leading-relaxed">A prompt appears above moving answer targets. Hit the right one to score. A wrong shot costs one point and shows the answer.</p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs">
              <span className="blast-chip rounded-full px-3 py-2">{BLAST_SECONDS}s on the clock</span>
              <span className="blast-chip rounded-full px-3 py-2">{questions.length} prompts</span>
              <span className="blast-chip rounded-full px-3 py-2">4 moving choices</span>
              <span className="blast-chip rounded-full px-3 py-2">+1 right · −1 wrong</span>
            </div>
            <button type="button" onClick={start} className="blast-primary mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><Zap className="h-4 w-4" /> Start blasting</button>
          </div>
        </div>
      </section>
    );
  }

  // ── ended ──────────────────────────────────────────────────────────────
  if (state.status === 'ended') {
    const stars = blastStars(state);
    const cleared = state.endReason === 'cleared';
    const review = state.wrong.map((id) => {
      const index = Number(id.slice(0, id.indexOf(':')));
      return { chosen: cardById.get(id), question: questions[index] };
    }).filter((item) => item.chosen && item.question);
    return (
      <section className="blast-arena relative max-w-5xl p-2 sm:p-5">
        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <div className="flex justify-center gap-1 mb-3" aria-label={`${stars} of 3 stars`}>
            {[0, 1, 2].map((i) => (
              <Star key={i} className={`w-6 h-6 ${i < stars ? 'text-amber-500 fill-amber-500' : 'blast-muted'}`} strokeWidth={1.5} />
            ))}
          </div>
          <p className="blast-accent text-xs font-semibold uppercase tracking-[0.2em] mb-2">{cleared ? 'Round complete' : 'Time up'}</p>
          <p className="text-4xl font-semibold mb-1">
            {state.hit.length}/{state.targets}
          </p>
          <p className="blast-muted text-sm mb-1">
            {state.score} points · best streak {state.bestStreak} · {state.wrong.length} wrong
          </p>
          {cleared && <p className="blast-muted text-xs mb-1">{Math.ceil(state.remainingMs / 1000)}s left on the clock</p>}

          {review.length > 0 && (
            <div className="blast-review text-left mt-6 rounded-2xl p-5">
              <p className="blast-accent text-xs font-semibold uppercase tracking-widest mb-3">Worth another look</p>
              <ul className="space-y-3">
                {review.map(({ chosen, question }) => (
                  <li key={chosen!.id} className="text-xs leading-relaxed">
                    <span>{question.prompt}</span>
                    <span className="blast-review-wrong block mt-0.5">You shot “{chosen!.text}”. The answer was “{cardById.get(question.answerId)?.text}”.</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={newAttempt}
              className="blast-secondary inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Play again with new cards
            </button>
            {cleared && finishButton}
          </div>
        </div>
      </section>
    );
  }

  // ── playing / paused ───────────────────────────────────────────────────
  const paused = state.status === 'paused';
  const last = state.lastId ? cardById.get(state.lastId) : undefined;
  const lastCorrect = !!state.lastId && state.hit.includes(state.lastId);
  const lastQuestion = state.lastId ? questions[Number(state.lastId.slice(0, state.lastId.indexOf(':')))] : undefined;
  const source = last?.sourceId ? getSource(last.sourceId) : undefined;
  const level = 1 + Math.floor(state.hit.length / 2);

  return (
    <section className="blast-arena blast-immersive fixed inset-0 z-[200] flex flex-col">
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-3 blast-bar border-b px-4 blast-divider sm:h-16 sm:px-8">
        <p className="flex items-center gap-2.5 text-base font-bold"><Target className="blast-accent h-5 w-5" /> Blast</p>
        <p className="hidden truncate text-sm font-semibold sm:block">{mod.title} Quiz</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => dispatch({ type: paused ? 'resume' : 'pause', now: Date.now() })}
            aria-label={paused ? 'Resume' : 'Pause'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors blast-iconbtn"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button type="button" onClick={onExit} aria-label="Exit Blast" className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors blast-iconbtn"><X className="h-5 w-5" /></button>
        </div>
      </header>
      <div className="relative z-10 shrink-0 px-4 py-3 text-center sm:px-10 sm:py-4">
        <p aria-live="polite" className="blast-question mx-auto max-w-5xl text-lg font-bold leading-snug sm:text-2xl">{currentQuestion?.prompt}</p>
      </div>
      <TimeBar state={state} />

      <div className="relative z-10 min-h-0 flex-1">
        <BlastField order={roundOrder} cardById={cardById} correctId={currentQuestion?.answerId ?? ''} hit={state.hit} wrong={state.wrong} onBlast={blast} disabled={paused} />
        <TimeNumber state={state} />

        <div className="pointer-events-none absolute bottom-3 left-4 z-20 w-40 text-xs font-bold sm:left-7 sm:w-52">
          <p className="flex justify-between blast-level"><span>Lvl {level}</span><span>{state.hit.length}/{state.targets}</span></p>
          <span className="blast-track mt-1.5 block h-2 overflow-hidden rounded-full"><span className="blast-level-fill block h-full rounded-full transition-[width] duration-300" style={{ width: `${(state.hit.length / Math.max(1, state.targets)) * 100}%` }} /></span>
        </div>
        <div className="pointer-events-none absolute bottom-3 right-4 z-20 w-40 text-right text-xs font-bold sm:right-7 sm:w-52">
          <p className="blast-muted">Streak</p>
          <span className="mt-1.5 flex gap-1" aria-label={`Streak ${state.streak}`}>
            {Array.from({ length: 10 }, (_, i) => <span key={i} className="blast-streak-seg" data-on={i < state.streak} />)}
          </span>
        </div>

        {last && !paused && (
          <div key={state.lastId} aria-live="polite" className={`blast-toast absolute left-1/2 top-2 z-30 w-[min(92%,34rem)] -translate-x-1/2 rounded-2xl border p-3 text-xs ${lastCorrect ? 'blast-feedback-correct' : 'blast-feedback-wrong'}`}>
            <span className="flex gap-2">
              {lastCorrect ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              <span>
                {lastCorrect ? '+1 point. ' : '−1 point. '}
                {lastCorrect ? last.why : `The answer was “${lastQuestion ? cardById.get(lastQuestion.answerId)?.text : ''}”. ${lastQuestion ? cardById.get(lastQuestion.answerId)?.why : ''}`}
                {source && (
                  <a href={source.url} target="_blank" rel="noreferrer" className="blast-accent block mt-1 underline">
                    Source: {source.title}
                  </a>
                )}
              </span>
            </span>
          </div>
        )}

        {paused && (
          <div role="dialog" aria-label="Game paused" className="blast-paused absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 p-6 text-center backdrop-blur-md">
            <Pause className="blast-accent h-8 w-8" strokeWidth={1.25} />
            <p className="text-xl font-semibold">Paused</p>
            <p className="blast-muted text-xs">Your round is saved. The clock is stopped.</p>
            <button
              type="button"
              autoFocus
              onClick={() => dispatch({ type: 'resume', now: Date.now() })}
              className="blast-primary mt-1 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <Play className="h-3.5 w-3.5" />
              Resume
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/** Re-renders every 100 ms while playing so the field itself never re-renders for the clock. */
function useRemainingMs(state: BlastState) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (state.status !== 'playing') return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [state.status]);
  return blastRemaining(state, state.status === 'playing' ? now : Date.now());
}

/** Thin bar under the question that fills as time runs out. */
function TimeBar({ state }: { state: BlastState }) {
  const ms = useRemainingMs(state);
  const elapsed = Math.max(0, Math.min(100, (1 - ms / state.totalMs) * 100));
  return (
    <div className="blast-timebar relative z-10 h-2 shrink-0" role="progressbar" aria-label="Time elapsed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(elapsed)}>
      <div className="blast-timebar-fill h-full" data-low={ms < 8000} style={{ width: `${elapsed}%` }} />
    </div>
  );
}

/** Big faded seconds counter at the top of the field. */
function TimeNumber({ state }: { state: BlastState }) {
  const ms = useRemainingMs(state);
  return <p className="blast-time-number pointer-events-none absolute left-1/2 top-2 z-0 -translate-x-1/2 text-3xl font-bold tabular-nums" data-low={ms < 8000} aria-hidden="true">{Math.ceil(ms / 1000)}</p>;
}
