// Works out which terrain tiles to stack on one map cell. Paths and the river
// are a base tile plus an edge strip for each open side, so any combination
// of neighbours comes out right without drawing all sixteen variants.
import type { TileKind } from './map';

export type Neighbors = { n?: TileKind; e?: TileKind; s?: TileKind; w?: TileKind };

const isGrassy = (k: TileKind | undefined) => k === 'grass' || k === 'flowers' || k === 'tree' || k === 'rock' || k === 'building';
const isWet = (k: TileKind | undefined) => k === 'water' || k === 'bridge';
const SIDES = ['n', 'e', 's', 'w'] as const;

/** Names of the tiles to draw, bottom layer first. `roll` is a stable 0-1 value for this cell. */
export function tileLayers(kind: TileKind, near: Neighbors, x: number, y: number, biome: string, roll: number): string[] {
  const turf = `${biome}-${Math.floor(roll * 4)}`;
  switch (kind) {
    case 'flowers':
      return [turf, `${biome}-bloom`];
    case 'path':
    case 'gateM':
    case 'gateB':
      return [turf, 'path', ...SIDES.filter((d) => isGrassy(near[d])).map((d) => `path-${d}`)];
    case 'water':
      return [`water-${(x + y) % 2}`, ...SIDES.filter((d) => near[d] !== undefined && !isWet(near[d])).map((d) => `water-${d}`)];
    case 'bridge':
      return [`water-${(x + y) % 2}`, 'bridge'];
    default:
      return [turf];
  }
}
