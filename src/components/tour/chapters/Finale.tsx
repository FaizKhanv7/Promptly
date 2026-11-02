import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical, RotateCcw } from 'lucide-react';
import { useProgress } from '../../../context/ProgressContext';
import type { ChapterProps } from '../types';

const STAGES = [
  { label: 'Prompt', color: '#3EEA80' },
  { label: 'Tokens', color: '#A78BFA' },
  { label: 'Embeddings', color: '#5EEAD4' },
  { label: 'Attention', color: '#F7B955' },
  { label: 'Layers', color: '#86EFAC' },
  { label: 'Prediction', color: '#F472B6' },
  { label: 'Generation', color: '#FB923C' },
];

export const TOUR_XP_AWARD_ID = 'ai-tour-complete';

export default function Finale({ beat, reduced, restart }: ChapterProps) {
  const { awardXp } = useProgress();

  useEffect(() => {
    awardXp(TOUR_XP_AWARD_ID, 50, 'AI Tour complete');
    // award once on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const R = 172;
  const nodes = STAGES.map((s, i) => {
    const a = (i / STAGES.length) * Math.PI * 2 - Math.PI / 2;
    return { ...s, x: Math.cos(a) * R, y: Math.sin(a) * R };
  });

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-4">
      <div className="relative h-[300px] w-[300px] sm:h-[380px] sm:w-[380px]">
        <svg viewBox="-200 -200 400 400" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          {nodes.map((n, i) => {
            const m = nodes[(i + 1) % nodes.length];
            return (
              <motion.line
                key={n.label}
                x1={n.x}
                y1={n.y}
                x2={m.x}
                y2={m.y}
                stroke={n.color}
                strokeWidth={2}
                strokeOpacity={0.7}
                initial={{ pathLength: reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.3 + i * 0.25, duration: 0.5 }}
              />
            );
          })}
          {nodes.map((n, i) => (
            <motion.line
              key={`c-${n.label}`}
              x1={0}
              y1={0}
              x2={n.x}
              y2={n.y}
              stroke={n.color}
              strokeOpacity={0.18}
              strokeDasharray="4 6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.2 + i * 0.05 }}
            />
          ))}
        </svg>
        {nodes.map((n, i) => (
          <div
            key={n.label}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${50 + (n.x / 400) * 100}%`, top: `${50 + (n.y / 400) * 100}%` }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + i * 0.25, type: 'spring', stiffness: 300, damping: 18 }}
              className="whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold sm:text-xs"
              style={{ color: n.color, borderColor: n.color, backgroundColor: '#02060Acc', boxShadow: `0 0 20px ${n.color}55` }}
            >
              {n.label}
            </motion.div>
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 2, type: 'spring', stiffness: 200, damping: 14 }}
          className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle,#BBF7D2_0%,#3EEA80_40%,#052E16_100%)] text-center shadow-[0_0_80px_rgba(62,234,128,0.6)]"
        >
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#02130A]">Tour</span>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#02130A]">complete</span>
          <span className="mt-1 font-mono text-sm font-bold text-[#02130A]">+50 XP</span>
        </motion.div>
        </div>
      </div>

      {beat >= 1 && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap justify-center gap-3">
          <Link
            to="/modules"
            className="inline-flex items-center gap-2 rounded-full bg-[#3EEA80] px-6 py-3 text-sm font-semibold text-[#02130A] shadow-[0_0_40px_rgba(62,234,128,0.4)] transition-transform hover:scale-105"
          >
            Start the modules <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/pro/experiment"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            <FlaskConical className="h-4 w-4" /> Try the AI lab
          </Link>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" /> Take it again
          </button>
        </motion.div>
      )}
    </div>
  );
}
