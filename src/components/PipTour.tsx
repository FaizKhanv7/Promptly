import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '../lib/motion';
import PipChat from './PipChat';
import { PIP_SHORTCUT } from '../lib/pipShortcut';

const STEPS = [
  { target: 'hero', title: 'Welcome to Promptly', text: 'This short tour points out the four parts of the home page you’ll use most.' },
  { target: 'modules', title: 'Learn and practice', text: 'Work through seven modules, each with a reading, flashcards, a video, a mini-game and a quiz. Pip gives hints when you’re stuck.' },
  { target: 'calendar', title: 'Plan your study time', text: 'Pick your study days and times in the Study planner. Your daily streak appears next to your planned sessions.' },
  { target: 'teachers', title: 'Work with a class', text: 'Open Teachers to join with a classroom code or preview the teacher workspace.' },
];

function Spotlight({ target }: { target: string }) {
  const [bounds, setBounds] = useState<CSSProperties>();
  useEffect(() => {
    const element = document.querySelector(`[data-tour-target="${target}"]`);
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      setBounds({
        left: Math.max(4, rect.left - 9),
        top: rect.top - 9,
        width: Math.min(rect.width + 18, window.innerWidth - 8),
        height: rect.height + 18,
      });
    };
    element.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [target]);
  return bounds ? <div aria-hidden="true" className="pointer-events-none fixed z-[48] rounded-2xl ring-2 ring-[#1FB85A] shadow-[0_0_0_200vmax_rgba(25,20,15,0.42)]" style={bounds} /> : null;
}

export default function PipTour({ canTour }: { canTour: boolean }) {
  const [panel, setPanel] = useState<'closed' | 'chat' | 'tour'>('closed');
  const [step, setStep] = useState(0);
  const { pathname } = useLocation();
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const touring = canTour && panel === 'tour';
  const current = STEPS[step];

  useEffect(() => { setPanel('closed'); }, [pathname]);
  useEffect(() => { if (touring) heading.current?.focus({ preventScroll: true }); }, [touring, step]);

  const close = () => {
    setPanel('closed');
    launcher.current?.focus({ preventScroll: true });
  };

  // Ctrl+K / ⌘K opens (or closes) the Ask Pip bar from anywhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setPanel((current) => (current === 'chat' ? 'closed' : 'chat'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <PipChat open={panel === 'chat'} onClose={close} onTour={canTour ? () => { setStep(0); setPanel('tour'); } : undefined} />
      {touring && <Spotlight key={current.target} target={current.target} />}
      <div
        onKeyDown={(event) => {
          if (event.key === 'Escape' && panel !== 'closed') {
            event.stopPropagation();
            close();
          }
        }}
        className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-[49] flex w-[min(22rem,calc(100vw-2rem))] flex-col items-end [&>*]:pointer-events-auto"
      >
        {touring && (
          <section id="pip-tour" role="region" aria-labelledby="pip-tour-heading" className="mb-3 max-h-[min(24rem,calc(100dvh-6rem))] w-full overflow-y-auto rounded-3xl border border-[#E3E8E4] bg-white p-4 shadow-[0_14px_45px_-16px_rgba(36,28,24,0.35)] sm:p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#136E37]"><img src="/jollypip.png" alt="" className="h-8 w-8 object-contain" /> Step {step + 1} of {STEPS.length}</span>
              <button type="button" onClick={close} aria-label="End site tour" className="rounded-full p-2 text-[#4A4038] hover:bg-[#F6F7F6]"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>
            <h2 ref={heading} tabIndex={-1} id="pip-tour-heading" className="mt-3 text-lg font-semibold text-[#241C18] outline-none">{current.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5B4F45]">{current.text}</p>
            <div className="mt-4 flex justify-end gap-2">
              {step > 0 && <button type="button" onClick={() => setStep((n) => n - 1)} className="inline-flex items-center gap-1.5 rounded-full border border-[#E3E8E4] px-3 py-2 text-sm font-medium text-[#4A4038]"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back</button>}
              <button type="button" onClick={step === STEPS.length - 1 ? close : () => setStep((n) => n + 1)} className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D2C24]">
                {step === STEPS.length - 1 ? 'Done' : <>Next <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
              </button>
            </div>
          </section>
        )}
        <button
          ref={launcher}
          type="button"
          onClick={panel === 'closed' ? () => setPanel('chat') : close}
          aria-label={panel === 'closed' ? `Ask Pip (${PIP_SHORTCUT})` : 'Close Pip panel'}
          aria-keyshortcuts="Control+K Meta+K"
          title={`Ask Pip · ${PIP_SHORTCUT}`}
          aria-expanded={panel !== 'closed'}
          aria-controls={touring ? 'pip-tour' : 'pip-chat'}
          className="keep-white grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#241814] text-white shadow-[0_4px_20px_rgba(36,28,24,0.28)] transition-colors hover:bg-[#3D2C24]"
        >
          {panel === 'closed' ? <img src="/computerpip.png" alt="" className="h-10 w-10 object-contain" /> : <X className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
    </>
  );
}
