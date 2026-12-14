// Which Library book each region of the map asks about.
//
// Every region with drifters is bound to one book, so beating the game takes
// every book, not just the one you know best. A drifter asks only about its
// region's book, and won't fight until that book is read. The Sanctum, the
// last region, asks about all seven books and wants every one of them read.
// Frostspire asks about The Future of AI; the Sanctum is the full review.

import { MODULES } from '../../data/modules.ts';
import type { ArenaRegion } from '../world/region';

export const ALL_BOOKS = MODULES.map((m) => m.id);

export const REGION_BOOKS: Record<ArenaRegion, string[]> = {
  waystation_deck: ['fundamentals'],
  shardwood: ['tools'],
  lumen_flats: ['ethics'],
  ember_reach: ['real-world'],
  the_breach: ['creativity'],
  the_undercity: ['sustainability'],
  frostspire: ['future'],
  the_sanctum: ALL_BOOKS,
};

export const REGION_NAMES: Record<ArenaRegion, string> = {
  waystation_deck: 'Waystation Deck',
  shardwood: 'Shardwood',
  lumen_flats: 'Lumen Flats',
  ember_reach: 'Ember Reach',
  the_breach: 'The Breach',
  frostspire: 'Frostspire',
  the_undercity: 'The Undercity',
  the_sanctum: 'The Sanctum',
};

/**
 * The region each drifter lives in. Kept as a table so battles don't have to build the map to know it;
 * tests/regionBooks.test.ts checks it against where map.ts actually places each drifter.
 */
export const ENEMY_REGION: Record<string, ArenaRegion> = {
  'overflow-gremlin': 'waystation_deck',
  'cache-gremlin': 'shardwood',
  'static-sprite': 'shardwood',
  'echo-sprite': 'shardwood',
  'facet-beetle': 'shardwood',
  'data-gremlin': 'lumen_flats',
  'bit-blob': 'lumen_flats',
  'noise-sprite': 'lumen_flats',
  'token-thief': 'ember_reach',
  'slag-crawler': 'ember_reach',
  'ash-hound': 'ember_reach',
  'jargon-jester': 'the_breach',
  'fracture-wraith': 'the_breach',
  'sentry-drone': 'the_breach',
  'void-maw': 'the_breach',
  'frostling': 'frostspire',
  'rime-hound': 'frostspire',
  'whiteout-owl': 'frostspire',
  'gloom-moth': 'the_undercity',
  'crate-mimic': 'the_undercity',
  'iron-golem': 'the_undercity',
  'pillar-sentinel': 'the_sanctum',
  'veil-pangolin': 'the_sanctum',
  'mossbound-sloth': 'the_sanctum',
  'mirror-shade': 'the_sanctum',
  'mirror-hydra': 'the_sanctum',
};

/** The region of each mission terminal, so its questions come from that region's book when it's been read. */
export const TERMINAL_REGION: Record<string, ArenaRegion> = {
  'term-plaza': 'waystation_deck',
  'term-farm': 'shardwood',
  'term-park': 'lumen_flats',
};

export const regionOfEnemy = (enemyId: string): ArenaRegion => ENEMY_REGION[enemyId] ?? 'waystation_deck';
export const booksForEnemy = (enemyId: string): string[] => REGION_BOOKS[regionOfEnemy(enemyId)];
export const bookTitle = (id: string): string => MODULES.find((m) => m.id === id)?.title ?? id;

/** "AI Fundamentals" for a one-book region, "every book" for the review regions. */
export const booksLabel = (books: string[]): string => (books.length === ALL_BOOKS.length ? 'every book' : books.map(bookTitle).join(' and '));

/** The regions whose drifters ask about this book alone (the review regions are left out). */
export const regionsForBook = (bookId: string): string[] =>
  (Object.keys(REGION_BOOKS) as ArenaRegion[]).filter((r) => REGION_BOOKS[r].length === 1 && REGION_BOOKS[r][0] === bookId).map((r) => REGION_NAMES[r]);

/** The books of the region with this display name (the map's district names match REGION_NAMES). */
export const booksForRegionName = (name: string): string[] | null => {
  const region = (Object.keys(REGION_NAMES) as ArenaRegion[]).find((r) => REGION_NAMES[r] === name);
  return region ? REGION_BOOKS[region] : null;
};
