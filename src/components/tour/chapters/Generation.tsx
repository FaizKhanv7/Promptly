import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Brain, RotateCcw } from 'lucide-react';
import { TOKEN_COLORS } from '../tourModel';
import type { ChapterProps } from '../types';

export default function Generation({ data, beat, reduced }: ChapterProps) {
  const [count, setCount] = useState(0);
  const [run, setRun] = useState(0);
  const total = data.reply.length;
  // Beat 0 steps slowly so the loop is easy to follow; later beats stream fast.
  const stepMs = beat === 0 ? 900 : 170;

  useEffect(() => {
    if (reduced) {
      setCount(total);
      return;
    }
    if (count >= total) {
      const t = window.setTimeout(() => {
        setCount(0);
        setRun((r) => r + 1);
      }, 3200);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setCount((c) => c + 1), stepMs);
    return () => window.clearTimeout(t);
  }, [count, total, stepMs, reduced]);

  const current = count > 0 ? data.reply[count - 1] : null;
  const promptPreview = data.prompt.length > 48 ? `${data.prompt.slice(0, 46)}…` : data.prompt;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-8 px-4 lg:flex-row lg:gap-14">
      {/* The autoregressive loop */}
      <div className="relative h-[230px] w-[230px] shrink-0 sm:h-[280px] sm:w-[280px]">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="loop-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3EEA80" />
              <stop offset="100%" stopColor="#A78BFA" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="80" fill="none" stroke="url(#loop-grad)" strokeOpacity="0.25" strokeWidth="2" />
          <motion.circle
            cx="100"
            cy="100"
            r="80"
            fill="none"
            stroke="url(#loop-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="60 443"
            animate={reduced ? undefined : { strokeDashoffset: [0, -503] }}
            transition={{ duration: stepMs / 1000, repeat: Infinity, ease: 'linear' }}
          />
        </svg>
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <motion.div
            key={count}
            initial={reduced ? false : { scale: 0.85 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-[radial-gradient(circle,#BBF7D2_0%,#3EEA80_40%,#052E16_100%)] shadow-[0_0_50px_rgba(62,234,128,0.6)]"
          >
            <Brain className="h-9 w-9 text-[#02130A]" />
          </motion.div>
          <span className="mt-2 text-[10px] uppercase tracking-[0.25em] text-white/50">model</span>
        </div>
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] text-white/70">everything so far</span>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-2">
          <AnimatePresence mode="popLayout">
            {current && (
              <motion.span
                key={`${run}-${count}`}
                initial={{ opacity: 0, y: -30, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 60, y: -20, scale: 0.6 }}
                transition={{ duration: Math.min(0.4, stepMs / 1000) }}
                className="block whitespace-pre rounded-lg px-2 py-1 font-mono text-sm font-semibold text-[#02130A]"
                style={{ backgroundColor: TOKEN_COLORS[(count - 1) % TOKEN_COLORS.length] }}
              >
                {current.trim() || '·'}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* The chat it produces */}
      <div className="w-full max-w-xl space-y-3">
        <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white/10 px-4 py-2.5 text-sm text-white">{promptPreview}</div>
        <div className="relative w-fit max-w-[92%] rounded-2xl rounded-bl-md border border-[#3EEA80]/30 bg-[#06120C]/80 px-4 py-3 text-sm leading-relaxed text-white/90 shadow-[0_0_40px_rgba(62,234,128,0.12)] backdrop-blur sm:text-base">
          {data.reply.slice(0, count).map((tok, i) => (
            <motion.span
              key={`${run}-${i}`}
              initial={reduced ? false : { color: TOKEN_COLORS[i % TOKEN_COLORS.length], textShadow: `0 0 12px ${TOKEN_COLORS[i % TOKEN_COLORS.length]}` }}
              animate={{ color: 'rgba(255,255,255,0.92)', textShadow: '0 0 0px transparent' }}
              transition={{ duration: 1.2 }}
              className="whitespace-pre-wrap"
            >
              {tok}
            </motion.span>
          ))}
          {count < total && <span className="tour-caret ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-[#3EEA80]" />}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-white/45">
          <span className="font-mono">
            token {Math.min(count, total)} / {total}
          </span>
          <button
            type="button"
            onClick={() => {
              setCount(0);
              setRun((r) => r + 1);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 hover:border-white/30 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" /> replay
          </button>
          {data.replySource === 'tiny-model' && <span>· tiny in-browser model</span>}
        </div>
      </div>
    </div>
  );
}
