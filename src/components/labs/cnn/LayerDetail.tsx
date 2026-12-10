import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import MapCanvas, { cssColor, divergingRgb, grayRgb } from './MapCanvas';
import { convCell, type Activations, type Maps, type Weights } from './network';
import { CLASS_LABELS } from './shapes';
import { LAYER_NAMES, type DetailTarget, type LayerKey } from './NetworkStage';

const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2));

const EXPLAIN: Record<'conv' | 'relu' | 'pool' | 'output', { title: string; body: string }> = {
  conv: {
    title: 'Convolution: sliding a pattern detector',
    body: 'A 3×3 grid of weights, called a kernel, slides across the layer before. At every spot it multiplies the 9 numbers underneath by its 9 weights, adds them up, and adds a bias. A big positive result (blue) means "the pattern I look for is here". Nobody wrote these weights: the network found them during training.',
  },
  relu: {
    title: 'ReLU: drop the negatives',
    body: 'ReLU keeps every positive number and turns every negative one into 0. The red disappears and the blue stays. It is the simplest way for the network to say "that pattern isn\'t here" with a plain zero.',
  },
  pool: {
    title: 'Max pooling: keep the strongest signal',
    body: 'Max pooling looks at each 2×2 block and keeps only the biggest number. The map shrinks to half the size, but the strong signals survive, so the network cares less about exactly where on the page the shape was drawn.',
  },
  output: {
    title: 'Output: scores, then softmax',
    body: 'All 200 numbers from max_pool_2 (5 × 5 × 8) each get a weight for every shape. Adding them up gives each shape a score. Softmax turns the scores into percentages that add up to 100: raise e to each score, then divide by the total.',
  },
};

const META: Record<LayerKey, { kind: 'conv' | 'relu' | 'pool'; prev: keyof Activations }> = {
  conv1: { kind: 'conv', prev: 'input' },
  relu1: { kind: 'relu', prev: 'conv1' },
  pool1: { kind: 'pool', prev: 'relu1' },
  conv2: { kind: 'conv', prev: 'pool1' },
  relu2: { kind: 'relu', prev: 'conv2' },
  pool2: { kind: 'pool', prev: 'relu2' },
};

type Props = {
  target: DetailTarget;
  acts: Activations;
  weights: Weights;
  range1: number;
  range2: number;
  onClose: () => void;
  onChannel: (ch: number) => void;
};

