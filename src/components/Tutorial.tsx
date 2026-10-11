import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ArrowRight, ArrowLeft, Compass, Layers, ListChecks, Award, Trophy, MessageCircle } from 'lucide-react';

export const TUTORIAL_STORAGE_KEY = 'promptly-tutorial-seen-v1';

const STEPS = [
  {
    Icon: Compass,
    title: 'Welcome to Promptly',
    body: 'A free, self-paced AI literacy course. Here’s a 30-second tour of how everything fits together.',
  },
  {
    Icon: Layers,
    title: 'Seven modules',
    body: 'The curriculum is seven modules, from AI fundamentals to the future of the field. Work through them in order, or jump around from the Modules page.',
  },
  {
    Icon: ListChecks,
    title: 'Five steps per module',
    body: 'Each module is one unit: Article, Flashcards, Video, Mini-game, then Quiz. The checklist on the left of every module page tracks exactly where you are.',
  },
  {
    Icon: Award,
    title: 'XP and 3D badges',
    body: 'Every step earns XP. Pass a module’s quiz at 80%+ to master it and unlock a unique, procedurally generated 3D badge.',
  },
  {
    Icon: Trophy,
    title: 'Leaderboard & profile',
    body: 'Set up a display name (never your email) on your Profile page to appear on the Leaderboard and show off your badges.',
  },
  {
    Icon: MessageCircle,
    title: 'AI homework helper',
    body: 'The floating assistant button explains how AI works and coaches your homework: it won’t just hand you finished answers.',
  },
];

export default function Tutorial({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  const finish = () => {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    onClose();
    setIndex(0);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={finish}
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md rounded-3xl bg-[#FAF6F0] border border-[#DFD4C5] shadow-2xl p-7 text-[#241C18]"
            role="dialog"
            aria-modal="true"
            aria-label="Site tutorial"
          >
            <button
              type="button"
              onClick={finish}
              aria-label="Close tutorial"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#E5DCD0]/70 hover:bg-[#D8CEBF] text-[#75685B] hover:text-[#241C18] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Main mascot image at the top */}
            <div className="flex justify-center mb-5">
              <motion.div
                className="relative"
                animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
                transition={reduceMotion ? undefined : { duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img
                  src="/cheerpip.png"
                  alt="Cheerpip Mascot"
                  className="w-28 h-28 sm:w-32 sm:h-32 object-contain drop-shadow-md"
                />
              </motion.div>
            </div>

            {/* Step Icon badge & Title */}
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2EBDC] border border-[#CADBC1] text-[#3D5C30] text-xs font-medium mb-3">
                <step.Icon className="w-3.5 h-3.5" />
                <span>Step {index + 1} of {STEPS.length}</span>
              </div>
              <h3 className="text-[#241C18] text-xl font-bold mb-2.5 tracking-tight">
                {step.title}
              </h3>
              <p className="text-[#63564A] text-sm font-light leading-relaxed mb-8 max-w-sm mx-auto">
                {step.body}
              </p>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-[#DFD4C5]/70">
              <div className="flex gap-1.5">
                {STEPS.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === index ? 'w-6 bg-[#4E7040]' : 'w-1.5 bg-[#DFD4C5]'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => setIndex((i) => i - 1)}
                    className="inline-flex items-center gap-1 text-[#75685B] hover:text-[#241C18] text-sm font-medium transition-colors px-3 py-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (isLast ? finish() : setIndex((i) => i + 1))}
                  className="inline-flex items-center gap-2 bg-[#241814] text-[#FAF6F0] text-sm font-medium px-5 py-2.5 rounded-full hover:bg-[#3D2C24] transition-all shadow-sm"
                >
                  {isLast ? 'Get started' : 'Next'}
                  {!isLast && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
