import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Target, Timer, CheckCircle2, Circle, RotateCw, Pause, Play, Star, XCircle } from 'lucide-react';
import type { GameCard, Module } from '../../data/modules';
import { getSource } from '../../data/sources';
import { getSortCards } from '../../lib/gameBanks';
import {
  BLAST_MISS_PENALTY_MS,
  BLAST_SECONDS,
  blastLayout,
  blastReducer,
  blastRemaining,
  blastStars,
  initialBlastState,
  seededShuffle,
  mulberry32,
  type BlastAction,
  type BlastState,
} from '../../lib/gameLogic';
import { useAttempt } from '../../lib/useAttempt';

/**
 * Blast: clear every card that belongs to the target category before time runs
 * out. A wrong blast costs 2 seconds, so spamming doesn't work.
 *
 * Why this was rebuilt: the old component kept its whole round in local state of
 * a page that could be unmounted (a tab refocus remounted the module page), used
 * a chain of setTimeouts for the clock, ran per-bubble JS animations, never told
 * the player which category to blast, and "Play again" re-randomised everything.
 *
 * Now: all rules live in a pure reducer (lib/gameLogic.ts, unit-tested); the
 * clock is a deadline, not a tick count; hiding the tab pauses the round; the
 * attempt (question bank, shuffle, round state) is saved per tab and restored,
 * paused, after a remount or refresh; bubbles drift with CSS only.
 */
