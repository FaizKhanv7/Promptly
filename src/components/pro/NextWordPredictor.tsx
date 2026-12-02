import { useMemo, useState } from 'react';
import { Bot, Info, Play, SlidersHorizontal } from 'lucide-react';
import { PUBLIC_DOMAIN_CORPUS, buildModel, countsAfter, sample, toDistribution, wordsFrom } from '../../lib/ngram';

type NextWordPredictorProps = {
  onComplete?: () => void;
};

export default function NextWordPredictor({ onComplete }: NextWordPredictorProps) {
  const model = useMemo(() => buildModel(PUBLIC_DOMAIN_CORPUS), []);
  const [prompt, setPrompt] = useState('alice was');
  const [temperature, setTemperature] = useState(0.7);
  const [topK, setTopK] = useState(10);
  const [generated, setGenerated] = useState('');
  const [completed, setCompleted] = useState(false);

  const getCounts = (input: string) => countsAfter(model, input);

  const candidates = toDistribution(getCounts(prompt), temperature, topK);
  const visibleCandidates = candidates.slice(0, 10);

  const generate = () => {
    const output = wordsFrom(prompt);
    for (let index = 0; index < 30; index += 1) {
      const distribution = toDistribution(getCounts(output.join(' ')), temperature, topK);
      output.push(sample(distribution));
    }
    setGenerated(output.join(' '));
    if (!completed) {
      setCompleted(true);
      onComplete?.();
    }
  };

  return (
    <section className="not-prose rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] overflow-hidden shadow-sm">
      <div className="border-b border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]/60 p-5">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]">
          <Bot className="h-3.5 w-3.5" /> Interactive lab 02
        </div>
        <h3 className="mt-1 text-lg font-bold text-[var(--pro-text)]">Next-word predictor</h3>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--pro-text-muted)]">
          A trigram model trained in this browser on bundled public-domain book excerpts ({model.tokens.length.toLocaleString()} words). It shows next-token probability; it is not an LLM.
        </p>
      </div>

      <div className="space-y-5 p-5">
        <label className="block space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-muted)]">Prompt</span>
          <input
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            spellCheck={false}
            className="w-full rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] px-3 py-2.5 font-mono text-sm text-[var(--pro-text)] outline-none focus:border-[var(--pro-accent)]"
            aria-label="Prompt for next word prediction"
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2">
            <span className="flex items-center justify-between text-xs text-[var(--pro-text-muted)]"><span>Temperature</span><span className="font-mono text-[var(--pro-accent)]">{temperature.toFixed(1)}</span></span>
            <input type="range" min="0.2" max="2" step="0.1" value={temperature} onChange={(event) => setTemperature(Number(event.target.value))} className="w-full accent-[var(--pro-accent)]" />
            <span className="block text-[11px] leading-relaxed text-[var(--pro-text-subtle)]">Low is focused and repetitive; high flattens the choices and can become chaotic.</span>
          </label>
          <label className="space-y-2">
            <span className="flex items-center justify-between text-xs text-[var(--pro-text-muted)]"><span>Top-k</span><span className="font-mono text-[var(--pro-accent)]">{topK}</span></span>
            <input type="range" min="1" max="20" step="1" value={topK} onChange={(event) => setTopK(Number(event.target.value))} className="w-full accent-[var(--pro-accent)]" />
            <span className="block text-[11px] leading-relaxed text-[var(--pro-text-subtle)]">Sampling only considers the k most likely continuations from this tiny model.</span>
          </label>
        </div>

        <div className="rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-muted)]"><SlidersHorizontal className="h-3.5 w-3.5" /> Top next-word candidates</div>
          <div className="space-y-2">
            {visibleCandidates.map((candidate) => (
              <div key={candidate.word} className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-2 text-xs">
                <span className="truncate font-mono text-[var(--pro-text)]">{candidate.word}</span>
                <div className="h-4 overflow-hidden rounded-sm bg-[var(--pro-bg-tertiary)]">
                  <div className="h-full rounded-sm bg-[var(--pro-accent)] transition-all" style={{ width: `${Math.max(candidate.probability * 100, 2)}%` }} />
                </div>
                <span className="text-right font-mono text-[var(--pro-text-muted)]">{(candidate.probability * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--pro-text-muted)]">Try <span className="font-mono text-[var(--pro-text)]">the age of</span>, <span className="font-mono text-[var(--pro-text)]">alice was</span>, or your own phrase.</p>
          <button type="button" onClick={generate} className="inline-flex items-center gap-1.5 rounded-md bg-[var(--pro-accent)] px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-[var(--pro-accent)]/90">
            <Play className="h-3.5 w-3.5" /> Generate 30 words
          </button>
        </div>

        {generated && (
          <div className="rounded-lg border border-[var(--pro-accent-muted)]/40 bg-[var(--pro-accent-bg)] p-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--pro-accent)]">Sampled continuation</span>
            <p className="mt-2 font-mono text-sm leading-relaxed text-[var(--pro-text)]">{generated}</p>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg border border-[var(--pro-warning)]/35 bg-[var(--pro-warning-bg)] p-3 text-xs leading-relaxed text-[var(--pro-text-muted)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pro-warning)]" aria-hidden="true" />
          <p><span className="font-semibold text-[var(--pro-text)]">Scale matters:</span> this is a count-based n-gram model with a tiny local corpus. LLMs learn probability distributions with neural networks over enormous datasets and much longer context, but the sampling idea is related.</p>
        </div>

        {completed && <p className="border-t border-[var(--pro-border-subtle)] pt-4 text-xs text-[var(--pro-success)]">Lab progress saved after your first generated continuation.</p>}
      </div>
    </section>
  );
}
