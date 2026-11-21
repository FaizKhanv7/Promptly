import { useState } from 'react';
import { Btn, Figure, Stat } from './kit';

// A toy 2-D embedding space. Real embeddings have hundreds or thousands of
// dimensions; two are enough to show what cosine similarity measures.
// Axes are arranged so king − man + woman lands exactly on queen.
const WORDS: Record<string, [number, number]> = {
  king: [3, 1],
  queen: [3, -1],
  man: [1, 1],
  woman: [1, -1],
  apple: [-2.4, 2.2],
  banana: [-2.8, 1.6],
  car: [-1.6, -2.6],
  truck: [-2.2, -2.4],
};
const NAMES = Object.keys(WORDS);
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1];
const norm = (a: number[]) => Math.hypot(a[0], a[1]);
const cosine = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b));

const SIZE = 260;
const SCALE = 36;
const toSvg = ([x, y]: number[]) => [SIZE / 2 + x * SCALE, SIZE / 2 - y * SCALE];

export default function CosineMap() {
  const [picked, setPicked] = useState<string[]>(['king', 'queen']);
  const [analogy, setAnalogy] = useState(false);
  const [a, b] = picked;
  const sim = a && b ? cosine(WORDS[a], WORDS[b]) : null;
  const angle = sim !== null ? (Math.acos(Math.max(-1, Math.min(1, sim))) * 180) / Math.PI : null;
  const result = [WORDS.king[0] - WORDS.man[0] + WORDS.woman[0], WORDS.king[1] - WORDS.man[1] + WORDS.woman[1]];
  const nearest = NAMES.filter((w) => !['king', 'man', 'woman'].includes(w)).sort((x, y) => cosine(WORDS[y], result) - cosine(WORDS[x], result))[0];

  const pick = (w: string) => setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : [...p.slice(-1), w]));

  return (
    <Figure
      title="Cosine similarity in a toy embedding space"
      caption="Pick any two words. Cosine similarity only looks at the angle between their vectors: 1 means the same direction, 0 unrelated, −1 opposite."
      note="A hand-made 2-D space for illustration. Real models learn these positions from data, in far more dimensions."
    >
      <div className="grid items-start gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-[280px] rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]" role="img" aria-label="Word vectors plotted in two dimensions">
          <line x1={0} y1={SIZE / 2} x2={SIZE} y2={SIZE / 2} stroke="var(--pro-border)" />
          <line x1={SIZE / 2} y1={0} x2={SIZE / 2} y2={SIZE} stroke="var(--pro-border)" />
          {NAMES.map((w) => {
            const [x, y] = toSvg(WORDS[w]);
            const on = picked.includes(w);
            return (
              <g key={w} onClick={() => pick(w)} className="cursor-pointer">
                {on && <line x1={SIZE / 2} y1={SIZE / 2} x2={x} y2={y} stroke="var(--pro-accent)" strokeWidth={2} />}
                <circle cx={x} cy={y} r={on ? 6 : 4.5} fill={on ? 'var(--pro-accent)' : 'var(--pro-text-muted)'} />
                <text x={x + 8} y={y + 4} fontSize={11} fill="var(--pro-text)">{w}</text>
              </g>
            );
          })}
          {analogy && (() => {
            const [x, y] = toSvg(result);
            return <circle cx={x} cy={y} r={11} fill="none" stroke="var(--pro-accent)" strokeDasharray="3 3" strokeWidth={2} />;
          })()}
        </svg>

        <div>
          <div className="flex flex-wrap gap-1.5">
            {NAMES.map((w) => (
              <button key={w} type="button" aria-pressed={picked.includes(w)} onClick={() => pick(w)} className={`rounded-full border px-3 py-1 text-sm ${picked.includes(w) ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-text)]' : 'border-[var(--pro-border)] text-[var(--pro-text-muted)]'}`}>
                {w}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Stat label={a && b ? `cos(${a}, ${b})` : 'Pick two words'} value={sim !== null ? sim.toFixed(2) : '–'} tone={sim !== null ? (sim > 0.5 ? 'good' : sim < 0 ? 'bad' : undefined) : undefined} />
            <Stat label="Angle between them" value={angle !== null ? `${Math.round(angle)}°` : '–'} />
          </div>
          <div className="mt-4 rounded-xl border border-[var(--pro-border)] p-3">
            <p className="text-sm text-[var(--pro-text)]">Vector arithmetic: <span className="font-mono">king − man + woman</span></p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Btn onClick={() => setAnalogy((v) => !v)}>{analogy ? 'Hide result' : 'Compute it'}</Btn>
              {analogy && <span className="text-sm text-[var(--pro-text-muted)]">= ({result.join(', ')}), nearest word: <span className="font-semibold text-[var(--pro-accent)]">{nearest}</span></span>}
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}
