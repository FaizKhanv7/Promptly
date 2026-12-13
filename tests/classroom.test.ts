// Run with: npm test
// The classroom works without a server: invite links carry the class, progress codes carry a student's progress back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../src/data/modules.ts';
import { getModuleQuestions, getQuestions } from '../src/lib/gameBanks.ts';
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
  learnerId: 'maya-id',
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
  assert.deepEqual(report.questionCounts, {
    'ethics:eth-q1': [2, 2], 'ethics:eth-q2': [0, 1], 'fundamentals:fun-q1': [0, 1],
  });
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
  assert.equal(s.hardest[0].id, 'ethics:eth-q1');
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

test('class insights include correct-only students in the denominator', () => {
  const students = [false, true, true].map((correct, index) => buildReport({
    ...report,
    learnerId: `student-${index}`,
    completedSteps: [],
    quizAttempts: {},
    events: [{ concept: 'ethics', activity: 'ethics:q1', correct, at: report.sentAt }],
  }));
  const roundTripped = students.map((student) => readReport(encodeReport(student))!);
  assert.deepEqual(summarize(roundTripped).hardest, [
    { id: 'ethics:q1', missed: 1, answered: 3, students: 1, share: 33 },
  ]);
});

test('all 56 primary questions have distinct IDs and resolve to their own prompts', () => {
  const primary = MODULES.flatMap((module) => getQuestions(module, 'A'));
  assert.equal(primary.length, 56);
  assert.equal(new Set(primary.map((q) => q.canonicalId)).size, 56);
  const labels = new Map(MODULES.flatMap(getModuleQuestions).map((q) => [q.canonicalId, q.prompt]));
  for (const question of primary) assert.equal(labels.get(question.canonicalId), question.prompt);
  assert.notEqual(labels.get('ethics:q1'), labels.get('sustainability:q1'));
});

test('Alex and ALEX remain distinct and reports update by learner ID after a rename', () => {
  const alex = { ...report, learnerId: 'first-alex', name: 'Alex' };
  const upperAlex = { ...report, learnerId: 'second-alex', name: 'ALEX' };
  const initial = addReports(cls, [alex, upperAlex].map((student) => readReport(encodeReport(student))!));
  assert.equal(initial.cls.students.length, 2);
  const changed = addReports(initial.cls, [{ ...alex, name: 'ALEX', xp: 800 }]);
  assert.equal(changed.cls.students.length, 2);
  assert.equal(changed.cls.students.find((student) => student.learnerId === alex.learnerId)?.xp, 800);
  assert.equal(changed.cls.students.find((student) => student.learnerId === upperAlex.learnerId)?.xp, report.xp);
});

test('legacy reports keep progress and quarantine classroom analytics', () => {
  const packed = Buffer.from(JSON.stringify({
    v: 1, c: cls.code, n: 'Alex', x: 100, s: { ethics: 3 }, q: { ethics: 80 },
    t: { ethics: [0, 2] }, m: { q1: [2, 2] }, at: report.sentAt,
  })).toString('base64url');
  const legacy = readReport(`PR1.${packed}`)!;
  assert.equal(legacy.steps.ethics, 3);
  assert.equal(legacy.quiz.ethics, 80);
  assert.deepEqual(legacy.topics, {});
  assert.deepEqual(legacy.questionCounts, {});
});

test('reports retain the full supported question history through a pasted code', () => {
  const events = Array.from({ length: 200 }, (_, i) => ({
    concept: 'ethics', activity: `ethics:${String(i).padStart(113, 'q')}`, correct: true, at: report.sentAt,
  }));
  const full = buildReport({ ...report, completedSteps: [], quizAttempts: {}, events });
  assert.equal(Object.keys(full.questionCounts).length, 200);
  assert.deepEqual(readReports(`Progress: ${encodeReport(full)}`), [full]);
});
