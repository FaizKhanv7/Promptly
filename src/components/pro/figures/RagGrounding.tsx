import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { Figure, Toggle } from './kit';

// Retrieval-augmented generation. Without retrieval, the (illustrative)
// answer mixes true and confabulated details; with retrieval, each claim is
// tied to a passage. Click a claim to check it against the sources.
const QUESTION = 'When and how did the James Webb Space Telescope launch?';
const PASSAGES = [
  'The James Webb Space Telescope launched on December 25, 2021.',
  'Webb lifted off on an Ariane 5 rocket from Europe’s Spaceport in Kourou, French Guiana.',
  'About a month after launch, in January 2022, Webb arrived at its orbit around the second Lagrange point (L2).',
];
type Claim = { text: string; source: number | null };
const UNGROUNDED: Claim[] = [
  { text: 'Webb launched in October 2021', source: null },
  { text: 'on a SpaceX Falcon Heavy rocket', source: null },
  { text: 'from Cape Canaveral, Florida.', source: null },
  { text: 'It now orbits the second Lagrange point.', source: 2 },
];
const GROUNDED: Claim[] = [
  { text: 'Webb launched on December 25, 2021', source: 0 },
  { text: 'on an Ariane 5 rocket', source: 1 },
  { text: 'from Kourou, French Guiana.', source: 1 },
  { text: 'It reached its orbit around L2 in January 2022.', source: 2 },
];

export default function RagGrounding() {
  const [retrieval, setRetrieval] = useState(false);
  const [checked, setChecked] = useState<number | null>(null);
  const claims = retrieval ? GROUNDED : UNGROUNDED;
  const claim = checked !== null ? claims[checked] : null;
  const unsupported = claims.filter((c) => c.source === null).length;

  return (
    <Figure
      title="Grounding an answer with retrieval"
      caption="Ask the question with retrieval off, then on. Click any claim in the answer to check whether a source passage supports it."
      note="The ungrounded answer is an illustration of confabulation: fluent, specific, and wrong on three details. Retrieval doesn’t make a model honest by itself, but it gives every claim something to be checked against."
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Q: {QUESTION}</p>
        <Toggle label="Retrieval (RAG)" on={retrieval} onChange={(v) => { setRetrieval(v); setChecked(null); }} />
      </div>
      {retrieval && (
        <ol className="qb-msg mt-3 space-y-1.5">
          {PASSAGES.map((p, i) => (
            <li key={i} className={`flex gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${claim?.source === i ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)]' : 'border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]'}`}>
              <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pro-accent)]" aria-hidden="true" />
              <span><span className="font-semibold">[{i + 1}]</span> {p}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 rounded-xl border border-[var(--pro-border)] p-3 text-sm leading-7">
        {claims.map((c, i) => (
          <span key={`${retrieval}-${i}`}>
            <button type="button" onClick={() => setChecked(i)} className={`rounded px-1 text-left transition-colors ${checked === i ? (c.source === null ? 'bg-red-500/20' : 'bg-[var(--pro-accent-bg)]') : 'hover:bg-[var(--pro-accent-bg)]'} underline decoration-dotted underline-offset-4`}>
              {c.text}
            </button>
            {retrieval && c.source !== null && <sup className="text-[var(--pro-accent)]">[{c.source + 1}]</sup>}{' '}
          </span>
        ))}
      </p>
      <div className="mt-3 min-h-[44px] text-sm" aria-live="polite">
        {claim ? (
          claim.source === null ? (
            <p className="flex items-start gap-2 text-red-400"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> Not supported. Webb launched on December 25, 2021, on an Ariane 5, from Kourou in French Guiana.</p>
          ) : (
            <p className="flex items-start gap-2 text-[var(--pro-accent)]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> Supported{retrieval ? ` by passage [${claim.source + 1}]` : ' (true, but nothing in the answer shows where it came from)'}.</p>
          )
        ) : (
          <p className="text-[var(--pro-text-muted)]">{unsupported ? `${unsupported} of ${claims.length} claims have no support. Click one to check it.` : 'Every claim is tied to a passage. Click one to see which.'}</p>
        )}
      </div>
    </Figure>
  );
}
