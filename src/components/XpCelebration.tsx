import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles, Star } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';

const SPARKLES = [
  { x: -82, y: -22, delay: 0.04, rotate: -24 },
  { x: 78, y: -30, delay: 0.12, rotate: 22 },
  { x: -58, y: 46, delay: 0.18, rotate: 38 },
  { x: 63, y: 45, delay: 0.24, rotate: -35 },
];

export default function XpCelebration() {
  const { xpCelebration, dismissXpCelebration } = useProgress();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!xpCelebration) return;
    const timer = window.setTimeout(() => dismissXpCelebration(xpCelebration.id), 2300);
    return () => window.clearTimeout(timer);
  }, [dismissXpCelebration, xpCelebration]);

  return (
    <AnimatePresence>
      {xpCelebration && (
        <motion.div
          key={xpCelebration.id}
          className="pointer-events-none fixed inset-x-0 top-20 z-[120] flex justify-center px-5"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -28, scale: 0.72 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          aria-live="polite"
          role="status"
        >
          <div className="relative min-w-[230px] overflow-visible rounded-3xl border-2 border-[#1FC55F] bg-[#D6FAE4] px-7 py-4 text-center shadow-[0_8px_0_#129B47,0_18px_34px_rgba(13, 122, 55,0.28)]">
            {SPARKLES.map((sparkle, index) => (
              <motion.span
                key={index}
                className="absolute left-1/2 top-1/2 text-[#F2B93A]"
                initial={reduceMotion ? false : { opacity: 0, x: 0, y: 0, rotate: 0, scale: 0 }}
                animate={{ opacity: 1, x: sparkle.x, y: sparkle.y, rotate: sparkle.rotate, scale: 1 }}
                transition={{ type: 'spring', stiffness: 280, damping: 16, delay: sparkle.delay }}
              >
                <Star className="h-5 w-5 fill-current" />
              </motion.span>
            ))}
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#199348]">
              <Sparkles className="h-4 w-4" />
              {xpCelebration.label}
            </div>
            <p className="mt-1 text-3xl font-black tracking-tight text-[#0D6E32]">+{xpCelebration.amount} XP</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
