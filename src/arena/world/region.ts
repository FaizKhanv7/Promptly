// Which region of the map the player is standing in. Battles use it to pick their arena, so the arena follows where a
// fight starts, never which drifter it is.

import { accountStorageKey } from '../../lib/accountStorage.ts';
import { WORLD } from './overworldData.ts';

/** Where the overworld saves the player's tile. The overworld writes it just before a fight starts. */
export const POS_KEY = 'promptly-arena-pos-v2'; // v2: the world grew (the Reach moved), so old saved spots no longer apply

/** Arena paintings, indexed by the world's biome id: green, shard, amber, ember, breach, ice, steel, sanctum. */
export const ARENA_BY_BIOME = ['waystation_deck', 'shardwood', 'lumen_flats', 'ember_reach', 'the_breach', 'frostspire', 'the_undercity', 'the_sanctum'] as const;
export type ArenaRegion = (typeof ARENA_BY_BIOME)[number];

export const regionAt = (x: number, y: number): ArenaRegion => ARENA_BY_BIOME[Number(WORLD.biomes[y]?.[x] ?? 0)] ?? 'waystation_deck';

/** The region of the player's last saved tile (the one a fight started from). The Waystation Deck if nothing is saved. */
export function savedRegion(): ArenaRegion {
  try {
    const p = JSON.parse(window.localStorage.getItem(accountStorageKey(POS_KEY)) ?? 'null');
    if (Number.isInteger(p?.x) && Number.isInteger(p?.y)) return regionAt(p.x, p.y);
  } catch {
    // no saved position: fall through
  }
  return 'waystation_deck';
}
