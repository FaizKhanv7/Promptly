// The Shattered Reach: a 72x44 tile world in five districts. Built in code from
// a few rectangles and a seeded scatter (instead of a hand-typed grid) so
// the layout is easy to tweak and can't end up with a ragged row.
//
//   Waystation Deck (south-west)  spawn, station, trader, puzzle rooms, the first drifters
//   Shardwood       (north-west)  crystal groves, chests and a quiet terminal
//   Lumen Flats     (centre-east) open fields, a pool, tougher drifters
//   Ember Reach     (north-east) the Charge Thief's den, behind a barrier
//   The Breach      (far east)    the Breach Warden's dome, behind a second barrier
//
// A winding rift river splits west from east, crossed by two bridges, and
// cliffs wall off the two late areas. Trees grow in groves from a smooth noise
// field, with thick forest around the edge of the map.

import type { PuzzleId } from '../lib/puzzles';

export const MAP_W = 72;
export const MAP_H = 44;

export type TileKind = 'grass' | 'flowers' | 'tree' | 'water' | 'bridge' | 'path' | 'rock' | 'cliff' | 'building' | 'gateM' | 'gateB';
export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export type WorldEntity =
  | { type: 'enemy'; id: string; x: number; y: number }
  | { type: 'npc'; id: 'pip' | 'vendor' | 'tipbot'; x: number; y: number; tip?: number }
  | { type: 'sign'; id: string; x: number; y: number }
  | { type: 'chest'; id: string; x: number; y: number; credits: number }
  | { type: 'pad'; id: string; x: number; y: number; name: string }
  | { type: 'puzzle'; id: PuzzleId; x: number; y: number };

export type Building = { id: 'lab' | 'kiosk' | 'dome'; x: number; y: number; w: number; h: number };

export const START = { x: 8, y: 35 };

export const BUILDINGS: Building[] = [
  { id: 'lab', x: 8, y: 30, w: 3, h: 2 },
  { id: 'kiosk', x: 14, y: 36, w: 2, h: 1 },
  { id: 'dome', x: 63, y: 25, w: 3, h: 2 },
];

export const ENTITIES: WorldEntity[] = [
  // Drifters
  { type: 'enemy', id: 'buzzword-blob', x: 11, y: 39 },
  { type: 'enemy', id: 'jargon-jelly', x: 26, y: 38 },
  { type: 'enemy', id: 'data-gremlin', x: 40, y: 37 },
  { type: 'enemy', id: 'bit-blob', x: 50, y: 30 },
  { type: 'enemy', id: 'noise-sprite', x: 44, y: 24 },
  { type: 'enemy', id: 'cache-gremlin', x: 14, y: 17 },
  { type: 'enemy', id: 'overflow-gremlin', x: 28, y: 26 },
  { type: 'enemy', id: 'static-sprite', x: 8, y: 6 },
  { type: 'enemy', id: 'echo-sprite', x: 29, y: 7 },
  { type: 'enemy', id: 'token-thief', x: 52, y: 8 },
  { type: 'enemy', id: 'jargon-jester', x: 64, y: 30 },
  // Characters and terminals
  { type: 'npc', id: 'pip', x: 6, y: 32 },
  { type: 'npc', id: 'vendor', x: 14, y: 35 },
  { type: 'npc', id: 'tipbot', x: 22, y: 12, tip: 0 },
  { type: 'npc', id: 'tipbot', x: 42, y: 28, tip: 1 },
  { type: 'sign', id: 'term-plaza', x: 11, y: 36 },
  { type: 'sign', id: 'term-farm', x: 18, y: 9 },
  { type: 'sign', id: 'term-park', x: 40, y: 24 },
  // Puzzle rooms
  { type: 'puzzle', id: 'power-grid', x: 15, y: 38 },
  { type: 'puzzle', id: 'security-door', x: 22, y: 37 },
  { type: 'puzzle', id: 'blackout', x: 29, y: 38 },
  // Teleport pads
  { type: 'pad', id: 'pad-plaza', x: 7, y: 37, name: 'Waystation Deck' },
  { type: 'pad', id: 'pad-farm', x: 22, y: 6, name: 'Shardwood' },
  { type: 'pad', id: 'pad-park', x: 47, y: 32, name: 'Lumen Flats' },
  { type: 'pad', id: 'pad-den-gate', x: 54, y: 20, name: 'North Barrier' },
  { type: 'pad', id: 'pad-core-gate', x: 56, y: 36, name: 'East Barrier' },
  { type: 'pad', id: 'pad-den', x: 48, y: 6, name: 'Ember Reach' },
  { type: 'pad', id: 'pad-core', x: 62, y: 34, name: 'The Breach' },
  // Data caches
  { type: 'chest', id: 'chest-farm-nw', x: 3, y: 3, credits: 15 },
  { type: 'chest', id: 'chest-farm-ne', x: 31, y: 3, credits: 15 },
  { type: 'chest', id: 'chest-farm-mid', x: 13, y: 13, credits: 15 },
  { type: 'chest', id: 'chest-plaza-sw', x: 3, y: 40, credits: 15 },
  { type: 'chest', id: 'chest-plaza-se', x: 31, y: 40, credits: 20 },
  { type: 'chest', id: 'chest-park-n', x: 37, y: 19, credits: 20 },
  { type: 'chest', id: 'chest-park-s', x: 55, y: 40, credits: 20 },
  { type: 'chest', id: 'chest-park-pond', x: 46, y: 36, credits: 25 },
  { type: 'chest', id: 'chest-den-1', x: 68, y: 3, credits: 30 },
  { type: 'chest', id: 'chest-den-2', x: 40, y: 5, credits: 30 },
  { type: 'chest', id: 'chest-den-3', x: 66, y: 14, credits: 30 },
  { type: 'chest', id: 'chest-core-1', x: 68, y: 40, credits: 35 },
  { type: 'chest', id: 'chest-core-2', x: 61, y: 20, credits: 35 },
];

