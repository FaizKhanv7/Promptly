import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Brain, Wrench, Scale, Globe, Palette, Rocket, Leaf, Flame } from 'lucide-react';
import { MODULES } from '../data/modules';
import { useProgress } from '../context/ProgressContext';
import { useProfile } from '../context/ProfileContext';
import { getMasteryLevel, type MasteryLevel } from '../lib/mastery';

const ICONS = { brain: Brain, wrench: Wrench, scale: Scale, globe: Globe, palette: Palette, rocket: Rocket, leaf: Leaf };

const NODE_POSITIONS = [
  { x: 50, y: 74 },
  { x: 30, y: 216 },
  { x: 70, y: 358 },
  { x: 50, y: 500 },
  { x: 30, y: 642 },
  { x: 70, y: 784 },
  { x: 50, y: 926 },
];

const NODE_COLORS: Record<MasteryLevel, { fill: string; ring: string; icon: string; shadow: string }> = {
  'not-started': { fill: '#EDFDF3', ring: '#BCEDCF', icon: '#1FBF5C', shadow: 'rgba(18, 158, 72, 0.18)' },
  attempted: { fill: '#E5FCEE', ring: '#4EE889', icon: '#14B351', shadow: 'rgba(18, 158, 72, 0.24)' },
  familiar: { fill: '#DBFBE7', ring: '#1DE66A', icon: '#119D47', shadow: 'rgba(18, 158, 72, 0.28)' },
  proficient: { fill: '#D4FAE3', ring: '#17CB5C', icon: '#108D40', shadow: 'rgba(18, 158, 72, 0.32)' },
  mastered: { fill: '#C1F8D6', ring: '#13A94C', icon: '#0E7F39', shadow: 'rgba(14, 126, 57, 0.36)' },
};

function CircularProgress({ percent, color }: { percent: number; color: string }) {
  return (
    <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill="none" stroke="#C8EFD7" strokeWidth="5" />
      <motion.circle
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: Math.max(0, Math.min(percent, 100)) / 100 }}
        transition={{ duration: 0.9, delay: 0.18, ease: 'easeOut' }}
      />
    </svg>
  );
}

// Chests sit beside the path, clear of the module nodes.
const CHEST_POSITIONS = [
  { x: 20, y: 420 },
  { x: 82, y: 680 },
];

function TreasureChest({ x, y }: { x: number; y: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `clamp(44px, ${x}%, calc(100% - 44px))`, top: y }}
    >
      <motion.div
        className="group"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.55, type: 'spring', stiffness: 320, damping: 20 }}
        whileHover={reduceMotion ? undefined : { y: -5, scale: 1.06 }}
      >
        <div className="relative h-14 w-[72px] drop-shadow-[0_8px_8px_rgba(112,77,20,0.22)]" role="img" aria-label="Course reward chest">
          <div className="absolute bottom-0 h-9 w-full rounded-b-[10px] border-2 border-[#A96916] bg-[#D89121] shadow-[inset_0_-7px_0_rgba(128,73,12,0.17)]" />
          <div className="absolute bottom-0 left-1/2 h-9 w-3 -translate-x-1/2 border-x-2 border-[#A96916] bg-[#F5C34B]" />
          <div className="absolute top-1 h-7 w-full origin-bottom rounded-t-[13px] border-2 border-[#A96916] bg-[#F7C94D] shadow-[inset_0_-5px_0_rgba(184,121,19,0.2)] transition-transform duration-300 group-hover:-translate-y-2 group-hover:rotate-[-4deg]" />
          <div className="absolute top-5 left-1/2 z-10 h-4 w-4 -translate-x-1/2 rounded-sm border-2 border-[#A96916] bg-[#FFF1A8]" />
        </div>
        <span className="sr-only">Reward chest</span>
      </motion.div>
    </div>
  );
}

function PipMoment({ src, delay }: { src: string; delay: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.img
      src={src}
      alt=""
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: 'easeOut' }}
      whileHover={reduceMotion ? undefined : { y: -5, scale: 1.05 }}
      className="h-28 w-28 object-contain"
    />
  );
}

// Pip at the top of the path, with the daily streak where a level's stars would be.
function StreakPip() {
  const { profile } = useProfile();
  const reduceMotion = useReducedMotion();
  const streak = profile?.current_streak ?? 0;
  const litFlames = Math.min(streak, 3);

  return (
    <motion.div
      className="mx-auto flex w-max flex-col items-center"
      initial={reduceMotion ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      <img src="/cheerpip.png" alt="Pip cheering you on" className="h-28 w-28 object-contain" />
      <div className="mt-1 flex items-end gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <Flame
            key={i}
            className={`${i === 1 ? 'h-8 w-8' : 'h-7 w-7'} ${i < litFlames ? 'fill-[#FFB23E] text-[#F27A1A]' : 'fill-[#E6EBE8] text-[#C9D2CD]'}`}
            strokeWidth={2}
          />
        ))}
      </div>
      <p className={`mt-1 text-sm font-bold ${streak > 0 ? 'text-[#E06A12]' : 'text-[#9AA8A0]'}`}>
        {streak > 0 ? `${streak}-day streak` : 'No streak yet'}
      </p>
    </motion.div>
  );
}