export default function LayerDetail({ target, acts, weights, range1, range2, onClose, onChannel }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isOutput = target.col === 'output';
  const kind = isOutput ? 'output' : META[target.col as LayerKey].kind;
  const explain = EXPLAIN[kind];
  const count = isOutput ? acts.probs.length : acts[target.col as LayerKey].maps.length;
  const heading = isOutput ? `output · ${CLASS_LABELS[target.ch]}` : `${LAYER_NAMES[target.col as LayerKey]} · map ${target.ch + 1} of ${count}`;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={heading}>
      <div className="absolute inset-0 bg-[#241C18]/40" onClick={onClose} />
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[28px] border-2 border-[#241C18] bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#7A6D61]">{heading}</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#241C18]">{explain.title}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" aria-label="Previous map" onClick={() => onChannel((target.ch - 1 + count) % count)} className="rounded-full p-2 text-[#241C18] hover:bg-[#F0FDF5]">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Next map" onClick={() => onChannel((target.ch + 1) % count)} className="rounded-full p-2 text-[#241C18] hover:bg-[#F0FDF5]">
              <ChevronRight className="h-5 w-5" />
            </button>
            <button ref={closeRef} type="button" aria-label="Close" onClick={onClose} className="ml-1 rounded-full border-2 border-[#241C18] p-1.5 text-[#241C18] hover:bg-[#F0FDF5]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="mt-3 max-w-3xl leading-relaxed text-[#615448]">{explain.body}</p>

        <div className="mt-6">
          {isOutput ? (
            <OutputMath acts={acts} focus={target.ch} />
          ) : (
            <Walkthrough
              key={`${target.col}:${target.ch}`}
              col={target.col as LayerKey}
              ch={target.ch}
              start={[target.x, target.y]}
              acts={acts}
              weights={weights}
              range={target.col === 'conv1' || target.col === 'relu1' || target.col === 'pool1' ? range1 : range2}
              prevRange={target.col === 'conv1' ? undefined : target.col === 'conv2' ? range1 : target.col === 'relu1' || target.col === 'pool1' ? range1 : range2}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduce(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduce;
}

function Walkthrough({
  col,
  ch,
  start,
  acts,
  weights,
  range,
  prevRange,
}: {
  col: LayerKey;
  ch: number;
  start: [number, number];
  acts: Activations;
  weights: Weights;
  range: number;
  prevRange: number | undefined;
}) {
  const { kind, prev: prevKey } = META[col];
  const out = acts[col];
  const prev = acts[prevKey] as Maps;
  const reduce = useReducedMotion();
  const [pos, setPos] = useState(() => start[1] * out.w + start[0]);
  const [playing, setPlaying] = useState(!reduce);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setPos((p) => (p + 1) % (out.w * out.h)), kind === 'conv' ? 140 : 90);
    return () => window.clearInterval(id);
  }, [playing, out.w, out.h, kind]);

  const x = pos % out.w;
  const y = Math.floor(pos / out.w);
  const value = out.maps[ch][pos];

  const hoverOut = (cx: number, cy: number) => {
    setPlaying(false);
    setPos(cy * out.w + cx);
  };
  // Hovering the input moves the window there too.
  const hoverIn = (cx: number, cy: number) => {
    setPlaying(false);
    const ox = kind === 'pool' ? Math.floor(cx / 2) : kind === 'conv' ? cx - 1 : cx;
    const oy = kind === 'pool' ? Math.floor(cy / 2) : kind === 'conv' ? cy - 1 : cy;
    setPos(Math.min(out.h - 1, Math.max(0, oy)) * out.w + Math.min(out.w - 1, Math.max(0, ox)));
  };

  // Which input maps feed this one, and the window drawn on them.
  const inputMaps = kind === 'conv' ? prev.maps.map((_, i) => i) : [ch];
  const box =
    kind === 'conv'
      ? { x, y, w: 3, h: 3 }
      : kind === 'pool'
        ? { x: 2 * x, y: 2 * y, w: 2, h: 2 }
        : { x, y, w: 1, h: 1 };
  const many = inputMaps.length > 1;
  const inSize = many ? 112 : 232;
  const prevName = prevKey === 'input' ? 'input' : LAYER_NAMES[prevKey as LayerKey];

  return (
    <div>
      <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
        <figure className="text-center">
          <div className={many ? 'grid grid-cols-2 gap-2' : ''}>
            {inputMaps.map((i) => (
              <div key={i}>
                <MapCanvas
                  data={prev.maps[i]}
                  w={prev.w}
                  h={prev.h}
                  range={prevRange}
                  size={inSize}
                  boxes={[box]}
                  className="rounded-md ring-1 ring-[#241C18]/20"
                  onCell={hoverIn}
                />
                {many && <p className="mt-0.5 text-[11px] text-[#7A6D61]">map {i + 1}</p>}
              </div>
            ))}
          </div>
          <figcaption className="mt-2 text-sm text-[#7A6D61]">{prevName}{many ? ` (all ${inputMaps.length} maps)` : ''}</figcaption>
        </figure>

        <div className="hidden self-center text-3xl text-[#241C18]/30 lg:block" aria-hidden="true">→</div>

        <figure className="text-center">
          <MapCanvas
            data={out.maps[ch]}
            w={out.w}
            h={out.h}
            range={range}
            size={232}
            boxes={[{ x, y, w: 1, h: 1, tone: 'cell' }]}
            className="rounded-md ring-1 ring-[#241C18]/20"
            onCell={hoverOut}
          />
          <figcaption className="mt-2 text-sm text-[#7A6D61]">
            {LAYER_NAMES[col]}, map {ch + 1} · cell ({x}, {y})
          </figcaption>
        </figure>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm text-[#615448]">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241C18] px-3 py-1 font-semibold text-[#241C18] hover:bg-[#F0FDF5]"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <span>Hover either map to move the window yourself.</span>
      </div>

      <div className="mt-6 rounded-2xl bg-[#F7F4F2] p-4 sm:p-5">
        {kind === 'conv' && <ConvMath prev={prev} weights={weights} col={col} ch={ch} x={x} y={y} prevRange={prevRange} range={range} />}
        {kind === 'relu' && (
          <p className="text-center text-lg text-[#241C18]">
            max(0, <Num v={prev.maps[ch][pos]} range={prevRange ?? range} />) = <Num v={value} range={range} strong />
          </p>
        )}
        {kind === 'pool' && <PoolMath prev={prev} ch={ch} x={x} y={y} range={range} value={value} />}
      </div>
    </div>
  );
}

function Num({ v, range, strong = false }: { v: number; range: number | undefined; strong?: boolean }) {
  const bg = range === undefined ? grayRgb(v) : divergingRgb(v, range);
  const dark = (bg[0] + bg[1] + bg[2]) / 3 < 150;
  return (
    <span
      className={`inline-block rounded-md px-1.5 py-0.5 tabular-nums ${strong ? 'font-bold ring-2 ring-[#1FB85A]' : ''}`}
      style={{ backgroundColor: cssColor(bg), color: dark ? '#fff' : '#241C18' }}
    >
      {fmt(v)}
    </span>
  );
}

function Grid({ values, range, mark }: { values: number[]; range: number | undefined; mark?: number }) {
  return (
    <div className="grid grid-cols-3 gap-0.5">
      {values.map((v, i) => {
        const bg = range === undefined ? grayRgb(v) : divergingRgb(v, range);
        const dark = (bg[0] + bg[1] + bg[2]) / 3 < 150;
        return (
          <span
            key={i}
            className={`flex h-8 w-11 items-center justify-center rounded text-[11px] tabular-nums ${mark === i ? 'font-bold ring-2 ring-[#1FB85A]' : ''}`}
            style={{ backgroundColor: cssColor(bg), color: dark ? '#fff' : '#241C18' }}
          >
            {fmt(v)}
          </span>
        );
      })}
    </div>
  );
}

function ConvMath({ prev, weights, col, ch, x, y, prevRange, range }: {
  prev: Maps; weights: Weights; col: LayerKey; ch: number; x: number; y: number; prevRange: number | undefined; range: number;
}) {
  const k = col === 'conv1' ? weights.k1 : weights.k2;
  const b = col === 'conv1' ? weights.b1 : weights.b2;
  const cell = convCell(prev, k, b, ch, x, y);
  const kRange = Math.max(1e-6, ...cell.rows.flatMap((r) => r.kernel.map(Math.abs)));
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#615448]">
        The numbers under the window, times the kernel's weights, added up{cell.rows.length > 1 ? ', once for each input map' : ''}:
      </p>
      <div className="flex flex-wrap justify-center gap-x-8 gap-y-4">
        {cell.rows.map((r, i) => (
          <div key={i} className="flex items-center gap-2 text-[#241C18]">
            {cell.rows.length > 1 && <span className="w-12 text-right text-xs text-[#7A6D61]">map {i + 1}</span>}
            <Grid values={r.patch} range={prevRange} />
            <span className="text-lg">×</span>
            <Grid values={r.kernel} range={kRange} />
            <span className="text-lg">=</span>
            <Num v={r.partial} range={range} />
          </div>
        ))}
      </div>
      <p className="flex flex-wrap items-center justify-center gap-1.5 pt-2 text-[#241C18]">
        {cell.rows.map((r, i) => (
          <span key={i} className="inline-flex items-center gap-1.5">
            {i > 0 && '+'} <Num v={r.partial} range={range} />
          </span>
        ))}
        <span>+ bias</span> <Num v={cell.bias} range={range} /> <span>=</span> <Num v={cell.out} range={range} strong />
      </p>
      {col === 'conv1' && <p className="text-center text-xs text-[#7A6D61]">Left grid: the pixels. Middle grid: the kernel this map learned.</p>}
    </div>
  );
}

function PoolMath({ prev, ch, x, y, range, value }: { prev: Maps; ch: number; x: number; y: number; range: number; value: number }) {
  const m = prev.maps[ch];
  const i = 2 * y * prev.w + 2 * x;
  const vals = [m[i], m[i + 1], m[i + prev.w], m[i + prev.w + 1]];
  const best = vals.indexOf(Math.max(...vals));
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 text-[#241C18]">
      <span className="text-lg">max of</span>
      <div className="grid grid-cols-2 gap-0.5">
        {vals.map((v, j) => {
          const bg = divergingRgb(v, range);
          const dark = (bg[0] + bg[1] + bg[2]) / 3 < 150;
          return (
            <span
              key={j}
              className={`flex h-9 w-12 items-center justify-center rounded text-xs tabular-nums ${j === best ? 'font-bold ring-2 ring-[#1FB85A]' : ''}`}
              style={{ backgroundColor: cssColor(bg), color: dark ? '#fff' : '#241C18' }}
            >
              {fmt(v)}
            </span>
          );
        })}
      </div>
      <span className="text-lg">=</span>
      <Num v={value} range={range} strong />
    </div>
  );
}

function OutputMath({ acts, focus }: { acts: Activations; focus: number }) {
  const exps = acts.logits.map((l) => Math.exp(l));
  const total = exps.reduce((a, b) => a + b, 0);
  return (
    <div className="overflow-x-auto rounded-2xl bg-[#F7F4F2] p-4 sm:p-5">
      <table className="w-full min-w-[480px] text-left text-sm text-[#241C18]">
        <thead className="text-xs text-[#7A6D61]">
          <tr>
            <th className="pb-2 font-semibold">Shape</th>
            <th className="pb-2 font-semibold">Score</th>
            <th className="pb-2 font-semibold">e<sup>score</sup></th>
            <th className="pb-2 font-semibold">÷ total = chance</th>
          </tr>
        </thead>
        <tbody>
          {acts.logits.map((l, k) => (
            <tr key={k} className={k === focus ? 'font-bold' : ''}>
              <td className="py-1.5">{CLASS_LABELS[k]}</td>
              <td className="py-1.5 tabular-nums">{l.toFixed(2)}</td>
              <td className="py-1.5 tabular-nums">{exps[k] < 1000 ? exps[k].toFixed(2) : exps[k].toExponential(1)}</td>
              <td className="py-1.5">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-28 rounded-full bg-[#241C18]/10">
                    <span className="block h-full rounded-full bg-[#1FB85A]" style={{ width: `${acts.probs[k] * 100}%` }} />
                  </span>
                  <span className="tabular-nums">{(acts.probs[k] * 100).toFixed(1)}%</span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-[#7A6D61]">
        Total of the e<sup>score</sup> column: {total < 1000 ? total.toFixed(2) : total.toExponential(1)}. A score only a little higher than the others turns into a much bigger share, which is why one shape usually wins clearly.
      </p>
    </div>
  );
}
