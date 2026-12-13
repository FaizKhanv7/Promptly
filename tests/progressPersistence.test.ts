import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_MAX_BYTES, BONUS_XP_KEY, COURSE_PROGRESS_KEY, clearCourseSessions, decodeCourseProgress,
  emptyCourseProgress, loadSampleProgress, mergeCourseProgress, nextCourseGeneration, readProgressSession,
  restoreBackup, restoreOwnProgress, saveCourseProgress, saveCourseProgressWithStatus, withCourseStep, withQuizAttempt,
} from '../src/lib/deviceData.ts';
import { MODULES } from '../src/data/modules.ts';
import { PRO_TRACKS } from '../src/data/proTracks.ts';
import { PRO_LAB_TOOLS } from '../src/data/proLabTools.ts';
import { ARENA_LEVELS } from '../src/data/arenaLevels.ts';
import { earnedOptionalXp, getLevel, OPTIONAL_XP_MAX, PRO_XP_MAX, STANDARD_XP_MAX } from '../src/lib/level.ts';

class MemoryStorage implements Storage {
  private entries = new Map<string, string>();
  rejectWrite?: (key: string, value: string) => boolean;
  get length() { return this.entries.size; }
  key(index: number) { return [...this.entries.keys()][index] ?? null; }
  getItem(key: string) { return this.entries.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (this.rejectWrite?.(key, value)) throw new DOMException('Full', 'QuotaExceededError');
    this.entries.set(key, value);
  }
  removeItem(key: string) { this.entries.delete(key); }
  clear() { this.entries.clear(); }
  snapshot() { return Object.fromEntries(this.entries); }
}

const dates = ['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'];
const backup = (data: unknown) => new File([JSON.stringify({
  app: 'promptly', version: 1, savedAt: dates[0], data,
})], 'promptly.json');
const attempt = (id: string, score: number, index = 0) => ({
  id, moduleId: 'ethics', score, total: 10, passed: score >= 8, attemptedAt: dates[index],
});

test('two stale tabs merge Standard steps and preserve both attempts and the best score', () => {
  const storage = new MemoryStorage();
  const tabA = withQuizAttempt(withCourseStep(emptyCourseProgress(), 'tools', 'article'), attempt('a', 9));
  const tabB = withQuizAttempt(withCourseStep(emptyCourseProgress(), 'ethics', 'article'), attempt('b', 7, 1));
  saveCourseProgress(storage, tabA);
  const merged = saveCourseProgress(storage, tabB);
  assert.ok(merged.steps.includes('tools-article'));
  assert.ok(merged.steps.includes('ethics-article'));
  assert.deepEqual(merged.history.map(({ id }) => id), ['a', 'b']);
  assert.equal(merged.quizzes.ethics.score, 9);
  // A storage event can carry an overwritten concurrent write. Both merge orders converge.
  assert.equal(JSON.stringify(mergeCourseProgress(tabA, tabB)), JSON.stringify(mergeCourseProgress(tabB, tabA)));
  assert.deepEqual(decodeCourseProgress(storage.getItem(COURSE_PROGRESS_KEY)), merged);
});

test('test-out distinguishes completed work, exempted work and a mastered assessment', () => {
  const partial = withCourseStep(emptyCourseProgress(), 'ethics', 'article');
  const passed = withQuizAttempt(partial, attempt('test-out', 8), true);
  assert.equal(passed.stepStatuses['ethics-article'], 'completed');
  assert.equal(passed.stepStatuses['ethics-video'], 'exempted');
  assert.equal(passed.stepStatuses['ethics-quiz'], 'mastered-by-assessment');
  assert.equal(passed.steps.length, 5);
  assert.deepEqual(decodeCourseProgress(JSON.stringify(passed)), passed);
});

test('Standard reset rejects stale writes and clears quiz sessions without touching optional progress', () => {
  const storage = new MemoryStorage();
  const session = new MemoryStorage();
  const previous = withQuizAttempt(emptyCourseProgress(1), attempt('pass', 10), true);
  saveCourseProgress(storage, previous);
  storage.setItem(BONUS_XP_KEY, '{"ai-tour-complete":50}');
  const quizKey = 'promptly-quiz-v2:ethics:user:guest';
  const stale = JSON.stringify({ v: 1, courseGeneration: 1, savedAt: Date.now(), state: { mode: 'summary', score: 10 } });
  session.setItem(quizKey, stale);
  session.setItem('promptly-challenge-story-node-v1:user:guest', 'keep');
  assert.ok(readProgressSession(stale, 1, Date.now()));
  const reset = emptyCourseProgress(nextCourseGeneration(previous.generation));
  saveCourseProgress(storage, reset);
  clearCourseSessions(session);
  assert.equal(session.getItem(quizKey), null);
  assert.equal(readProgressSession(stale, reset.generation, Date.now()), null);
  assert.equal(session.getItem('promptly-challenge-story-node-v1:user:guest'), 'keep');
  assert.deepEqual(saveCourseProgress(storage, previous), reset);
  assert.equal(storage.getItem(BONUS_XP_KEY), '{"ai-tour-complete":50}');
});

