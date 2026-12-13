// Draws a dropped-in sprite sheet (see ../lib/dropins.ts) frame by frame: a 4-direction walker for the wizard, pets and the
// Trader, or a mob's idle / attack / hurt rows. Frames are real frames from the sheet, drawn whole at a whole-number scale,
// never squashed or stretched. Until the sheet has loaded (or if it can't), the built-in art passed as `fallback` shows.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { keyOut } from '../lib/assets';
import { MOB_ROWS, WALK_ROWS, guessGrid, type Dropin } from '../lib/dropins';
import { snapScale } from '../sprites/scale';
import type { Dir } from '../world/map';

type Kind = 'walk' | 'mob';
type Loaded = { canvas: HTMLCanvasElement; cols: number; rows: string[]; fw: number; fh: number; fps: number };

const cache = new Map<string, Promise<Loaded | null>>();

function load(drop: Dropin, kind: Kind): Promise<Loaded | null> {
  const key = `${kind}:${drop.url}`;
  let p = cache.get(key);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!img.naturalWidth) return resolve(null);
        const canvas = keyOut(img);
        const { cols, rows } = guessGrid(canvas.width, canvas.height, kind, drop.meta);
        const names = drop.meta.rows ?? (kind === 'walk' ? WALK_ROWS : MOB_ROWS.slice(0, rows));
        resolve({ canvas, cols, rows: names, fw: Math.floor(canvas.width / cols), fh: Math.floor(canvas.height / rows), fps: drop.meta.fps ?? (kind === 'walk' ? 8 : 5) });
      };
      img.onerror = () => resolve(null);
      img.src = drop.url;
    });
    cache.set(key, p);
  }
  return p;
}

function useSheet(drop: Dropin | null, kind: Kind): Loaded | null {
  const [sheet, setSheet] = useState<Loaded | null>(null);
  useEffect(() => {
    if (!drop) return;
    let live = true;
    void load(drop, kind).then((s) => {
      if (live) setSheet(s);
    });
    return () => {
      live = false;
    };
  }, [drop, kind]);
  return drop ? sheet : null;
}

/** Steps through `n` frames at `fps` while `playing`; frame 0 otherwise. Respects reduced motion. */
function useFrame(n: number, fps: number, playing: boolean): number {
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!playing || n <= 1 || fps <= 0 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setF(0);
      return;
    }
    const start = performance.now();
    const id = window.setInterval(() => setF(Math.floor(((performance.now() - start) / 1000) * fps) % n), 1000 / fps / 2);
    return () => window.clearInterval(id);
  }, [n, fps, playing]);
  return f;
}

/** One frame of a loaded sheet on a canvas, scaled by a whole number to about `height` px, standing at the bottom centre of a w x h box. */
function Frame({ sheet, row, col, height, w, h, flip, label }: { sheet: Loaded; row: number; col: number; height: number; w: number; h: number; flip: boolean; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scale = snapScale(height, sheet.fh);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(sheet.canvas, col * sheet.fw, row * sheet.fh, sheet.fw, sheet.fh, 0, 0, sheet.fw * scale, sheet.fh * scale);
  }, [sheet, row, col, scale]);
  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'visible' }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <canvas ref={ref} width={sheet.fw * scale} height={sheet.fh * scale} style={{ flex: 'none', imageRendering: 'pixelated', transform: flip ? 'scaleX(-1)' : undefined }} />
    </div>
  );
}

/**
 * A 4-direction walker. Rows are down, left, right, up (or the sidecar's names); a sheet without a left row mirrors its right
 * row. Standing still shows frame 0 of the facing row; walking plays the row.
 */
export function DropWalker({ drop, facing, moving, height, w, h, fallback, label }: { drop: Dropin; facing: Dir; moving: boolean; height: number; w: number; h: number; fallback: ReactNode; label?: string }) {
  const sheet = useSheet(drop, 'walk');
  const frame = useFrame(sheet?.cols ?? 1, sheet?.fps ?? 8, moving);
  if (!sheet) return <>{fallback}</>;
  let row = sheet.rows.indexOf(facing);
  let flip = false;
  if (row < 0 && (facing === 'left' || facing === 'right')) {
    row = sheet.rows.indexOf(facing === 'left' ? 'right' : 'left');
    flip = row >= 0;
  }
  if (row < 0) row = 0;
  return <Frame sheet={sheet} row={row} col={moving ? frame : 0} height={height} w={w} h={h} flip={flip} label={label} />;
}

/** A drifter: its idle row plays all the time, attack while it winds up and strikes, hurt when hit (each falls back to idle). */
export function DropMob({ drop, state, height, size, flip = false, fallback, label }: { drop: Dropin; state: 'idle' | 'attack' | 'hurt'; height: number; size: number; flip?: boolean; fallback: ReactNode; label?: string }) {
  const sheet = useSheet(drop, 'mob');
  const rowIndex = sheet ? Math.max(0, sheet.rows.indexOf(state)) : 0;
  const frame = useFrame(sheet?.cols ?? 1, (sheet?.fps ?? 5) * (state === 'attack' ? 2 : 1), true);
  if (!sheet) return <>{fallback}</>;
  return <Frame sheet={sheet} row={rowIndex} col={frame} height={height} w={size} h={size} flip={flip} label={label} />;
}
