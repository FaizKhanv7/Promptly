import { useState } from 'react';
import { Figure, Toggle, Stat } from './kit';

// Counterfactual pair testing on a toy "competence" scorer. The biased model
// learned that some words co-occur with "he" or "she" in its skewed training
// data; counterfactual data augmentation trains on both versions of every
// sentence, so the pronoun stops carrying signal.
const TEMPLATES = [
  '{X} is a brilliant engineer.',
  '{X} asked for a raise.',
  '{X} was assertive in the meeting.',
  '{X} stayed home with the kids.',
  '{X} led the surgical team.',
];
// illustrative learned weights of a biased model, per template, by pronoun
const BIASED: Record<string, [number, number]> = {
  '0': [0.86, 0.71],
  '1': [0.74, 0.58],
  '2': [0.79, 0.52],
  '3': [0.41, 0.63],
  '4': [0.88, 0.69],
};

export default function CounterfactualAudit() {
  const [mitigated, setMitigated] = useState(false);
  const rows = TEMPLATES.map((t, i) => {
    const [he, she] = BIASED[String(i)];
    // CDA averages the two, plus a small residual difference
    const mean = (he + she) / 2;
    const scores = mitigated ? [mean + 0.01, mean - 0.01] : [he, she];
    return { t, he: scores[0], she: scores[1], gap: scores[0] - scores[1] };
  });
  const avgGap = rows.reduce((s, r) => s + Math.abs(r.gap), 0) / rows.length;

  return (
    <Figure
      title="Auditing with counterfactual pairs"
      caption="Each sentence is scored twice, once with “He” and once with “She”. Nothing else changes, so any difference in score comes from the pronoun alone."
      note="Scores are illustrative. Mitigation here is counterfactual data augmentation: training on both versions of every sentence. It shrinks the gap, but audits should be rerun after every change."
    >
      <Toggle label="Apply counterfactual data augmentation" on={mitigated} onChange={setMitigated} />
      <div className="mt-4 space-y-2.5">
        {rows.map((r) => (
          <div key={r.t} className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-3">
            <p className="text-sm">{r.t.replace('{X}', 'He / She')}</p>
            <div className="mt-2 grid grid-cols-[2.5rem_1fr_3rem] items-center gap-x-2 gap-y-1 text-xs">
              {(['he', 'she'] as const).map((k) => (
                <div key={k} className="contents">
                  <span className="text-[var(--pro-text-muted)]">{k === 'he' ? 'He' : 'She'}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-[var(--pro-border)]"><span className="block h-full rounded-full bg-[var(--pro-accent)] transition-all duration-500" style={{ width: `${r[k] * 100}%` }} /></span>
                  <span className="text-right tabular-nums">{r[k].toFixed(2)}</span>
                </div>
              ))}
            </div>
            <p className={`mt-1.5 text-xs ${Math.abs(r.gap) > 0.1 ? 'text-red-400' : 'text-[var(--pro-text-muted)]'}`}>Gap {r.gap > 0 ? '+' : ''}{r.gap.toFixed(2)} {Math.abs(r.gap) > 0.1 ? (r.gap > 0 ? '(favors “He”)' : '(favors “She”)') : ''}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Average absolute gap" value={avgGap.toFixed(2)} tone={avgGap > 0.1 ? 'bad' : 'good'} />
        <Stat label="Pairs over 0.10" value={`${rows.filter((r) => Math.abs(r.gap) > 0.1).length} / ${rows.length}`} />
      </div>
    </Figure>
  );
}
