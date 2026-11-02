import { motion } from 'framer-motion';
import type { ChapterProps } from '../types';

const MAX_SHOWN = 40;

function Stat({ label, value, delay, accent }: { label: string; value: number; delay: number; accent?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className={`rounded-2xl border px-5 py-3 text-center backdrop-blur ${accent ? 'border-[#3EEA80]/50 bg-[#3EEA80]/10' : 'border-white/10 bg-white/5'}`}
    >
      <div className={`font-mono text-2xl font-semibold sm:text-3xl ${accent ? 'text-[#3EEA80]' : 'text-white'}`}>{value}</div>
      <div className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-white/50">{label}</div>
    </motion.div>
  );
}

export default function Tokens({ data, beat, reduced }: ChapterProps) {
  const split = beat >= 1;
  const flipped = beat >= 2;
  const shown = data.tokens.slice(0, MAX_SHOWN);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-10 px-4">
      <motion.div
        layout
        className={`flex max-w-4xl flex-wrap justify-center ${split ? 'gap-2 sm:gap-3' : 'gap-0'}`}
        style={{ perspective: 800 }}
      >
        {shown.map((token, i) => {
          const leadingSpace = token.text.startsWith(' ');
          const body = leadingSpace ? token.text.slice(1) : token.text;
          return (
            <motion.div
              key={`${token.index}-${token.id}`}
              layout={!reduced}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0, rotateX: flipped ? 180 : 0 }}
              transition={{
                layout: { type: 'spring', stiffness: 220, damping: 22, delay: split ? i * 0.03 : 0 },
                rotateX: { duration: 0.7, delay: flipped ? i * 0.06 : 0, ease: [0.16, 1, 0.3, 1] },
                default: { duration: 0.6, delay: i * 0.025 },
              }}
              className="relative"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Front: the text piece */}
              <div
                className={`font-mono text-2xl transition-all duration-500 sm:text-4xl ${
                  split ? 'rounded-xl border px-2.5 py-1.5 sm:px-3.5 sm:py-2' : 'border border-transparent px-0 py-1.5'
                }`}
                style={{
                  backfaceVisibility: 'hidden',
                  color: split ? token.color : '#F8FAFC',
                  borderColor: split ? `${token.color}88` : 'transparent',
                  backgroundColor: split ? `${token.color}14` : 'transparent',
                  boxShadow: split ? `0 0 24px ${token.color}33` : 'none',
                  textShadow: split ? 'none' : '0 0 24px rgba(62,234,128,0.45)',
                }}
              >
                {leadingSpace && <span className={split ? 'opacity-40' : ''}>{split ? '·' : ' '}</span>}
                {body || ' '}
              </div>
              {/* Back: the token ID */}
              <div
                className="absolute inset-0 flex items-center justify-center rounded-xl border font-mono text-sm font-semibold sm:text-lg"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateX(180deg)',
                  color: '#02130A',
                  backgroundColor: token.color,
                  borderColor: token.color,
                  boxShadow: `0 0 30px ${token.color}66`,
                }}
              >
                {token.id}
              </div>
            </motion.div>
          );
        })}
        {data.tokens.length > MAX_SHOWN && <span className="self-center font-mono text-white/40">…</span>}
      </motion.div>

      {split && (
        <div className="flex flex-wrap justify-center gap-3">
          <Stat label="characters" value={data.prompt.length} delay={0.4} />
          <Stat label="words" value={data.wordCount} delay={0.55} />
          <Stat label="tokens" value={data.tokens.length} delay={0.7} accent />
        </div>
      )}

      {flipped && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="max-w-lg text-center font-mono text-xs text-white/45 sm:text-sm"
        >
          [{shown.slice(0, 12).map((t) => t.id).join(', ')}{shown.length > 12 ? ', …' : ''}]
        </motion.p>
      )}
    </div>
  );
}
