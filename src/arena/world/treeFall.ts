/** Frame-specific canopy effects. Sheets mix broadleaf trees, pines, crystals and mushrooms. */
export type TreeFall = { kind: 'leaf' | 'petal' | 'spore'; colors: readonly string[]; count: number };

const GREEN: TreeFall = { kind: 'leaf', colors: ['#4EA94B', '#7ACB62', '#A6DF78'], count: 6 };
const PALE: TreeFall = { kind: 'leaf', colors: ['#91DB69', '#C7EBA2', '#F3E8B2'], count: 6 };
const PINK: TreeFall = { kind: 'petal', colors: ['#F6B8E8', '#FFD0F0', '#E78AD0', '#FFFFFF'], count: 10 };
const AMBER: TreeFall = { kind: 'leaf', colors: ['#E58A2A', '#FFC24A', '#F6D98A'], count: 7 };
const RED: TreeFall = { kind: 'leaf', colors: ['#C0392B', '#E5653B', '#F4A14A'], count: 7 };
const FROST: TreeFall = { kind: 'leaf', colors: ['#C2E5E6', '#E3F5F6', '#91C5CE'], count: 5 };
const VIOLET_SPORES: TreeFall = { kind: 'spore', colors: ['#EAB6FF', '#CA9AF2', '#FFFFFF'], count: 7 };
const CYAN_SPORES: TreeFall = { kind: 'spore', colors: ['#A4F3E9', '#70D7E6', '#FFFFFF'], count: 7 };

export function treeFallAt(sheet: string, frame: number): TreeFall | null {
  if (sheet === 'tree-green') {
    if (frame === 6) return PINK;
    if (frame === 2) return PALE;
    return [0, 1, 3, 7, 8].includes(frame) ? GREEN : null;
  }
  if (sheet === 'tree-shard') {
    if (frame === 7) return PINK;
    if (frame === 2) return VIOLET_SPORES;
    if (frame === 3) return CYAN_SPORES;
    return frame === 4 ? GREEN : null;
  }
  if (sheet === 'tree-amber') return frame >= 0 && frame < 8 ? (frame === 2 ? RED : frame < 4 ? AMBER : GREEN) : null;
  if (sheet === 'tree-tundra') return frame === 6 || frame === 7 ? FROST : null;
  if (sheet === 'tree-sanctum') return frame === 4 ? GREEN : null;
  return null;
}
