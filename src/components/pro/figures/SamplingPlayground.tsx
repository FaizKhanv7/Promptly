import { useMemo, useRef, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import { Btn, Figure, Slider } from './kit';

// Real sampling math over a fixed set of logits: softmax with temperature,
// then top-k and top-p (nucleus) truncation, then renormalize and sample.
const LOGITS: [string, number][] = [
  ['sunny', 3.2],
  ['cloudy', 2.6],
  ['rainy', 2.3],
  ['cold', 1.8],
  ['warm', 1.6],
  ['perfect', 1.1],
  ['strange', 0.4],
  ['purple', -1.0],
];

function distribution(temperature: number, topK: number, topP: number) {
  const scaled = LOGITS.map(([, l]) => l / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map((s) => Math.exp(s - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / sum);
  // LOGITS is already sorted high to low, so rank = index
  let cumulative = 0;
  const kept = probs.map((p, i) => {
    const inK = i < topK;
    const inP = cumulative < topP; // keep tokens until the nucleus reaches top-p
    cumulative += p;
    return inK && inP;
  });
  const keptSum = probs.reduce((s, p, i) => s + (kept[i] ? p : 0), 0);
  return LOGITS.map(([token], i) => ({ token, p: probs[i], kept: kept[i], final: kept[i] ? probs[i] / keptSum : 0 }));
}

export default function SamplingPlayground() {
  const [temperature, setTemperature] = useState(1);
  const [topK, setTopK] = useState(8);
  const [topP, setTopP] = useState(1);
  const [samples, setSamples] = useState<string[]>([]);
  const seed = useRef(42);
  const rows = useMemo(() => distribution(temperature, topK, topP), [temperature, topK, topP]);

  const sample = () => {
    const out: string[] = [];
    for (let n = 0; n < 10; n++) {
      seed.current = (seed.current * 16807) % 2147483647;
      let r = seed.current / 2147483647;
      const hit = rows.find((row) => (r -= row.final) <= 0) ?? rows.find((row) => row.kept)!;
      out.push(hit.token);
    }
    setSamples(out);
  };

  return (
    <Figure
      title="Sampling playground"
      caption="The model has scored possible next words after “The weather today is”. Change temperature, top-k and top-p to see which words stay in the running and how likely each one becomes."
      note="Temperature divides the logits before softmax. Top-k keeps the k most likely words; top-p keeps the smallest set whose probability adds up to p. Kept words are renormalized to 100%."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Slider label="Temperature" value={temperature} min={0.1} max={2} step={0.05} onChange={setTemperature} format={(v) => v.toFixed(2)} />
        <Slider label="Top-k" value={topK} min={1} max={8} onChange={setTopK} />
        <Slider label="Top-p" value={topP} min={0.1} max={1} step={0.05} onChange={setTopP} format={(v) => v.toFixed(2)} />
      </div>
      <div className="mt-5 space-y-1.5">
        {rows.map((row) => (
          <div key={row.token} className={`flex items-center gap-2 text-sm transition-opacity ${row.kept ? '' : 'opacity-40'}`}>
            <span className={`w-16 shrink-0 ${row.kept ? 'text-[var(--pro-text)]' : 'text-[var(--pro-text-muted)] line-through'}`}>{row.token}</span>
            <span className="relative h-4 flex-1 overflow-hidden rounded bg-[var(--pro-border)]">
              <span className="absolute inset-y-0 left-0 rounded bg-[var(--pro-text-subtle)] opacity-40 transition-all" style={{ width: `${row.p * 100}%` }} />
              <span className="absolute inset-y-0 left-0 rounded bg-[var(--pro-accent)] transition-all" style={{ width: `${row.final * 100}%` }} />
            </span>
            <span className="w-12 text-right tabular-nums text-[var(--pro-text-muted)]">{(row.final * 100).toFixed(row.final < 0.1 && row.final > 0 ? 1 : 0)}%</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Btn primary onClick={sample}><Dices className="h-4 w-4" aria-hidden="true" /> Sample 10 words</Btn>
        <Btn onClick={() => { setTemperature(1); setTopK(8); setTopP(1); setSamples([]); }}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset</Btn>
      </div>
      {samples.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-1.5" aria-live="polite">
          {samples.map((s, i) => <span key={i} className="rounded-md border border-[var(--pro-border)] px-2 py-1 text-xs">{s}</span>)}
        </p>
      )}
    </Figure>
  );
}
