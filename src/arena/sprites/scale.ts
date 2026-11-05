// Pixel art only stays crisp at whole-number scales, so every sprite size in
// the arena comes through here.

export const TILE = 16;

/** The nearest whole-number scale for drawing `nativePx` art at about `target` px. */
export function snapScale(target: number, nativePx: number): number {
  return Math.max(1, Math.round(target / nativePx));
}

/**
 * Tile size for the overworld: a multiple of 16 showing about twenty tiles
 * across, but never small enough to leave an empty margin around the map.
 */
export function worldTileSize(w: number, h: number, mapW: number, mapH: number): number {
  const want = Math.min(84, Math.max(44, w / 20));
  const cover = Math.max(w / mapW, h / mapH);
  return Math.max(Math.round(want / TILE), Math.ceil(cover / TILE)) * TILE;
}
