import type { TileKind } from './map';

/** Flat colors per tile, shared by the minimap and the full world map. */
export const MAP_COLORS: Record<TileKind, string> = {
  grass: '#374e4a',
  flowers: '#547e64',
  tree: '#0eaf9b',
  water: '#4d65b4',
  bridge: '#9babb2',
  path: '#7f708a',
  rock: '#3e3546',
  cliff: '#625565',
  building: '#fbb954',
  gateM: '#ea4f36',
  gateB: '#ea4f36',
  void: '#14102e',
  span: '#9babb2',
};
