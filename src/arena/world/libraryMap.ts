// The inside of the Library: a big room you walk around in. The art is painted by
// tilegen/library_interior.py at 32 px a tile; this is its walk map and where each
// bookcase, computer and person is. Keep the two in step.
//
//   rows 0-3   the back wall: gallery shelves, the fireplace (tiles 3-7), the great window
//              (14-19) and the notice board (23-25). The floor starts on row 4.
//   left       the stacks: eight bookcases, four tiles wide, at x 2 and 7 on rows 9, 13, 17, 21.
//              The first seven are the modules in course order; the eighth is the reference shelf.
//   centre     Pip's desk (tiles 14-19, row 9) with Pip behind it, four reading tables on the rug
//   right      the computer lab: four desks at x 23 and 28 on rows 9 and 13, two computers each
//              (the eighth slot is the printer), and the lounge below it
//   row 23     the bottom wall, with the double doors in tiles 16-17

export const ROOM_W = 34;
export const ROOM_H = 24;
export const ROOM_SPAWN = { x: 16, y: 22 };
/** Pip's tile, behind the desk. Drawn half a tile right, in the middle of the desk. */
export const PIP_AT = { x: 16, y: 8 };
export const DOOR_X = [16, 17];

const ROWS = [9, 13, 17, 21];
export const STACKS = Array.from({ length: 8 }, (_, i) => ({ index: i, x: i % 2 === 0 ? 2 : 7, row: ROWS[Math.floor(i / 2)], w: 4 }));
export const DESKS = Array.from({ length: 4 }, (_, d) => ({ pair: d, x: d % 2 === 0 ? 23 : 28, row: ROWS[Math.floor(d / 2)], w: 4 }));
export const PIP_DESK = { x: 14, row: 9, w: 6 };
export const TABLES = [
  { x: 12, row: 13, w: 3, variant: 0 },
  { x: 19, row: 13, w: 3, variant: 1 },
  { x: 12, row: 17, w: 3, variant: 1 },
  { x: 19, row: 17, w: 3, variant: 0 },
];
/** The flames sit in the fireplace's firebox: its centre and the line they burn on, in tiles. */
export const FIRE_AT = { x: 5.5, y: 3.82 };
/** Wall candles (their glow flickers), in tiles from the left; they hang 2.2 tiles down the wall. */
export const SCONCES = [10, 12, 22, 27, 31];

/** The tall pieces, for drawing: each stands on its row and is depth-sorted with the player. */
export const ROOM_PIECES = [
  ...STACKS.map((s) => ({ id: `library-stack-${s.index}`, x: s.x, row: s.row })),
  ...DESKS.map((d) => ({ id: `library-pcdesk-${d.pair}`, x: d.x, row: d.row })),
  { id: 'library-pipdesk', x: PIP_DESK.x, row: PIP_DESK.row },
  ...TABLES.map((t) => ({ id: `library-table-${t.variant}`, x: t.x, row: t.row })),
];

export type RoomSpot =
  | { kind: 'shelf'; index: number }
  | { kind: 'pc'; index: number }
  | { kind: 'pip' }
  | { kind: 'door' }
  | { kind: 'note'; name: string; text: string };

// Pip calls these out from the desk when you look at something that isn't a module.
const NOTES = {
  reference: { name: 'Reference shelf', text: 'The reference shelf: almanacs, atlases and a very old dictionary. Nobody’s allowed to take those home, not even me.' },
  fire: { name: 'Fireplace', text: 'Toasty, isn’t it? The best seats in the Library are the two by the fire.' },
  painting: { name: 'Painting', text: 'That’s the Shattered Reach at sunset, painted the year the Library opened.' },
  window: { name: 'Window', text: 'You can see the floating islands from here. On a clear night the whole Reach glows.' },
  board: { name: 'Notice board', text: 'Notices: “Book club on Fridays.” “Lost: one quill, very fluffy.” “Please don’t feed the flying books.”' },
  gallery: { name: 'Gallery shelves', text: 'The gallery shelves go all the way up. Those are the old editions: the modules’ books are in the stacks.' },
  table: { name: 'Reading table', text: 'A reading table. Someone left a book open and the lamp’s still warm.' },
  chair: { name: 'Armchair', text: 'The comfiest chairs in the Reach. Perfect for a long article.' },
  sofa: { name: 'Sofa', text: 'The lounge. Study groups meet here, and sometimes nap here.' },
  tea: { name: 'Tea', text: 'There’s always tea in the lounge. It never seems to get cold.' },
  lamp: { name: 'Lamp', text: 'A reading lamp. Good light makes for good studying!' },
  globe: { name: 'Globe', text: 'A globe of the old world, from before the Fracture. Most of the Reach isn’t on it.' },
  plant: { name: 'Plant', text: 'My plants! I water them every morning.' },
  printer: { name: 'Printer', text: 'The printer. It mostly prints flashcards. It is out of paper about half the time.' },
} as const;

