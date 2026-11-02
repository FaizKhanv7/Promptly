import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Binary, Dices, Layers3, Orbit, RotateCcw, Rocket, Sparkles, User, Waypoints } from 'lucide-react';
import { useProgress } from '../../../context/ProgressContext';
import type { ChapterProps } from '../types';

const STAGES = [
  { label: 'Your prompt goes in', icon: Rocket },
  { label: 'Text becomes tokens', icon: Binary },
  { label: 'Tokens become meaning', icon: Orbit },
  { label: 'Words pay attention', icon: Waypoints },
  { label: 'Layers refine the idea', icon: Layers3 },
  { label: 'The next token is predicted', icon: Dices },
  { label: 'Repeat, one token at a time', icon: Sparkles },
];

export const TOUR_XP_AWARD_ID = 'ai-tour-complete';

// The recap reads like the Dashboard's "Module mastery" list, every row full.
export default function Finale({ beat, reduced, restart }: ChapterProps) {
  const { awardXp } = useProgress();

  useEffect(() => {
    awardXp(TOUR_XP_AWARD_ID, 50, 'AI Tour complete');
    // Award once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full w-full flex-col justify-center px-6 py-6 sm:px-10">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#75685B]">What you just saw</div>
          <div className="mt-1 text-2xl font-light text-[#241C18]">How an AI answers you</div>
        </div>
        <motion.div
          initial={reduced ? false : { scale: 0, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 2.3, type: 'spring', stiffness: 320, damping: 14 }}
          className="rounded-full border border-[#8BE3AE] bg-[#DEFBE9] px-4 py-1.5 text-sm font-semibold text-[#1B673B]"
        >
          +50 XP
        </motion.div>
      </div>

      <ul className="mt-6 space-y-3.5">
        {STAGES.map(({ label, icon: Icon }, i) => (
          <motion.li
            key={label}
            initial={reduced ? false : { opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.22, duration: 0.4 }}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3 text-sm text-[#241C18] sm:text-base">
                <Icon className="h-4 w-4 text-[#26A75C]" strokeWidth={1.8} />
                {label}
              </span>
              <motion.span
                initial={reduced ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.22 }}
                className="rounded-full border border-[#8BE3AE] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#1F8549]"
              >
                Learned
              </motion.span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F3F4F6]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#5ADC8C] to-[#26A75C]"
                initial={{ width: reduced ? '100%' : '0%' }}
                animate={{ width: '100%' }}
                transition={{ delay: 0.15 + i * 0.22, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.li>
        ))}
      </ul>

      {beat >= 1 && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/modules"
            className="inline-flex items-center gap-2.5 rounded-full bg-[#241814] px-6 py-3 text-sm font-medium text-[#FFFFFF] shadow-sm transition-all hover:bg-[#3D2C24] hover:shadow-md"
          >
            Start Learning <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#241C18] transition-all hover:bg-[#F9FAFB]"
          >
            <User className="h-4 w-4 text-[#317F4F]" /> Go to Dashboard
          </Link>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 rounded-full border border-[#8BE3AE] bg-[#DEFBE9] px-5 py-3 text-sm font-medium text-[#1B673B] transition-all hover:bg-[#C8F5DA]"
          >
            <RotateCcw className="h-4 w-4" /> Take it again
          </button>
        </motion.div>
      )}
    </div>
  );
}
