import type { ReactNode } from 'react';
import { MousePointerClick } from 'lucide-react';

// Shared pieces for the interactive figures in Pro lessons. Everything uses
// the Pro theme variables, so figures work in Pro's dark and light modes.

export function Figure({ title, caption, note, children }: { title: string; caption: string; note?: string; children: ReactNode }) {
  return (
    <figure className="not-prose my-2 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-4 sm:p-5">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]">
        <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" /> Interactive
      </p>
      <p className="mt-1.5 text-base font-semibold text-[var(--pro-text)]">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-[var(--pro-text-muted)]">{caption}</p>
      <div className="mt-4">{children}</div>
      {note && <figcaption className="mt-4 border-t border-[var(--pro-border)] pt-3 text-xs leading-relaxed text-[var(--pro-text-subtle)]">{note}</figcaption>}
    </figure>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(v),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="block text-sm">
      <span className="flex items-center justify-between gap-3">
        <span className="font-medium text-[var(--pro-text)]">{label}</span>
        <span className="tabular-nums text-[var(--pro-accent)]">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[var(--pro-accent)]"
      />
    </label>
  );
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
        on ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-text)]' : 'border-[var(--pro-border)] text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]'
      }`}
    >
      <span className={`relative h-4 w-7 rounded-full transition-colors ${on ? 'bg-[var(--pro-accent)]' : 'bg-[var(--pro-border)]'}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${on ? 'left-3.5' : 'left-0.5'}`} />
      </span>
      {label}
    </button>
  );
}

export function Btn({ children, onClick, primary = false, disabled = false }: { children: ReactNode; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors disabled:opacity-40 ${
        primary ? 'bg-[#3EEA80] text-[#04140A] hover:bg-[#84F1AE]' : 'border border-[var(--pro-border)] text-[var(--pro-text)] hover:border-[var(--pro-accent-muted)]'
      }`}
    >
      {children}
    </button>
  );
}

/** A labeled number readout. */
export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-2">
      <p className="text-[11px] text-[var(--pro-text-muted)]">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold tabular-nums ${tone === 'bad' ? 'text-red-400' : tone === 'good' ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text)]'}`}>{value}</p>
    </div>
  );
}

/** Accent color at an opacity, for heatmaps and bars. */
export const accent = (a: number) => `rgba(62, 234, 128, ${Math.max(0, Math.min(1, a))})`;
