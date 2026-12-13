// Art that can be dropped into the top-level assets/ folder without touching code. Vite finds every PNG there at build
// time (and picks up new files while the dev server runs), so adding a sheet is just saving a file:
//
//   assets/wizard/wizard.png        the wizard on the map: 4 rows (down, left, right, up), walk frames across
//   assets/pets/<form>.png          a pet form by name (glimbug.png, blazemane.png, ...): 4 rows like the wizard
//   assets/npcs/trader.png          the Trader: 4 rows like the wizard
//   assets/mobs/<mob_id>.png        a drifter: rows idle, attack (and optionally hurt), 3-4 frames across
//
// Only these four folders are read, so other pictures kept under assets/ are never bundled. Battle arenas live in
// public/assets/arena/battle_bgs/ instead (see ./assets.ts).
//
// A sheet may have a transparent background or a flat #FF00FF one. Frames are found from the sheet's shape (see
// guessGrid); a sidecar <name>.json such as {"cols": 3, "fps": 6} overrides the guess, and "rows" renames or reorders the
// rows. Anything missing or broken falls back to the game's built-in art.

import type { SheetMeta } from './sheetGrid.ts';

export { guessGrid, MOB_ROWS, WALK_ROWS, type SheetMeta } from './sheetGrid.ts';

export type Dropin = { url: string; meta: SheetMeta };
export type DropFolder = 'wizard' | 'pets' | 'npcs' | 'mobs';

const PNGS = import.meta.glob(['/assets/wizard/*.png', '/assets/pets/*.png', '/assets/npcs/*.png', '/assets/mobs/*.png'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const JSONS = import.meta.glob(['/assets/wizard/*.json', '/assets/pets/*.json', '/assets/npcs/*.json', '/assets/mobs/*.json'], { eager: true, import: 'default' }) as Record<string, SheetMeta>;

/** "folder/name" (lower case, no extension) for a file path under /assets. */
const keyOf = (path: string) => {
  const m = /^\/assets\/([^/]+)\/(.+)\.(png|json)$/i.exec(path);
  return m ? `${m[1].toLowerCase()}/${m[2].toLowerCase()}` : null;
};

const FILES = new Map<string, Dropin>();
for (const [path, url] of Object.entries(PNGS)) {
  const key = keyOf(path);
  if (key) FILES.set(key, { url, meta: {} });
}
for (const [path, meta] of Object.entries(JSONS)) {
  const key = keyOf(path);
  const file = key ? FILES.get(key) : undefined;
  if (file && meta && typeof meta === 'object') file.meta = meta;
}

/** The first of `names` that has a file in `folder`, or null. Names are matched without regard to case. */
export function dropin(folder: DropFolder, ...names: string[]): Dropin | null {
  for (const name of names) {
    const hit = FILES.get(`${folder}/${name.toLowerCase()}`);
    if (hit) return hit;
  }
  return null;
}
