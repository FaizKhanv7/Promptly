import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Circle, Flame, ArrowRight, RotateCw } from 'lucide-react';
import type { Module } from '../../data/modules';
import { getSource } from '../../data/sources';
import { getSortCards, keepBucketOrder } from '../../lib/gameBanks';
import { buildSortAttempt } from '../../lib/gameLogic';
import { useAttempt } from '../../lib/useAttempt';

type SortProgress = { index: number; answers: Record<string, string>; finished: boolean };
const freshProgress = (): SortProgress => ({ index: 0, answers: {}, finished: false });

/**
 * Sort: put each scenario into the right bucket.
 *
 * Every attempt draws one of the module's question banks (never the same one
 * twice in a row), shuffles the cards, and, unless the buckets are an ordered
 * scale, shuffles the bucket buttons too. The attempt and the player's answers
 * are saved per tab, so switching tabs or refreshing returns to the same card
 * with the same score; "Play again" starts a new attempt with the next bank.
 */
export default function GameStep({ module: mod, complete, onComplete }: { module: Module; complete: boolean; onComplete: () => void }) {
  const { attempt, progress, setProgress, newAttempt } = useAttempt<SortProgress>(mod.id, 'sort', 'sort', freshProgress);

  const built = useMemo(
    () => buildSortAttempt(getSortCards(mod, attempt.bank), mod.steps.game.buckets, keepBucketOrder(mod.id), attempt.seed),
    [mod, attempt.bank, attempt.seed],
  );
  const cards = built.cards;
  const index = Math.min(progress.index, Math.max(0, cards.length - 1));
  const card = cards[index];
  const answer = card ? (progress.answers[card.id] ?? null) : null;
  const isLast = index === cards.length - 1;
  const source = card?.sourceId ? getSource(card.sourceId) : undefined;

  const { score, bestStreak, streak } = useMemo(() => {
    let run = 0;
    let best = 0;
    let right = 0;
    for (const c of cards) {
      const a = progress.answers[c.id];
      if (a === undefined) break;
      if (a === c.bucket) {
        right++;
        run++;
        best = Math.max(best, run);
      } else run = 0;
    }
    return { score: right, bestStreak: best, streak: run };
  }, [cards, progress.answers]);

  if (!card) return null;

  const handleAnswer = (bucket: string) => {
    if (answer !== null) return;
    setProgress((p) => (p.answers[card.id] !== undefined ? p : { ...p, answers: { ...p.answers, [card.id]: bucket } }));
  };

  const handleNext = () => {
    if (isLast) setProgress((p) => ({ ...p, finished: true }));
    else setProgress((p) => ({ ...p, index: index + 1 }));
  };

  if (progress.finished) {
    const missed = cards.filter((c) => progress.answers[c.id] !== c.bucket);
    return (
      <div className="max-w-xl">
        <div className="border-t border-white/10 pt-8 text-center">
          <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Round complete</p>
          <p className="text-white text-3xl font-light mb-1">
            {score}/{cards.length}
          </p>
          <p className="text-white/50 text-sm mb-6">Best streak: {bestStreak}</p>

          {missed.length > 0 && (
            <div className="text-left mb-6 rounded-xl border border-white/10 p-4">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Worth another look</p>
              <ul className="space-y-3">
                {missed.map((c) => (
                  <li key={c.id} className="text-xs leading-relaxed">
                    <span className="text-white/80">{c.text}</span>
                    <span className="block text-emerald-200/80 mt-0.5">→ {c.bucket}. {c.why}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={newAttempt}
              className="inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:border-white/30 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Play again with new cards
            </button>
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
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl">
      <div className="flex items-center justify-between mb-2">
        <p className="text-white/40 text-xs">
          Card {index + 1} of {cards.length}
        </p>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-white/40">Score: {score}</span>
          {streak > 1 && (
            <span className="inline-flex items-center gap-1 text-amber-300/80">
              <Flame className="w-3.5 h-3.5" />
              {streak}
            </span>
          )}
        </div>
      </div>
      <div className="h-1 rounded-full bg-white/10 mb-5 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={index} aria-label="Round progress">
        <div className="h-full bg-sky-400/70 transition-[width] duration-300" style={{ width: `${(index / cards.length) * 100}%` }} />
      </div>

      <p className="text-white/60 text-sm font-light mb-5">{mod.steps.game.prompt}</p>

      <AnimatePresence mode="wait">
        <motion.div
          key={card.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.2 }}
          className="border-t border-white/10 pt-6"
        >
          <p className="text-white text-base font-normal leading-relaxed mb-6">{card.text}</p>

          <div className={`grid gap-2 ${built.buckets.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {built.buckets.map((bucket) => {
              const isCorrectBucket = bucket === card.bucket;
              const isChosen = answer === bucket;
              const showState = answer !== null;

              return (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => handleAnswer(bucket)}
                  disabled={showState}
                  className={`text-sm px-4 py-3 min-h-11 rounded-lg border transition-colors flex items-center justify-center gap-2 text-center ${
                    showState && isCorrectBucket
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                      : showState && isChosen
                        ? 'border-red-400/40 bg-red-400/10 text-red-200'
                        : 'border-white/10 text-white/70 hover:border-white/25 hover:bg-white/5 disabled:hover:bg-transparent'
                  }`}
                >
                  {showState && isCorrectBucket && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  {showState && isChosen && !isCorrectBucket && <XCircle className="w-3.5 h-3.5 shrink-0" />}
                  {bucket}
                </button>
              );
            })}
          </div>

          <div aria-live="polite">
            {answer !== null && (
              <div className="mt-5 pt-5 border-t border-white/10">
                <p className="text-white/60 text-xs font-light leading-relaxed">{card.why}</p>
                {source && (
                  <a href={source.url} target="_blank" rel="noreferrer" className="inline-block mt-2 text-sky-400/80 hover:text-sky-300 text-xs transition-colors">
                    Source: {source.title}
                  </a>
                )}
                <div className="flex justify-end mt-6">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 bg-white text-black text-sm px-5 py-2 rounded-full hover:bg-white/90 transition-colors"
                  >
                    {isLast ? 'See results' : 'Next'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
