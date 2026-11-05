// Pixel art only stays crisp at whole-number scales, so every sprite size in
// the arena comes through here. Map art has two art pixels per game unit.

export const TILE = 16;

/** The nearest whole-number scale for drawing `nativePx` art at about `target` px. */
export function snapScale(target: number, nativePx: number): number {
  return Math.max(1, Math.round(target / nativePx));
}

/**
 * Tile size for the overworld, showing about twenty tiles across but never
 * small enough to leave a margin around the map. A map tile is 32 art pixels,
 * so multiples of 32 are perfectly crisp; only phones drop to 48 to see more.
 */
export function worldTileSize(w: number, h: number, mapW: number, mapH: number): number {
  const step = w < 600 ? TILE : TILE * 2;
  const want = Math.min(96, Math.max(44, w / 20));
  const cover = Math.max(w / mapW, h / mapH);
  const minimum = w < 600 ? 0 : 2;
  return Math.max(minimum, Math.round(want / step), Math.ceil(cover / step)) * step;
}
