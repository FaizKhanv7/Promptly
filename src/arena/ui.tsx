import type { ReactNode } from 'react';

export function Bar({
  value,
  max,
  color,
  label,
  height = 'h-3',
}: {
  value: number;
  max: number;
  color: string;
  label: string;
  height?: string;
}) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.max(0, Math.round(value))}
      className={`${height} w-full overflow-hidden rounded-full border-2 border-[#2e222f]/70 bg-[#F3F4F6]`}
    >
      <div className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Chip({ children, color = '#6B5F54', bg = '#F3F4F6' }: { children: ReactNode; color?: string; bg?: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider" style={{ color, background: bg }}>
      {children}
    </span>
  );
}

/** Chunky "game" card used across the Arena. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border-2 border-[#2e222f]/80 bg-[#FFFFFF] shadow-[0_5px_0_rgba(59,47,39,0.85)] ${className}`}>{children}</div>
  );
}

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#2e222f] bg-[#0b8a8f] px-5 py-2.5 text-sm font-bold text-[#FFFFFF] shadow-[0_4px_0_#2e222f] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2e222f] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#0b5e65] motion-reduce:transition-none';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#2e222f]/70 bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#2e222f] shadow-[0_3px_0_rgba(59,47,39,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#0b5e65] motion-reduce:transition-none';