const inRow = (x: number, y: number, p: { x: number; row: number; w: number }) => y === p.row && x >= p.x && x < p.x + p.w;
const is = (x: number, y: number, pts: [number, number][]) => pts.some(([px, py]) => px === x && py === y);

const PLANTS: [number, number][] = [[12, 4], [21, 4], [1, 22], [32, 22]];
const CHAIRS: [number, number][] = [[2, 5], [9, 5], [24, 17], [31, 17]];
const LAMPS: [number, number][] = [[25, 15], [30, 15]];
const GLOBE: [number, number][] = [[32, 14]];

/** What is on a tile, if anything the player can use or look at. */
export function spotAt(x: number, y: number): RoomSpot | null {
  for (const s of STACKS) if (inRow(x, y, s)) return s.index < 7 ? { kind: 'shelf', index: s.index } : { kind: 'note', ...NOTES.reference };
  for (const d of DESKS) {
    if (!inRow(x, y, d)) continue;
    const index = d.pair * 2 + (x - d.x >= 2 ? 1 : 0);
    return index < 7 ? { kind: 'pc', index } : { kind: 'note', ...NOTES.printer };
  }
  if (inRow(x, y, PIP_DESK) || (y === PIP_AT.y && x >= PIP_DESK.x && x < PIP_DESK.x + PIP_DESK.w)) return { kind: 'pip' };
  if (y === ROOM_H - 1 && DOOR_X.includes(x)) return { kind: 'door' };
  for (const t of TABLES) if (inRow(x, y, t)) return { kind: 'note', ...NOTES.table };
  if ((y === 3 || y === 4) && x >= 3 && x <= 7) return { kind: 'note', ...(y === 3 ? NOTES.painting : NOTES.fire) };
  if (y === 3 && x >= 14 && x <= 19) return { kind: 'note', ...NOTES.window };
  if (y === 3 && x >= 23 && x <= 25) return { kind: 'note', ...NOTES.board };
  if (y === 3 && x >= 1 && x <= 32) return { kind: 'note', ...NOTES.gallery };
  if (is(x, y, PLANTS)) return { kind: 'note', ...NOTES.plant };
  if (is(x, y, CHAIRS)) return { kind: 'note', ...NOTES.chair };
  if (is(x, y, LAMPS)) return { kind: 'note', ...NOTES.lamp };
  if (is(x, y, GLOBE)) return { kind: 'note', ...NOTES.globe };
  if (y === 15 && x >= 26 && x <= 29) return { kind: 'note', ...NOTES.sofa };
  if (y === 17 && (x === 27 || x === 28)) return { kind: 'note', ...NOTES.tea };
  return null;
}

/** Walls and furniture. The door tiles count as blocked: stepping toward them leaves the room. */
export function roomBlocked(x: number, y: number): boolean {
  if (x <= 0 || x >= ROOM_W - 1 || y <= 3 || y >= ROOM_H - 1) return true;
  if (spotAt(x, y)) return true;
  return false;
}

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIR_STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Shortest walk to any tile next to the goal (BFS), with the direction to face it at the end. */
export function routeTo(from: { x: number; y: number }, goal: { x: number; y: number }): { path: Dir[]; face: Dir } | null {
  const key = (x: number, y: number) => y * ROOM_W + x;
  const prev = new Map<number, { k: number; d: Dir }>();
  const seen = new Set([key(from.x, from.y)]);
  const queue = [from];
  const dirs = Object.entries(DIR_STEP) as [Dir, [number, number]][];
  const besideGoal = (x: number, y: number): Dir | null => {
    for (const [d, [dx, dy]] of dirs) if (x + dx === goal.x && y + dy === goal.y) return d;
    return null;
  };
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const face = besideGoal(cur.x, cur.y);
    if (face) {
      const path: Dir[] = [];
      let k = key(cur.x, cur.y);
      while (prev.has(k)) {
        const p = prev.get(k)!;
        path.unshift(p.d);
        k = p.k;
      }
      return { path, face };
    }
    for (const [d, [dx, dy]] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (roomBlocked(nx, ny) || seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      prev.set(key(nx, ny), { k: key(cur.x, cur.y), d });
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/**
 * Tile size for the room: big enough that it feels like a place you explore (the camera follows
 * you), about twelve tiles across the shorter side of the screen, in whole steps of 16 px.
 */
export function roomTileSize(w: number, h: number): number {
  const fit = Math.floor(Math.min(w, h) / 12 / 16) * 16;
  return Math.max(48, Math.min(80, fit));
}
