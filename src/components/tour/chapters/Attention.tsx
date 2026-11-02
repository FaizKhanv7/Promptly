import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MAX_TOUR_TOKENS } from '../tourModel';
import type { ChapterProps } from '../types';

type Box = { x: number; top: number; bottom: number };

export default function Attention({ data, beat, reduced }: ChapterProps) {
  const tokens = data.tokens.slice(0, MAX_TOUR_TOKENS);
  const n = tokens.length;
  const multi = beat >= 2;
  const [headIndex, setHeadIndex] = useState(0);
  const [focus, setFocus] = useState(Math.min(n - 1, Math.max(1, n - 1)));
  const [manualUntil, setManualUntil] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const c = container.getBoundingClientRect();
    setSize({ w: c.width, h: c.height });
    setBoxes(
      chipRefs.current.slice(0, n).map((el) => {
        if (!el) return { x: 0, top: 0, bottom: 0 };
        const r = el.getBoundingClientRect();
        return { x: r.left - c.left + r.width / 2, top: r.top - c.top, bottom: r.bottom - c.top };
      }),
    );
  }, [n]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    // Chips animate in; re-measure once they settle.
    const t = window.setTimeout(measure, 900);
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [measure]);

  // Auto-cycle the focus token unless the learner just took control.
  useEffect(() => {
    if (n < 2) return;
    const id = window.setInterval(() => {
      if (Date.now() < manualUntil) return;
      setFocus((f) => (f + 1 >= n ? 1 : f + 1));
    }, reduced ? 2600 : 1700);
    return () => window.clearInterval(id);
  }, [n, manualUntil, reduced]);

  const take = (i: number) => {
    setFocus(i);
    setManualUntil(Date.now() + 5000);
  };

  const heads = multi ? data.heads : [data.heads[headIndex]];
  const focusBox = boxes[focus];

  const arcs = focusBox
    ? heads.flatMap((head, h) =>
        tokens.map((_, j) => {
          if (j >= focus) return null;
          const w = head.weights[focus]?.[j] ?? 0;
          if (w < 0.03) return null;
          const target = boxes[j];
          if (!target) return null;
          const offset = multi ? (h - 1) * 6 : 0;
          const x1 = focusBox.x + offset;
          const y1 = focusBox.top - 4;
          const x2 = target.x + offset;
          const y2 = target.top - 4;
          const lift = Math.min(160, 30 + Math.abs(x1 - x2) * 0.45 + Math.abs(y1 - y2) * 0.2);
          const d = `M ${x1} ${y1} C ${x1} ${y1 - lift}, ${x2} ${Math.min(y1, y2) - lift}, ${x2} ${y2}`;
          return { key: `${h}-${j}`, d, w, color: head.color };
        }),
      ).filter((a): a is NonNullable<typeof a> => a !== null)
    : [];

  const weightsFor = (j: number) => heads.map((h) => h.weights[focus]?.[j] ?? 0);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-4">
      <div className="flex flex-wrap justify-center gap-2">
        {data.heads.map((head, i) => {
          const active = multi || headIndex === i;
          return (
            <button
              key={head.name}
              type="button"
              onClick={() => setHeadIndex(i)}
              disabled={multi}
              className="group rounded-xl border px-3 py-2 text-left transition-all disabled:cursor-default"
              style={{
                borderColor: active ? head.color : 'rgba(255,255,255,0.12)',
                backgroundColor: active ? `${head.color}18` : 'rgba(255,255,255,0.03)',
                opacity: active ? 1 : 0.6,
              }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm" style={{ color: head.color }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: head.color, boxShadow: `0 0 10px ${head.color}` }} />
                {head.name}
              </div>
              {(multi || headIndex === i) && <div className="mt-0.5 hidden max-w-[220px] text-[11px] text-white/55 sm:block">{head.blurb}</div>}
            </button>
          );
        })}
      </div>

      <div ref={containerRef} className="relative w-full max-w-5xl pt-36 sm:pt-44">
        <svg className="pointer-events-none absolute inset-0 overflow-visible" width={size.w} height={size.h} aria-hidden="true">
          <defs>
            <filter id="att-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {arcs.map((arc) => (
            <motion.path
              key={`${focus}-${arc.key}`}
              d={arc.d}
              fill="none"
              stroke={arc.color}
              strokeWidth={1 + arc.w * 14}
              strokeOpacity={0.25 + arc.w * 0.75}
              strokeLinecap="round"
              filter="url(#att-glow)"
              initial={reduced ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
          {/* Light pulses travelling along each beam */}
          {!reduced &&
            arcs.map((arc) => (
              <circle key={`p-${focus}-${arc.key}`} r={2 + arc.w * 4} fill="#FFFFFF" opacity={0.9}>
                <animateMotion dur="1.4s" repeatCount="indefinite" path={arc.d} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
              </circle>
            ))}
        </svg>

        <div className="relative flex flex-wrap justify-center gap-x-2 gap-y-12 sm:gap-x-3">
          {tokens.map((token, j) => {
            const isFocus = j === focus;
            const ws = weightsFor(j);
            const total = j < focus ? ws.reduce((a, b) => a + b, 0) / ws.length : 0;
            const body = token.text.startsWith(' ') ? token.text.slice(1) : token.text;
            return (
              <motion.button
                key={`${token.index}-${token.id}`}
                ref={(el) => {
                  chipRefs.current[j] = el;
                }}
                type="button"
                onMouseEnter={() => take(j)}
                onFocus={() => take(j)}
                onClick={() => take(j)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: j > focus ? 0.35 : 1, y: 0, scale: isFocus ? 1.12 : 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22, delay: reduced ? 0 : 0 }}
                className="relative rounded-xl border px-2.5 py-1.5 font-mono text-base sm:px-3 sm:py-2 sm:text-xl"
                style={{
                  color: isFocus ? '#02130A' : token.color,
                  borderColor: isFocus ? token.color : `${token.color}66`,
                  backgroundColor: isFocus ? token.color : `${token.color}${Math.round(10 + total * 120).toString(16).padStart(2, '0')}`,
                  boxShadow: isFocus ? `0 0 34px ${token.color}aa` : total > 0.15 ? `0 0 ${20 * total + 6}px ${token.color}66` : 'none',
                }}
                aria-label={`Token ${body}`}
              >
                {body || '·'}
                {j < focus && total >= 0.05 && (
                  <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] text-white/60 sm:text-xs">
                    {Math.round(total * 100)}%
                  </span>
                )}
                {isFocus && (
                  <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
                    thinking
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
      {data.tokens.length > MAX_TOUR_TOKENS && (
        <p className="text-xs text-white/40">Showing the first {MAX_TOUR_TOKENS} tokens.</p>
      )}
    </div>
  );
}
