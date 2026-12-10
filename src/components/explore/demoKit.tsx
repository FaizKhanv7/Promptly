import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { prefersReducedMotion } from '../../lib/motion';
import { translateText, useTranslationStatus } from '../../lib/pageTranslator';

/** True while the element is at least partly on screen. */
export function useOnScreen<T extends Element>(ref: RefObject<T | null>, threshold = 0.25) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { threshold });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold]);
  return on;
}

export type Beat<B extends string> = { beat: B; ms: number };

/**
 * Steps through a demo's beats on a timer while `active`, looping forever.
 * Returns the current beat and how many loops have finished. With reduced
 * motion it holds on `still` and never advances.
 */
export function useBeats<B extends string>(beats: Beat<B>[], active: boolean, still: B) {
  const [step, setStep] = useState(0);
  const [loop, setLoop] = useState(0);
  const [reduced] = useState(prefersReducedMotion);
  useEffect(() => {
    if (reduced || !active) return;
    const t = window.setTimeout(() => {
      if (step < beats.length - 1) setStep(step + 1);
      else {
        setStep(0);
        setLoop((n) => n + 1);
      }
    }, beats[step].ms);
    return () => window.clearTimeout(t);
  }, [step, active, reduced, beats]);
  return { beat: reduced ? still : beats[step].beat, step, loop, reduced };
}

/** Reveals `text` a few characters at a time while `on`, from empty. */
export function useTyping(english: string, on: boolean, cps = 28) {
  // Typed in the reader's language: half a sentence wouldn't match the catalog.
  useTranslationStatus();
  const text = translateText(english);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) {
      setN(0);
      return;
    }
    const t = window.setInterval(() => setN((v) => Math.min(text.length, v + 1)), 1000 / cps);
    return () => window.clearInterval(t);
  }, [on, text, cps]);
  return text.slice(0, on ? n : 0);
}

/** The frame around a demo animation: a plain rounded panel. `path` names the page it shows (kept for reference, not drawn). */
export function DemoWindow({ children, className = '', tone = 'light' }: { path?: string; children: ReactNode; className?: string; tone?: 'light' | 'pro' }) {
  const pro = tone === 'pro';
  return (
    <div
      aria-hidden="true"
      inert
      className={`relative isolate overflow-hidden rounded-3xl border ${pro ? 'border-[var(--pro-border)] bg-[var(--pro-bg)] shadow-[0_30px_80px_-40px_rgba(41,211,113,0.4)]' : 'border-edge bg-white shadow-[0_30px_70px_-36px_rgba(36,28,24,0.5)]'} ${className}`}
    >
      {children}
    </div>
  );
}

/** The demo cursor: glides to (x, y) in px within its positioned parent, and "clicks". */
export function Cursor({ x, y, clicking = false, hidden = false }: { x: number; y: number; clicking?: boolean; hidden?: boolean }) {
  if (prefersReducedMotion()) return null;
  return (
    <svg
      className={`qb-cursor pointer-events-none absolute left-0 top-0 ${clicking ? 'is-clicking' : ''} ${hidden ? 'opacity-0' : ''}`}
      style={{ transform: `translate(${x}px, ${y}px)` }}
      width="24"
      height="28"
      viewBox="0 0 26 30"
    >
      <path d="M3 2l19 12.5-8.2 1.6 4.6 9.3-3.6 1.8-4.6-9.4L4.4 23z" fill="#241C18" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Where to point the cursor at an element, relative to a container. */
export function aimAt(container: HTMLElement | null, el: HTMLElement | null, fx = 0.5, fy = 0.55) {
  if (!container || !el) return null;
  const a = container.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  return { x: b.left - a.left + b.width * fx, y: b.top - a.top + b.height * fy };
}

/** A stable ref map for aiming at named targets. */
export function useTargets<K extends string>() {
  const refs = useRef<Partial<Record<K, HTMLElement | null>>>({});
  const set = (k: K) => (el: HTMLElement | null) => {
    refs.current[k] = el;
  };
  return { refs, set };
}
