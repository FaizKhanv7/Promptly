import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PRESETS } from '../tourModel';
import type { ChapterProps } from '../types';

// The prompt box. It lives in the guide column; when sent, its letters fly
// off toward the AI model and the camera dives in after them.
export default function Ignition({ beat, draft, setDraft, next, reduced }: ChapterProps) {
  const [launching, setLaunching] = useState(false);
  if (beat < 1) return null;

  const launch = () => {
    if (launching) return;
    if (!draft.trim()) setDraft(PRESETS[0].prompt);
    if (reduced) {
      next();
      return;
    }
    setLaunching(true);
    window.setTimeout(next, 900);
  };

  const letters = draft.slice(0, 60).split('');

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-3xl border border-[#E5E7EB] bg-[rgba(255,255,255,0.92)] p-4 shadow-[0_24px_60px_-34px_rgba(36,28,24,0.35)] backdrop-blur-sm"
    >
      <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#317F4F]">
        <Sparkles className="h-3.5 w-3.5" /> Your prompt
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          launch();
        }}
        className="relative"
      >
        <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] p-1.5 pl-4 transition-shadow focus-within:border-[#67B986] focus-within:shadow-[0_0_0_3px_rgba(103,185,134,0.25)]">
          <input
            autoFocus
            value={draft}
            maxLength={140}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask anything…"
            aria-label="Your prompt"
            spellCheck={false}
            className={`min-w-0 flex-1 bg-transparent py-1.5 text-[15px] text-[#241C18] outline-none ${launching ? 'opacity-0' : ''}`}
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#241814] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#3D2C24]"
          >
            Send it in <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <AnimatePresence>
          {launching && (
            <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[15px] text-[#241C18]" aria-hidden="true">
              {letters.map((ch, i) => (
                <motion.span
                  key={i}
                  className="inline-block whitespace-pre"
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: 560 + Math.sin(i) * 40, y: -160 + Math.cos(i * 1.7) * 60, opacity: 0, scale: 0.4, color: '#26A75C' }}
                  transition={{ duration: 0.85, delay: i * 0.012, ease: [0.6, 0, 0.4, 1] }}
                >
                  {ch}
                </motion.span>
              ))}
            </div>
          )}
        </AnimatePresence>
      </form>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.prompt}
            type="button"
            onClick={() => setDraft(preset.prompt)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-all ${
              draft === preset.prompt
                ? 'border-[#8BE3AE] bg-[#DEFBE9] text-[#1B673B]'
                : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#63564A] hover:border-[#B9E3C9] hover:text-[#241C18]'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
