import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { JUDGE_STOPS, stopGuide, stopHref, updateGuide, useJudgeGuide } from '../lib/judgeGuide';
import { hasSampleProgress, loadSampleProgress, restoreOwnProgress } from '../lib/deviceData';
import { prefersReducedMotion } from '../lib/motion';

type Box = { top: number; left: number; width: number; height: number };
const GAP = 14;
const EDGE = 12;

/** Finds a stop's element once the page has drawn it (pages load lazily). */
function useTarget(selector: string | undefined, onPage: boolean) {
  const [el, setEl] = useState<Element | null>(null);
  useEffect(() => {
    setEl(null);
    if (!selector || !onPage) return;
    let tries = 0;
    const find = () => {
      const found = [...document.querySelectorAll(selector)].find((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (found) setEl(found);
      else if (++tries < 40) timer = window.setTimeout(find, 150);
    };
    let timer = window.setTimeout(find, 60);
    return () => window.clearTimeout(timer);
  }, [selector, onPage]);
  return el;
}

/** Tracks an element's box on screen as the page scrolls and resizes. */
function useBox(el: Element | null) {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    if (!el) {
      setBox(null);
      return;
    }
    const r0 = el.getBoundingClientRect();
    const tall = r0.height > window.innerHeight * 0.6;
    // On phones the card docks at the bottom, so the highlight goes to the top of the screen.
    const offset = window.innerWidth < 640 || tall ? 84 : Math.max(110, (window.innerHeight - r0.height) / 2 - 80);
    const top = window.scrollY + r0.top - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [el]);
  return box;
}

/** Puts the card beside the highlighted part: below, above, right or left, whichever fits; docked in the corner otherwise. */
function place(box: Box | null, card: { w: number; h: number }): CSSProperties {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docked: CSSProperties = vw < 640 ? { left: EDGE, right: EDGE, bottom: EDGE } : { right: 24, bottom: 24 };
  if (!box || vw < 640) return docked;
  const clampX = (x: number) => Math.min(Math.max(EDGE, x), vw - card.w - EDGE);
  const clampY = (y: number) => Math.min(Math.max(80, y), vh - card.h - EDGE);
  if (box.top + box.height + GAP + card.h <= vh - EDGE && box.top + box.height > 60) return { top: box.top + box.height + GAP, left: clampX(box.left) };
  if (box.top - GAP - card.h >= 80 && box.top < vh) return { top: box.top - GAP - card.h, left: clampX(box.left) };
  if (box.left + box.width + GAP + card.w <= vw - EDGE) return { top: clampY(box.top), left: box.left + box.width + GAP };
  if (box.left - GAP - card.w >= EDGE) return { top: clampY(box.top), left: box.left - GAP - card.w };
  return docked;
}

/**
 * The judge tour, walked through with Pip: each stop opens its page,
 * highlights one part of it and explains what it is and which part of the
 * TSA brief it answers.
 */
export function JudgeWalkthrough() {
  const guide = useJudgeGuide();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sample, setSample] = useState(hasSampleProgress);
  const [listOpen, setListOpen] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [size, setSize] = useState({ w: 360, h: 260 });

  const open = guide.active && !guide.collapsed;
  const stop = JUDGE_STOPS[guide.step];
  const onPage = open && pathname === stop.path;
  const el = useTarget(stop.target, onPage);
  const box = useBox(onPage ? el : null);

  useLayoutEffect(() => {
    if (!card.current) return;
    const r = card.current.getBoundingClientRect();
    if (Math.abs(r.width - size.w) > 1 || Math.abs(r.height - size.h) > 1) setSize({ w: r.width, h: r.height });
  });
  useEffect(() => { if (open) heading.current?.focus({ preventScroll: true }); }, [open, guide.step]);
  useEffect(() => { setListOpen(false); }, [guide.step]);

  if (!open) return null;

  const last = guide.step === JUDGE_STOPS.length - 1;
  const go = (step: number) => {
    updateGuide({ step, collapsed: false });
    const next = JUDGE_STOPS[step];
    if (pathname !== next.path || next.query) navigate(stopHref(step));
    if (!next.target) window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const exit = () => {
    stopGuide();
    if (hasSampleProgress()) {
      restoreOwnProgress();
      window.location.reload();
    }
  };
  // Progress lives in React state that loads once, so the page reloads to show it.
  const toggleSample = () => {
    if (sample) restoreOwnProgress();
    else loadSampleProgress();
    setSample(!sample);
    window.location.reload();
  };

  const spot = box && {
    left: Math.max(4, box.left - 8),
    top: Math.max(4, box.top - 8),
    width: Math.min(box.width + 16, window.innerWidth - 8),
    height: Math.min(box.height + 16, window.innerHeight - Math.max(4, box.top - 8) - 4),
  };

  return (
    <>
      {spot && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[58] rounded-[22px] border-2 border-ink shadow-[0_0_0_4px_#D4EDCF,0_0_0_200vmax_rgba(25,20,15,0.45)] transition-all duration-300 motion-reduce:transition-none"
          style={spot}
        />
      )}
      <div
        ref={card}
        role="dialog"
        aria-modal="false"
        aria-labelledby="judge-stop-title"
        onKeyDown={(e) => {
          if (e.key === 'Escape') updateGuide({ collapsed: true });
          if (e.key === 'ArrowRight' && !last && !(e.target instanceof HTMLInputElement)) go(guide.step + 1);
          if (e.key === 'ArrowLeft' && guide.step > 0) go(guide.step - 1);
        }}
        className="fixed z-[59] w-auto rounded-3xl border-2 border-ink bg-white p-5 text-ink shadow-[0_18px_50px_-18px_rgba(25,20,15,0.55)] transition-[top,left] duration-300 motion-reduce:transition-none sm:w-[23rem]"
        style={place(box, size)}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <img src="/jollypip.png" alt="" className="h-8 w-8 object-contain" />
            Judge tour · {guide.step + 1} of {JUDGE_STOPS.length}
          </span>
          <span className="flex items-center gap-1">
            <button type="button" onClick={() => updateGuide({ collapsed: true })} className="min-h-9 rounded-full px-2.5 text-sm font-semibold text-ink/70 hover:bg-[rgba(36,28,24,0.06)] hover:text-ink">Hide</button>
            <button type="button" onClick={exit} className="min-h-9 rounded-full px-2.5 text-sm font-semibold text-ink/70 hover:bg-[rgba(36,28,24,0.06)] hover:text-ink">End</button>
          </span>
        </div>

        <div className="mt-3 flex h-1.5 gap-1" aria-hidden="true">
          {JUDGE_STOPS.map((_, i) => <span key={i} className={`h-full flex-1 rounded-full ${i <= guide.step ? 'bg-ink' : 'bg-[rgba(36,28,24,0.12)]'}`} />)}
        </div>

        <p className="marker mt-4 text-xs font-bold">{stop.criterion}</p>
        <h2 ref={heading} tabIndex={-1} id="judge-stop-title" className="mt-2 text-lg font-bold leading-snug tracking-tight outline-none">{stop.title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4E4338]" aria-live="polite">
          {pathname === stop.path ? stop.body : 'You left this stop’s page. Go back to pick up where you were.'}
        </p>

        {pathname !== stop.path ? (
          <button type="button" onClick={() => go(guide.step)} className="mt-4 inline-flex min-h-10 items-center rounded-2xl border-[1.5px] border-ink px-4 text-sm font-semibold hover:bg-[rgba(36,28,24,0.06)]">Back to this stop</button>
        ) : stop.sample && (
          <button type="button" onClick={toggleSample} className="mt-4 inline-flex min-h-10 items-center rounded-2xl border-[1.5px] border-ink px-4 text-sm font-semibold hover:bg-[rgba(36,28,24,0.06)]">
            {sample ? 'Remove sample progress' : 'Load sample progress'}
          </button>
        )}

        <div className="mt-5 flex items-center gap-2">
          <button type="button" onClick={() => go(guide.step - 1)} disabled={guide.step === 0} className="min-h-11 rounded-2xl border-[1.5px] border-ink px-4 text-sm font-semibold hover:bg-[rgba(36,28,24,0.06)] disabled:opacity-30">Back</button>
          <button type="button" onClick={last ? exit : () => go(guide.step + 1)} className="keep-white min-h-11 flex-1 rounded-2xl bg-ink px-4 text-sm font-semibold text-white hover:bg-[#3A302A]">
            {last ? 'Finish the tour' : JUDGE_STOPS[guide.step + 1].path === stop.path ? 'Next' : 'Next page'}
          </button>
          <button type="button" onClick={() => setListOpen((v) => !v)} aria-expanded={listOpen} className="min-h-11 rounded-2xl border-[1.5px] border-ink px-3 text-sm font-semibold hover:bg-[rgba(36,28,24,0.06)]">All</button>
        </div>

        {listOpen && (
          <ol className="mt-4 max-h-52 space-y-0.5 overflow-y-auto border-t-2 border-ink/10 pt-3">
            {JUDGE_STOPS.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === guide.step ? 'step' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm ${i === guide.step ? 'bg-[#D4EDCF] font-semibold' : 'hover:bg-[rgba(36,28,24,0.06)]'}`}
                >
                  <span className={`w-5 flex-none text-right text-xs font-bold ${guide.seen.includes(i) ? 'text-ink' : 'text-ink/40'}`}>{i + 1}</span>
                  <span className="truncate">{s.title}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

/** The hidden judge tour, as a pill in Pip's corner. */
export function JudgePanel({ className = '' }: { className?: string }) {
  const guide = useJudgeGuide();
  if (!guide.active || !guide.collapsed) return null;
  return (
    <button
      type="button"
      onClick={() => updateGuide({ collapsed: false })}
      className={`inline-flex h-11 items-center gap-2 rounded-full border-2 border-ink bg-white pl-1.5 pr-4 text-sm font-semibold text-ink shadow-md ${className}`}
    >
      <img src="/jollypip.png" alt="" className="h-8 w-8 object-contain" />
      Judge tour · {guide.step + 1}/{JUDGE_STOPS.length}
    </button>
  );
}
