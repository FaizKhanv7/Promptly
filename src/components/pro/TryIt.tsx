import { useState } from 'react';
import { CheckCircle2, FlaskConical, RotateCcw, XCircle } from 'lucide-react';
import type { TryIt as TryItData } from '../../data/proTryIt';

/** Predict first, then check against the figure. Ungraded. */
export default function TryIt({ data }: { data: TryItData }) {
  const [pick, setPick] = useState<number | null>(null);
  const answered = pick !== null;
  const right = pick === data.answer;

  return (
    <aside aria-label="Try it" className="rounded-2xl border border-dashed border-[var(--pro-accent-muted)] bg-[var(--pro-accent-bg)] p-4 sm:p-5">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]">
        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Try it · predict, then check
      </p>
      <p className="mt-1.5 text-sm font-medium text-[var(--pro-text)]">{data.question}</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your prediction">
        {data.choices.map((c, i) => (
          <button
            key={c}
            type="button"
            disabled={answered}
            onClick={() => setPick(i)}
            aria-pressed={pick === i}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              answered && i === data.answer
                ? 'border-[var(--pro-accent)] bg-[var(--pro-accent)] font-semibold text-black'
                : pick === i
                  ? 'border-red-500/60 bg-red-500/15 text-red-300'
                  : 'border-[var(--pro-border)] bg-[var(--pro-bg)] text-[var(--pro-text)] enabled:hover:border-[var(--pro-accent)]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      {answered && (
        <div className="qb-msg mt-3 text-sm leading-relaxed" aria-live="polite">
          <p className={`inline-flex items-center gap-1.5 font-semibold ${right ? 'text-[var(--pro-accent)]' : 'text-red-400'}`}>
            {right ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />}
            {right ? 'Good prediction.' : 'Not quite.'}
          </p>
          <p className="mt-1 text-[var(--pro-text-muted)]">{data.reveal} Check it in the figure above.</p>
          <button type="button" onClick={() => setPick(null)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]">
            <RotateCcw className="h-3 w-3" aria-hidden="true" /> Try again
          </button>
        </div>
      )}
    </aside>
  );
}
