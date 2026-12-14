import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODULES } from '../src/data/modules.ts';
import { translate } from '../src/lib/i18n.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the homepage keeps the original hero and photo sequence before the modules', () => {
  const hero = read('src/components/HeroContent.tsx');
  assert.match(hero, /data-tour-target="hero"[\s\S]*<NewsFeedStrip \/>[\s\S]*<PhotoDrift \/>[\s\S]*id="modules"/);
  assert.equal(translate('hero.line1', 'en'), 'Understand AI.');
  assert.equal(translate('hero.line2', 'en'), 'Use it wisely.');
  assert.equal(translate('hero.line3', 'en'), 'Think critically.');
  assert.match(read('src/components/PhotoDrift.tsx'), /student-laptop\.jpg/);
});

test('the course list exposes direct launch links in curriculum order', () => {
  assert.deepEqual(MODULES.map(({ id }) => id), ['fundamentals', 'tools', 'ethics', 'real-world', 'creativity', 'future', 'sustainability']);
  const map = read('src/components/NeuralModuleMap.tsx');
  assert.match(map, /<ol aria-label="Course modules"[\s\S]*MODULES\.map\(\(module, index\)[\s\S]*\{index \+ 1\}[\s\S]*to=\{.\/modules\/\$\{module\.id\}./);
  assert.match(map, /showNetwork \? <NetworkView \/> : <CourseList \/>/);
  assert.match(map, /showNetwork, setShowNetwork\] = useState\(false\)/);
  assert.match(map, /\['creativity', 'future'\][\s\S]*\['sustainability'\]/);
});
