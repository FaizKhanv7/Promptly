import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import ParticleText from '../../ParticleText';
import { PRESETS } from '../tourModel';
import type { ChapterProps } from '../types';

export default function Ignition({ beat, draft, setDraft, next, reduced }: ChapterProps) {
  const [launching, setLaunching] = useState(false);

  const launch = () => {
    if (launching) return;
    if (!draft.trim()) setDraft(PRESETS[0].prompt);
    if (reduced) {
      next();
      return;
    }
    setLaunching(true);
    window.setTimeout(next, 950);
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4">
      <AnimatePresence mode="wait">
        {beat === 0 ? (
          <motion.div
            key="title"
            className="flex w-full max-w-4xl flex-col items-center text-center"
            exit={{ opacity: 0, y: -30, filter: 'blur(10px)' }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#BBF7D2]"
            >
              <Sparkles className="h-3.5 w-3.5" /> A guided flight
            </motion.div>
            <div className="relative h-40 w-full sm:h-56 md:h-64">
              <ParticleText
                text="How AI Thinks"
                trigger="mount"
                color="#F8FAFC"
                highlightColor="#3EEA80"
                fontSize="clamp(2.6rem, 9vw, 6.5rem)"
                fontWeight={700}
                particleSize={reduced ? 2.4 : 2}
                density={reduced ? 4 : 3}
                scatter={reduced ? 0 : 260}
                gatherDuration={reduced ? 1 : 1800}
                stagger={reduced ? 0 : 600}
                pointerRepel={30}
                repelRadius={90}
                idleDrift={reduced ? 0 : 0.5}
                glow
                className="h-full w-full"
              />
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.6, duration: 1 }}
              className="max-w-xl text-base text-white/70 sm:text-lg"
            >
              Fly inside a language model and watch your words turn into numbers, meaning, and finally an answer.
            </motion.p>
            <motion.button
              type="button"
              onClick={next}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 2.1, type: 'spring', stiffness: 260, damping: 20 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#3EEA80] px-7 py-3 text-sm font-semibold text-[#02130A] shadow-[0_0_40px_rgba(62,234,128,0.45)]"
            >
              Begin the tour <ArrowRight className="h-4 w-4" />
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="prompt"
            className="relative flex w-full max-w-2xl flex-col items-center text-center"
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className="text-2xl font-semibold text-white sm:text-4xl">Give the AI something to think about</h2>
            <p className="mt-3 text-sm text-white/60 sm:text-base">We’ll follow this exact prompt through every stage.</p>

            <form
              className="relative mt-8 w-full"
              onSubmit={(event) => {
                event.preventDefault();
                launch();
              }}
            >
              <motion.div
                animate={launching ? { scale: 0.2, y: -260, opacity: 0, filter: 'blur(6px)' } : { scale: 1, y: 0, opacity: 1 }}
                transition={{ duration: 0.85, ease: [0.7, 0, 0.3, 1] }}
                className="tour-glow-border flex items-center gap-2 rounded-2xl bg-[#06120C]/90 p-2 shadow-[0_0_60px_rgba(62,234,128,0.18)] backdrop-blur"
              >
                <input
                  autoFocus
                  value={draft}
                  maxLength={140}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Ask anything…"
                  aria-label="Your prompt"
                  spellCheck={false}
                  className="min-w-0 flex-1 bg-transparent px-3 py-3 font-mono text-base text-white placeholder:text-white/30 outline-none sm:text-lg"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#3EEA80] px-4 py-3 text-sm font-semibold text-[#02130A] transition-transform hover:scale-[1.03] active:scale-95"
                >
                  <span className="hidden sm:inline">Send it in</span> <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
              {/* The beam that carries the prompt up into the model */}
              <AnimatePresence>
                {launching && (
                  <motion.div
                    className="pointer-events-none absolute left-1/2 top-1/2 w-1 -translate-x-1/2 rounded-full bg-gradient-to-t from-transparent via-[#3EEA80] to-white"
                    initial={{ height: 0, y: 0, opacity: 0 }}
                    animate={{ height: 420, y: -420, opacity: [0, 1, 0] }}
                    transition={{ duration: 0.9, ease: 'easeIn' }}
                    style={{ boxShadow: '0 0 30px 6px rgba(62,234,128,0.6)' }}
                  />
                )}
              </AnimatePresence>
            </form>

            <motion.div
              className="mt-6 flex flex-wrap justify-center gap-2"
              initial="hidden"
              animate={launching ? 'gone' : 'show'}
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.07, delayChildren: 0.3 } },
                gone: { opacity: 0, transition: { duration: 0.3 } },
              }}
            >
              {PRESETS.map((preset) => (
                <motion.button
                  key={preset.prompt}
                  type="button"
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                  onClick={() => setDraft(preset.prompt)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors sm:text-sm ${
                    draft === preset.prompt
                      ? 'border-[#3EEA80] bg-[#3EEA80]/15 text-white'
                      : 'border-white/15 bg-white/5 text-white/70 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {preset.label}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
