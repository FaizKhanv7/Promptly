// How a dropped-in sprite sheet is cut into frames. Pure, so it is tested without a browser (see ./dropins.ts for the files).

export type SheetMeta = {
  /** Frames across. */
  cols?: number;
  /** Row names, top to bottom. */
  rows?: string[];
  /** Frames per second while it plays. */
  fps?: number;
};

/** The default row order of each kind of sheet. */
export const WALK_ROWS = ['down', 'left', 'right', 'up'];
export const MOB_ROWS = ['idle', 'attack', 'hurt'];

/**
 * How many frames across and rows down a sheet has, when no sidecar says. Walk sheets always have 4 rows; a mob sheet has 2
 * or 3. Columns are the count (preferring 4, then 3) that divides the width evenly and gives frames a sensible shape.
 */
export function guessGrid(width: number, height: number, kind: 'walk' | 'mob', meta: SheetMeta = {}): { cols: number; rows: number } {
  const rowNames = meta.rows ?? (kind === 'walk' ? WALK_ROWS : undefined);
  const candidatesRows = rowNames ? [rowNames.length] : [2, 3];
  if (meta.cols) return { cols: meta.cols, rows: candidatesRows[0] };
  let best = { cols: 4, rows: candidatesRows[0], score: Infinity };
  for (const rows of candidatesRows) {
    const fh = height / rows;
    if (!Number.isInteger(fh)) continue;
    for (const [cols, bias] of [[4, 0], [3, 0.05], [6, 0.3], [8, 0.35], [2, 0.4], [5, 0.45]] as const) {
      const fw = width / cols;
      if (!Number.isInteger(fw)) continue;
      const aspect = fw / fh;
      // Any frame shape in the usual band is fine (characters a little taller than wide up to square, mobs about square),
      // and then the usual counts win: 4 frames, then 3.
      const [lo, hi] = kind === 'walk' ? [0.55, 1.1] : [0.7, 1.4];
      const off = aspect < lo ? Math.log(lo / aspect) : aspect > hi ? Math.log(aspect / hi) : 0;
      // Ties go to the more typical shape: square for mobs, a little taller than wide for characters.
      const score = off + bias + (kind === 'walk' ? 0.1 : 0.3) * Math.abs(Math.log(aspect / (kind === 'walk' ? 0.75 : 1)));
      if (aspect >= 0.4 && aspect <= 1.8 && score < best.score) best = { cols, rows, score };
    }
  }
  return { cols: best.cols, rows: best.rows };
}
