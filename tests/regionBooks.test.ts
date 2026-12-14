import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../src/data/modules.ts';
import { ENTITIES } from '../src/arena/world/map.ts';
import { WORLD } from '../src/arena/world/overworldData.ts';
import { ARENA_BY_BIOME } from '../src/arena/world/region.ts';
import { ALL_BOOKS, ENEMY_REGION, REGION_BOOKS, TERMINAL_REGION, booksForEnemy } from '../src/arena/data/regionBooks.ts';
import { pipAdvice, regionLock, type Learned } from '../src/arena/lib/knowledge.ts';
import { unlockHint } from '../src/arena/lib/unlock.ts';
import { ENEMY_BY_ID } from '../src/arena/data/enemies.ts';

const regionAt = (x: number, y: number) => ARENA_BY_BIOME[Number(WORLD.biomes[y]?.[x] ?? 0)];

test('every drifter on the map is listed in the region it stands in', () => {
  const enemies = ENTITIES.filter((e) => e.type === 'enemy');
  assert.ok(enemies.length > 0);
  for (const e of enemies) assert.equal(ENEMY_REGION[e.id], regionAt(e.x, e.y), e.id);
  assert.equal(Object.keys(ENEMY_REGION).length, enemies.length, 'no stale drifters in the table');
  for (const e of ENTITIES.filter((s) => s.type === 'sign')) assert.equal(TERMINAL_REGION[e.id], regionAt(e.x, e.y), e.id);
});

test('every book is asked about by a region of its own, and the Sanctum asks about all of them', () => {
  const single = Object.values(REGION_BOOKS).filter((b) => b.length === 1).map((b) => b[0]);
  for (const m of MODULES) {
    const fought = Object.entries(ENEMY_REGION).some(([, r]) => REGION_BOOKS[r].includes(m.id));
    assert.ok(fought, `${m.id} is asked by some drifter`);
  }
  assert.equal(new Set(single).size, single.length, 'no two regions share a single book');
  assert.deepEqual(REGION_BOOKS.the_sanctum, ALL_BOOKS);
});

test('a drifter waits until its own region’s book is read', () => {
  const read = (...ids: string[]): Learned => Object.fromEntries(ids.map((id) => [id, { article: true, flashcards: true, video: true }]));
  assert.deepEqual(booksForEnemy('cache-gremlin'), ['tools']);
  assert.match(regionLock('cache-gremlin', {}) ?? '', /Shardwood.*Practical AI Tools.*Library/);
  assert.match(regionLock('cache-gremlin', read('fundamentals', 'ethics')) ?? '', /Library/, 'other books do not count');
  assert.equal(regionLock('cache-gremlin', read('tools')), null);
  assert.equal(regionLock('cache-gremlin', { tools: { flashcards: true, video: true } }) === null, false, 'the book itself is needed');
  assert.match(regionLock('cache-gremlin', { tools: { article: true } }) ?? '', /flashcards.*video/, 'the book alone is not enough: flashcards and video are needed too');
  assert.equal(regionLock('cache-gremlin', { tools: { article: true, flashcards: true } }) === null, false, 'the video is needed too');
  assert.equal(regionLock('overflow-gremlin', read('fundamentals')), null);
  assert.match(regionLock('frostling', {}) ?? '', /Frostspire.*The Future of AI.*Library/);
  assert.equal(regionLock('frostling', read('future')), null);
  const allButOne = read(...ALL_BOOKS.slice(1));
  assert.match(regionLock('mirror-hydra', allButOne) ?? '', /every book/);
  assert.equal(regionLock('mirror-hydra', read(...ALL_BOOKS)), null);
});

test('Pip says which region the next book opens', () => {
  const { text } = pipAdvice({ fundamentals: { article: true, flashcards: true, video: true } }, {});
  assert.match(text, /Practical AI Tools.*Shardwood/);
});

test('an unread book locks the spellbook but does not block entering the fight', () => {
  const enemy = ENEMY_BY_ID['cache-gremlin'];
  assert.equal(unlockHint(enemy, []), null, 'the fight can be entered');
  assert.match(regionLock('cache-gremlin', {}) ?? '', /Practical AI Tools/, 'but the spellbook is locked');
});
