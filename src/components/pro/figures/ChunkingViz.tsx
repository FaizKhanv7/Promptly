import { useMemo, useState } from 'react';
import { Figure, Slider, Stat } from './kit';

// Fixed-size chunking with an overlap buffer, over a real paragraph.
const TEXT =
  'The James Webb Space Telescope launched on December 25, 2021 aboard an Ariane 5 rocket from Kourou in French Guiana. It traveled about 1.5 million kilometers to the second Lagrange point, where it orbits the Sun. Its gold-coated mirror is 6.5 meters across and made of 18 hexagonal segments. A tennis-court-sized sunshield keeps the instruments cold enough to detect faint infrared light from the early universe.';
const WORDS = TEXT.split(' ');
const COLORS = ['rgba(62,234,128,0.22)', 'rgba(96,165,250,0.22)', 'rgba(250,204,21,0.22)', 'rgba(244,114,182,0.22)'];

export default function ChunkingViz() {
  const [size, setSize] = useState(20);
  const [overlap, setOverlap] = useState(4);
  const stride = Math.max(1, size - overlap);
  const chunks = useMemo(() => {
    const out: [number, number][] = [];
    for (let start = 0; start < WORDS.length; start += stride) {
      out.push([start, Math.min(WORDS.length, start + size)]);
      if (start + size >= WORDS.length) break;
    }
    return out;
  }, [size, stride]);
  const stored = chunks.reduce((s, [a, b]) => s + (b - a), 0);
  // which chunks each word belongs to
  const owners = WORDS.map((_, i) => chunks.map(([a, b], c) => (i >= a && i < b ? c : -1)).filter((c) => c >= 0));

  return (
    <Figure
      title="Chunking with overlap"
      caption="Documents are split into chunks before they’re embedded for retrieval. Change the chunk size and overlap: words in two chunks are underlined."
      note="Overlap keeps a fact that straddles a boundary (like the rocket and launch site) whole in at least one chunk, at the cost of storing some words twice."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider label="Chunk size (words)" value={size} min={8} max={40} onChange={(v) => { setSize(v); setOverlap((o) => Math.min(o, v - 1)); }} />
        <Slider label="Overlap (words)" value={overlap} min={0} max={Math.min(12, size - 1)} onChange={setOverlap} />
      </div>
      <p className="mt-4 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-3 text-sm leading-7">
        {WORDS.map((w, i) => {
          const own = owners[i];
          const first = own[0] ?? 0;
          return (
            <span key={i}>
              <span className={`rounded px-0.5 ${own.length > 1 ? 'underline decoration-[var(--pro-accent)] decoration-2 underline-offset-4' : ''}`} style={{ background: COLORS[first % COLORS.length] }}>
                {chunks.some(([a]) => a === i) && <sup className="mr-0.5 font-semibold text-[var(--pro-accent)]">{chunks.findIndex(([a]) => a === i) + 1}</sup>}
                {w}
              </span>{' '}
            </span>
          );
        })}
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="Chunks" value={chunks.length} />
        <Stat label="Words stored" value={`${stored} / ${WORDS.length}`} />
        <Stat label="Duplication" value={`${Math.round(((stored - WORDS.length) / WORDS.length) * 100)}%`} tone={stored / WORDS.length > 1.4 ? 'bad' : undefined} />
      </div>
    </Figure>
  );
}
