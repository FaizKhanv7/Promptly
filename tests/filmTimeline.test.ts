// Run with: npm test
// Pins down the guided tour film's timing so the picture, captions and sound
// cannot drift apart when chapters are retimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTERS, CINEMA_DURATION, FLIGHTS, IMPACTS, NARRATION, TOKEN_LIMIT, TUNNEL, WORD_LIMIT,
  buildCues, captionAt, cardOpacity, cinemaChapter, gateFor, ringPassTimes, sampleCamera,
  stationCamera, tokenRevealAt, watchedWholeCinema, wordRevealAt,
} from '../src/components/tour/film/timeline.ts';
import {
  MORPH, SHAPE_COUNT, SHAPE_OF, orbPose, shapePoint, tokenPose, wordPose,
} from '../src/components/tour/film/layout.ts';

const finite = (values: number[]) => values.every(Number.isFinite);

test('chapters are contiguous and the film runs two to three minutes', () => {
  let cursor = 0;
  for (const c of CHAPTERS) {
    assert.equal(c.at, cursor);
    cursor += c.duration;
  }
  assert.equal(cursor, CINEMA_DURATION);
  assert.ok(CINEMA_DURATION >= 120 && CINEMA_DURATION <= 180);
  assert.equal(cinemaChapter(0), 0);
  assert.equal(cinemaChapter(CINEMA_DURATION), CHAPTERS.length - 1);
  assert.equal(SHAPE_OF.length, CHAPTERS.length);
  assert.equal(MORPH.length, CHAPTERS.length);
  assert.ok(watchedWholeCinema(CHAPTERS.map((c) => c.index)));
  assert.ok(!watchedWholeCinema([0, 1, 2]));
});

test('every narration line fits its slot at a comfortable speaking pace', () => {
  const ids = new Set<string>();
  NARRATION.forEach((line, i) => {
    const chapter = CHAPTERS[line.chapter];
    assert.ok(line.start >= chapter.at && line.end <= chapter.at + chapter.duration, line.id);
    const next = NARRATION[i + 1];
    const room = (next ? next.start : CINEMA_DURATION) - line.start;
    const words = line.text.split(/\s+/).length;
    assert.ok(words / 2.6 <= room, `${line.id} needs ${(words / 2.6).toFixed(1)}s but has ${room.toFixed(1)}s`);
    assert.ok(!ids.has(line.id));
    ids.add(line.id);
    assert.equal(captionAt(line.start + 0.1), line.text);
  });
});

test('title cards only show inside their own chapter', () => {
  for (const c of CHAPTERS) {
    assert.ok(c.card[1] + 0.9 <= c.duration, c.label);
    assert.equal(cardOpacity(c.at), 0, c.label);
  }
});

test('the camera path is finite, smooth, and stays inside the layer tunnel', () => {
  let previous = sampleCamera(0);
  for (let t = 0; t <= CINEMA_DURATION; t += 0.05) {
    const pose = sampleCamera(t);
    assert.ok(finite([...pose.pos, ...pose.look, pose.fov]), `t=${t}`);
    assert.ok(pose.fov > 20 && pose.fov < 90, `fov at ${t}`);
    const step = Math.hypot(...pose.pos.map((v, i) => v - previous.pos[i]));
    assert.ok(step < 1.2, `camera jumps ${step.toFixed(2)} at t=${t.toFixed(2)}`);
    if (t >= 72 && t <= 86)
      assert.ok(Math.hypot(pose.pos[0], pose.pos[1]) < TUNNEL.radius * 0.5, `off-axis in tunnel at ${t}`);
    previous = pose;
  }
});

test('the guiding light passes every ring in order during the layers chapter', () => {
  const times = ringPassTimes();
  assert.equal(times.length, TUNNEL.rings);
  times.forEach((t, i) => {
    assert.ok(t >= CHAPTERS[5].at && t < CHAPTERS[6].at, `ring ${i} at ${t}`);
    if (i) assert.ok(t > times[i - 1]);
  });
});

test('reveals finish before their chapter ends', () => {
  assert.ok(tokenRevealAt(TOKEN_LIMIT - 1) < CHAPTERS[3].at - 2);
  assert.ok(wordRevealAt(WORD_LIMIT - 1) < CHAPTERS[7].at - 1.5);
  for (const hit of IMPACTS) assert.ok(hit > 0 && hit < CINEMA_DURATION);
});

test('sound cues are ordered, in range, and include one per token and word', () => {
  const cues = buildCues({ tokenIds: [5, 17, 902, 4410], wordCount: 9, typedChars: 22 });
  cues.forEach((cue, i) => {
    assert.ok(cue.t >= 0 && cue.t < CINEMA_DURATION);
    if (i) assert.ok(cue.t >= cues[i - 1].t);
  });
  const count = (kind: string) => cues.filter((c) => c.kind === kind).length;
  assert.equal(count('blip'), 4);
  assert.equal(count('tick'), 9);
  assert.equal(count('key'), 22);
  assert.equal(count('thud'), TUNNEL.rings);
  assert.equal(count('braam'), 2);
  assert.doesNotThrow(() => buildCues({ tokenIds: [], wordCount: 0, typedChars: 0 }));
});

test('tokens, words, the guiding light and particle shapes never produce bad positions', () => {
  for (let t = 0; t <= CINEMA_DURATION; t += 0.5) {
    for (const cols of [2, 6]) {
      for (let i = 0; i < TOKEN_LIMIT; i++) assert.ok(finite([...tokenPose(i, TOKEN_LIMIT, cols, t).pos]));
      for (let i = 0; i < WORD_LIMIT; i++) assert.ok(finite([...wordPose(i, WORD_LIMIT, cols, t).pos]));
      const orb = orbPose(t, TOKEN_LIMIT, cols);
      assert.ok(finite([...orb.pos, orb.glow]), `orb at ${t}`);
      assert.ok(finite([...orbPose(t, 0, cols).pos]), `orb with no tokens at ${t}`);
    }
  }
  for (let shape = 0; shape < SHAPE_COUNT; shape++)
    for (let k = 0; k < 400; k++) assert.ok(finite(shapePoint(shape, k, 400)), `shape ${shape}`);
  assert.equal(tokenPose(0, 4, 6, 0).visible, false);
  assert.equal(tokenPose(0, 4, 6, tokenRevealAt(0) + 2).visible, true);
});

test("flights open a gate at the place the camera used to fly to", () => {
  for (const [chapter, arrive] of Object.entries(FLIGHTS)) {
    const index = Number(chapter);
    assert.ok(arrive! > CHAPTERS[index].at && arrive! < CHAPTERS[index].at + CHAPTERS[index].duration, `chapter ${index} arrives inside itself`);
    assert.deepEqual(gateFor(index), sampleCamera(arrive!).pos);
  }
  assert.equal(gateFor(4), null, "attention plays where meaning ends, so there is no flight");
});

test("the camera waits at a place until the film reaches its arrival", () => {
  const tokens = CHAPTERS[2];
  assert.deepEqual(stationCamera(tokens.at + 0.5), sampleCamera(FLIGHTS[2]!));
  assert.deepEqual(stationCamera(FLIGHTS[2]! + 3), sampleCamera(FLIGHTS[2]! + 3));
  assert.deepEqual(stationCamera(CHAPTERS[4].at + 1), sampleCamera(CHAPTERS[4].at + 1));
});