export type PropKind = 'lamp' | 'billboard' | 'planter' | 'solar' | 'datacenter' | 'greenhouse' | 'ruin' | 'relay';
export type Prop = { kind: PropKind; x: number; y: number; w: number; h: number; text?: string };

/** The rift river that splits the map. Drawn as one animated strip. */
export const RIVER = { x: 34, y1: 1, y2: 42 };

const lamp = (x: number, y: number): Prop => ({ kind: 'lamp', x, y, w: 1, h: 1 });
const planter = (x: number, y: number): Prop => ({ kind: 'planter', x, y, w: 1, h: 1 });
const relay = (x: number, y: number): Prop => ({ kind: 'relay', x, y, w: 1, h: 1 });
const billboard = (x: number, y: number, text: string): Prop => ({ kind: 'billboard', x, y, w: 2, h: 1, text });
const ruin = (x: number, y: number): Prop => ({ kind: 'ruin', x, y, w: 2, h: 2 });

// Scenery. Anything that doesn't fit on open ground (a road, water, an
// entity) is dropped when the map is built, so a typo here can't block a path.
const RAW_PROPS: Prop[] = [
  // Lamps along the main road, the spine and the mid road
  ...[12, 18, 24, 30, 38, 44, 50].map((x) => lamp(x, 33)),
  ...[17, 23, 29, 40, 52].map((x) => lamp(x, 35)),
  lamp(21, 8), lamp(19, 17), lamp(21, 26), lamp(19, 30),
  lamp(26, 22), lamp(30, 22), lamp(40, 22), lamp(44, 22), lamp(50, 22),
  // Billboards carry course tips
  billboard(3, 26, 'VERIFY BEFORE YOU TRUST'),
  billboard(25, 9, 'CHECK DATES, NAMES AND CITATIONS'),
  billboard(36, 28, 'A CONFIDENT TONE IS NOT EVIDENCE'),
  billboard(44, 4, 'ASK WHO BENEFITS, WHO IS HARMED'),
  billboard(60, 22, 'THE BREACH: TURN BACK'),
  // Planters
  planter(7, 30), planter(11, 30), planter(5, 24), planter(30, 36), planter(38, 22), planter(41, 32), planter(53, 30),
  // Big scenery
  { kind: 'solar', x: 2, y: 8, w: 3, h: 2 },
  { kind: 'solar', x: 53, y: 23, w: 3, h: 2 },
  { kind: 'solar', x: 62, y: 2, w: 3, h: 2 },
  { kind: 'datacenter', x: 24, y: 28, w: 4, h: 3 },
  { kind: 'datacenter', x: 24, y: 2, w: 4, h: 3 },
  { kind: 'datacenter', x: 38, y: 10, w: 4, h: 3 },
  { kind: 'greenhouse', x: 50, y: 36, w: 3, h: 2 },
  { kind: 'greenhouse', x: 36, y: 40, w: 3, h: 2 },
  ruin(58, 3), ruin(66, 8), ruin(44, 13), ruin(67, 32), ruin(62, 41), ruin(66, 22),
  // Relay towers
  relay(16, 3), relay(30, 13), relay(46, 13), relay(68, 26), relay(62, 38), relay(57, 22),
];

