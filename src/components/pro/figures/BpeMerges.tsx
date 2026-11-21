import { useMemo, useState } from 'react';
import { RotateCcw, Plus } from 'lucide-react';
import { Btn, Figure, Stat } from './kit';

// Byte Pair Encoding on a tiny corpus (the classic low/lower/newest/widest
// example). Each step really counts adjacent pairs and merges the most
// frequent one, as the training algorithm does.
const CORPUS: [string, number][] = [
  ['low', 5],
  ['lower', 2],
  ['newest', 6],
  ['widest', 3],
];
const END = '·';

type Words = { symbols: string[]; freq: number }[];
type Pair = { a: string; b: string; count: number };
const initial = (): Words => CORPUS.map(([w, freq]) => ({ symbols: [...w, END], freq }));

function bestPair(words: Words): Pair | null {
  const counts = new Map<string, number>();
  for (const { symbols, freq } of words) {
    for (let i = 0; i < symbols.length - 1; i++) {
      const key = `${symbols[i]}\u0000${symbols[i + 1]}`;
      counts.set(key, (counts.get(key) ?? 0) + freq);
    }
  }
  let best: Pair | null = null;
  for (const [key, count] of counts) {
    if (!best || count > best.count) {
      const [a, b] = key.split('\u0000');
      best = { a, b, count };
    }
  }
  return best;
}

function merge(words: Words, a: string, b: string): Words {
  return words.map(({ symbols, freq }) => {
    const out: string[] = [];
    for (let i = 0; i < symbols.length; i++) {
      if (i < symbols.length - 1 && symbols[i] === a && symbols[i + 1] === b) {
        out.push(a + b);
        i++;
      } else out.push(symbols[i]);
    }
    return { symbols: out, freq };
  });
}

/** Indexes of symbols that belong to an occurrence of the pair a+b. */
function pairMarks(symbols: string[], pair: Pair | null) {
  const marks = new Set<number>();
  if (!pair) return marks;
  for (let i = 0; i < symbols.length - 1; i++) {
    if (!marks.has(i) && symbols[i] === pair.a && symbols[i + 1] === pair.b) {
      marks.add(i);
      marks.add(i + 1);
      i++;
    }
  }
  return marks;
}

export default function BpeMerges() {
  const [steps, setSteps] = useState(0);
  const { words, merges } = useMemo(() => {
    let w = initial();
    const m: Pair[] = [];
    for (let i = 0; i < steps; i++) {
      const best = bestPair(w);
      if (!best) break;
      m.push(best);
      w = merge(w, best.a, best.b);
    }
    return { words: w, merges: m };
  }, [steps]);
  const next = bestPair(words);
  const vocab = new Set(words.flatMap((w) => w.symbols));
  const tokens = words.reduce((sum, w) => sum + w.symbols.length * w.freq, 0);

  return (
    <Figure
      title="Byte Pair Encoding, one merge at a time"
      caption="Each step counts every adjacent pair of symbols across the corpus, weighted by how often each word appears, then merges the most frequent pair into a new token."
      note="“·” marks the end of a word, so a word ending like “est·” becomes its own token. Real tokenizers run tens of thousands of merges over raw bytes."
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {words.map(({ symbols, freq }, i) => {
          const marks = pairMarks(symbols, next);
          return (
            <div key={CORPUS[i][0]} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-2.5">
              <div className="flex flex-wrap gap-1">
                {symbols.map((s, j) => (
                  <span key={j} className={`rounded-md px-1.5 py-0.5 font-mono text-sm ${marks.has(j) ? 'bg-[var(--pro-accent)] text-black' : 'border border-[var(--pro-border)] text-[var(--pro-text)]'}`}>
                    {s}
                  </span>
                ))}
              </div>
              <span className="shrink-0 text-xs text-[var(--pro-text-muted)]">×{freq}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Btn primary onClick={() => setSteps((s) => s + 1)} disabled={!next}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {next ? <>Merge “{next.a}” + “{next.b}” <span className="font-normal">(seen {next.count}×)</span></> : 'Every word is one token'}
        </Btn>
        <Btn onClick={() => setSteps(0)} disabled={steps === 0}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
        </Btn>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="Merges learned" value={merges.length} />
        <Stat label="Distinct tokens in use" value={vocab.size} />
        <Stat label="Tokens to encode the corpus" value={tokens} tone="good" />
      </div>
      {merges.length > 0 && (
        <ol className="mt-3 flex flex-wrap gap-1.5 text-xs text-[var(--pro-text-muted)]">
          {merges.map((m, i) => (
            <li key={i} className="rounded-md border border-[var(--pro-border)] px-2 py-1 font-mono">
              {i + 1}. {m.a} + {m.b} → {m.a + m.b}
            </li>
          ))}
        </ol>
      )}
    </Figure>
  );
}
