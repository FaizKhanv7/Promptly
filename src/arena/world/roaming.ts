import { ENEMY_BY_ID } from '../data/enemies.ts';
import { regionAt } from './region.ts';
import { DIRS, ENTITIES, tileBlocked, type WorldEntity } from './map.ts';

export type EnemyTile = { x: number; y: number };
export type Roaming = Record<string, EnemyTile>;

const enemies = ENTITIES.filter((e): e is Extract<WorldEntity, { type: 'enemy' }> => e.type === 'enemy');
const reserved = new Set(ENTITIES.map((e) => `${e.x},${e.y}`));
const key = (x: number, y: number) => `${x},${y}`;
const hash = (id: string, tick: number) => {
  let n = tick * 1013904223;
  for (const ch of id) n = Math.imul(n ^ ch.charCodeAt(0), 1664525) + 1013904223;
  return n >>> 0;
};

export const initialRoaming = (): Roaming => Object.fromEntries(enemies.map((e) => [e.id, { x: e.x, y: e.y }]));

/** One staggered patrol step. Every enemy stays near home, on its own biome and on walkable ground. */
export function advanceRoaming(current: Roaming, tick: number, player: EnemyTile, gone: ReadonlySet<string>): Roaming {
  const next = { ...current };
  const occupied = new Set(Object.values(current).map((p) => key(p.x, p.y)));
  enemies.forEach((e, index) => {
    if (gone.has(e.id) || (tick + index) % 3 !== 0) return;
    const here = next[e.id] ?? e;
    const radius = ENEMY_BY_ID[e.id].kind === 'regular' ? 2 : 1;
    const choices = Object.values(DIRS).map(([dx, dy]) => ({ x: here.x + dx, y: here.y + dy })).filter((p) =>
      Math.abs(p.x - e.x) + Math.abs(p.y - e.y) <= radius &&
      regionAt(p.x, p.y) === regionAt(e.x, e.y) &&
      !tileBlocked(p.x, p.y, { m: false, b: false }) &&
      !(p.x === player.x && p.y === player.y) &&
      (!reserved.has(key(p.x, p.y)) || (p.x === e.x && p.y === e.y)) &&
      !occupied.has(key(p.x, p.y)),
    );
    if (!choices.length) return;
    const destination = choices[hash(e.id, tick) % choices.length];
    occupied.delete(key(here.x, here.y));
    occupied.add(key(destination.x, destination.y));
    next[e.id] = destination;
  });
  return next;
}
