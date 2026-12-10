// Dumps the real Driftfall world (src/arena/world/map.ts) to arena_map.json.
// Run from the repo root:  node <this file>
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const m = await import(pathToFileURL(resolve('src/arena/world/map.ts')).href);
const CODE = { grass: 'g', flowers: 'f', tree: 'T', water: 'w', bridge: 'b', path: 'p', rock: 'r', cliff: 'c', building: 'B', gateM: 'M', gateB: 'N' };
const out = {
  W: m.MAP_W, H: m.MAP_H,
  grid: m.GRID.map((row) => row.map((k) => CODE[k]).join('')),
  entities: m.ENTITIES, buildings: m.BUILDINGS, props: m.PROPS,
  districts: m.DISTRICTS, start: m.START,
};
writeFileSync('arena_map.json', JSON.stringify(out));
console.log(out.W, out.H, out.props.length, 'props,', out.entities.length, 'entities');
