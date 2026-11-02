import { useMemo, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import type { ChapterProps } from '../types';

const LAYER_NAMES = ['Word pieces', 'Grammar', 'Phrases', 'Meaning', 'Intent', 'Next-word plan'];
const CYCLE = 4.2; // seconds for the packet to climb the whole stack

function NeuronNet({ reduced }: { reduced: boolean }) {
  const cols = [5, 7, 7, 5];
  const nodes = useMemo(
    () =>
      cols.flatMap((count, c) =>
        Array.from({ length: count }, (_, r) => ({
          id: `${c}-${r}`,
          c,
          x: 20 + c * 60,
          y: 100 + (r - (count - 1) / 2) * 26,
          delay: ((c * 7 + r * 13) % 17) / 10,
        })),
      ),
    // cols is a constant
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const edges = useMemo(() => {
    const out: { id: string; x1: number; y1: number; x2: number; y2: number; delay: number }[] = [];
    nodes.forEach((a) => {
      nodes
        .filter((b) => b.c === a.c + 1)
        .forEach((b, k) => {
          if ((a.id.length + k + b.y) % 3 === 0 || k % 2 === 0) {
            out.push({ id: `${a.id}>${b.id}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y, delay: ((a.y + b.y) % 19) / 10 });
          }
        });
    });
    return out;
  }, [nodes]);

  return (
    <svg viewBox="0 0 220 200" className="h-full w-full" aria-hidden="true">
      {edges.map((e) => (
        <line
          key={e.id}
          x1={e.x1}
          y1={e.y1}
          x2={e.x2}
          y2={e.y2}
          stroke="#26A75C"
          strokeWidth={0.9}
          style={reduced ? { opacity: 0.25 } : { animation: `tour-neuron-fire 1.9s ${e.delay}s infinite` }}
        />
      ))}
      {nodes.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r={6} fill="#FFFFFF" stroke="#8BE3AE" />
          <circle cx={n.x} cy={n.y} r={4} fill="#26A75C" style={reduced ? { opacity: 0.5 } : { animation: `tour-neuron-fire 1.9s ${n.delay}s infinite` }} />
        </g>
      ))}
    </svg>
  );
}

export default function Layers({ data, beat, reduced }: ChapterProps) {
  const showNeurons = beat >= 1;
  const showLabels = beat >= 2;
  const lastToken = data.tokens.at(-1)?.text.trim() || '…';
  const spacing = 54;
  const rise = -(LAYER_NAMES.length * spacing + 30);

  return (
    <div className="flex h-full w-full items-center justify-center gap-6 px-4 py-6 sm:gap-12">
      {/* The stack */}
      <div className={`relative transition-transform duration-700 ${showLabels ? 'max-sm:-translate-x-12' : ''}`} style={{ width: 300, height: LAYER_NAMES.length * spacing + 120, perspective: 900 }}>
        {LAYER_NAMES.map((name, i) => {
          const bottom = 40 + i * spacing;
          return (
            <motion.div
              key={name}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.1, duration: 0.6 }}
              className="absolute left-1/2"
              style={{ bottom, width: 220, height: 86, marginLeft: -110 }}
            >
              <div
                className="absolute inset-0 rounded-2xl border"
                style={
                  {
                    transform: 'rotateX(64deg) rotateZ(-38deg)',
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D9EEE1',
                    boxShadow: '0 14px 22px -16px rgba(36,28,24,0.35)',
                    animation: reduced ? undefined : `tour-plate-flare ${CYCLE}s ${(i / LAYER_NAMES.length) * CYCLE * 0.9}s infinite`,
                  } as CSSProperties
                }
              >
                <div className="absolute inset-2 rounded-xl [background-image:radial-gradient(circle,#B9E3C9_1.4px,transparent_1.8px)] [background-size:14px_14px]" />
              </div>
              <span className="absolute -left-12 top-1/2 -translate-y-1/2 text-[10px] font-medium text-[#9C8E80] sm:-left-16 sm:text-xs">L{i + 1}</span>
              {showLabels && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.15 }}
                  className="absolute left-[calc(100%+4px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-[#CDEFD9] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-medium text-[#1B673B] shadow-[0_6px_14px_-10px_rgba(35,105,62,0.6)] sm:text-xs"
                >
                  {name}
                </motion.span>
              )}
            </motion.div>
          );
        })}

        {/* The token's vector, climbing */}
        <div
          className="absolute left-1/2 flex items-center justify-center"
          style={
            {
              bottom: 40,
              '--tour-rise': `${rise}px`,
              animation: reduced ? undefined : `tour-packet-rise ${CYCLE}s cubic-bezier(.45,.05,.55,.95) infinite`,
              transform: reduced ? 'translate(-50%, -150px)' : undefined,
            } as CSSProperties
          }
        >
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[radial-gradient(circle,#BBF7D2_0%,#5ADC8C_55%,rgba(90,220,140,0)_74%)] shadow-[0_10px_30px_-8px_rgba(38,167,92,0.7)]">
            <span className="max-w-[84px] truncate rounded-full bg-[#241814] px-2 py-0.5 text-[10px] font-medium text-[#FFFFFF]">{lastToken}</span>
          </div>
        </div>
      </div>

      {/* Inside one layer */}
      <motion.div
        initial={false}
        animate={showNeurons ? { opacity: 1, x: 0, width: 'auto' } : { opacity: 0, x: 30, width: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="hidden overflow-hidden md:block"
      >
        <div className="w-[290px] rounded-3xl border border-[#CDEFD9] bg-[#FCFEFC] p-5 shadow-[0_10px_30px_-22px_rgba(35,105,62,0.45)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#317F4F]">Inside one layer</div>
          <div className="mt-3 flex items-center gap-2 text-xs text-[#75685B]">
            <span className="rounded-full border border-[#C9BCF7] bg-[#EEE9FE] px-2.5 py-1 font-medium text-[#5B3FC4]">Attention</span>
            <span>→</span>
            <span className="rounded-full border border-[#8BE3AE] bg-[#DEFBE9] px-2.5 py-1 font-medium text-[#1B673B]">Neuron network</span>
          </div>
          <div className="mt-2 h-48">
            <NeuronNet reduced={reduced} />
          </div>
          <div className="mt-1 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-2.5">
              <div className="text-2xl font-light text-[#241C18]">96</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#75685B]">layers · GPT-3</div>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-2.5">
              <div className="text-2xl font-light text-[#241C18]">175B</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#75685B]">weights · GPT-3</div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
