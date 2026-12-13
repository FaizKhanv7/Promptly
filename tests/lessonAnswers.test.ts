import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../src/data/modules.ts';
import { canonicalQuestionId, evaluateChoice, mulberry32, shuffleChoices } from '../src/lib/gameLogic.ts';
import { loadLearningEvents, normalizeLearningEvents, recordQuestionAnswer } from '../src/lib/learningEvents.ts';

test('checkpoint recording uses the canonical choice and displayed correctness for every permutation', () => {
  const entries = new Map<string, string>();
  const storage = { getItem: (key: string) => entries.get(key), setItem: (key: string, value: string) => entries.set(key, value) };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: new EventTarget() });

  try {
    for (const module of MODULES) {
      for (const section of module.steps.article.sections) {
        if (!section.checkpoint) continue;
        const question = { ...section.checkpoint, canonicalId: canonicalQuestionId(module.id, section.checkpoint.id) };
        const orders = new Set<string>();
        for (let seed = 0; seed < 512; seed++) {
          const shown = shuffleChoices(question, mulberry32(seed));
          const order = shown.choiceOrder.join(',');
          if (orders.has(order)) continue;
          orders.add(order);
          for (let displayed = 0; displayed < shown.choices.length; displayed++) {
            const canonical = question.choices.indexOf(shown.choices[displayed]);
            const expected = { canonicalIndex: canonical, correct: canonical === question.correctIndex };
            entries.clear();
            assert.deepEqual(recordQuestionAnswer('lesson', module.id, shown, displayed), expected);
            const [event] = loadLearningEvents();
            assert.equal(event.activity, question.canonicalId);
            assert.equal(event.correct, expected.correct);
            assert.equal(event.choiceIndex, expected.canonicalIndex);
            assert.equal(event.version, 2);
          }
        }
        assert.equal(orders.size, 24, question.canonicalId);
      }
    }
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage');
    Reflect.deleteProperty(globalThis, 'window');
  }
});

test('choice identity survives identical answer labels', () => {
  const shown = shuffleChoices({ choices: ['same', 'same'], correctIndex: 0 }, () => 0);
  assert.deepEqual(evaluateChoice(shown, 0), { canonicalIndex: 1, correct: false });
  assert.deepEqual(evaluateChoice(shown, 1), { canonicalIndex: 0, correct: true });
});

test('legacy checkpoint outcomes become unscored and legacy quiz IDs are scoped', () => {
  const events = normalizeLearningEvents([
    { id: 'old-check', source: 'lesson', concept: 'tools', activity: 'check-prompt', correct: false, at: '2026-12-01' },
    { id: 'old-quiz', source: 'quiz', concept: 'ethics', activity: 'B:bq1', correct: true, at: '2026-12-02' },
    { id: 'new-check', version: 2, source: 'lesson', concept: 'tools', activity: 'tools:check-prompt', correct: true, at: '2026-12-03' },
  ]);
  assert.deepEqual(events.map(({ activity, correct }) => [activity, correct]), [
    ['tools:check-prompt', null], ['ethics:B:bq1', true], ['tools:check-prompt', true],
  ]);
  assert.deepEqual(normalizeLearningEvents(events), events);
});
