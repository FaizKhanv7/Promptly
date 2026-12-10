import { useEffect, useState, type CSSProperties } from 'react';
import { useAccessibility } from '../../context/AccessibilityContext';

export type ColumnSegment = { key: string; label: string; value: number; color: string };
export type Column = { id: string; label: string; title: string; segments: ColumnSegment[] };

/**
 * Stacked columns with a diagonal-stripe fill and an outline in each series'
 * colour. Every column sits in a dashed track as tall as `max`, so the empty
 * part reads as "not yet". Point at or focus a column to read its numbers.
 */
export default function StripedColumns({ columns, max, unit, height = 240 }: { columns: Column[]; max: number; unit: [string, string]; height?: number }) {
  const { reduceMotion } = useAccessibility();
  const [grown, setGrown] = useState(reduceMotion);
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (reduceMotion) {
      setGrown(true);
      return;
    }
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, [reduceMotion]);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const plural = (n: number) => (n === 1 ? unit[0] : unit[1]);

  return (
    <div className="flex gap-3">
      {/* y axis */}
      <div aria-hidden="true" className="relative w-6 flex-none text-right text-[11px] tabular-nums text-[#8A8076]" style={{ height }}>
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (t / max) * 100}%` }}>{t}</span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-[#EFEBE3]" style={{ top: `${100 - (t / max) * 100}%` }} />
          ))}
          <ul className="relative flex h-full items-end gap-2 sm:gap-4">
            {columns.map((col, ci) => {
              const total = col.segments.reduce((a, s) => a + s.value, 0);
              const summary = `${col.title}: ${col.segments.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(', ')}, ${max - total} not started`;
              return (
                <li
                  key={col.id}
                  tabIndex={0}
                  aria-label={summary}
                  onMouseEnter={() => setActive(col.id)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(col.id)}
                  onBlur={() => setActive(null)}
                  className="group relative flex h-full flex-1 flex-col-reverse gap-[3px] rounded-[8px] border-[1.5px] border-dashed border-[#DAD3C8] p-[3px] outline-none focus-visible:ring-2 focus-visible:ring-[#5C9C63]/50"
                >
                  {col.segments.map((s) =>
                    s.value > 0 ? (
                      <span
                        key={s.key}
                        aria-hidden="true"
                        className="stripe-fill block origin-bottom"
                        style={{
                          '--c': s.color,
                          height: `calc(${(s.value / max) * 100}% - 3px)`,
                          transform: grown ? 'scaleY(1)' : 'scaleY(0)',
                          transition: reduceMotion ? undefined : `transform .7s cubic-bezier(.2,.8,.2,1) ${ci * 70}ms, opacity .2s`,
                          opacity: active && active !== col.id ? 0.45 : 1,
                        } as CSSProperties}
                      />
                    ) : null,
                  )}
                  {active === col.id && (
                    <span role="presentation" className="keep-white pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-max -translate-x-1/2 rounded-xl bg-[#241C18] px-3 py-2 text-xs text-white shadow-[0_10px_24px_-12px_rgba(36,28,24,0.6)]">
                      <span className="mb-1 block border-b border-white/15 pb-1 font-semibold">{col.title}</span>
                      {col.segments.map((s) => (
                        <span key={s.key} className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-white/75"><span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />{s.label}</span>
                          <span className="font-semibold tabular-nums">{s.value} {plural(s.value)}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <div aria-hidden="true" className="mt-2 flex gap-2 sm:gap-4">
          {columns.map((col) => (
            <span key={col.id} className="flex-1 truncate text-center text-[11px] font-medium text-[#5B4F45] sm:text-xs">{col.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
