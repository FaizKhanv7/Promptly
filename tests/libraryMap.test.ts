import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESKS, DIR_STEP, DOOR_X, PIP_AT, ROOM_H, ROOM_SPAWN, ROOM_W, STACKS, roomBlocked, roomTileSize, routeTo, spotAt, type Dir } from '../src/arena/world/libraryMap.ts';

const walk = (from: { x: number; y: number }, path: Dir[]) => {
  let p = { ...from };
  for (const d of path) {
    const [dx, dy] = DIR_STEP[d];
    p = { x: p.x + dx, y: p.y + dy };
    assert.equal(roomBlocked(p.x, p.y), false, `walked into a blocked tile at ${p.x},${p.y}`);
  }
  return p;
};

test('you arrive on open floor, just inside the door', () => {
  assert.equal(roomBlocked(ROOM_SPAWN.x, ROOM_SPAWN.y), false);
  assert.ok(DOOR_X.includes(ROOM_SPAWN.x));
  assert.deepEqual(spotAt(ROOM_SPAWN.x, ROOM_SPAWN.y + 1), { kind: 'door' });
});

test('each module has one bookcase in the stacks and one computer in the lab', () => {
  const shelves = new Set<number>();
  const pcs = new Set<number>();
  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const s = spotAt(x, y);
      if (s?.kind === 'shelf') shelves.add(s.index);
      if (s?.kind === 'pc') pcs.add(s.index);
    }
  }
  assert.deepEqual([...shelves].sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...pcs].sort(), [0, 1, 2, 3, 4, 5, 6]);
});

test('every bookcase, computer, Pip and the door can be walked up to from the door', () => {
  const goals = [{ x: PIP_AT.x, y: PIP_AT.y + 1 }, { x: DOOR_X[0], y: ROOM_H - 1 }];
  for (const s of STACKS) for (let x = s.x; x < s.x + s.w; x++) goals.push({ x, y: s.row });
  for (const d of DESKS) for (let x = d.x; x < d.x + d.w; x++) goals.push({ x, y: d.row });
  for (const g of goals) {
    const r = routeTo(ROOM_SPAWN, g);
    assert.ok(r, `no route to ${g.x},${g.y}`);
    const end = walk(ROOM_SPAWN, r.path);
    const [dx, dy] = DIR_STEP[r.face];
    assert.deepEqual({ x: end.x + dx, y: end.y + dy }, g);
  }
});

test('walls and furniture block, the aisles do not', () => {
  assert.equal(roomBlocked(0, 10), true);
  assert.equal(roomBlocked(5, 3), true);
  assert.equal(roomBlocked(3, 9), true);
  assert.equal(roomBlocked(PIP_AT.x, PIP_AT.y), true);
  assert.equal(roomBlocked(6, 10), false);
  assert.equal(roomBlocked(16, 15), false);
});

test('the room is bigger than the screen, so the camera follows you', () => {
  const laptop = roomTileSize(1440, 848);
  assert.equal(laptop % 16, 0);
  assert.ok(laptop * ROOM_W > 1440 && laptop * ROOM_H > 848);
  const phone = roomTileSize(390, 790);
  assert.ok(phone >= 48 && phone * ROOM_W > 390);
});