test('invalid backups are rejected before any storage mutation', async () => {
  const storage = new MemoryStorage();
  saveCourseProgress(storage, withCourseStep(emptyCourseProgress(), 'tools', 'article'));
  const original = storage.snapshot();
  for (const file of [
    backup([]),
    backup({ 'promptly-valid-key': 'okay', 'promptly-invalid-key': 42 }),
    backup({ [COURSE_PROGRESS_KEY]: '{"steps":["invalid-step"],"quizzes":{}}' }),
    backup({ [COURSE_PROGRESS_KEY]: '{' }),
    new File(['x'.repeat(BACKUP_MAX_BYTES + 1)], 'too-large.json'),
  ]) {
    assert.ok(await restoreBackup(file, storage));
    assert.deepEqual(storage.snapshot(), original);
  }
});

test('restore rolls back after a partial quota failure and a successful restore invalidates old tabs', async () => {
  const storage = new MemoryStorage();
  const before = withCourseStep(emptyCourseProgress(4), 'tools', 'article');
  saveCourseProgress(storage, before);
  storage.setItem('promptly-original', 'keep me');
  const original = storage.snapshot();
  const incoming = withCourseStep(emptyCourseProgress(3), 'ethics', 'article');
  const file = backup({ 'promptly-new': 'new', [COURSE_PROGRESS_KEY]: JSON.stringify(incoming) });
  storage.rejectWrite = () => true;
  assert.ok(await restoreBackup(file, storage));
  assert.deepEqual(storage.snapshot(), original);
  storage.rejectWrite = (key, value) => key === COURSE_PROGRESS_KEY && value !== original[key];
  assert.ok(await restoreBackup(file, storage));
  assert.deepEqual(storage.snapshot(), original);
  storage.rejectWrite = undefined;
  assert.equal(await restoreBackup(file, storage), null);
  const restored = decodeCourseProgress(storage.getItem(COURSE_PROGRESS_KEY));
  assert.ok(restored.generation > before.generation);
  assert.deepEqual(restored.steps, ['ethics-article']);
  assert.deepEqual(saveCourseProgress(storage, before), restored);
});

test('quota and unavailable storage return a warning and keep the pending progress', () => {
  const storage = new MemoryStorage();
  storage.rejectWrite = () => true;
  const pending = withCourseStep(emptyCourseProgress(), 'tools', 'article');
  assert.deepEqual(saveCourseProgressWithStatus(() => storage, pending), { progress: pending, status: 'unsaved' });
  assert.deepEqual(saveCourseProgressWithStatus(() => { throw new DOMException('Blocked', 'SecurityError'); }, pending),
    { progress: pending, status: 'unavailable' });
});

test('XP totals use the current catalog and educational ranks require course mastery', () => {
  const expectedPro = PRO_TRACKS.flatMap(({ lessons }) => lessons).reduce((sum, lesson) => sum + lesson.xpReward, 0)
    + PRO_LAB_TOOLS.length * 35 + 50;
  assert.equal(STANDARD_XP_MAX, 1225);
  assert.equal(PRO_XP_MAX, expectedPro);
  assert.equal(OPTIONAL_XP_MAX, expectedPro + 50 + ARENA_LEVELS.length * 15);
  assert.equal(earnedOptionalXp({ 'ai-tour-complete': 50, 'pro-lab-neural-spiral': 50 }), 100);
  assert.equal(earnedOptionalXp({ 'ai-tour-complete': 50, 'pro-lab-neural-spiral': 50 }, true), 50);
  assert.equal(getLevel(['fundamentals', 'tools', 'ethics']).name, 'AI-Literate Scholar');
  assert.notEqual(getLevel(MODULES.filter(({ id }) => id !== 'ethics').map(({ id }) => id)).name, 'Promptly Master');
  assert.equal(getLevel(MODULES.map(({ id }) => id)).name, 'Promptly Master');
});

test('judge sample is isolated, meets the Ethics threshold and restores the original snapshot', () => {
  const storage = new MemoryStorage();
  const own = withCourseStep(emptyCourseProgress(), 'future', 'article');
  saveCourseProgress(storage, own);
  storage.setItem(BONUS_XP_KEY, '{"ai-tour-complete":50}');
  loadSampleProgress(storage);
  const sample = decodeCourseProgress(storage.getItem(COURSE_PROGRESS_KEY));
  assert.equal(sample.quizzes.ethics.passed, true);
  assert.ok(sample.quizzes.ethics.score / sample.quizzes.ethics.total >= 0.8);
  assert.equal(storage.getItem(BONUS_XP_KEY), null);
  assert.equal(sample.steps.includes('future-article'), false);
  restoreOwnProgress(storage);
  const restored = decodeCourseProgress(storage.getItem(COURSE_PROGRESS_KEY));
  assert.deepEqual(restored.steps, own.steps);
  assert.ok(restored.generation > sample.generation);
  assert.equal(storage.getItem(BONUS_XP_KEY), '{"ai-tour-complete":50}');
});
