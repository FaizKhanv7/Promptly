import type { TileKind } from './map';

/** Flat colours per tile, shared by the minimap and the full world map. */
export const MAP_COLORS: Record<TileKind, string> = {
  grass: '#CFEBD9',
  flowers: '#BFE6CE',
  tree: '#3A4A42',
  water: '#0F3D2E',
  bridge: '#A9BAB1',
  path: '#BCCDC4',
  rock: '#9AA39E',
  building: '#4FB57C',
  gateM: '#26322C',
  gateB: '#26322C',
};
