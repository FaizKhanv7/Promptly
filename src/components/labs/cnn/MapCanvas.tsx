import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

// Colour scales. Feature maps use a diverging scale: negative numbers red,
// zero white, positive blue. The input image is grey, ink on paper.
const RED = [178, 24, 43];
const BLUE = [33, 102, 172];
const INK = [36, 28, 24];

export function divergingRgb(v: number, range: number): [number, number, number] {
  const t = Math.max(-1, Math.min(1, v / range));
  const target = t < 0 ? RED : BLUE;
  const a = Math.abs(t);
  return [255 + (target[0] - 255) * a, 255 + (target[1] - 255) * a, 255 + (target[2] - 255) * a];
}

export function grayRgb(v: number): [number, number, number] {
  const a = Math.max(0, Math.min(1, v));
  return [255 + (INK[0] - 255) * a, 255 + (INK[1] - 255) * a, 255 + (INK[2] - 255) * a];
}

export const cssColor = ([r, g, b]: [number, number, number]) => `rgb(${r | 0},${g | 0},${b | 0})`;

export type Box = { x: number; y: number; w: number; h: number; tone?: 'kernel' | 'cell' };

type MapCanvasProps = {
  data: Float32Array;
  w: number;
  h: number;
  /** Symmetric range for the diverging scale. Omit for the grey input scale. */
  range?: number;
  size: number;
  boxes?: Box[];
  className?: string;
  onCell?: (x: number, y: number) => void;
  onCellClick?: (x: number, y: number) => void;
  onLeave?: () => void;
};

/** One feature map, painted pixel-for-pixel and scaled up crisp. */
export default function MapCanvas({ data, w, h, range, size, boxes, className = '', onCell, onCellClick, onLeave }: MapCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const [r, g, b] = range === undefined ? grayRgb(data[i]) : divergingRgb(data[i], range);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [data, w, h, range]);

  const cellAt = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(w - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * w)));
    const y = Math.min(h - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * h)));
    return [x, y] as const;
  };

  const height = (size * h) / w;
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height }}
      onPointerMove={onCell ? (e) => onCell(...cellAt(e)) : undefined}
      onPointerDown={onCellClick ? (e) => onCellClick(...cellAt(e)) : undefined}
      onPointerLeave={onLeave}
    >
      <canvas ref={ref} className="block h-full w-full" style={{ imageRendering: 'pixelated' }} />
      {boxes?.map((b, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`pointer-events-none absolute ${b.tone === 'cell' ? 'border-2 border-[#1FB85A] bg-[#3EEA80]/30' : 'border-2 border-[#241C18] shadow-[0_0_0_1px_#fff]'}`}
          style={{ left: `${(b.x / w) * 100}%`, top: `${(b.y / h) * 100}%`, width: `${(b.w / w) * 100}%`, height: `${(b.h / h) * 100}%` }}
        />
      ))}
    </div>
  );
}

/** A colour bar with its end values, like the ones under each block. */
export function Legend({ range, width, gray = false, label }: { range: number; width: number; gray?: boolean; label?: string }) {
  const bg = gray
    ? `linear-gradient(90deg, ${cssColor(grayRgb(0))}, ${cssColor(grayRgb(1))})`
    : `linear-gradient(90deg, ${cssColor(divergingRgb(-1, 1))}, #fff, ${cssColor(divergingRgb(1, 1))})`;
  return (
    <div style={{ width }} className="text-[11px] text-[#7A6D61]">
      <div className="h-2 rounded-sm border border-[#241C18]/20" style={{ background: bg }} />
      <div className="mt-1 flex justify-between tabular-nums">
        <span>{gray ? '0' : (-range).toFixed(2)}</span>
        {!gray && <span>0</span>}
        <span>{gray ? '1' : range.toFixed(2)}</span>
      </div>
      {label && <p className="mt-0.5 text-center">{label}</p>}
    </div>
  );
}
