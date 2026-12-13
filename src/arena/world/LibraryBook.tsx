// A module's article as a real book. Taking it from a bookcase pulls it off the shelf, it
// flies to you and its cover swings open. Inside: an Ex Libris plate, a title page, contents,
// one chapter per section and an end page where you finish it. Pages turn with the arrow
// keys, by clicking a page or by swiping, and each turn flips a real leaf.
//
// The text is laid out once as CSS columns, one column a page. The open spread is a window
// onto two neighbouring columns; a turning leaf shows still copies of the pages it carries.
// Finishing the book completes the module's article step, same as the module page.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, ListOrdered, Volume2, VolumeX, X } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { useProgress } from '../../context/ProgressContext';
import { MODULES, type InlineQuestion } from '../../data/modules';
import { getSource } from '../../data/sources';
import { speak, stopSpeaking } from '../../lib/speechPulse';
import { playSfx } from '../lib/sfx';
import { canonicalQuestionId, mulberry32, questionSeed, shuffleChoices } from '../../lib/gameLogic';
import { recordQuestionAnswer } from '../../lib/learningEvents';
import { cover } from './LibraryReader';

export type BookOrigin = { x: number; y: number; w: number; h: number };

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const FLIP_MS = 640;

type Layout = {
  two: boolean;
  board: number;
  pageW: number;
  paperH: number;
  padOuter: number;
  padInner: number;
  padTop: number;
  padBottom: number;
  colW: number;
  colH: number;
  gap: number;
  flowW: number;
  bookW: number;
  bookH: number;
  font: number;
};

function layoutFor(vw: number, vh: number): Layout {
  const two = vw >= 760 && vh >= 460;
  const board = two ? 14 : 8;
  const maxW = (two ? Math.min(vw - 40, 1200) : vw - 16) - board * 2;
  // Leave room under the book for the toolbar, which wraps to two rows on a phone.
  const paperH = Math.max(320, Math.min(vh - (two ? 150 : 196), 800) - board * 2);
  const pageW = Math.floor(Math.min(two ? maxW / 2 : maxW, paperH * 0.8));
  const padOuter = two ? Math.round(pageW * 0.09) : 20;
  const padInner = two ? Math.round(pageW * 0.1) : 20;
  const padTop = two ? 44 : 42;
  const padBottom = two ? 50 : 42;
  const colW = pageW - padOuter - padInner;
  const colH = paperH - padTop - padBottom;
  const gap = two ? padInner * 2 : padOuter + padInner;
  return {
    two, board, pageW, paperH, padOuter, padInner, padTop, padBottom, colW, colH, gap,
    flowW: two ? colW * 2 + gap : colW,
    bookW: (two ? pageW * 2 : pageW) + board * 2,
    bookH: paperH + board * 2,
    font: pageW > 460 ? 16 : pageW > 380 ? 15 : 14.5,
  };
}

function shuffledBookQuestion(moduleId: string, question: InlineQuestion) {
  const canonicalId = canonicalQuestionId(moduleId, question.id);
  return shuffleChoices({ ...question, canonicalId }, mulberry32(questionSeed(canonicalId)));
}

type BookQuestion = ReturnType<typeof shuffledBookQuestion>;

/** One "Check yourself" question. Its answer lives in the book, so every copy of a page shows the same. */
function BookCheck({ q, answer, onAnswer, live, color }: { q: BookQuestion; answer: number | undefined; onAnswer: (question: BookQuestion, index: number) => void; live: boolean; color: string }) {
  const answered = answer !== undefined;
  return (
    <div className="book-check" style={{ borderColor: color }}>
      <p className="book-check-label" style={{ color }}>Check yourself</p>
      <p className="book-check-q">{q.prompt}</p>
      <div className="book-check-choices">
        {q.choices.map((c, i) => {
          const right = i === q.correctIndex;
          const picked = answer === i;
          const style: CSSProperties = answered && (right || picked) ? { background: right ? '#DCEFD9' : '#F6D9D3', borderColor: right ? '#3E7B46' : '#A6453A' } : {};
          return live && !answered ? (
            <button key={i} type="button" className="book-check-choice" onClick={() => onAnswer(q, i)}>
              {c}
            </button>
          ) : (
            <span key={i} className="book-check-choice" style={style}>
              {answered && right ? '✓ ' : answered && picked ? '✗ ' : ''}
              {c}
            </span>
          );
        })}
      </div>
      {answered && <p className="book-check-why">{q.explanation}</p>}
    </div>
  );
}