/** Props that survived placement (filled in by build). */
export const PROPS: Prop[] = [];
export const RAW_PROP_COUNT = RAW_PROPS.length;

export const PADS = ENTITIES.filter((e): e is Extract<WorldEntity, { type: 'pad' }> => e.type === 'pad');

export type District = { id: string; name: string; blurb: string; x1: number; y1: number; x2: number; y2: number };
export const DISTRICTS: District[] = [
  { id: 'plaza', name: 'Waystation Deck', blurb: 'Home base: the station, the trader and your first drifters.', x1: 1, y1: 23, x2: 33, y2: 43 },
  { id: 'farm', name: 'Shardwood', blurb: 'Groves of humming crystal.', x1: 1, y1: 1, x2: 33, y2: 22 },
  { id: 'park', name: 'Lumen Flats', blurb: 'Open fields on the far side of the rift.', x1: 35, y1: 18, x2: 57, y2: 43 },
  { id: 'den', name: 'Ember Reach', blurb: 'The Charge Thief’s den, behind the north barrier.', x1: 35, y1: 1, x2: 70, y2: 16 },
  { id: 'core', name: 'The Breach', blurb: 'The Breach Warden’s dome, behind the east barrier.', x1: 59, y1: 18, x2: 70, y2: 43 },
];

