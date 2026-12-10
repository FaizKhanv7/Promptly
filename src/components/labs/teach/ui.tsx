import { useEffect, useRef, type ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';

/** One colour per class, used on bars, thumbnails and the scatter plot. */
export const CLASS_COLORS = ['#1FB85A', '#EA580C', '#2563EB', '#9333EA'];

export const MAX_CLASSES = 4;

export function Board({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[32px] border-2 border-[#241C18] bg-white p-5 sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function BoardTitle({ step, children, hint }: { step?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-4">
      {step && <p className="text-sm font-semibold text-[#7A6D61]">{step}</p>}
      <h2 className="text-xl font-bold tracking-tight text-[#241C18]">{children}</h2>
      {hint && <p className="mt-1 text-sm text-[#615448]">{hint}</p>}
    </div>
  );
}

/** Confidence bars that ease toward their value, so changes read as motion. */
export function ConfidenceBars({ names, scores, big = false }: { names: string[]; scores: number[]; big?: boolean }) {
  const top = scores.length ? scores.indexOf(Math.max(...scores)) : -1;
  return (
    <ul className="space-y-2.5" aria-live="polite">
      {names.map((name, i) => {
        const pct = Math.round((scores[i] ?? 0) * 100);
        const leading = i === top && pct > 0;
        return (
          <li key={i}>
            <div className={`mb-1 flex items-center justify-between ${big ? 'text-base' : 'text-sm'}`}>
              <span className={`font-semibold ${leading ? 'text-[#241C18]' : 'text-[#7A6D61]'}`}>{name || `Class ${i + 1}`}</span>
              <span className="tabular-nums text-[#615448]">{pct}%</span>
            </div>
            <div className={`overflow-hidden rounded-full bg-[#EDE8E4] ${big ? 'h-4' : 'h-3'}`}>
              <div
                className="h-full rounded-full transition-[width] duration-200 ease-out"
                style={{ width: `${pct}%`, backgroundColor: CLASS_COLORS[i % CLASS_COLORS.length] }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Editable class names with add/remove. */
export function ClassNames({
  names,
  onRename,
  onAdd,
  onRemove,
  counts,
  unit = 'saved',
  min = 2,
}: {
  names: string[];
  onRename: (index: number, name: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  counts: number[];
  unit?: string;
  min?: number;
}) {
  return (
    <div className="space-y-2">
      {names.map((name, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: CLASS_COLORS[i] }} aria-hidden="true" />
          <label className="sr-only" htmlFor={`class-name-${i}`}>Class {i + 1} name</label>
          <input
            id={`class-name-${i}`}
            value={name}
            maxLength={24}
            onChange={(e) => onRename(i, e.target.value)}
            className="min-w-0 flex-1 rounded-xl border-2 border-[#DCD4CE] bg-white px-3 py-1.5 text-sm font-semibold text-[#241C18] outline-none focus:border-[#1FB85A]"
          />
          <span className="w-16 shrink-0 text-right text-xs tabular-nums text-[#7A6D61]">{counts[i] ?? 0} {unit}</span>
          {names.length > min && (
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label={`Remove ${name || `class ${i + 1}`}`}
              className="rounded-lg p-1.5 text-[#7A6D61] hover:bg-[#F7F4F2] hover:text-[#241C18]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      {names.length < MAX_CLASSES && (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-[#136E37] hover:bg-[#F0FDF5]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add a class
        </button>
      )}
    </div>
  );
}

/**
 * A press-and-hold button that calls `onTick` repeatedly while held (mouse,
 * touch or Space/Enter), for recording a burst of examples.
 */
export function HoldButton({
  onTick,
  interval,
  disabled,
  color,
  children,
}: {
  onTick: () => void;
  interval: number;
  disabled?: boolean;
  color: string;
  children: ReactNode;
}) {
  const timer = useRef<number | null>(null);
  const tick = useRef(onTick);
  tick.current = onTick;

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };
  const start = () => {
    if (disabled || timer.current !== null) return;
    tick.current();
    timer.current = window.setInterval(() => tick.current(), interval);
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      className="w-full select-none touch-none rounded-2xl border-2 px-4 py-2.5 text-sm font-semibold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      style={{ borderColor: color, color: '#241C18', backgroundColor: `${color}1A` }}
    >
      {children}
    </button>
  );
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <p className={`rounded-2xl px-4 py-3 text-sm ${tone === 'warn' ? 'bg-[#FFF7ED] text-[#9A3412]' : 'bg-[#F0FDF5] text-[#136E37]'}`}>
      {children}
    </p>
  );
}

/** Friendly words for getUserMedia failures. */
export function mediaErrorMessage(err: unknown, device: 'camera' | 'microphone') {
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return `Your browser blocked the ${device}. Allow it from the icon in the address bar, then try again.`;
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return `No ${device} found. Plug one in, or try another device.`;
  if (name === 'NotReadableError') return `The ${device} is busy in another app. Close that app and try again.`;
  return `Couldn't start the ${device}. Try again, or use another browser.`;
}
