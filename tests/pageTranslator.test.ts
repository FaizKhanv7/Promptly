// Run with: npm test
// Page translation looks text up in the catalogs from scripts/i18n: whole
// strings first, then sentence by sentence, then templates around values.
import test from 'node:test';
import assert from 'node:assert/strict';
import { translateText, useCatalogForTests } from '../src/lib/pageTranslator.ts';

useCatalogForTests('es', {
  s: {
    'Choose an ability': 'Elige una habilidad',
    'Breach Warden is about to guard.': 'El Guardián de la Brecha va a defenderse.',
    'Nova breaks the guard.': 'Nova rompe la guardia.',
    'Charge': 'Carga',
    'First Spark': 'Primera chispa',
    'not yet earned, view criteria': 'aún no conseguida, ver requisitos',
    'Mastered': 'Dominado',
    'The Future of AI': 'El futuro de la IA',
    'modules, from what AI is to where it’s going': 'módulos, desde lo que es la IA hasta a dónde va',
  },
  t: [
    ['Question {0} of {1}', 'Pregunta {0} de {1}'],
    ['{0} of {1}', '{0} de {1}'],
    ['Joined as {0}', 'Unido como {0}'],
    ['Activity calendar for {0}', 'Calendario de actividad de {0}'],
    ['{0} suggested session{1} for your next {2} step{3}.{4}', '{0} sesiones sugeridas para tus próximos {2} pasos.{4}'],
  ],
});

test('whole strings and sentences come from the catalog, keeping the symbols around them', () => {
  assert.equal(translateText('Choose an ability'), 'Elige una habilidad');
  assert.equal(translateText('Breach Warden is about to guard. Nova breaks the guard.'), 'El Guardián de la Brecha va a defenderse. Nova rompe la guardia.');
  assert.equal(translateText('Charge:'), 'Carga:');
  assert.equal(translateText('“Choose an ability”'), '“Elige una habilidad”');
});

test('templates fill in numbers, names and words the catalog knows', () => {
  assert.equal(translateText('Question 3 of 10'), 'Pregunta 3 de 10');
  assert.equal(translateText('First Spark: not yet earned, view criteria'), 'Primera chispa: aún no conseguida, ver requisitos');
  assert.equal(translateText('Joined as Maya Patel'), 'Unido como Maya Patel');
  assert.equal(translateText('The Future of AI: Mastered'), 'El futuro de la IA: Dominado');
});

test('a figure in front of a known phrase keeps the figure', () => {
  assert.equal(translateText('7 modules, from what AI is to where it’s going'), '7 módulos, desde lo que es la IA hasta a dónde va');
  assert.equal(translateText('7 things nobody wrote down'), '7 things nobody wrote down');
  assert.equal(translateText('3 of 25'), '3 de 25');
  assert.equal(translateText('35 suggested sessions for your next 35 steps.'), '35 sesiones sugeridas para tus próximos 35 pasos.');
  assert.equal(translateText('Activity calendar for diciembre de 2026'), 'Calendario de actividad de diciembre de 2026');
});

test('a template never claims a sentence just because it shares a word', () => {
  // "{0} of {1}" used to turn these into "10% de their brain" and "more de ten".
  assert.equal(translateText('Humans only use about 10% of their brain.'), 'Humans only use about 10% of their brain.');
  assert.equal(translateText('weak spots come up more often'), 'weak spots come up more often');
  assert.equal(translateText('The Future of Work'), 'The Future of Work');
});