export function districtAt(x: number, y: number): District | undefined {
  return DISTRICTS.find((d) => x >= d.x1 && x <= d.x2 && y >= d.y1 && y <= d.y2);
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 2D noise in 0-1: seeded values on a grid, blended between points. */
function smooth(x: number, y: number, seed: number): number {
  const at = (ix: number, iy: number) => mulberry32((ix * 73856093) ^ (iy * 19349663) ^ (seed * 83492791))();
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const fade = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [fade(x - x0), fade(y - y0)];
  const top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u;
  const bottom = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
  return top * (1 - v) + bottom * v;
}

/** The river's west bank on a row. Two waves give it a natural wander. */
export function riverX(y: number): number {
  return 34 + Math.round(Math.sin(y / 6.5) * 1.6 + Math.sin(y / 2.7 + 1) * 0.6);
}

function build(): TileKind[][] {
  const g: TileKind[][] = Array.from({ length: MAP_H }, () => Array<TileKind>(MAP_W).fill('grass'));
  const fill = (x1: number, y1: number, x2: number, y2: number, k: TileKind) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) g[y][x] = k;
  };
  const ellipse = (cx: number, cy: number, rx: number, ry: number, k: TileKind) => {
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) g[y][x] = k;
  };

  // Water first so roads can cross it with bridges.
  for (let y = 1; y <= 42; y++) fill(riverX(y), y, riverX(y) + 1, y, 'water');
  ellipse(46.5, 38.5, 4.2, 2.8, 'water'); // lake in Lumen Flats
  ellipse(6.5, 18, 3, 2.2, 'water'); // pool in Shardwood
  const wasWater = new Set<string>();
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (g[y][x] === 'water') wasWater.add(`${x},${y}`);

  // Roads
  fill(3, 34, 57, 34, 'path'); // main east-west road
  fill(20, 4, 20, 34, 'path'); // spine through the farm
  fill(20, 21, 52, 21, 'path'); // mid road toward the den
  fill(52, 18, 52, 21, 'path'); // approach to the north firewall
  fill(46, 21, 46, 34, 'path'); // park road
  fill(8, 10, 20, 10, 'path'); // farm cross road
  fill(8, 6, 8, 10, 'path');
  fill(20, 16, 29, 16, 'path'); // farm east spur
  fill(29, 7, 29, 16, 'path');
  fill(9, 32, 9, 34, 'path'); // lab door
  fill(6, 34, 6, 37, 'path'); // pad spur
  fill(20, 38, 26, 38, 'path'); // plaza south spur
  fill(20, 38, 20, 34, 'path');
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (g[y][x] === 'path' && wasWater.has(`${x},${y}`)) g[y][x] = 'bridge';

  // Cliffs, with a gate through each
  fill(riverX(17) + 2, 17, 70, 17, 'cliff'); // north wall (den)
  g[17][52] = 'gateM';
  fill(58, 18, 58, 42, 'cliff'); // east wall (core)
  g[34][58] = 'gateB';

  for (const b of BUILDINGS) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, 'building');

  // Props: only on open ground, never on or right beside an entity, and never
  // overlapping another prop, so nothing can block a road or a doorway.
  const entityTiles = new Set(ENTITIES.map((e) => `${e.x},${e.y}`));
  const nearEntity = (x: number, y: number) => ENTITIES.some((e) => Math.abs(e.x - x) <= 1 && Math.abs(e.y - y) <= 1);
  PROPS.length = 0;
  for (const prop of RAW_PROPS) {
    let ok = true;
    for (let y = prop.y; y < prop.y + prop.h && ok; y++) {
      for (let x = prop.x; x < prop.x + prop.w && ok; x++) {
        if (x < 2 || y < 2 || x > MAP_W - 3 || y > MAP_H - 3 || g[y][x] !== 'grass' || entityTiles.has(`${x},${y}`) || nearEntity(x, y)) ok = false;
      }
    }
    if (!ok) continue;
    fill(prop.x, prop.y, prop.x + prop.w - 1, prop.y + prop.h - 1, 'building');
    PROPS.push(prop);
  }

  // Keep decoration away from anything the player needs to reach.
  const keepClear = new Set<string>();
  const mark = (x: number, y: number, r: number) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) keepClear.add(`${x + dx},${y + dy}`);
  };
  for (const e of ENTITIES) mark(e.x, e.y, 1);
  mark(START.x, START.y, 2);
  mark(52, 17, 2);
  mark(58, 34, 2);
  for (const b of BUILDINGS) for (let y = b.y - 1; y <= b.y + b.h; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) keepClear.add(`${x},${y}`);
  for (const p of PROPS) for (let y = p.y - 1; y <= p.y + p.h; y++) for (let x = p.x - 1; x <= p.x + p.w; x++) keepClear.add(`${x},${y}`);

  // Forest around the map's edge, deep enough to feel like a wall of trees.
  const rand = mulberry32(20241120);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const edge = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
      if (edge === 0) {
        g[y][x] = 'tree';
        continue;
      }
      if (g[y][x] !== 'grass' || keepClear.has(`${x},${y}`)) continue;
      // Groves and clearings come from smooth noise, so trees clump naturally.
      const grove = smooth(x / 6, y / 5, 3) * 0.6 + smooth(x / 2.5, y / 2.5, 9) * 0.4;
      const dense = districtAt(x, y)?.id === 'farm' ? 0.48 : 0.56;
      const r = rand();
      if (edge <= 2 && r < 0.75) g[y][x] = 'tree';
      else if (grove > dense && r < 0.8) g[y][x] = 'tree';
      else if (r > 0.975) g[y][x] = 'rock';
      else if (smooth(x / 5, y / 5, 21) > 0.68 && r < 0.6) g[y][x] = 'flowers';
    }
  }

  // Trees must never seal anything off: if something can't be reached, clear
  // the shortest way through the trees to it.
  const wall = (x: number, y: number) => g[y][x] === 'cliff' || g[y][x] === 'water' || g[y][x] === 'building';
  const woods = (x: number, y: number) => g[y][x] === 'tree' || g[y][x] === 'rock';
  const inMap = (x: number, y: number) => x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1;
  const reachable = () => {
    const seen = new Set<number>([START.y * MAP_W + START.x]);
    const queue = [START];
    for (let i = 0; i < queue.length; i++) {
      for (const [dx, dy] of Object.values(DIRS)) {
        const [x, y] = [queue[i].x + dx, queue[i].y + dy];
        if (!inMap(x, y) || seen.has(y * MAP_W + x) || wall(x, y) || woods(x, y) || entityTiles.has(`${x},${y}`)) continue;
        seen.add(y * MAP_W + x);
        queue.push({ x, y });
      }
    }
    return seen;
  };
  for (const e of ENTITIES) {
    const seen = reachable();
    if (Object.values(DIRS).some(([dx, dy]) => seen.has((e.y + dy) * MAP_W + e.x + dx))) continue;
    const start = e.y * MAP_W + e.x;
    const prev = new Map<number, number>();
    const queue = [{ x: e.x, y: e.y }];
    for (let i = 0; i < queue.length; i++) {
      const { x, y } = queue[i];
      const here = y * MAP_W + x;
      if (seen.has(here)) {
        for (let k: number | undefined = here; k !== undefined; k = prev.get(k)) {
          const [kx, ky] = [k % MAP_W, Math.floor(k / MAP_W)];
          if (woods(kx, ky)) g[ky][kx] = 'grass';
        }
        break;
      }
      for (const [dx, dy] of Object.values(DIRS)) {
        const [nx, ny] = [x + dx, y + dy];
        const key = ny * MAP_W + nx;
        if (!inMap(nx, ny) || key === start || prev.has(key) || wall(nx, ny)) continue;
        prev.set(key, here);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return g;
}

export const GRID: TileKind[][] = build();

const ENTITY_AT = new Map<string, WorldEntity>(ENTITIES.map((e) => [`${e.x},${e.y}`, e]));
export const entityAt = (x: number, y: number) => ENTITY_AT.get(`${x},${y}`);

export const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;

export type Gates = { m: boolean; b: boolean };

/** Terrain only: ignores entities. */
export function tileBlocked(x: number, y: number, gates: Gates): boolean {
  if (!inBounds(x, y)) return true;
  const k = GRID[y][x];
  if (k === 'gateM') return !gates.m;
  if (k === 'gateB') return !gates.b;
  return k === 'tree' || k === 'water' || k === 'rock' || k === 'cliff' || k === 'building';
}

/** A free tile next to (x, y), used to place the player after a teleport. */
export function freeNeighbor(x: number, y: number, gates: Gates): { x: number; y: number } | null {
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (inBounds(nx, ny) && !tileBlocked(nx, ny, gates) && !entityAt(nx, ny)) return { x: nx, y: ny };
  }
  return null;
}

/**
 * Shortest walkable route (BFS). The goal itself may be an entity or a locked
 * gate: the last step into it is what triggers the interaction.
 */
export function findPath(from: { x: number; y: number }, to: { x: number; y: number }, gates: Gates): Dir[] | null {
  if (!inBounds(to.x, to.y)) return null;
  const key = (x: number, y: number) => y * MAP_W + x;
  const prev = new Map<number, { k: number; d: Dir }>();
  const seen = new Set<number>([key(from.x, from.y)]);
  const queue: { x: number; y: number }[] = [from];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.x === to.x && cur.y === to.y) {
      const out: Dir[] = [];
      let k = key(cur.x, cur.y);
      while (prev.has(k)) {
        const p = prev.get(k)!;
        out.unshift(p.d);
        k = p.k;
      }
      return out;
    }
    for (const d of Object.keys(DIRS) as Dir[]) {
      const nx = cur.x + DIRS[d][0];
      const ny = cur.y + DIRS[d][1];
      const k = key(nx, ny);
      if (!inBounds(nx, ny) || seen.has(k)) continue;
      const isGoal = nx === to.x && ny === to.y;
      const blocked = tileBlocked(nx, ny, gates) || !!entityAt(nx, ny);
      // A locked gate or an entity can only be the final step.
      const lockedGate = GRID[ny][nx] === 'gateM' || GRID[ny][nx] === 'gateB';
      if (blocked && !(isGoal && (entityAt(nx, ny) || lockedGate))) continue;
      seen.add(k);
      prev.set(k, { k: key(cur.x, cur.y), d });
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
