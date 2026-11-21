import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Brain, Wrench, Scale, Globe, Palette, Rocket, Leaf } from 'lucide-react';
import { MODULES } from '../data/modules';
import { useProgress } from '../context/ProgressContext';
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
  'not-started': { fill: '#EDFDF3', ring: '#BBF7D2', icon: '#1FB85A', shadow: 'rgba(24, 143, 70, 0.18)' },
  attempted: { fill: '#E5FCEE', ring: '#3EEA80', icon: '#188F46', shadow: 'rgba(24, 143, 70, 0.24)' },
  familiar: { fill: '#DDFBE8', ring: '#3EEA80', icon: '#188F46', shadow: 'rgba(24, 143, 70, 0.28)' },
  proficient: { fill: '#DDFBE8', ring: '#1FB85A', icon: '#136E37', shadow: 'rgba(24, 143, 70, 0.32)' },
  mastered: { fill: '#BBF7D2', ring: '#188F46', icon: '#136E37', shadow: 'rgba(19, 110, 55, 0.36)' },
};

function CircularProgress({ percent, color }: { percent: number; color: string }) {
  return (
    <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill="none" stroke="#BBF7D2" strokeWidth="5" />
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

function TreasureChest({ top, side }: { top: number; side: 'left' | 'right' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="group absolute z-5 -translate-y-1/2"
      style={{ top, left: side === 'left' ? '25%' : '75%' }}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.55, type: 'spring', stiffness: 320, damping: 20 }}
      whileHover={reduceMotion ? undefined : { y: -5, scale: 1.06 }}
    >
      <div className="relative h-14 w-[72px] drop-shadow-[0_8px_8px_rgba(15,82,48,0.22)]" role="img" aria-label="Course reward chest">
        <div className="absolute bottom-0 h-9 w-full rounded-b-[10px] border-2 border-[#136E37] bg-[#1FB85A] shadow-[inset_0_-7px_0_rgba(15,82,48,0.17)]" />
        <div className="absolute bottom-0 left-1/2 h-9 w-3 -translate-x-1/2 border-x-2 border-[#136E37] bg-[#3EEA80]" />
        <div className="absolute top-1 h-7 w-full origin-bottom rounded-t-[13px] border-2 border-[#136E37] bg-[#3EEA80] shadow-[inset_0_-5px_0_rgba(24,143,70,0.2)] transition-transform duration-300 group-hover:-translate-y-2 group-hover:rotate-[-4deg]" />
        <div className="absolute top-5 left-1/2 z-10 h-4 w-4 -translate-x-1/2 rounded-sm border-2 border-[#136E37] bg-[#DDFBE8]" />
      </div>
      <span className="sr-only">Reward chest</span>
    </motion.div>
  );
}

function PipMoment({ src, message, delay }: { src: string; message: string; delay: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: 'easeOut' }}
      whileHover={reduceMotion ? undefined : { y: -5, scale: 1.03 }}
      className="bg-transparent"
    >
      <motion.img
        src={src}
        alt="Pip"
        className="mx-auto h-24 w-24 object-contain"
        animate={reduceMotion ? undefined : { y: [0, -7, 0], rotate: [-3, 3, -3] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: delay * 4 }}
      />
      <p className="mt-1 text-center text-xs font-semibold leading-relaxed text-[#188F46]">{message}</p>
    </motion.div>
  );
}

export default function SkillTreeView() {
  const { moduleProgress, completedSteps } = useProgress();
  const nextModuleIndex = MODULES.findIndex((module) => !moduleProgress[module.id]?.isComplete);
  const reduceMotion = useReducedMotion();

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(128px,1fr)_440px_minmax(128px,1fr)] xl:gap-12">
      <aside className="hidden gap-36 pt-36 xl:grid" aria-label="Pip encouragement">
        <PipMoment src="/readingpip.png" message="Start small. Pip is rooting for you!" delay={0.15} />
        <PipMoment src="/musicpip.png" message="Keep the learning rhythm going." delay={0.3} />
      </aside>

      <div className="relative mx-auto h-[1010px] w-full max-w-[440px]" aria-label="Module learning path">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 1010" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M 200 74 C 200 122, 120 148, 120 216 C 120 274, 280 300, 280 358 C 280 416, 200 442, 200 500 C 200 558, 120 584, 120 642 C 120 700, 280 726, 280 784 C 280 842, 200 868, 200 926"
            fill="none"
            stroke="#BBF7D2"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="1 18"
          />
          <path
            d="M 200 74 C 200 122, 120 148, 120 216 C 120 274, 280 300, 280 358 C 280 416, 200 442, 200 500 C 200 558, 120 584, 120 642 C 120 700, 280 726, 280 784 C 280 842, 200 868, 200 926"
            fill="none"
            stroke="#DDFBE8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="1 18"
          />
        </svg>

        <TreasureChest top={430} side="right" />
        <TreasureChest top={716} side="left" />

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
                  className="group relative block h-24 w-24 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#3EEA80]/35"
                >
                  <CircularProgress percent={progress} color={colors.ring} />
                  <span
                    className="absolute inset-[8px] flex items-center justify-center rounded-full border-2 border-white/80 shadow-[0_7px_0_var(--node-shadow)] transition-shadow duration-200 group-hover:shadow-[0_10px_0_var(--node-shadow)]"
                    style={{ backgroundColor: colors.fill, color: colors.icon, '--node-shadow': colors.shadow } as CSSProperties}
                  >
                    <Icon className="h-8 w-8" strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <span className="skill-node-label">{isNext && <span className="block text-[9px] uppercase tracking-wider">Start here · </span>}{module.title}</span>
                </Link>
              </motion.div>
            </div>
          );
        })}
      </div>

      <aside className="hidden gap-36 pt-56 xl:grid" aria-label="Pip encouragement">
        <PipMoment src="/computerpip.png" message="Try every tool with curiosity." delay={0.24} />
        <PipMoment src="/jollypip.png" message="A chest of rewards is waiting!" delay={0.38} />
      </aside>

      <div className="flex justify-center gap-3 xl:hidden">
        <img src="/cheerpip.png" alt="Pip cheering you on" className="h-20 w-20 object-contain" />
        <img src="/jollypip.png" alt="Pip celebrating your progress" className="h-20 w-20 object-contain" />
      </div>
    </div>
  );
}
