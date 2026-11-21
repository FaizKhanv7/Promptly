import { useMemo, useState } from 'react';
import { Figure, Toggle, accent } from './kit';

// Illustrative attention for one head. Scores are hand-set (nearby words,
// the word itself, and a few long-range links such as "it" -> "animal"),
// then turned into weights with a real softmax, with an optional causal mask.
const TOKENS = ['The', 'animal', 'didn’t', 'cross', 'the', 'street', 'because', 'it', 'was', 'too', 'tired'];
const LINKS: Record<number, Record<number, number>> = {
  7: { 1: 3.6, 5: 1.4 }, // it -> animal (and a little to street)
  10: { 1: 2.4, 7: 2.0 }, // tired -> animal, it
  3: { 1: 1.8, 5: 1.6 }, // cross -> animal, street
  5: { 3: 1.6, 4: 1.2 }, // street -> cross, the
  8: { 7: 1.8 }, // was -> it
};

function scores(q: number, k: number) {
  const distance = Math.abs(q - k);
  return (q === k ? 1.2 : 0) + Math.max(0, 1 - distance * 0.35) + (LINKS[q]?.[k] ?? 0);
}

function weights(q: number, causal: boolean) {
  const raw = TOKENS.map((_, k) => (causal && k > q ? -Infinity : scores(q, k)));
  const max = Math.max(...raw);
  const exps = raw.map((s) => (s === -Infinity ? 0 : Math.exp(s - max)));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export default function AttentionMap() {
  const [query, setQuery] = useState(7);
  const [causal, setCausal] = useState(true);
  const matrix = useMemo(() => TOKENS.map((_, q) => weights(q, causal)), [causal]);
  const row = matrix[query];
  const top = row.map((w, k) => ({ w, k })).sort((a, b) => b.w - a.w).slice(0, 3);

  return (
    <Figure
      title="What does each word attend to?"
      caption="Click a word to make it the query. Its attention weights over the other words are a softmax of query·key scores, so they always add up to 100%."
      note="Weights are illustrative, not taken from a trained model. Real models run many heads in parallel, each learning different patterns."
    >
      <div className="flex flex-wrap gap-1.5">
        {TOKENS.map((t, k) => (
          <button
            key={k}
            type="button"
            onClick={() => setQuery(k)}
            aria-pressed={k === query}
            className={`rounded-lg border px-2.5 py-1.5 text-sm transition-colors ${k === query ? 'border-[var(--pro-accent)] font-semibold text-[var(--pro-text)]' : 'border-[var(--pro-border)] text-[var(--pro-text)]'}`}
            style={{ background: k === query ? 'var(--pro-accent-bg)' : accent(row[k] * 1.4) }}
          >
            {t}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-[var(--pro-text-muted)]">
        “<span className="font-semibold text-[var(--pro-text)]">{TOKENS[query]}</span>” attends most to{' '}
        {top.map(({ w, k }, i) => (
          <span key={k}>
            {i > 0 && (i === top.length - 1 ? ' and ' : ', ')}“{TOKENS[k]}” <span className="tabular-nums text-[var(--pro-accent)]">{Math.round(w * 100)}%</span>
          </span>
        ))}
        .
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Toggle label="Causal mask (no peeking at later words)" on={causal} onChange={setCausal} />
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="border-separate border-spacing-0.5 text-[10px]">
          <thead>
            <tr>
              <th className="sr-only">Query</th>
              {TOKENS.map((t, k) => <th key={k} className="h-14 w-7 align-bottom font-normal text-[var(--pro-text-muted)]"><span className="inline-block -rotate-45 whitespace-nowrap">{t}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((r, q) => (
              <tr key={q}>
                <th className={`pr-2 text-right font-normal ${q === query ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)]'}`}>{TOKENS[q]}</th>
                {r.map((w, k) => (
                  <td key={k} onClick={() => setQuery(q)} title={`${TOKENS[q]} → ${TOKENS[k]}: ${Math.round(w * 100)}%`} className={`h-7 w-7 cursor-pointer rounded ${q === query ? 'ring-1 ring-[var(--pro-accent)]' : ''}`} style={{ background: w === 0 ? 'transparent' : accent(0.08 + w * 1.6), border: w === 0 ? '1px dashed var(--pro-border)' : undefined }} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-[var(--pro-text-muted)]">Rows are queries, columns are keys. {causal ? 'Dashed cells are masked: a word can’t see words after it.' : 'Without the mask every word can see the whole sentence, as in an encoder like BERT.'}</p>
    </Figure>
  );
}
