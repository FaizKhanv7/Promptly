// The battle's interface is a grimoire. It sits closed on the stage with a pixel-art cover; clicking it flips the cover open in 3D
// to the spells, a few curved pages cascade over, and a page turns to each question and result. On small screens it falls back to a
// flat two-page card.

import { Children, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import type { SpellId } from '../../arena/types';
import { SPRITES } from '../../arena/sprites/manifest';
import './BattleBook.css';

export type Spread = 'menu' | 'question' | 'result';

export function Sigil({ spell, className = 'h-7 w-7' }: { spell: SpellId; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {spell === 'spark' && <><circle cx="16" cy="16" r="4" /><path d="M16 3v6M16 23v6M3 16h6M23 16h6M7 7l4 4M21 21l4 4M25 7l-4 4M11 21l-4 4" /></>}
      {spell === 'bolt' && <><circle cx="16" cy="16" r="13" /><path d="M18 5l-7 12h6l-3 10 9-14h-6l3-8z" /></>}
      {spell === 'nova' && <><circle cx="16" cy="16" r="13" /><circle cx="16" cy="16" r="9" strokeDasharray="2 3" /><path d="M16 4l2.6 8.4L27 16l-8.4 2.6L16 28l-2.6-9.4L5 16l8.4-3.6z" /></>}
    </svg>
  );
}

export function SpellDiagram({ spell }: { spell: SpellId }) {
  return (
    <div key={spell} className={`grim-diagram grim-diagram-${spell}`} aria-hidden="true">
      <svg viewBox="0 0 160 96" fill="none" stroke="currentColor" strokeWidth="1">
        <ellipse cx="80" cy="73" rx="53" ry="10" opacity=".3" />
        <path d="M20 73h15m90 0h15M80 9v8M25 32l6 6m98 0 6-6" opacity=".45" />
        <circle className="grim-diagram-orbit" cx="80" cy="45" r="31" strokeDasharray="2 6" opacity=".5" />
        {spell === 'spark' && <><circle className="grim-diagram-wave" cx="80" cy="45" r="22" /><circle className="grim-diagram-wave grim-diagram-wave-late" cx="80" cy="45" r="15" /></>}
        {spell === 'bolt' && <><path className="grim-diagram-arc" d="M36 58l17-20-3 15 19-24M91 62l17-18-3 14 20-23" strokeWidth="1.5" /><path d="M40 24l3 5m76-5-3 5" /></>}
        {spell === 'nova' && <><path className="grim-diagram-star" d="M80 8l8 26 28 11-28 8-8 28-8-28-28-8 28-11z" /><circle cx="80" cy="45" r="37" opacity=".25" /></>}
      </svg>
      <Sigil spell={spell} className="grim-diagram-sigil" />
    </div>
  );
}

export function Page({ side, children, className = '' }: { side: 'left' | 'right'; children: ReactNode; className?: string }) {
  return <div className={`grim-page grim-page-${side} ${className}`}>{children}</div>;
}

type BookProps = {
  /** Which pair of pages is showing; null hides the book. */
  spread: Spread | null;
  /** The spells spread stays closed (cover showing) until the player clicks the book. */
  opened: boolean;
  onOpen: () => void;
  onClose?: () => void;
  sceneW: number;
  sceneH?: number;
  maxWidth?: number;
  label: string;
  /** Two <Page> elements: the left page, then the right page. */
  children: ReactNode;
};

export default function Book(props: BookProps) {
  return props.sceneW >= 600 ? <Book3D {...props} /> : <FlatBook {...props} />;
}

const SEGS = 7;        // a turning leaf is built from this many strips so it can bend
const BEND = 8;        // degrees each strip leans on the one before it, at the most bent moment
const FLIP = { duration: 0.9, ease: [0.45, 0.05, 0.2, 1] as [number, number, number, number] };

/** One strip of a turning leaf. Each strip hangs off the previous one and leans a little further, so the leaf curls. */
function Strip({ depth, w, root, bend, shade }: { depth: number; w: number; root: MotionValue<number>; bend: MotionValue<number>; shade: MotionValue<number> }) {
  return (
    <motion.div className="b3-strip" style={{ left: depth === 0 ? 0 : w, width: w + 1, rotateY: depth === 0 ? root : bend }}>
      <span className="b3-strip-face"><motion.span className="b3-strip-shade" style={{ opacity: shade }} /></span>
      {depth < SEGS - 1 && <Strip depth={depth + 1} w={w} root={root} bend={bend} shade={shade} />}
    </motion.div>
  );
}

/** A page turning over the spine. It lifts, curls as it swings across, and fades once it has landed on the left. */
function CurvedLeaf({ pw, delay = 0, duration = 0.75, z = 3 }: { pw: number; delay?: number; duration?: number; z?: number }) {
  const p = useMotionValue(0);
  useEffect(() => {
    const c = animate(p, 1, { duration, delay, ease: [0.45, 0.05, 0.25, 1] });
    return () => c.stop();
  }, [p, duration, delay]);
  const root = useTransform(p, (v) => -178 * v);
  const bend = useTransform(p, (v) => Math.sin(Math.PI * v) * BEND);
  const shade = useTransform(bend, (b) => (Math.abs(b) / BEND) * 0.3);
  const opacity = useTransform(p, [0, 0.9, 1], [1, 1, 0]);
  return (
    <motion.div className="b3-leafwrap" style={{ opacity, transform: `translateZ(${z}px)` }} aria-hidden="true">
      <Strip depth={0} w={pw / SEGS} root={root} bend={bend} shade={shade} />
    </motion.div>
  );
}

/**
 * The 3D book, built from the supplied illustrations: the closed book is the cover face, and the two open pages are framed by the
 * open-book art (stretched in the middle so they fit any height). The cover swings open on its spine, a few curved leaves cascade
 * over after it, and one curved leaf turns the page between spreads.
 */
function Book3D({ spread, opened, onOpen, sceneW, sceneH, label, children }: BookProps) {
  const reduce = !!useReducedMotion();
  const prev = useRef<Spread | null>(null);
  const wasOpen = useRef(false);
  const [turn, setTurn] = useState(0);
  const [burst, setBurst] = useState(0);
  const [hover, setHover] = useState(false);

  const open = !!spread && (spread !== 'menu' || opened);
  // Closed, the book sits on the stage. Open, it fills the screen below the health bars, so the pages read like a page.
  const CLOSED_H = 330;
  const closedW = Math.round(CLOSED_H * (SPRITES['book-closed']?.frameW ?? 128) / (SPRITES['book-closed']?.frameH ?? 146));
  const openH = Math.max(CLOSED_H, Math.min(Math.round((sceneH ?? 620) - 196), 760));
  const BOOK_H = open ? openH : CLOSED_H;
  const pw = open ? Math.floor(Math.min(openH * 0.88, (sceneW - 32) / 2)) : Math.min(closedW, (sceneW - 40) / 2);
  const bookW = open ? pw : closedW;
  // The page frame is pixel art: draw its border at a whole multiple of its 13px slice.
  const frame = open && openH >= 560 ? 4 : 2;

  useEffect(() => {
    if (reduce) return;
    if (open && !wasOpen.current) setBurst((n) => n + 1);                                   // the book just opened: cascade the pages
    else if (open && spread && prev.current && prev.current !== spread) setTurn((n) => n + 1); // already open: turn one page
    wasOpen.current = open;
    prev.current = spread;
  }, [open, spread, reduce]);

  const [left, right] = Children.toArray((children as ReactElement<{ children: ReactNode }>)?.props?.children ?? []);
  const src = (id: string) => SPRITES[id]?.src;

  return (
    <AnimatePresence>
      {spread && (
        <motion.div
          key="book"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-4"
          initial={reduce ? false : { y: 70, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: 50, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
        >
          <span className={`b3-dim ${open ? 'is-on' : ''}`} aria-hidden="true" />
          <div className="b3-stage pointer-events-auto" style={{ width: pw * 2, perspective: 1500, perspectiveOrigin: '50% 25%' }} role="dialog" aria-label={label} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
            <div className="b3-floor" style={{ transform: `scaleX(${open ? 1 : 0.4})` }} aria-hidden="true" />
            <motion.div
              className="b3"
              style={{
                transformStyle: 'preserve-3d',
                width: bookW,
                height: BOOK_H,
                ['--b3-h' as string]: `${BOOK_H}px`,
                ['--b3-b' as string]: `${13 * frame}px`,
                ['--b3-s' as string]: `${3 * frame}px`,
                ['--b3-k' as string]: open ? Math.min(1.5, Math.max(1, openH / 470)).toFixed(2) : '1',
                ['--b3-left' as string]: `url(${src('book-left')})`,
                ['--b3-right' as string]: `url(${src('book-right')})`,
                transition: reduce ? 'none' : 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1), height 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              initial={false}
              animate={{ x: open ? 0 : -closedW / 2, y: !open && hover ? -8 : 0, scale: !open && hover ? 1.08 : 1, rotateX: open ? 10 : hover ? 4 : 8, rotateY: open ? 0 : hover ? 8 : 14 }}
              transition={reduce ? { duration: 0 } : { ...FLIP, duration: open ? FLIP.duration : 0.28 }}
            >
              {/* the right-hand page */}
              <div className="b3-rightpage" style={{ visibility: open ? 'visible' : 'hidden' }}>
                <div key={spread} className="b3-swap b3-swap-right">{right}</div>
              </div>

              {/* the cover: its outside is the closed-book art, its inside is the left page */}
              <motion.div className="b3-cover" style={{ transformStyle: 'preserve-3d' }} initial={false} animate={{ rotateY: open ? -180 : 0 }} transition={reduce ? { duration: 0 } : { ...FLIP, duration: 1.0 }}>
                <button type="button" className="b3-front" onClick={onOpen} disabled={open} tabIndex={open ? -1 : 0} data-autofocus={!open ? '' : undefined} aria-label="Open the spell book to attack">
                  <img src={src('book-closed')} alt="" draggable={false} className="b3-art" />
                  <span className="b3-attack" aria-hidden="true">
                    Attack
                    <span className="b3-attack-key">A</span>
                  </span>
                </button>
                <div className="b3-inside" style={{ visibility: open ? 'visible' : 'hidden' }}>
                  <div key={spread} className="b3-swap b3-swap-left">{left}</div>
                </div>
              </motion.div>

              {/* pages that cascade over when the book opens, and the page that turns between spreads */}
              {burst > 0 && !reduce && [0, 1, 2].map((i) => <CurvedLeaf key={`b${burst}-${i}`} pw={pw - 32} delay={0.14 + i * 0.12} duration={0.8} z={3 + i * 0.4} />)}
              {turn > 0 && !reduce && <CurvedLeaf key={`t${turn}`} pw={pw - 32} duration={0.8} z={3} />}
              <span className="b3-ribbon" aria-hidden="true" style={{ opacity: open ? 1 : 0 }} />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


/** Small screens: the same pages as a flat card, no 3D. The spells spread is always open. */
function FlatBook({ spread, maxWidth, label, children }: BookProps) {
  const reduce = !!useReducedMotion();
  const wide = spread === 'question' || spread === 'result';
  return (
    <AnimatePresence>
      {spread && (
        <motion.div
          key="book"
          className="pointer-events-auto absolute inset-x-0 bottom-0 flex justify-center p-3"
          initial={reduce ? false : { y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        >
          <div role="dialog" aria-label={label} className="grim w-full" style={{ maxWidth: wide ? 940 : Math.min(maxWidth ?? 640, 640) }}>
            <div className="grim-cover">
              <div className="grim-spread">
                {children}
                <span className="grim-spine" aria-hidden="true" />
                <span className="grim-ribbon" aria-hidden="true" />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

