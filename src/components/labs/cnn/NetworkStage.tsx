import { useRef, useState } from 'react';
import MapCanvas, { Legend } from './MapCanvas';
import { CLASS_LABELS } from './shapes';
import type { Activations } from './network';

export type LayerKey = 'conv1' | 'relu1' | 'pool1' | 'conv2' | 'relu2' | 'pool2';
export type DetailTarget = { col: LayerKey | 'output'; ch: number; x: number; y: number };

export const LAYER_NAMES: Record<LayerKey, string> = {
  conv1: 'conv_1',
  relu1: 'relu_1',
  pool1: 'max_pool_1',
  conv2: 'conv_2',
  relu2: 'relu_2',
  pool2: 'max_pool_2',
};

// Fixed geometry, so the connecting lines can be drawn exactly.
const S = 46; // feature map size on screen
const TOP = 58;
const AREA_H = 480;
const INPUT_X = 24;
const INPUT_S = 64;
const OUT_X = 724;
const STAGE_W = 960;
const STAGE_H = TOP + AREA_H + 78;

const COLS: { key: LayerKey; x: number; block: 1 | 2 }[] = [
  { key: 'conv1', x: 150, block: 1 },
  { key: 'relu1', x: 222, block: 1 },
  { key: 'pool1', x: 294, block: 1 },
  { key: 'conv2', x: 446, block: 2 },
  { key: 'relu2', x: 518, block: 2 },
  { key: 'pool2', x: 590, block: 2 },
];

const yAt = (i: number, n: number) => TOP + ((i + 0.5) * AREA_H) / n;

type Line = { d: string; source: string; target: string };

function curve(x1: number, y1: number, x2: number, y2: number) {
  const dx = (x2 - x1) * 0.5;
  return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
}

function buildLines(c1: number, c2: number, classes: number): Line[] {
  const lines: Line[] = [];
  const inY = TOP + AREA_H / 2;
  for (let i = 0; i < c1; i++) lines.push({ d: curve(INPUT_X + INPUT_S, inY, 150, yAt(i, c1)), source: 'input:0', target: `conv1:${i}` });
  const oneToOne = (from: LayerKey, to: LayerKey, fx: number, tx: number, n: number) => {
    for (let i = 0; i < n; i++) lines.push({ d: curve(fx + S, yAt(i, n), tx, yAt(i, n)), source: `${from}:${i}`, target: `${to}:${i}` });
  };
  oneToOne('conv1', 'relu1', 150, 222, c1);
  oneToOne('relu1', 'pool1', 222, 294, c1);
  for (let i = 0; i < c1; i++) {
    for (let j = 0; j < c2; j++) lines.push({ d: curve(294 + S, yAt(i, c1), 446, yAt(j, c2)), source: `pool1:${i}`, target: `conv2:${j}` });
  }
  oneToOne('conv2', 'relu2', 446, 518, c2);
  oneToOne('relu2', 'pool2', 518, 590, c2);
  for (let i = 0; i < c2; i++) {
    for (let k = 0; k < classes; k++) lines.push({ d: curve(590 + S, yAt(i, c2), OUT_X, yAt(k, classes)), source: `pool2:${i}`, target: `output:${k}` });
  }
  return lines;
}

type Props = {
  acts: Activations;
  range1: number;
  range2: number;
  onOpen: (target: DetailTarget) => void;
};

