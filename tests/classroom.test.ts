// Run with: npm test
// The classroom works without a server: invite links carry the class, progress codes carry a student's progress back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addReports, buildReport, completionOf, createClass, encodeReport, inviteLink, joinClass, readInvite, readReport, readReports, statusOf, summarize } from '../src/lib/classroomLocal.ts';

const cls = { ...createClass('Period 2 · Computer Science — Ms. Ruiz'), assignments: [
  { id: 'a1', kind: 'module' as const, ref: 'ethics', due: '2026-12-12T23:59:00.000Z' },
  { id: 'a2', kind: 'lab' as const, ref: 'train-a-model', due: null },
] };

test('an invite link round-trips the class name, code and assignments', () => {
  const link = inviteLink(cls, 'https://promptly.example');
  assert.match(link, /^https:\/\/promptly\.example\/join#[A-Za-z0-9_-]+$/);
  const invite = readInvite(link);
  assert.deepEqual(invite, { name: cls.name, code: cls.code, assignments: cls.assignments });
  assert.deepEqual(readInvite(link.split('#')[1]), invite);
});

test('a broken or tampered invite is refused', () => {
  const link = inviteLink(cls, 'https://x.test');
  assert.equal(readInvite(link.slice(0, -12)), null);
  assert.equal(readInvite('https://x.test/join#not-a-real-invite'), null);
  assert.equal(readInvite(''), null);
});

const events = [
  { concept: 'ethics', activity: 'eth-q1', correct: false, at: '2026-12-01T10:00:00.000Z' },
  { concept: 'ethics', activity: 'eth-q1', correct: false, at: '2026-12-01T10:01:00.000Z' },
  { concept: 'ethics', activity: 'eth-q2', correct: true, at: '2026-12-02T10:00:00.000Z' },
  { concept: 'fundamentals', activity: 'fun-q1', correct: true, at: '2026-12-03T09:00:00.000Z' },
  { concept: 'fundamentals', activity: 'card', correct: null, at: '2026-12-04T09:00:00.000Z' },
];
const report = buildReport({
  name: 'Maya Patel',
  classCode: cls.code,
  xp: 340,
  completedSteps: ['fundamentals-article', 'fundamentals-flashcards', 'fundamentals-video', 'fundamentals-game', 'fundamentals-quiz', 'ethics-article'],
  quizAttempts: { fundamentals: { score: 9, total: 10 } },
  events,
  now: new Date('2026-12-05T12:00:00.000Z'),
});

test('a progress report sums up what is saved on the student’s device', () => {
  assert.deepEqual(report.steps, { fundamentals: 5, ethics: 1 });
  assert.deepEqual(report.quiz, { fundamentals: 90 });
  assert.deepEqual(report.topics, { ethics: [1, 3], fundamentals: [1, 1] });
  assert.deepEqual(report.missed, { 'eth-q1': [2, 2] });
  assert.equal(report.lastActive, '2026-12-04T09:00:00.000Z');
  assert.equal(statusOf(report, 'fundamentals'), 'complete');
  assert.equal(statusOf(report, 'ethics'), 'in-progress');
  assert.equal(statusOf(report, 'future'), 'not-started');
  assert.equal(completionOf(report), 17);
});

test('a progress code round-trips, and is found inside a pasted message', () => {
  const code = encodeReport(report);
  assert.deepEqual(readReport(code), report);
  const found = readReports(`Hi! Promptly progress for ${cls.name} (Maya Patel): ${code}\nthanks`);
  assert.equal(found.length, 1);
  assert.equal(found[0].name, 'Maya Patel');
  assert.equal(readReport(code.slice(0, 20)), null);
});

test('pasting codes adds students, keeps the newest, and refuses other classes', () => {
  const first = addReports(cls, [report]);
  assert.deepEqual(first.results, [{ name: 'Maya Patel', outcome: 'added' }]);
  const newer = { ...report, xp: 400, sentAt: '2026-12-06T12:00:00.000Z' };
  const second = addReports(first.cls, [newer, { ...report, name: 'maya patel' }, { ...report, name: 'Leo', classCode: 'ZZZZZZ' }]);
  assert.deepEqual(second.results.map((r) => r.outcome), ['updated', 'older', 'other-class']);
  assert.equal(second.cls.students.length, 1);
  assert.equal(second.cls.students[0].xp, 400);
});

test('the class summary points at the weakest topic', () => {
  const others = ['Avery', 'Noah', 'Sofia'].map((name) => ({ ...report, name, topics: { ethics: [2, 6] as [number, number], fundamentals: [5, 6] as [number, number] } }));
  const s = summarize([report, ...others], Date.parse('2026-12-05T12:00:00.000Z'));
  assert.equal(s.count, 4);
  assert.equal(s.focus?.moduleId, 'ethics');
  assert.equal(s.focus?.reason, 'accuracy');
  assert.equal(s.hardest[0].id, 'eth-q1');
  assert.equal(s.byModule.find((m) => m.id === 'fundamentals')?.complete, 4);
});

test('joining twice updates the class instead of adding it again', () => {
  const invite = readInvite(inviteLink(cls, 'https://x.test'))!;
  const once = joinClass([], invite, 'Maya');
  assert.equal(once.already, false);
  const twice = joinClass(once.list, { ...invite, assignments: [] }, 'Maya');
  assert.equal(twice.already, true);
  assert.equal(twice.list.length, 1);
  assert.deepEqual(twice.list[0].assignments, []);
});
