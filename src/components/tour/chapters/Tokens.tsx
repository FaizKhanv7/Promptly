import { motion } from 'framer-motion';
import { tokenTheme } from '../tourModel';
import type { ChapterProps } from '../types';

const MAX_SHOWN = 40;

function Stat({ label, value, delay, accent }: { label: string; value: number; delay: number; accent?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className={`min-w-[96px] rounded-2xl border px-5 py-3 ${accent ? 'border-[#8BE3AE] bg-[#F0FBF4]' : 'border-[#E5E7EB] bg-[#FFFFFF]'}`}
    >
      <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#75685B]">{label}</div>
      <div className={`mt-1 text-3xl font-light ${accent ? 'text-[#1F8549]' : 'text-[#241C18]'}`}>{value}</div>
    </motion.div>
  );
}

export default function Tokens({ data, beat, reduced }: ChapterProps) {
  const split = beat >= 1;
  const flipped = beat >= 2;
  const shown = data.tokens.slice(0, MAX_SHOWN);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-10 px-5 py-8 sm:px-10">
      <motion.div layout className={`flex max-w-3xl flex-wrap items-center justify-center ${split ? 'gap-2 sm:gap-2.5' : 'gap-0'}`}>
        {shown.map((token, i) => {
          const leadingSpace = token.text.startsWith(' ');
          const body = leadingSpace ? token.text.slice(1) : token.text;
          const theme = tokenTheme(i);
          return (
            <motion.div
              key={`${token.index}-${token.id}`}
              layout={!reduced}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                layout: { type: 'spring', stiffness: 240, damping: 24, delay: split ? i * 0.03 : 0 },
                default: { duration: 0.5, delay: i * 0.02 },
              }}
              className={`text-2xl font-light transition-[padding,background-color,border-color,box-shadow,color] duration-500 sm:text-4xl ${split ? 'rounded-2xl border px-3 py-1.5 sm:px-4 sm:py-2' : 'border border-transparent px-0 py-1.5'}`}
              style={{
                color: split ? theme.fg : '#241C18',
                borderColor: split ? theme.border : 'transparent',
                backgroundColor: flipped ? '#FFFFFF' : split ? theme.bg : 'transparent',
                boxShadow: split ? `0 8px 18px -14px ${theme.fg}` : 'none',
              }}
            >
              {/* The flip: each chip squashes shut and opens again showing its ID */}
              <motion.span
                key={flipped ? 'id' : 'text'}
                className={`inline-block ${flipped ? 'font-mono text-lg font-medium sm:text-2xl' : ''}`}
                initial={flipped && !reduced ? { scaleY: 0, opacity: 0 } : false}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: flipped ? i * 0.06 : 0, ease: [0.16, 1, 0.3, 1] }}
              >
                {flipped ? (
                  token.id
                ) : (
                  <>
                    {leadingSpace && <span className={split ? 'opacity-35' : ''}>{split ? '·' : '\u00A0'}</span>}
                    {body || '\u00A0'}
                  </>
                )}
              </motion.span>
            </motion.div>
          );
        })}
        {data.tokens.length > MAX_SHOWN && <span className="self-center text-[#9C8E80]">…</span>}
      </motion.div>

      {split && (
        <div className="flex flex-wrap justify-center gap-3">
          <Stat label="Characters" value={data.prompt.length} delay={0.4} />
          <Stat label="Words" value={data.wordCount} delay={0.55} />
          <Stat label="Tokens" value={data.tokens.length} delay={0.7} accent />
        </div>
      )}

      {flipped && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="max-w-lg text-center font-mono text-xs text-[#75685B] sm:text-sm">
          [{shown.slice(0, 12).map((t) => t.id).join(', ')}
          {shown.length > 12 ? ', …' : ''}]
        </motion.p>
      )}
    </div>
  );
}