export default function BlastGame({ module: mod, complete, onComplete }: { module: Module; complete: boolean; onComplete: () => void }) {
  const target = mod.steps.game.blastTarget;
  const { attempt, progress: state, setProgress, newAttempt, restoredAt } = useAttempt<BlastState>(mod.id, 'sort', 'blast', initialBlastState);

  const dispatch = useCallback((action: BlastAction) => setProgress((s) => blastReducer(s, action)), [setProgress]);

  const cards = useMemo(() => getSortCards(mod, attempt.bank), [mod, attempt.bank]);
  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const targets = useMemo(() => cards.filter((c) => c.bucket === target).length, [cards, target]);

  // A reload/remount mid-round must never resume a live clock by itself.
  useEffect(() => {
    if (restoredAt !== null) dispatch({ type: 'restore', savedAt: restoredAt });
    // Only once, for the state restored at mount.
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
    const rand = mulberry32(attempt.seed);
    const order = seededShuffle(cards, rand).map((c) => c.id);
    dispatch({ type: 'start', attemptId: `${attempt.bank}-${attempt.seed}`, bankId: attempt.bank, seed: attempt.seed, order, targets, now: Date.now() });
  };

  const blast = useCallback(
    (card: GameCard) => dispatch({ type: 'blast', id: card.id, correct: card.bucket === target, now: Date.now() }),
    [dispatch, target],
  );

  const finishButton = (
    <button
      type="button"
      onClick={onComplete}
      disabled={complete}
      className={`inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full transition-colors ${
        complete ? 'bg-sky-400/10 border border-sky-400/40 text-sky-300 cursor-default' : 'bg-white text-black hover:bg-white/90'
      }`}
    >
      {complete ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
      {complete ? 'Mini-game complete' : 'Finish mini-game'}
    </button>
  );

  // ── ready ──────────────────────────────────────────────────────────────
  if (state.status === 'ready') {
    return (
      <div className="max-w-xl">
        <div className="border-t border-white/10 pt-8 text-center">
          <Target className="w-9 h-9 text-sky-300 mx-auto mb-4" strokeWidth={1.25} />
          <p className="text-white/50 text-xs uppercase tracking-widest mb-2">Your target</p>
          <p className="text-white text-xl font-normal mb-3">Blast every card that is “{target}”</p>
          <p className="text-white/50 text-xs mb-6 max-w-sm mx-auto leading-relaxed">
            {BLAST_SECONDS} seconds · {targets} correct target{targets === 1 ? '' : 's'} hidden among {cards.length - targets} decoys. A wrong blast costs {BLAST_MISS_PENALTY_MS / 1000} seconds.
          </p>
          <button type="button" onClick={start} className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-2.5 rounded-full hover:bg-white/90 transition-colors">
            Start
          </button>
        </div>
      </div>
    );
  }

  // ── ended ──────────────────────────────────────────────────────────────
  if (state.status === 'ended') {
    const stars = blastStars(state);
    const cleared = state.endReason === 'cleared';
    const missedTargets = state.order.map((id) => cardById.get(id)).filter((c): c is GameCard => !!c && c.bucket === target && !state.hit.includes(c.id));
    const wrongBlasts = state.wrong.map((id) => cardById.get(id)).filter((c): c is GameCard => !!c);
    const review = [...missedTargets.map((c) => ({ c, kind: 'missed' as const })), ...wrongBlasts.map((c) => ({ c, kind: 'wrong' as const }))];
    return (
      <div className="max-w-xl">
        <div className="border-t border-white/10 pt-8 text-center">
          <div className="flex justify-center gap-1 mb-3" aria-label={`${stars} of 3 stars`}>
            {[0, 1, 2].map((i) => (
              <Star key={i} className={`w-6 h-6 ${i < stars ? 'text-amber-300 fill-amber-300' : 'text-white/20'}`} strokeWidth={1.5} />
            ))}
          </div>
          <p className="text-white/40 text-xs uppercase tracking-widest mb-2">{cleared ? 'Cleared' : 'Time up'}</p>
          <p className="text-white text-3xl font-light mb-1">
            {state.hit.length}/{state.targets}
          </p>
          <p className="text-white/50 text-sm mb-1">
            {state.score} points · best streak {state.bestStreak} · {state.wrong.length} wrong
          </p>
          {cleared && <p className="text-white/40 text-xs mb-1">{Math.ceil(state.remainingMs / 1000)}s left on the clock</p>}

          {review.length > 0 && (
            <div className="text-left mt-6 rounded-xl border border-white/10 p-4">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Worth another look</p>
              <ul className="space-y-3">
                {review.map(({ c, kind }) => (
                  <li key={`${kind}-${c.id}`} className="text-xs leading-relaxed">
                    <span className="text-white/80">{c.text}</span>
                    <span className={`block mt-0.5 ${kind === 'missed' ? 'text-amber-200/80' : 'text-red-200/80'}`}>
                      {kind === 'missed' ? 'You missed this target' : `Not a “${target}” card; it is “${c.bucket}”`}. {c.why}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={newAttempt}
              className="inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:border-white/30 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Play again with new cards
            </button>
            {finishButton}
          </div>
        </div>
      </div>
    );
  }

  // ── playing / paused ───────────────────────────────────────────────────
  const paused = state.status === 'paused';
  const last = state.lastId ? cardById.get(state.lastId) : undefined;
  const lastCorrect = last ? last.bucket === target : false;
  const source = last?.sourceId ? getSource(last.sourceId) : undefined;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-white/70 text-sm font-light min-w-0">
          Blast every <span className="text-white font-normal">“{target}”</span> card
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <Clock state={state} />
          <button
            type="button"
            onClick={() => dispatch({ type: paused ? 'resume' : 'pause', now: Date.now() })}
            aria-label={paused ? 'Resume' : 'Pause'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-white/15 text-white/60 hover:text-white hover:border-white/30 transition-colors"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      <p className="text-white/40 text-xs mb-3" aria-live="polite">
        {state.hit.length}/{state.targets} cleared · {state.score} pts{state.streak > 1 ? ` · streak ${state.streak}` : ''}
      </p>

      <div className="relative rounded-2xl liquid-glass overflow-hidden min-h-[380px]">
        <Field order={state.order} cardById={cardById} seed={state.seed} hit={state.hit} wrong={state.wrong} onBlast={blast} disabled={paused} />
        {paused && (
          <div role="dialog" aria-label="Game paused" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 backdrop-blur-md text-center p-6">
            <Pause className="w-8 h-8 text-white/70" strokeWidth={1.25} />
            <p className="text-white text-lg font-normal">Paused</p>
            <p className="text-white/50 text-xs">Your round is saved. The clock is stopped.</p>
            <button
              type="button"
              autoFocus
              onClick={() => dispatch({ type: 'resume', now: Date.now() })}
              className="mt-1 inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-2.5 rounded-full hover:bg-white/90 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              Resume
            </button>
          </div>
        )}
      </div>

      <div aria-live="polite" className="min-h-[3.25rem]">
        {last && (
          <div className={`mt-3 rounded-xl p-3 text-xs flex gap-2 ${lastCorrect ? 'bg-emerald-400/10 text-emerald-200' : 'bg-red-400/10 text-red-200'}`}>
            {lastCorrect ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
            <span>
              {lastCorrect ? '' : `−${BLAST_MISS_PENALTY_MS / 1000}s. `}
              {last.why}
              {source && (
                <a href={source.url} target="_blank" rel="noreferrer" className="block mt-1 text-sky-300/80 hover:text-sky-200">
                  Source: {source.title}
                </a>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Countdown. Owns its own 100 ms re-render so the bubble field never re-renders for the clock. */
function Clock({ state }: { state: BlastState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (state.status !== 'playing') return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [state.status]);
  const ms = blastRemaining(state, state.status === 'playing' ? now : Date.now());
  const pct = Math.max(0, Math.min(100, (ms / state.totalMs) * 100));
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <span className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${ms < 8000 ? 'text-red-300' : 'text-white/60'}`}>
        <Timer className="w-3.5 h-3.5" />
        {Math.ceil(ms / 1000)}s
      </span>
      <span className="block w-20 h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
        <span className={`block h-full ${ms < 8000 ? 'bg-red-400/80' : 'bg-sky-400/70'}`} style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

/** The bubble grid. Memoised: it re-renders only when a bubble is blasted, never on clock ticks. */
const Field = memo(function Field({
  order,
  cardById,
  seed,
  hit,
  wrong,
  onBlast,
  disabled,
}: {
  order: string[];
  cardById: Map<string, GameCard>;
  seed: number;
  hit: string[];
  wrong: string[];
  onBlast: (card: GameCard) => void;
  disabled: boolean;
}) {
  const layout = useMemo(() => blastLayout(order, seed), [order, seed]);
  return (
    <div role="group" aria-label="Blast field" className="grid grid-cols-3 sm:grid-cols-4 gap-3 p-4 place-items-center">
      {layout.map((l) => {
        const card = cardById.get(l.id);
        if (!card) return null;
        const state = hit.includes(l.id) ? 'hit' : wrong.includes(l.id) ? 'wrong' : 'idle';
        return (
          <button
            key={l.id}
            type="button"
            disabled={disabled || state !== 'idle'}
            onClick={() => onBlast(card)}
            data-state={state}
            aria-label={card.text}
            className={`blast-bubble rounded-full border flex items-center justify-center text-center p-2 transition-colors ${
              state === 'wrong' ? 'border-red-400/60 bg-red-400/15' : 'border-sky-400/30 bg-sky-400/10 hover:bg-sky-400/20 hover:border-sky-400/50'
            }`}
            style={
              {
                width: l.size,
                height: l.size,
                '--bx': `${l.dx}px`,
                '--by': `${l.dy}px`,
                '--dur': `${l.dur}s`,
                '--delay': `${l.delay}s`,
              } as React.CSSProperties
            }
          >
            <span className="text-white/85 text-[10px] leading-tight line-clamp-4">{card.text}</span>
          </button>
        );
      })}
    </div>
  );
});
