// The customiser's saved look: anything read back from storage must come out valid, so the same wizard always draws in battle and on the map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOOK, HAIR_COLORS, HAIR_STYLES, NAME_MAX, OUTFITS, SKIN_TONES, normalizeLook, randomLook } from '../src/arena/wizard/look.ts';

test('a saved look round-trips unchanged', () => {
  const look = { gender: 'girl', hairStyle: 'braids', hairColor: 'violet', skinTone: 'tan', outfit: 'frostcloak', name: 'Nyx' } as const;
  assert.deepEqual(normalizeLook(JSON.parse(JSON.stringify(look))), look);
});

test('unknown or missing values fall back to the defaults, and no look at all stays undefined', () => {
  assert.equal(normalizeLook(undefined), undefined);
  assert.equal(normalizeLook('wizard'), undefined);
  const fixed = normalizeLook({ gender: 'robot', hairStyle: 'mohawk', hairColor: 7, outfit: null, name: 12 });
  assert.deepEqual(fixed, DEFAULT_LOOK);
});

test('names are trimmed and capped', () => {
  const l = normalizeLook({ ...DEFAULT_LOOK, name: `   ${'x'.repeat(40)}   ` });
  assert.equal(l?.name.length, NAME_MAX);
});

test('the customiser offers the options the design calls for', () => {
  assert.deepEqual(HAIR_STYLES.map((h) => h.name), ['Messy', 'Parted', 'Spiky', 'Bob', 'Ponytail', 'Braids']);
  assert.deepEqual(HAIR_COLORS.map((c) => c.name), ['Brown', 'Blonde', 'Black', 'Crimson', 'Navy', 'Violet']);
  assert.equal(SKIN_TONES.length, 6);
  assert.deepEqual(OUTFITS.map((o) => o.name), ['Wayfarer', 'Shardweaver', 'Solar Scout', 'Frostcloak']);
});

test('a random look is always a valid one', () => {
  for (let i = 0; i < 50; i++) {
    const l = randomLook('Ari');
    assert.deepEqual(normalizeLook(l), l);
  }
});