export default function SkillTreeView() {
  const { moduleProgress, completedSteps } = useProgress();
  const nextModuleIndex = MODULES.findIndex((module) => !moduleProgress[module.id]?.isComplete);
  const reduceMotion = useReducedMotion();

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(128px,1fr)_440px_minmax(128px,1fr)] xl:gap-12">
      <aside className="hidden justify-items-end gap-48 pt-80 xl:grid" aria-label="Pip encouragement">
        <PipMoment src="/readingpip.png" delay={0.15} />
        <PipMoment src="/musicpip.png" delay={0.3} />
      </aside>

      <div>
        <StreakPip />

        <div className="relative mx-auto mt-2 h-[1010px] w-full max-w-[440px]" aria-label="Module learning path">
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 1010" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M 200 74 C 200 122, 120 148, 120 216 C 120 274, 280 300, 280 358 C 280 416, 200 442, 200 500 C 200 558, 120 584, 120 642 C 120 700, 280 726, 280 784 C 280 842, 200 868, 200 926"
              fill="none"
              stroke="#98F1BA"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="1 18"
            />
            <path
              d="M 200 74 C 200 122, 120 148, 120 216 C 120 274, 280 300, 280 358 C 280 416, 200 442, 200 500 C 200 558, 120 584, 120 642 C 120 700, 280 726, 280 784 C 280 842, 200 868, 200 926"
              fill="none"
              stroke="#E1FCEB"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="1 18"
            />
          </svg>

          {CHEST_POSITIONS.map((chest) => (
            <TreasureChest key={chest.y} x={chest.x} y={chest.y} />
          ))}

          {MODULES.map((module, index) => {
            const Icon = ICONS[module.icon];
            const progress = moduleProgress[module.id]?.percent ?? 0;
            const mastery = getMasteryLevel(module.id, completedSteps);
            const colors = NODE_COLORS[mastery];
            const position = NODE_POSITIONS[index];
            const isNext = index === nextModuleIndex;

            return (
              <div
                key={module.id}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${position.x}%`, top: position.y }}
              >
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 22, scale: 0.82 }}
                  animate={reduceMotion || !isNext ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: [0, -6, 0], scale: 1 }}
                  transition={
                    isNext && !reduceMotion
                      ? { opacity: { duration: 0.35, delay: index * 0.08 }, y: { duration: 2.3, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.35 } }
                      : { duration: 0.42, delay: index * 0.08, ease: 'easeOut' }
                  }
                  whileHover={reduceMotion ? undefined : { y: -7, scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    to={`/modules/${module.id}`}
                    aria-label={`${module.title}, ${progress}% complete`}
                    className="group relative block h-24 w-24 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#2BE271]/35"
                  >
                    <CircularProgress percent={progress} color={colors.ring} />
                    <span
                      className="absolute inset-[8px] flex items-center justify-center rounded-full border-2 border-white/80 shadow-[0_7px_0_var(--node-shadow)] transition-shadow duration-200 group-hover:shadow-[0_10px_0_var(--node-shadow)]"
                      style={{ backgroundColor: colors.fill, color: colors.icon, '--node-shadow': colors.shadow } as CSSProperties}
                    >
                      <Icon className="h-8 w-8" strokeWidth={2.1} aria-hidden="true" />
                    </span>
                    <span className="keep-white pointer-events-none absolute left-1/2 top-[calc(100%+12px)] z-30 w-max max-w-[180px] -translate-x-1/2 rounded-xl bg-[#0D6E32] px-3 py-2 text-center text-xs font-bold text-white opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-1 group-hover:opacity-100 group-focus-visible:translate-y-1 group-focus-visible:opacity-100">
                      {module.title}
                    </span>
                  </Link>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      <aside className="hidden justify-items-start gap-48 pt-[30rem] xl:grid" aria-label="Pip encouragement">
        <PipMoment src="/computerpip.png" delay={0.24} />
        <PipMoment src="/jollypip.png" delay={0.38} />
      </aside>

      <div className="flex justify-center gap-3 xl:hidden">
        <img src="/readingpip.png" alt="" className="h-20 w-20 object-contain" />
        <img src="/jollypip.png" alt="" className="h-20 w-20 object-contain" />
      </div>
    </div>
  );
}