type FlowProps = {
  moduleId: string;
  live: boolean;
  layout: Layout;
  chapterPages: number[];
  answers: Record<string, number>;
  onAnswer: (question: BookQuestion, index: number) => void;
  onJump: (col: number) => void;
  done: boolean;
  onFinish: () => void;
};

/** The whole book as one column flow: Ex Libris, title page, contents, chapters, the end. */
function BookFlow({ moduleId, live, layout, chapterPages, answers, onAnswer, onJump, done, onFinish }: FlowProps) {
  const mod = MODULES.find((m) => m.id === moduleId) ?? MODULES[0];
  const n = MODULES.indexOf(mod);
  const col = cover(mod.id);
  const sections = mod.steps.article.sections;
  return (
    <>
      {/* the inside of the front cover */}
      <div className="book-plate">
        <div className="book-plate-frame" style={{ borderColor: col }}>
          <p className="book-small">Ex Libris</p>
          <p className="book-plate-title">The Library of the Reach</p>
          <p className="book-small">Waystation Deck</p>
          <p className="book-plate-rule" style={{ color: col }}>❦</p>
          <p className="book-plate-note">Please return this book to bookcase {ROMAN[n]} in the stacks.</p>
        </div>
      </div>
      {/* title page */}
      <div className="book-title-page book-break">
        <p className="book-small" style={{ color: col }}>Book {ROMAN[n]}</p>
        <h1 className="book-title">{mod.title}</h1>
        <p className="book-tagline">{mod.tagline}</p>
        <p className="book-ornament" style={{ color: col }}>❧</p>
        <p className="book-small">{sections.length} chapters · from the Library of the Reach</p>
      </div>
      {/* contents */}
      <div className="book-break">
        <p className="book-small" style={{ color: col }}>Contents</p>
        <ol className="book-contents">
          {sections.map((s, i) => (
            <li key={s.id}>
              {live ? (
                <button type="button" onClick={() => onJump(chapterPages[i] ?? 3)}>
                  <span className="book-contents-n">{ROMAN[i]}</span>
                  <span className="book-contents-t">{s.heading}</span>
                  <span className="book-contents-dots" aria-hidden="true" />
                  <span className="book-contents-p">{chapterPages[i] ? chapterPages[i] - 2 : ''}</span>
                </button>
              ) : (
                <span className="book-contents-row">
                  <span className="book-contents-n">{ROMAN[i]}</span>
                  <span className="book-contents-t">{s.heading}</span>
                  <span className="book-contents-dots" aria-hidden="true" />
                  <span className="book-contents-p">{chapterPages[i] ? chapterPages[i] - 2 : ''}</span>
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
      {/* chapters */}
      {sections.map((s, i) => (
        <section key={s.id} data-chapter={i} className="book-break">
          <p className="book-small" style={{ color: col }}>Chapter {ROMAN[i]}</p>
          <h2 className="book-h2">{s.heading}</h2>
          {s.paragraphs.map((p, k) => (
            <p key={k} className={k === 0 ? 'book-p book-first' : 'book-p'} style={k === 0 ? ({ '--drop': col } as CSSProperties) : undefined}>
              {p}
            </p>
          ))}
          {s.sourceIds && s.sourceIds.length > 0 && (
            <p className="book-sources">
              Further reading:{' '}
              {s.sourceIds.map((id, k) => {
                const src = getSource(id);
                if (!src) return null;
                return (
                  <span key={id}>
                    {k > 0 ? '; ' : ''}
                    {live ? (
                      <a href={src.url} target="_blank" rel="noreferrer">
                        {src.title}
                      </a>
                    ) : (
                      src.title
                    )}
                  </span>
                );
              })}
            </p>
          )}
          {s.checkpoint && <BookCheck q={shuffledBookQuestion(moduleId, s.checkpoint)} answer={answers[s.checkpoint.id]} onAnswer={onAnswer} live={live} color={col} />}
        </section>
      ))}
      {/* the end */}
      <div className="book-end book-break" data-end="">
        <p className="book-ornament" style={{ color: col }}>❦</p>
        <p className="book-end-title">The End</p>
        <p className="book-tagline">You’ve reached the end of {mod.title}.</p>
        {done ? (
          <div className="book-seal" style={{ background: col }} aria-label="Read">
            <span>Read</span>
          </div>
        ) : live ? (
          <button type="button" className="book-finish" style={{ background: col }} onClick={onFinish}>
            Finish the book
          </button>
        ) : (
          <span className="book-finish" style={{ background: col }}>
            Finish the book
          </span>
        )}
        <p className="book-small book-end-note">{done ? 'Drifters can now ask you about this book.' : 'Finish it and drifters can ask you about it.'}</p>
      </div>
      <div style={{ height: layout.colH }} aria-hidden="true" />
    </>
  );
}

export default function LibraryBook({ moduleId, from, onClose, coach: coachProp = false, onGoComputer }: { moduleId: string; from: BookOrigin | null; onClose: () => void; coach?: boolean; onGoComputer?: () => void }) {
  const { save } = useArena();
  const { isStepComplete, completeStep } = useProgress();
  const reduce = !!useReducedMotion();
  // Latched at open: finishing the book ends the walkthrough's book step, but the unlock card still has to show.
  const [coach] = useState(coachProp);
  const mod = MODULES.find((m) => m.id === moduleId) ?? MODULES[0];
  const n = MODULES.indexOf(mod);
  const col = cover(mod.id);
  const sections = mod.steps.article.sections;
  const done = isStepComplete(mod.id, 'article');

  const rootRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const L = useMemo(() => layoutFor(size.w, size.h), [size.w, size.h]);
  const step = L.colW + L.gap;
  const firstCol = L.two ? 0 : 1;

  const [cols, setCols] = useState(8);
  const [chapterPages, setChapterPages] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answeredQuestions = useRef(new Set<string>());
  const [at, setAt] = useState(firstCol);
  const [flip, setFlip] = useState<{ from: number; to: number } | null>(null);
  const [phase, setPhase] = useState<'fly' | 'opening' | 'open' | 'closing' | 'away'>(reduce ? 'open' : 'fly');
  const [reading, setReading] = useState<number | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const sessionRef = useRef(0);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Count the pages and where each chapter starts, whenever the layout or the content changes.
  const measure = useCallback(() => {
    const el = flowRef.current;
    if (!el) return;
    const total = Math.max(1, Math.round((el.scrollWidth + L.gap) / step) - 1);
    setCols(total);
    const pages = [...el.querySelectorAll<HTMLElement>('[data-chapter]')].map((c) => Math.round(c.offsetLeft / step));
    setChapterPages((prev) => (prev.length === pages.length && prev.every((p, i) => p === pages[i]) ? prev : pages));
  }, [L.gap, step]);
  useLayoutEffect(() => {
    measure();
    const el = flowRef.current;
    if (!el) return;
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    void document.fonts?.ready.then(measure);
    return () => mo.disconnect();
  }, [measure, L]);

  const spreadOf = useCallback((c: number) => (L.two ? Math.max(0, c - (c % 2)) : Math.max(1, c)), [L.two]);
  const lastAt = spreadOf(Math.max(firstCol, cols - 1));
  // Columns 0-2 are the bookplate, title page and contents; the last column is the end page.
  const pageLabel = (() => {
    const body = Math.max(1, cols - 4);
    const lo = Math.max(1, at - 2);
    const hi = Math.min(body, L.two ? at - 1 : at - 2);
    if (at - 2 > body) return 'The end';
    if (hi < 1) return 'Front matter';
    return hi > lo ? `Page ${lo}–${hi} of ${body}` : `Page ${lo} of ${body}`;
  })();
  // Keep the open page valid when the layout changes (a resize can switch between one and two pages).
  useEffect(() => {
    setAt((a) => Math.min(spreadOf(a), lastAt));
  }, [spreadOf, lastAt]);

  const turnTo = useCallback(
    (target: number) => {
      const to = Math.max(firstCol, Math.min(lastAt, spreadOf(target)));
      if (flip || phase !== 'open' || to === at) return;
      playSfx('page', save.sound);
      if (reduce) {
        setAt(to);
        return;
      }
      setFlip({ from: at, to });
      window.setTimeout(() => {
        setAt(to);
        setFlip(null);
      }, FLIP_MS);
    },
    [at, firstCol, flip, lastAt, phase, reduce, save.sound, spreadOf],
  );
  const next = () => turnTo(at + (L.two ? 2 : 1));
  const prev = () => turnTo(at - (L.two ? 2 : 1));

  // Opening: fly in, then the cover swings open.
  useEffect(() => {
    if (phase === 'fly') {
      playSfx('whoosh', save.sound);
      const t = window.setTimeout(() => setPhase('opening'), 560);
      return () => window.clearTimeout(t);
    }
    if (phase === 'opening') {
      playSfx('book', save.sound);
      const t = window.setTimeout(() => setPhase('open'), 760);
      return () => window.clearTimeout(t);
    }
    if (phase === 'closing') {
      const t = window.setTimeout(() => {
        playSfx('book', save.sound);
        setPhase('away');
      }, 560);
      return () => window.clearTimeout(t);
    }
    if (phase === 'away') {
      const t = window.setTimeout(onClose, 420);
      return () => window.clearTimeout(t);
    }
  }, [phase, onClose, save.sound]);

  const close = useCallback(() => {
    sessionRef.current++;
    stopSpeaking();
    if (reduce) onClose();
    else setPhase((p) => (p === 'open' ? 'closing' : p));
  }, [onClose, reduce]);

  useEffect(() => () => {
    sessionRef.current++;
    stopSpeaking();
  }, []);

  // Keys: arrows turn, Home/End jump, Escape puts the book back. Captured so the room doesn't also walk.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    const k = e.key;
    if (k === 'Escape') close();
    else if (k === 'ArrowRight' || k === 'PageDown') next();
    else if (k === 'ArrowLeft' || k === 'PageUp') prev();
    else if (k === 'Home') turnTo(firstCol);
    else if (k === 'End') turnTo(lastAt);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  const finish = () => {
    if (done) return;
    completeStep(mod.id, 'article');
    setJustFinished(true);
    if (coach) setUnlockOpen(true);
    playSfx('levelup', save.sound);
  };

  // Read aloud from the chapter you're on.
  const chapterAt = (c: number) => {
    let k = -1;
    chapterPages.forEach((p, i) => {
      if (p <= c + (L.two ? 1 : 0)) k = i;
    });
    return k;
  };
  const readFrom = (i: number) => {
    if (i >= sections.length) {
      setReading(null);
      return;
    }
    const session = ++sessionRef.current;
    setReading(i);
    if (chapterPages[i] !== undefined) turnTo(chapterPages[i]);
    const s = sections[i];
    speak(`${s.heading}. ${s.paragraphs.join(' ')}`, {
      onEnd: () => {
        if (sessionRef.current === session) readFrom(i + 1);
      },
    });
  };
  const toggleRead = () => {
    if (reading !== null) {
      sessionRef.current++;
      stopSpeaking();
      setReading(null);
    } else readFrom(Math.max(0, chapterAt(at)));
  };

  // Swipe to turn on touch screens.
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const flowProps = {
    moduleId: mod.id, layout: L, chapterPages, answers,
    onAnswer: (question: BookQuestion, index: number) => {
      if (answeredQuestions.current.has(question.id)) return;
      answeredQuestions.current.add(question.id);
      recordQuestionAnswer('lesson', mod.id, question, index);
      setAnswers((previous) => ({ ...previous, [question.id]: index }));
    },
    onJump: (c: number) => turnTo(c), done, onFinish: finish,
  };

  /** A page's running head and number. */
  const pageChrome = (c: number, side: 'left' | 'right') => {
    if (c <= 2 || c >= cols - 1) return null;
    const ch = chapterAt(c - (L.two && side === 'right' ? 1 : 0));
    return (
      <>
        <p className="book-head" style={{ left: side === 'left' ? L.padOuter : L.padInner, right: side === 'left' ? L.padInner : L.padOuter, textAlign: side === 'left' ? 'left' : 'right' }}>
          {side === 'left' ? mod.title : sections[ch]?.heading ?? mod.title}
        </p>
        <p className="book-folio" style={{ [side === 'left' ? 'left' : 'right']: L.padOuter } as CSSProperties}>
          {c - 2}
        </p>
      </>
    );
  };

  /** A still copy of one page, for the leaves that turn (and the inside of the cover). */
  const PageCopy = ({ c, side }: { c: number; side: 'left' | 'right' }): ReactNode => (
    <div className={`book-paper book-paper-${side}`} style={{ width: L.pageW, height: L.paperH }} aria-hidden="true">
      {c >= firstCol && c < cols && (
        <>
          <div className="absolute overflow-hidden" style={{ left: side === 'left' || !L.two ? L.padOuter : L.padInner, top: L.padTop, width: L.colW, height: L.colH }}>
            <div className="book-flow" style={{ width: L.flowW, height: L.colH, columnWidth: L.colW, columnGap: L.gap, fontSize: L.font, transform: `translateX(${-c * step}px)` }}>
              <BookFlow {...flowProps} live={false} />
            </div>
          </div>
          {pageChrome(c, side)}
        </>
      )}
    </div>
  );

  const leftCol = L.two ? at : -1;
  const rightCol = L.two ? at + 1 : at;
  const opening = phase === 'fly' || phase === 'opening';
  const closingNow = phase === 'closing' || phase === 'away';
  const halfW = L.two ? L.pageW + L.board : L.pageW + L.board * 2;

  // Where the book flies from: the bookcase it came off, as a transform from the closed book's place.
  const bookLeft = (size.w - L.bookW) / 2;
  const bookTop = 52 + Math.max(4, (size.h - 52 - (L.two ? 64 : 118) - L.bookH) / 2);
  const closedX = L.two ? bookLeft + L.bookW / 2 : bookLeft;
  const fromT = from
    ? { x: from.x + from.w / 2 - (closedX + halfW / 2), y: from.y + from.h / 2 - (bookTop + L.bookH / 2), scaleX: from.w / halfW, scaleY: from.h / L.bookH }
    : { x: 0, y: 80, scaleX: 0.3, scaleY: 0.3 };

  const coverFace = (
    <div className="book-cover" style={{ background: col }}>
      <div className="book-cover-frame">
        <p className="book-cover-n">{ROMAN[n]}</p>
        <p className="book-cover-title">{mod.title}</p>
        <span className="book-cover-gem" aria-hidden="true" />
        <p className="book-cover-foot">The Library of the Reach</p>
      </div>
    </div>
  );

  const flipping = flip !== null;
  const fwd = flip ? flip.to > flip.from : true;

  return (
    <div ref={rootRef} tabIndex={-1} className={`lib-read lib-book absolute inset-0 z-[90] overflow-hidden outline-none ${coach && !done ? 'tut-book' : ''}`} role="dialog" aria-modal="true" aria-label={`${mod.title}, a book from bookcase ${n + 1}`}>
      <motion.div
        className="book-backdrop absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'away' ? 0 : 1 }}
        transition={{ duration: 0.35 }}
        onClick={() => phase === 'open' && close()}
        aria-hidden="true"
      />

      {/* Top bar: the way back to the stacks, what you're reading, how far you are */}
      {phase === 'open' && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="book-top keep-white">
          <button type="button" className="book-btn book-leave" onClick={close} aria-keyshortcuts="Escape">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the stacks <kbd>Esc</kbd>
          </button>
          <p className="book-top-title">
            <span className="book-top-swatch" style={{ background: col }} aria-hidden="true" />
            <b>{mod.title}</b>
            {chapterAt(at) >= 0 && <em>{sections[chapterAt(at)]?.heading}</em>}
          </p>
          <button type="button" className="book-btn book-x" onClick={close} aria-label="Close the book">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="book-progress" role="progressbar" aria-label="How far through the book" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((at / Math.max(1, lastAt)) * 100)}>
            <i style={{ width: `${Math.min(100, (at / Math.max(1, lastAt)) * 100)}%`, background: '#F2C94C' }} />
          </span>
        </motion.div>
      )}

      <motion.div
        className="absolute"
        style={{ left: bookLeft, top: bookTop, width: L.bookW, height: L.bookH, perspective: 2200 }}
        initial={reduce ? false : opening ? { ...fromT, rotate: -8, opacity: 0.4 } : false}
        animate={phase === 'away' ? { ...fromT, rotate: -8, opacity: 0 } : { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1 }}
        transition={{ duration: phase === 'away' ? 0.4 : 0.55, ease: [0.2, 0.8, 0.25, 1] }}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s || e.pointerType === 'mouse') return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) (dx < 0 ? next : prev)();
        }}
      >
        {/* boards: the leather the pages sit in */}
        <div className="book-boards" style={{ background: col, left: L.two && (opening || closingNow) ? L.bookW / 2 : 0, right: 0 }} />
        {L.two && <div className="book-spine-shadow" style={{ left: L.bookW / 2 - 12 }} />}

        {/* the open spread (hidden while a leaf turns or the cover is moving) */}
        {L.two && (
          <div className="book-paper book-paper-left" style={{ left: L.board, top: L.board, width: L.pageW, height: L.paperH, opacity: opening || closingNow ? 0 : 1, cursor: at > firstCol ? 'w-resize' : 'default' }} onClick={(e) => !(e.target as HTMLElement).closest('button,a') && prev()}>
            {!flipping && pageChrome(leftCol, 'left')}
          </div>
        )}
        <div className="book-paper book-paper-right" style={{ left: L.two ? L.board + L.pageW : L.board, top: L.board, width: L.pageW, height: L.paperH, cursor: at < lastAt ? 'e-resize' : 'default' }} onClick={(e) => !(e.target as HTMLElement).closest('button,a') && next()}>
          {!flipping && pageChrome(rightCol, 'right')}
        </div>
        <div
          className="absolute"
          style={{ left: L.board + L.padOuter, top: L.board + L.padTop, width: L.flowW, height: L.colH, overflow: 'clip', visibility: flipping ? 'hidden' : 'visible', clipPath: L.two && (opening || closingNow) ? `inset(0 0 0 ${L.colW + L.gap}px)` : undefined }}
          // Never let focus or scrollIntoView slide the pages sideways; turn to the page instead.
          onScroll={(e) => {
            e.currentTarget.scrollLeft = 0;
            e.currentTarget.scrollTop = 0;
          }}
          onFocus={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const off = Math.floor((e.target.getBoundingClientRect().left - box.left) / step);
            const shown = L.two ? leftCol : rightCol;
            if (off < 0 || off > (L.two ? 1 : 0)) turnTo(shown + off);
          }}
        >
          <div ref={flowRef} className="book-flow relative" style={{ width: L.flowW, height: L.colH, columnWidth: L.colW, columnGap: L.gap, fontSize: L.font, transform: `translateX(${-(L.two ? leftCol : rightCol) * step}px)` }}>
            <BookFlow {...flowProps} live />
          </div>
        </div>

        {/* a turning leaf, with the pages under it */}
        {flip && L.two && (
          <>
            <div className="absolute" style={{ left: L.board, top: L.board }}>
              <PageCopy c={fwd ? flip.from : flip.to} side="left" />
            </div>
            <div className="absolute" style={{ left: L.board + L.pageW, top: L.board }}>
              <PageCopy c={fwd ? flip.to + 1 : flip.from + 1} side="right" />
            </div>
            <motion.div
              className="book-leaf"
              style={{ left: fwd ? L.board + L.pageW : L.board, top: L.board, width: L.pageW, height: L.paperH, transformOrigin: fwd ? 'left center' : 'right center' }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: fwd ? -180 : 180 }}
              transition={{ duration: FLIP_MS / 1000, ease: [0.45, 0.05, 0.3, 1] }}
            >
              <div className="book-leaf-face">
                <PageCopy c={fwd ? flip.from + 1 : flip.from} side={fwd ? 'right' : 'left'} />
                <motion.div className="book-leaf-shade" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.35, 0.6] }} transition={{ duration: FLIP_MS / 1000 }} />
              </div>
              <div className="book-leaf-face book-leaf-back">
                <PageCopy c={fwd ? flip.to : flip.to + 1} side={fwd ? 'left' : 'right'} />
                <motion.div className="book-leaf-shade" initial={{ opacity: 0.6 }} animate={{ opacity: [0.6, 0.3, 0] }} transition={{ duration: FLIP_MS / 1000 }} />
              </div>
            </motion.div>
          </>
        )}
        {flip && !L.two && (
          <>
            <div className="absolute" style={{ left: L.board, top: L.board }}>
              <PageCopy c={fwd ? flip.to : flip.from} side="right" />
            </div>
            <motion.div
              className="book-leaf"
              style={{ left: L.board, top: L.board, width: L.pageW, height: L.paperH, transformOrigin: 'left center' }}
              initial={{ rotateY: fwd ? 0 : -110, opacity: fwd ? 1 : 0 }}
              animate={{ rotateY: fwd ? -110 : 0, opacity: fwd ? 0 : 1 }}
              transition={{ duration: FLIP_MS / 1000, ease: [0.45, 0.05, 0.3, 1] }}
            >
              <div className="book-leaf-face">
                <PageCopy c={fwd ? flip.from : flip.to} side="right" />
              </div>
            </motion.div>
          </>
        )}

        {/* the front cover: closed while it flies in, swings open, and closes again on the way back */}
        {(opening || closingNow) && (
          <motion.div
            className="book-leaf"
            style={{ left: L.two ? L.bookW / 2 : 0, top: 0, width: halfW, height: L.bookH, transformOrigin: 'left center', zIndex: 5 }}
            initial={{ rotateY: phase === 'closing' ? (L.two ? -180 : -120) : 0 }}
            animate={{ rotateY: phase === 'opening' ? (L.two ? -180 : -120) : 0, opacity: !L.two && phase === 'opening' ? 0 : 1 }}
            transition={{ duration: phase === 'opening' ? 0.75 : 0.55, ease: [0.5, 0.05, 0.25, 1], delay: phase === 'opening' ? 0.05 : 0 }}
          >
            <div className="book-leaf-face">{coverFace}</div>
            <div className="book-leaf-face book-leaf-back" style={{ background: col }}>
              {L.two && (
                <div className="absolute" style={{ right: L.board, top: L.board }}>
                  <PageCopy c={phase === 'closing' ? leftCol : 0} side="left" />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* the ribbon */}
        {L.two && !(opening || closingNow) && <motion.div className="book-ribbon" style={{ left: L.bookW / 2 + 18 }} animate={{ rotate: flipping ? [0, 6, -3, 0] : 0 }} transition={{ duration: 0.7 }} />}
      </motion.div>

      {/* Walkthrough: what to do on this page, then the unlock once the book is finished */}
      {coach && phase === 'open' && !done && !unlockOpen && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="tut-coach keep-white" role="status">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F2C94C]">{at >= lastAt ? 'Step 3 of 4 · Finish it' : 'Step 2 of 4 · Turn the pages'}</p>
          <p className="mt-1 text-sm">
            {at >= lastAt ? 'That’s the end. Click “Finish the book” on the page to complete it.' : 'Flip through it: click the page, press the right arrow, or hit Next. Keep going until you reach the end.'}
          </p>
        </motion.div>
      )}
      {coach && unlockOpen && (
        <motion.div className="tut-unlock" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alertdialog" aria-label="Chapter unlocked">
          <motion.div initial={{ scale: 0.9, y: 12 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F2C94C]">Book finished</p>
            <h3 className="mt-1">Another chapter unlocked</h3>
            <p>
              You’ve read {mod.title}. Drifters out in the world can now quiz you on it, and the next chapter of your story is open. Next up: the computer, where the flashcards and the video live.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="tut-btn tut-btn-go" autoFocus onClick={() => { sessionRef.current++; stopSpeaking(); onGoComputer?.(); }}>
                Go to the computer
              </button>
              <button type="button" className="tut-btn" onClick={() => setUnlockOpen(false)}>
                Keep reading
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Controls */}
      {phase === 'open' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="book-dock keep-white"
        >
          <button type="button" className="book-btn" onClick={prev} disabled={at <= firstCol} aria-keyshortcuts="ArrowLeft">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Back
          </button>
          <button type="button" className="book-btn" onClick={() => turnTo(2)}>
            <ListOrdered className="h-4 w-4" aria-hidden="true" /> Contents
          </button>
          <span className="book-pagelabel" aria-live="polite">
            {pageLabel}
          </span>
          <button type="button" className="book-btn" onClick={toggleRead} aria-pressed={reading !== null}>
            {reading !== null ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
            {reading !== null ? 'Stop reading' : 'Read aloud'}
          </button>
          <button type="button" className="book-btn book-btn-main" onClick={next} disabled={at >= lastAt} aria-keyshortcuts="ArrowRight">
            {at >= lastAt ? 'The end' : 'Next'} {at < lastAt && <ChevronRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </motion.div>
      )}

      {justFinished && (
        <p className="sr-only" role="status">
          You finished {mod.title}. Drifters can now ask you about it.
        </p>
      )}
    </div>
  );
}
