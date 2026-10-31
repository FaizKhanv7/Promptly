import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import type { Flashcard } from '../../data/modules';
import { getSource } from '../../data/sources';

type FlashcardsStepProps = {
  cards: Flashcard[];
  complete: boolean;
  onComplete: () => void;
  /** Moves on to the next lesson step. Omitted when there's nowhere to go (or it's locked). */
  onNext?: () => void;
  nextLabel?: string;
};

// Each card slides in from the side it's coming from. The exiting card keeps
// whatever face it was showing, and the entering one always mounts term-side
// up, so flipping never has to "unflip" on the way to the next card.
const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -24 }),
};

// Space/Enter/arrows only belong to the deck when the user isn't typing and
// isn't focused on some other control. Space/Enter on any button or link is
// left to the browser so it activates that control (including the card
// itself, whose own onClick does the flip).
const INTERACTIVE = 'button, a, input, textarea, select, summary, [role="button"], [contenteditable=""], [contenteditable="true"]';

export default function FlashcardsStep({ cards, complete, onComplete, onNext, nextLabel }: FlashcardsStepProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState<Set<number>>(new Set());
  const deckRef = useRef<HTMLDivElement>(null);

  const card = cards[index];
  const source = card.sourceId ? getSource(card.sourceId) : undefined;
  const isLast = index === cards.length - 1;

  const goNext = useCallback(() => {
    if (index >= cards.length - 1) return;
    setReviewed((prev) => new Set(prev).add(index));
    setDirection(1);
    setFlipped(false);
    setIndex(index + 1);
  }, [index, cards.length]);

  const goPrev = useCallback(() => {
    if (index === 0) return;
    setDirection(-1);
    setFlipped(false);
    setIndex(index - 1);
  }, [index]);

  // The last card has no "next", so finishing it is what counts it as
  // reviewed. Cards only advance through goNext, which marks each one, so
  // reaching the end means the whole deck has been seen and the step
  // completes right here. There's no separate "mark complete" control.
  const finishDeck = useCallback(() => {
    const next = new Set(reviewed).add(index);
    setReviewed(next);
    if (next.size >= cards.length && !complete) onComplete();
  }, [reviewed, index, cards.length, complete, onComplete]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return; // leave browser shortcuts (e.g. alt+arrow history) alone
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
      const control = target?.closest(INTERACTIVE) ?? null;

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        // Arrows still work after clicking the deck's own Back/Next buttons,
        // but not while focus is on something elsewhere on the page.
        if (control && !deckRef.current?.contains(control)) return;
        if (e.key === 'ArrowLeft') goPrev();
        else if (isLast) finishDeck();
        else goNext();
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (control || e.repeat) return;
        e.preventDefault(); // nothing focused: flip instead of scrolling the page
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [goNext, goPrev, finishDeck, isLast]);

  return (
    <div ref={deckRef} className="max-w-xl">
      <p className="text-white/40 text-xs mb-4">
        Card {index + 1} of {cards.length} · press space to flip, arrow keys to move
      </p>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="w-full h-64 block"
        aria-label={flipped ? 'Showing definition, click to show term' : 'Showing term, click to show definition'}
      >
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={index}
            custom={direction}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="w-full h-full [perspective:1200px]"
          >
            <motion.div
              className="relative w-full h-full [transform-style:preserve-3d]"
              initial={false}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.45, ease: 'easeInOut' }}
            >
              <div className="absolute inset-0 rounded-2xl liquid-glass flex flex-col items-center justify-center p-8 text-center [backface-visibility:hidden]">
                <p className="text-white/30 text-xs uppercase tracking-widest mb-4">Term</p>
                <p className="text-white text-2xl font-normal">{card.term}</p>
              </div>
              <div
                className="absolute inset-0 rounded-2xl liquid-glass flex flex-col items-center justify-center p-8 text-center [backface-visibility:hidden]"
                style={{ transform: 'rotateY(180deg)' }}
              >
                <p className="text-white/30 text-xs uppercase tracking-widest mb-4">Definition</p>
                <p className="text-white/80 text-sm font-light leading-relaxed">{card.definition}</p>
                {source && (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-sky-400/80 hover:text-sky-300 text-xs mt-4 transition-colors"
                  >
                    Source: {source.title}
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </button>

      <div className="flex items-center justify-between mt-5">
        <button
          type="button"
          onClick={goPrev}
          disabled={index === 0}
          className="inline-flex items-center gap-1 text-white/50 hover:text-white text-sm disabled:opacity-30 disabled:hover:text-white/50 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex gap-1">
          {cards.map((_, i) => (
            <span
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                i === index ? 'bg-sky-300' : reviewed.has(i) ? 'bg-sky-400/40' : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        {!isLast ? (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-1 text-white/50 hover:text-white text-sm transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : !complete ? (
          <button
            type="button"
            onClick={finishDeck}
            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 text-sm transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Finish deck
          </button>
        ) : onNext ? (
          // Same spot as Next/Finish, so clicking straight through the deck
          // carries on into the next step without hunting for a button.
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 text-sm transition-colors"
          >
            Continue to {nextLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-white/40 text-sm">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Deck finished
          </span>
        )}
      </div>

      <div className="mt-8 pt-6 border-t border-white/10 text-xs">
        {complete ? (
          <p className="inline-flex items-center gap-1.5 text-sky-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Flashcards complete
          </p>
        ) : (
          <p className="text-white/30">Go through all {cards.length} cards and finish the deck to complete this step.</p>
        )}
      </div>
    </div>
  );
}
