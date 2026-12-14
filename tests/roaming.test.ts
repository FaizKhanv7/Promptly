import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_BY_ID } from '../src/arena/data/enemies.ts';
import { ENTITIES, tileBlocked } from '../src/arena/world/map.ts';
import { regionAt } from '../src/arena/world/region.ts';
import { advanceRoaming, initialRoaming } from '../src/arena/world/roaming.ts';

test('drifters patrol only walkable tiles near home in their own region', () => {
  const homes = ENTITIES.filter((e) => e.type === 'enemy');
  let positions = initialRoaming();
  const player = { x: 8, y: 35 };
  let moved = 0;
  for (let tick = 1; tick <= 36; tick++) {
    const next = advanceRoaming(positions, tick, player, new Set());
    assert.equal(new Set(Object.values(next).map((p) => `${p.x},${p.y}`)).size, homes.length);
    for (const home of homes) {
      const p = next[home.id];
      if (p.x !== home.x || p.y !== home.y) moved++;
      assert.ok(!tileBlocked(p.x, p.y, { m: false, b: false }), home.id);
      assert.equal(regionAt(p.x, p.y), regionAt(home.x, home.y), home.id);
      assert.ok(Math.abs(p.x - home.x) + Math.abs(p.y - home.y) <= (ENEMY_BY_ID[home.id].kind === 'regular' ? 2 : 1), home.id);
      assert.ok(p.x !== player.x || p.y !== player.y, home.id);
    }
    positions = next;
  }
  assert.ok(moved > homes.length, 'patrols actually move');
});
