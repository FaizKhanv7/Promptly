import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Brain, RotateCcw } from 'lucide-react';
import { tokenTheme } from '../tourModel';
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
    <div className="flex h-full w-full flex-col items-center justify-center gap-8 px-5 py-6 sm:px-8 xl:flex-row xl:gap-10">
      {/* The autoregressive loop */}
      <div className="relative h-[210px] w-[210px] shrink-0 sm:h-[240px] sm:w-[240px]">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="100" cy="100" r="80" fill="none" stroke="#DCF2E4" strokeWidth="6" />
          <motion.circle
            cx="100"
            cy="100"
            r="80"
            fill="none"
            stroke="#22C55E"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="70 433"
            animate={reduced ? undefined : { strokeDashoffset: [0, -503] }}
            transition={{ duration: stepMs / 1000, repeat: Infinity, ease: 'linear' }}
          />
        </svg>
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <motion.div
            key={count}
            initial={reduced ? false : { scale: 0.88 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E3F8EB] shadow-[inset_0_0_0_1px_#CDEFD9,0_10px_24px_-14px_rgba(38,167,92,0.7)]"
          >
            <Brain className="h-9 w-9 text-[#1F8549]" strokeWidth={1.8} />
          </motion.div>
          <span className="mt-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#75685B]">Model</span>
        </div>
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-2 whitespace-nowrap rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] text-[#63564A]">
          everything so far
        </span>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-3">
          <AnimatePresence mode="popLayout">
            {current && (
              <motion.span
                key={`${run}-${count}`}
                initial={{ opacity: 0, y: -30, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 60, y: -20, scale: 0.6 }}
                transition={{ duration: Math.min(0.4, stepMs / 1000) }}
                className="block whitespace-pre rounded-full border px-3 py-1 text-sm font-medium"
                style={{ backgroundColor: tokenTheme(count - 1).bg, borderColor: tokenTheme(count - 1).border, color: tokenTheme(count - 1).fg }}
              >
                {current.trim() || '·'}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* The chat it produces */}
      <div className="w-full max-w-md space-y-3">
        <div className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-lg bg-[#F3F4F6] px-4 py-2.5 text-sm text-[#241C18]">{promptPreview}</div>
        <div className="flex items-end gap-2">
          <img src="/edupip.png" alt="" className="h-8 w-8 shrink-0 object-contain" />
          <div className="relative w-fit max-w-[92%] rounded-3xl rounded-bl-lg border border-[#CDEFD9] bg-[#FFFFFF] px-4 py-3 text-sm font-light leading-relaxed text-[#241C18] shadow-[0_10px_30px_-22px_rgba(35,105,62,0.6)] sm:text-base">
            {data.reply.slice(0, count).map((tok, i) => (
              <motion.span
                key={`${run}-${i}`}
                initial={reduced ? false : { backgroundColor: '#C8F5DA', color: '#1B673B' }}
                animate={{ backgroundColor: 'rgba(200,245,218,0)', color: '#241C18' }}
                transition={{ duration: 1.1 }}
                className="whitespace-pre-wrap rounded"
              >
                {tok}
              </motion.span>
            ))}
            {count < total && <span className="tour-caret ml-0.5 inline-block h-4 w-[3px] translate-y-0.5 rounded-full bg-[#26A75C]" />}
          </div>
        </div>
        <div className="flex items-center gap-3 pl-10 text-[11px] text-[#75685B]">
          <span className="tabular-nums">
            Token {Math.min(count, total)} / {total}
          </span>
          <button
            type="button"
            onClick={() => {
              setCount(0);
              setRun((r) => r + 1);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-0.5 hover:border-[#B9E3C9] hover:text-[#241C18]"
          >
            <RotateCcw className="h-3 w-3" /> Replay
          </button>
          {data.replySource === 'tiny-model' && <span>· tiny in-browser model</span>}
        </div>
      </div>
    </div>
  );
}
