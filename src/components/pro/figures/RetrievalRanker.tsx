import { useMemo, useState } from 'react';
import { Figure, Slider, Stat } from './kit';

// Real retrieval over a tiny index: each chunk and the query become
// bag-of-words vectors (stop words removed), ranked by cosine similarity.
// Production systems use learned embeddings, but the ranking step is the same.
const CHUNKS = [
  'Refunds are available within 30 days of purchase if the item is unused and in its original packaging.',
  'Damaged items can be returned for a full refund at any time; include a photo of the damage with your request.',
  'Standard shipping takes 3 to 5 business days. Express shipping arrives in 1 to 2 business days.',
  'You can change your delivery address until the order has shipped, from the Orders page.',
  'Gift cards cannot be refunded or exchanged for cash.',
  'Our support team is available by chat from 9am to 6pm, Monday to Friday.',
];
const QUERIES = ['Can I get a refund for a damaged item?', 'How long does express shipping take?', 'Can I refund a gift card?'];
const STOP = new Set('a an the of to in on and or is are be can i my your you for it its if at by from with any until has have get does do how long what when our'.split(' '));
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map((w) => w.replace(/s$/, ''));
function vector(s: string) {
  const v = new Map<string, number>();
  for (const t of tokens(s)) v.set(t, (v.get(t) ?? 0) + 1);
  return v;
}
function cosine(a: Map<string, number>, b: Map<string, number>) {
  let dot = 0;
  for (const [k, x] of a) dot += x * (b.get(k) ?? 0);
  const norm = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((s, x) => s + x * x, 0));
  return dot / (norm(a) * norm(b) || 1);
}
const VECTORS = CHUNKS.map(vector);

export default function RetrievalRanker() {
  const [query, setQuery] = useState(0);
  const [k, setK] = useState(2);
  const ranked = useMemo(() => {
    const q = vector(QUERIES[query]);
    return CHUNKS.map((text, i) => ({ i, text, score: cosine(q, VECTORS[i]) })).sort((a, b) => b.score - a.score);
  }, [query]);
  const qTokens = new Set(tokens(QUERIES[query]));
  const kept = ranked.slice(0, k);

  return (
    <Figure
      title="Retrieve, rank, and build the prompt"
      caption="Pick a question. Every chunk in the index is scored by cosine similarity to it, and the top k chunks go into the prompt."
      note="Words are matched after removing common words and plural “s”. Real embeddings also match synonyms (“refund” and “money back”), which simple word overlap can’t."
    >
      <div className="flex flex-wrap gap-1.5">
        {QUERIES.map((q, i) => (
          <button key={q} type="button" aria-pressed={i === query} onClick={() => setQuery(i)} className={`rounded-full border px-3 py-1 text-sm ${i === query ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-text)]' : 'border-[var(--pro-border)] text-[var(--pro-text-muted)]'}`}>{q}</button>
        ))}
      </div>
      <div className="mt-4 max-w-xs">
        <Slider label="Chunks to keep (k)" value={k} min={1} max={4} onChange={setK} />
      </div>
      <ol className="mt-4 space-y-1.5">
        {ranked.map((r, rank) => (
          <li key={r.i} className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-xs leading-relaxed transition-opacity ${rank < k ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)]' : 'border-[var(--pro-border)] opacity-60'}`}>
            <span className="w-10 shrink-0 tabular-nums font-semibold text-[var(--pro-accent)]">{r.score.toFixed(2)}</span>
            <span>
              {r.text.split(' ').map((w, j) => {
                const t = tokens(w)[0];
                return <span key={j} className={t && qTokens.has(t) ? 'font-semibold text-[var(--pro-text)] underline decoration-[var(--pro-accent)] underline-offset-2' : ''}>{w} </span>;
              })}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">Assembled prompt</p>
      <pre className="mt-1.5 whitespace-pre-wrap rounded-xl border border-[var(--pro-border)] bg-[var(--pro-code-bg)] p-3 font-mono text-xs leading-relaxed">
        {`Answer using ONLY the sources below and cite them like [1].\nIf they don't contain the answer, say you don't know.\n\nSources:\n${kept.map((c, n) => `[${n + 1}] ${c.text}`).join('\n')}\n\nQuestion: ${QUERIES[query]}`}
      </pre>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Top score" value={ranked[0].score.toFixed(2)} tone="good" />
        <Stat label="Chunks sent to the model" value={`${k} of ${CHUNKS.length}`} />
      </div>
    </Figure>
  );
}