export default function NetworkStage({ acts, range1, range2, onOpen }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const lastCell = useRef<[number, number] | null>(null);
  const c1 = acts.conv1.maps.length;
  const c2 = acts.conv2.maps.length;
  const lines = buildLines(c1, c2, acts.probs.length);
  const top = acts.probs.indexOf(Math.max(...acts.probs));

  const header = (x: number, w: number, name: string, dims: string) => (
    <div key={name} className="absolute text-center" style={{ left: x - 20, width: w + 40, top: 6 }}>
      <p className="text-sm font-semibold text-[#241C18]">{name}</p>
      <p className="text-[11px] tabular-nums text-[#7A6D61]">{dims}</p>
    </div>
  );

  return (
    <div className="overflow-x-auto pb-2">
      <div className="relative mx-auto" style={{ width: STAGE_W, height: STAGE_H }}>
        <svg className="pointer-events-none absolute inset-0" width={STAGE_W} height={STAGE_H} aria-hidden="true">
          {lines.map((l, i) => {
            const lit = hovered !== null && (l.target === hovered || l.source === hovered);
            return <path key={i} d={l.d} fill="none" stroke={lit ? '#1FB85A' : '#241C18'} strokeOpacity={lit ? 0.8 : 0.07} strokeWidth={lit ? 1.5 : 1} />;
          })}
        </svg>

        {header(INPUT_X, INPUT_S, 'input', '(28, 28, 1)')}
        {COLS.map((c) => {
          const m = acts[c.key];
          return header(c.x, S, LAYER_NAMES[c.key], `(${m.w}, ${m.h}, ${m.maps.length})`);
        })}
        {header(OUT_X, 200, 'output', `(${acts.probs.length})`)}

        {/* input */}
        <div className="absolute" style={{ left: INPUT_X, top: TOP + AREA_H / 2 - INPUT_S / 2 }}>
          <MapCanvas data={acts.input.maps[0]} w={28} h={28} size={INPUT_S} className="rounded-md ring-1 ring-[#241C18]/20" />
        </div>

        {/* feature maps */}
        {COLS.map((c) => {
          const m = acts[c.key];
          const n = m.maps.length;
          return m.maps.map((map, i) => {
            const id = `${c.key}:${i}`;
            return (
              <button
                key={id}
                type="button"
                aria-label={`${LAYER_NAMES[c.key]}, map ${i + 1} of ${n}. Open the math.`}
                className={`absolute rounded-[4px] outline-none ring-offset-2 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-[#1FB85A] ${hovered === id ? 'ring-2 ring-[#1FB85A]' : 'ring-1 ring-[#241C18]/15'}`}
                style={{ left: c.x, top: yAt(i, n) - S / 2, width: S, height: S }}
                onPointerEnter={() => setHovered(id)}
                onPointerLeave={() => setHovered((h) => (h === id ? null : h))}
                onFocus={() => setHovered(id)}
                onBlur={() => setHovered((h) => (h === id ? null : h))}
                onClick={() => {
                  const [x, y] = lastCell.current ?? [Math.floor(m.w / 2), Math.floor(m.h / 2)];
                  lastCell.current = null;
                  onOpen({ col: c.key, ch: i, x, y });
                }}
              >
                <MapCanvas
                  data={map}
                  w={m.w}
                  h={m.h}
                  range={c.block === 1 ? range1 : range2}
                  size={S}
                  className="overflow-hidden rounded-[4px]"
                  onCellClick={(x, y) => (lastCell.current = [x, y])}
                />
              </button>
            );
          });
        })}

        {/* output bars */}
        {acts.probs.map((p, k) => {
          const id = `output:${k}`;
          const best = k === top;
          return (
            <button
              key={id}
              type="button"
              aria-label={`${CLASS_LABELS[k]}: ${(p * 100).toFixed(0)} percent. Open the math.`}
              className="absolute rounded-lg px-2 py-1 text-left outline-none hover:bg-[#F0FDF5] focus-visible:ring-2 focus-visible:ring-[#1FB85A]"
              style={{ left: OUT_X, top: yAt(k, acts.probs.length) - 22, width: 220 }}
              onPointerEnter={() => setHovered(id)}
              onPointerLeave={() => setHovered((h) => (h === id ? null : h))}
              onClick={() => onOpen({ col: 'output', ch: k, x: 0, y: 0 })}
            >
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className={best ? 'font-bold text-[#136E37]' : 'text-[#241C18]'}>{CLASS_LABELS[k]}</span>
                <span className="tabular-nums text-xs text-[#7A6D61]">{(p * 100).toFixed(0)}%</span>
              </span>
              <span className="mt-1 block h-2.5 w-full rounded-full bg-[#241C18]/[0.07]">
                <span
                  className="block h-full rounded-full transition-[width] duration-150"
                  style={{ width: `${Math.max(1.5, p * 100)}%`, backgroundColor: best ? '#1FB85A' : 'rgba(36,28,24,0.35)' }}
                />
              </span>
            </button>
          );
        })}

        {/* legends */}
        <div className="absolute" style={{ left: INPUT_X - 4, top: TOP + AREA_H + 16 }}>
          <Legend range={1} width={INPUT_S + 8} gray />
        </div>
        <div className="absolute" style={{ left: 150, top: TOP + AREA_H + 16 }}>
          <Legend range={range1} width={294 + S - 150} />
        </div>
        <div className="absolute" style={{ left: 446, top: TOP + AREA_H + 16 }}>
          <Legend range={range2} width={590 + S - 446} />
        </div>
        <p className="absolute text-[11px] text-[#7A6D61]" style={{ left: OUT_X + 8, top: TOP + AREA_H + 16 }}>
          Probability, 0 to 100%
        </p>
      </div>
    </div>
  );
}
