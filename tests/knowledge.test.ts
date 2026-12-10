import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../src/data/modules.ts';
import {
  STUDY_TOTAL,
  knowsDefinition,
  knowsQuestion,
  newlyAskable,
  nextStudy,
  pipAdvice,
  studiedCount,
  studyLock,
  type Learned,
} from '../src/arena/lib/knowledge.ts';

const all: Learned = Object.fromEntries(MODULES.map((m) => [m.id, { article: true, flashcards: true, video: true }]));
const first = MODULES[0].id;
const second = MODULES[1].id;

test('the study count covers every book, video and flashcard deck', () => {
  assert.equal(studiedCount({}), 0);
  assert.equal(studiedCount({ [first]: { article: true, video: true } }), 2);
  assert.equal(studiedCount(all), STUDY_TOTAL);
  assert.equal(STUDY_TOTAL, MODULES.length * 3);
});

test('a drifter only asks what you studied: the book opens easy and medium, the video adds hard, the deck adds terms', () => {
  const read: Learned = { [first]: { article: true } };
  assert.equal(knowsQuestion({ topic: first, difficulty: 'easy' }, read), true);
  assert.equal(knowsQuestion({ topic: first, difficulty: 'medium' }, read), true);
  assert.equal(knowsQuestion({ topic: first, difficulty: 'hard' }, read), false);
  assert.equal(knowsQuestion({ topic: first, difficulty: 'hard' }, { [first]: { article: true, video: true } }), true);
  assert.equal(knowsQuestion({ topic: second, difficulty: 'easy' }, read), false, 'another module stays off limits');
  assert.equal(knowsQuestion({ topic: first, difficulty: 'easy' }, { [first]: { video: true } }), false, 'the video alone is not enough');
  assert.equal(knowsDefinition({ topic: first }, read), false);
  assert.equal(knowsDefinition({ topic: first }, { [first]: { flashcards: true } }), true);
});

test('drifters wait until the first book is read, then fight', () => {
  assert.match(studyLock({}) ?? '', /Library/);
  assert.match(studyLock({ [first]: { video: true, flashcards: true } }) ?? '', /Library/, 'only a book gives them questions');
  assert.equal(studyLock({ [first]: { article: true } }), null);
});

test('the Library says what drifters can newly ask about', () => {
  assert.deepEqual(newlyAskable({}, { [first]: { article: true } }), [`questions on ${MODULES[0].title}`]);
  assert.deepEqual(newlyAskable({ [first]: { article: true } }, { [first]: { article: true, video: true } }), [`harder ${MODULES[0].title} questions`]);
  assert.deepEqual(newlyAskable({}, { [first]: { flashcards: true } }), [`${MODULES[0].title} terms`]);
  assert.deepEqual(newlyAskable(all, all), []);
});

test('Pip sends a new player to the first book, then says what drifters can ask', () => {
  assert.deepEqual(nextStudy({}), { moduleId: first, step: 'article' });
  assert.deepEqual(nextStudy({ [first]: { article: true } }), { moduleId: first, step: 'flashcards' });
  assert.equal(nextStudy(all), null);
  assert.deepEqual(pipAdvice({}, {}).target, { moduleId: first, step: 'article' });
  assert.match(pipAdvice({ [first]: { article: true } }, {}).text, new RegExp(`ask you about ${MODULES[0].title}`));
});

test('Pip points at a studied module the player keeps missing', () => {
  const learned: Learned = { [first]: { article: true, flashcards: true, video: true }, [second]: { article: true } };
  const advice = pipAdvice(learned, { [first]: { right: 1, total: 5 } });
  assert.match(advice.text, new RegExp(MODULES[0].title));
  assert.equal(advice.target?.moduleId, first);
});
