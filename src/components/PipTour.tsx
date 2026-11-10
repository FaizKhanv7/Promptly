'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, ArrowLeft } from 'lucide-react';
import PipChat from './PipChat';

/* ── Tour steps ─────────────────────────────────────────────────────────── */

interface TourStep {
  id: string;           // matches data-tour-id on the section (for scrolling)
  target: string;       // matches data-tour-target (for spotlight)
  pip: string;          // which pip image to show
  title: string;
  body: string;
}

const STEPS: TourStep[] = [
  {
    id: 'hero',
    target: 'hero-cta',
    pip: '/jollypip.png',
    title: 'Welcome to Promptly!',
    body: 'Start learning here, or take the 3D tour. No account needed to begin.',
  },
  {
    id: 'how-it-works',
    target: 'how-it-works-orbit',
    pip: '/readingpip.png',
    title: 'How it works',
    body: 'Every module has five steps: article, flashcards, video, mini-game, then quiz.',
  },
  {
    id: 'curriculum',
    target: 'curriculum-accordion',
    pip: '/computerpip.png',
    title: 'The curriculum',
    body: 'Browse every module here. Each covers a key AI concept, start in any order.',
  },
  {
    id: 'why-matters',
    target: 'why-matters-scroll',
    pip: '/cheerpip.png',
    title: 'Why it matters',
    body: 'Real, sourced evidence for why understanding AI matters right now.',
  },
  {
    id: 'faq',
    target: 'faq-list',
    pip: '/musicpip.png',
    title: 'Got questions?',
    body: 'From how XP works to where facts come from. All answered here, no sign-up needed.',
  },
];

/* ── Spotlight overlay ──────────────────────────────────────────────────── */

function Spotlight({ targetSelector }: { targetSelector: string }) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const update = () => {
      const el = document.querySelector(`[data-tour-target="${targetSelector}"]`);
      if (el) setRect(el.getBoundingClientRect());
    };
    // Delay first measurement so smooth-scroll has time to settle
    const t = setTimeout(update, 400);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [targetSelector]);

  if (!rect) return null;

  const pad = 16;
  const x = rect.left - pad;
  const y = rect.top - pad;
  const w = rect.width + pad * 2;
  const h = rect.height + pad * 2;

  return (
    <svg
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 48 }}
    >
      <defs>
        <mask id="pip-spotlight-mask">
          <rect width="100%" height="100%" fill="white" />
          <rect x={x} y={y} width={w} height={h} rx={16} fill="black" />
        </mask>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="rgba(0,0,0,0.55)"
        mask="url(#pip-spotlight-mask)"
      />
      {/* glowing border around spotlight */}
      <rect
        x={x} y={y} width={w} height={h} rx={16}
        fill="none"
        stroke="rgba(78,112,64,0.7)"
        strokeWidth={2}
      />
    </svg>
  );
}

/* ── Pip mascot (tilting animation) ────────────────────────────────────── */

