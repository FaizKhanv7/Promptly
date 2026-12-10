// Run with: npm test
// The features open only after "Make it yours"; until then they show their info pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lockedInfoPage, safeNext } from '../src/lib/featureLocks.ts';

test('every feature, and every page inside one, falls back to its info page', () => {
  assert.equal(lockedInfoPage('/modules'), '/explore/modules');
  assert.equal(lockedInfoPage('/modules/fundamentals'), '/explore/modules');
  assert.equal(lockedInfoPage('/arena/battle/slime'), '/explore/arena');
  assert.equal(lockedInfoPage('/tour'), '/explore/tour');
  assert.equal(lockedInfoPage('/tour/'), '/explore/tour');
  assert.equal(lockedInfoPage('/calendar'), '/explore/calendar');
  assert.equal(lockedInfoPage('/challenges/duel'), '/explore/challenges');
  assert.equal(lockedInfoPage('/teacher'), '/explore/teachers');
  assert.equal(lockedInfoPage('/teacher/preview'), '/explore/teachers');
  assert.equal(lockedInfoPage('/pro/modules'), '/pro/explore/modules');
  assert.equal(lockedInfoPage('/pro/track/llms/tokens'), '/pro/explore/modules');
  assert.equal(lockedInfoPage('/pro/lab/tools/classifier'), '/pro/explore/lab');
});

test('pages with no info page of their own go to Make it yours, then back', () => {
  assert.equal(lockedInfoPage('/pro/lab/neural-network'), '/pro/explore/lab');
  assert.equal(lockedInfoPage('/tools'), '/welcome?next=%2Ftools');
  assert.equal(lockedInfoPage('/leaderboard'), '/welcome?next=%2Fleaderboard');
  assert.equal(lockedInfoPage('/companion/sandbox'), '/welcome?next=%2Fcompanion%2Fsandbox');
  assert.equal(lockedInfoPage('/dashboard'), '/welcome?next=%2Fdashboard');
  assert.equal(lockedInfoPage('/pro/dashboard'), '/welcome?next=%2Fpro%2Fdashboard');
});

test('the info pages, home and Make it yours stay open', () => {
  for (const path of ['/', '/welcome', '/profile', '/explore/modules', '/explore/tour', '/pro', '/pro/explore/lab', '/settings', '/glossary', '/reference', '/judges', '/accessibility-guide', '/modulesx', '/tours'])
    assert.equal(lockedInfoPage(path), null, path);
});

test('Make it yours only sends people on to pages on this site', () => {
  assert.equal(safeNext('/tour'), '/tour');
  assert.equal(safeNext('//evil.example'), null);
  assert.equal(safeNext('https://evil.example'), null);
  assert.equal(safeNext(null), null);
});
