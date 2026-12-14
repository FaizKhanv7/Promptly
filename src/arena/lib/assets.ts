// Optional art that can be dropped into public/assets/arena/ without touching code. Every loader here fails soft: a missing
// or broken file just means the game keeps drawing its built-in art, so the game always runs.
//
//   battle_bgs/bg_<mob_id>.png   a painted arena for one drifter (bg_data-gremlin.png, ...)
//   wizard/ pets/ mobs/ npcs/     sprite sheets, sliced into frames by sliceSheet()
//
// Sheets may have a transparent background or a flat #FF00FF (magenta) one, which is keyed out.

import { useEffect, useState } from 'react';

export const ASSET_ROOT = '/assets/arena';

export const battleBgUrl = (mobId: string) => `${ASSET_ROOT}/battle_bgs/bg_${mobId}.png`;

/** The full-resolution painting of a region's arena (scripts/arenas/export_hd.py writes these). */
export const hdArenaUrl = (region: string) => `${ASSET_ROOT}/arena-${region}-hd.webp`;

/**
 * Loads an image that may not exist. Returns null until it has loaded, and stays null if it is missing.
 * Failures are not remembered between mounts, so a file dropped in while the game is open shows up at the next battle.
 */
export function useOptionalImage(url: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    setImg(null);
    if (!url) return;
    let live = true;
    const probe = new Image();
    probe.decoding = 'async';
    probe.onload = () => {
      if (live && probe.naturalWidth > 0) setImg(probe);
    };
    probe.src = url;
    return () => {
      live = false;
      probe.onload = null;
    };
  }, [url]);
  return img;
}

const CHROMA = [255, 0, 255] as const;

/** True when the sheet uses a flat magenta background (its top-left pixel is #FF00FF). */
function hasChroma(data: Uint8ClampedArray): boolean {
  return Math.abs(data[0] - CHROMA[0]) < 12 && data[1] < 12 && Math.abs(data[2] - CHROMA[2]) < 12 && data[3] > 0;
}

/** A copy of the image with a #FF00FF background made transparent. Images that are already transparent come back as they are. */
export function keyOut(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return c;
  g.drawImage(img, 0, 0);
  const frame = g.getImageData(0, 0, c.width, c.height);
  const d = frame.data;
  if (!hasChroma(d)) return c;
  for (let i = 0; i < d.length; i += 4) {
    // Magenta, plus the pink fringe a resize leaves around it.
    if (d[i] > 200 && d[i + 2] > 200 && d[i + 1] < 90) d[i + 3] = 0;
  }
  g.putImageData(frame, 0, 0);
  return c;
}

export type Sheet = {
  canvas: HTMLCanvasElement;
  frameW: number;
  frameH: number;
  cols: number;
  rows: number;
};

/** Slices a sheet into a grid of equal frames: `cols` frames across, `rows` down (one row per facing on walk sheets). */
export function sliceSheet(img: HTMLImageElement, cols: number, rows = 1): Sheet {
  const canvas = keyOut(img);
  return { canvas, cols, rows, frameW: Math.floor(canvas.width / cols), frameH: Math.floor(canvas.height / rows) };
}

/** Loads and slices an optional sheet. Null while loading or when the file is missing. */
export function useOptionalSheet(url: string | null, cols: number, rows = 1): Sheet | null {
  const img = useOptionalImage(url);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  useEffect(() => {
    setSheet(img ? sliceSheet(img, cols, rows) : null);
  }, [img, cols, rows]);
  return sheet;
}