function PipMascot({ src }: { src: string }) {
  return (
    <motion.img
      src={src}
      alt="Pip"
      className="w-20 h-20 object-contain drop-shadow-md select-none"
      animate={{ rotate: [-4, 4, -4] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      key={src}
    />
  );
}

/* ── Main component ─────────────────────────────────────────────────────── */

export type PipTourPhase = 'intro' | 'tour' | 'chat';

interface PipTourProps {
  onPhaseChange?: (phase: PipTourPhase) => void;
}

export default function PipTour({ onPhaseChange }: PipTourProps) {
  const [phase, setPhase] = useState<PipTourPhase>('intro');
  const [step, setStep] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const scrollTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goPhase = useCallback((p: PipTourPhase) => {
    setPhase(p);
    onPhaseChange?.(p);
  }, [onPhaseChange]);

  const dismiss = useCallback(() => {
    goPhase('chat');
  }, [goPhase]);

  const startTour = useCallback(() => {
    setStep(0);
    goPhase('tour');
  }, [goPhase]);

  /* Scroll the target section into view each time the step changes */
  useEffect(() => {
    if (phase !== 'tour') return;
    const el = document.querySelector(`[data-tour-id="${STEPS[step].id}"]`);
    if (!el) return;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => {
      if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    };
  }, [step, phase]);

  const next = () => {
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      goPhase('chat');
    }
  };

  const prev = () => setStep((s) => Math.max(0, s - 1));

  const current = STEPS[step];

  return (
    <>
      {/* ── Spotlight (tour phase only) ────────────────────────────────── */}
      <AnimatePresence>
        {phase === 'tour' && (
          <motion.div
            key="spotlight"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ zIndex: 48 }}
            className="fixed inset-0 pointer-events-none"
          >
            <Spotlight targetSelector={current.target} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Intro card ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {phase === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 32, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="fixed bottom-6 right-6 z-[49] w-72 rounded-3xl bg-white shadow-[0_8px_40px_rgba(36,24,20,0.18)] border border-[#E5E7EB] overflow-hidden"
          >
            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <PipMascot src="/jollypip.png" />
                <button
                  onClick={dismiss}
                  className="w-7 h-7 flex items-center justify-center rounded-full text-[#A39384] hover:text-[#241C18] hover:bg-[#F5EFE6] transition-colors"
                  aria-label="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-[#241C18] font-semibold text-base leading-snug">
                Hey! I'm Pip 👋
              </h3>
              <p className="text-[#63564A] text-sm mt-1.5 leading-relaxed">
                Want a quick tour of everything Promptly has to offer?
              </p>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={dismiss}
                  className="flex-1 text-sm py-2 rounded-full border border-[#DFD4C5] text-[#8C7A64] hover:bg-[#F5EFE6] transition-colors"
                >
                  Maybe later
                </button>
                <button
                  onClick={startTour}
                  className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 rounded-full bg-[#241814] text-white hover:bg-[#3D2C24] transition-colors font-medium"
                >
                  Show me around
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Tour step card ────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {phase === 'tour' && (
          <motion.div
            key={`tour-${step}`}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="fixed bottom-6 right-6 z-[49] w-72 rounded-3xl bg-white shadow-[0_8px_40px_rgba(36,24,20,0.18)] border border-[#E5E7EB] overflow-hidden"
          >
            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <PipMascot src={current.pip} />
                <div className="flex flex-col items-end gap-1">
                  <button
                    onClick={dismiss}
                    className="w-7 h-7 flex items-center justify-center rounded-full text-[#A39384] hover:text-[#241C18] hover:bg-[#F5EFE6] transition-colors"
                    aria-label="End tour"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <span className="text-[10px] text-[#A39384]">
                    {step + 1} / {STEPS.length}
                  </span>
                </div>
              </div>

              <h3 className="text-[#241C18] font-semibold text-base leading-snug">
                {current.title}
              </h3>
              <p className="text-[#63564A] text-sm mt-1.5 leading-relaxed">
                {current.body}
              </p>

              <div className="flex gap-2 mt-4">
                {step > 0 && (
                  <button
                    onClick={prev}
                    className="flex items-center justify-center gap-1 text-sm px-3 py-2 rounded-full border border-[#DFD4C5] text-[#8C7A64] hover:bg-[#F5EFE6] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                )}
                <button
                  onClick={next}
                  className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 rounded-full bg-[#241814] text-white hover:bg-[#3D2C24] transition-colors font-medium"
                >
                  {step < STEPS.length - 1 ? (
                    <>Next <ArrowRight className="w-3.5 h-3.5" /></>
                  ) : (
                    <>Done! 🎉</>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Chat bubble (collapsed state) ────────────────────────────── */}
      <AnimatePresence>
        {phase === 'chat' && (
          <motion.div
            key="chat-bubble"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="fixed bottom-6 right-6 z-[49]"
          >
            <button
              onClick={() => setChatOpen((o) => !o)}
              className="relative w-14 h-14 rounded-full bg-[#241814] shadow-[0_4px_24px_rgba(36,24,20,0.35)] flex items-center justify-center hover:bg-[#3D2C24] transition-colors"
              aria-label="Open Pip assistant"
            >
              <AnimatePresence mode="wait">
                {chatOpen ? (
                  <motion.span
                    key="x"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="absolute"
                  >
                    <X className="w-5 h-5 text-white" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="pip"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="absolute"
                  >
                    <img
                      src="/edupip.png"
                      alt="Pip"
                      className="w-9 h-9 object-contain"
                    />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* Pulsing ring when closed */}
            {!chatOpen && (
              <span className="absolute inset-0 rounded-full border-2 border-[#4E7040] animate-ping opacity-30 pointer-events-none" />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Chat popup ────────────────────────────────────────────────── */}
      <PipChat open={phase === 'chat' && chatOpen} onClose={() => setChatOpen(false)} />
    </>
  );
}
