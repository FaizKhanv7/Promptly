// The flashcards as they look inside Driftfall: a chunky card in its region's colours with a painted skyline, a stack behind it
// and thick-bordered buttons. The site's own module pages keep the plain FlashcardsStep.

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import type { Flashcard } from '../../data/modules';
import { getSource } from '../../data/sources';
import { themeFor } from './flashcardThemes';

type GameFlashcardsProps = {
  cards: Flashcard[];
  complete: boolean;
  onComplete: () => void;
  /** Moves on to the next lesson step. Omitted when there's nowhere to go (or it's locked). */
  onNext?: () => void;
  nextLabel?: string;
  /** Which module's deck this is: it wears that module's region colours and skyline. */
  moduleId?: string;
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

export default function GameFlashcards({ cards, complete, onComplete, onNext, nextLabel, moduleId }: GameFlashcardsProps) {
  const theme = themeFor(moduleId);
  const { Icon, Skyline } = theme;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState<Set<number>>(new Set());
  const deckRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLButtonElement>(null);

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

  // Back/Next live outside the card. After using one with the mouse, hand focus
  // back to the card so Space flips the new card instead of re-pressing the
  // button (which would skip straight past it).
  const stepBy = (move: () => void) => {
    move();
    cardRef.current?.focus({ preventScroll: true });
  };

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

  const btn = 'inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-sm font-bold transition-transform active:translate-y-[3px] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:translate-y-0';
  const btnStyle = { background: '#FFFDF6', borderColor: theme.border, color: theme.ink, boxShadow: `0 4px 0 ${theme.shadow}` } as const;
  const primaryStyle = { background: theme.accent, borderColor: theme.shadow, color: theme.accentInk, boxShadow: `0 4px 0 ${theme.shadow}` } as const;
  const face = {
    background: `linear-gradient(180deg, ${theme.paper[0]}, ${theme.paper[1]})`,
    border: `4px solid ${theme.border}`,
    boxShadow: `0 8px 0 ${theme.shadow}, 0 14px 22px rgba(0,0,0,0.22)`,
    color: theme.ink,
  } as const;
  const band = (
    <div className="relative h-[72px] shrink-0 overflow-hidden" style={{ background: `linear-gradient(180deg, ${theme.sky[0]}, ${theme.sky[1]})`, borderBottom: `4px solid ${theme.border}` }} aria-hidden="true">
      <Skyline />
    </div>
  );

  return (
    <div ref={deckRef} className="max-w-xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border-2 px-3 py-1 text-xs font-bold uppercase tracking-wider" style={{ background: theme.accent, borderColor: theme.shadow, color: theme.accentInk }}>
          <Icon className="h-4 w-4" aria-hidden="true" />
          {theme.region}
        </span>
        <span className="rounded-full border-2 px-3 py-1 text-xs font-bold" style={{ background: '#FFFDF6', borderColor: theme.border, color: theme.ink }}>
          Card {index + 1} of {cards.length}
        </span>
      </div>
      <p className="mb-3 text-xs font-semibold" style={{ color: theme.accent }}>
        Press space to flip, arrow keys to move
      </p>

      <div className="relative pb-3">
        {/* the rest of the deck, peeking out behind the card */}
        {index < cards.length - 1 && <span className="absolute inset-x-3 bottom-0 top-3 -rotate-[1.6deg] rounded-2xl" style={{ background: theme.paper[1], border: `4px solid ${theme.border}`, opacity: 0.7 }} aria-hidden="true" />}
        {index < cards.length - 2 && <span className="absolute inset-x-5 bottom-[-6px] top-5 rotate-[1.4deg] rounded-2xl" style={{ background: theme.paper[1], border: `4px solid ${theme.border}`, opacity: 0.45 }} aria-hidden="true" />}
        <button
          ref={cardRef}
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="relative z-0 block w-full rounded-2xl"
          aria-label={flipped ? 'Showing definition, click to show term' : 'Showing term, click to show definition'}
        >
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div key={index} custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.15, ease: 'easeOut' }} className="w-full [perspective:1200px]">
              <motion.div
                className="grid min-h-72 w-full grid-cols-[minmax(0,1fr)] [transform-style:preserve-3d]"
                initial={false}
                animate={{ rotateY: flipped ? 180 : 0 }}
                transition={{ duration: 0.45, ease: 'easeInOut' }}
              >
                <div className="flex flex-col overflow-hidden rounded-2xl text-center [backface-visibility:hidden] [grid-area:1/1]" style={face}>
                  {band}
                  <div className="flex flex-1 flex-col items-center justify-center px-8 pb-10 pt-6">
                    <p className="mb-3 rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ background: theme.accent, color: theme.accentInk }}>Term</p>
                    <p className="max-w-full text-3xl font-extrabold leading-tight [overflow-wrap:anywhere]">{card.term}</p>
                    <p className="mt-5 text-xs font-semibold opacity-60">Tap to flip</p>
                  </div>
                </div>
                <div className="relative flex flex-col overflow-hidden rounded-2xl text-center [backface-visibility:hidden] [grid-area:1/1]" style={{ ...face, transform: 'rotateY(180deg)' }}>
                  <Icon className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 opacity-[0.07]" aria-hidden="true" />
                  {band}
                  <div className="relative flex flex-1 flex-col items-center justify-center px-8 pb-10 pt-6">
                    <p className="mb-3 rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ background: theme.border, color: '#fff' }}>Definition</p>
                    <p className="max-w-full text-base font-medium leading-relaxed [overflow-wrap:anywhere]">{card.definition}</p>
                    {source && (
                      <a href={source.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="mt-4 max-w-full text-xs font-bold underline [overflow-wrap:anywhere]" style={{ color: theme.accent }}>
                        Source: {source.title}
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-2 items-center gap-x-3 gap-y-4 sm:grid-cols-[1fr_auto_1fr]">
        <button type="button" onClick={() => stepBy(goPrev)} disabled={index === 0} className={`${btn} justify-self-start`} style={btnStyle}>
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <div className="order-last col-span-2 flex flex-wrap justify-center gap-1 sm:order-none sm:col-span-1" aria-hidden="true">
          {cards.map((_, i) => (
            <span
              key={i}
              className="block h-4 w-3 rounded-[3px] border-2 transition-colors"
              style={{ borderColor: theme.border, background: i === index ? theme.accent : reviewed.has(i) ? theme.paper[1] : '#FFFDF6', opacity: i === index || reviewed.has(i) ? 1 : 0.55, transform: i === index ? 'translateY(-3px)' : undefined }}
            />
          ))}
        </div>

        <div className="justify-self-end">
          {!isLast ? (
            <button type="button" onClick={() => stepBy(goNext)} className={btn} style={primaryStyle}>
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : !complete ? (
            <button type="button" onClick={finishDeck} className={btn} style={primaryStyle}>
              <CheckCircle2 className="h-4 w-4" />
              Finish deck
            </button>
          ) : onNext ? (
            <button type="button" onClick={onNext} className={btn} style={primaryStyle}>
              Continue to {nextLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-sm font-bold" style={{ background: '#FFFDF6', borderColor: theme.border, color: theme.ink }}>
              <CheckCircle2 className="h-4 w-4" />
              Deck finished
            </span>
          )}
        </div>
      </div>

      <div className="mt-8 border-t pt-5 text-xs" style={{ borderColor: 'rgba(120,120,120,0.3)' }}>
        {complete ? (
          <p className="inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 font-bold" style={{ background: theme.accent, borderColor: theme.shadow, color: theme.accentInk }}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Flashcards complete
          </p>
        ) : (
          <p className="inline-block rounded-lg px-3 py-1.5 font-semibold" style={{ background: '#FFFDF6', color: theme.ink, border: `2px solid ${theme.border}` }}>
            Go through all {cards.length} cards and finish the deck to complete this step.
          </p>
        )}
      </div>
    </div>
  );
}
