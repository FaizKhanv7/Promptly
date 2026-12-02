// Single source of truth for the guided tour film: chapter timing, narration,
// the camera path and the sound cues. The picture, captions and audio all read
// from here, so they cannot drift apart. No imports: this runs in plain Node
// for the tests as well as in the browser.

export type Vec3 = [number, number, number];
type Caption = { at: number; text: string };

type ChapterSpec = {
  label: string;
  duration: number;
  /** Title-card lines. Empty means no card for this stop. */
  title: string[];
  /** Seconds into the chapter at which the title card fades in and out. */
  card: [number, number];
  /** Narration lines. Each is one caption and one optional voiceover clip. */
  captions: Caption[];
};

const SPECS: ChapterSpec[] = [
  {
    label: "The question",
    duration: 10,
    title: [],
    card: [0, 0],
    captions: [
      { at: 1.2, text: "Every answer begins the same way." },
      { at: 5.6, text: "With a question." },
    ],
  },
  {
    label: "Going in",
    duration: 8,
    title: [],
    card: [0, 0],
    captions: [
      { at: 0.6, text: "A model isn’t a brain, only loosely inspired by one." },
      { at: 5, text: "Your question is about to travel through it." },
    ],
  },
  {
    label: "Tokens",
    duration: 16,
    title: ["Your words become", "pieces."],
    card: [0.4, 4.4],
    captions: [
      { at: 1, text: "First, your words are broken into tokens." },
      { at: 5.4, text: "Tokens are small pieces of text. Each one becomes a number." },
      { at: 11.4, text: "This is your question, as the model receives it." },
    ],
  },
  {
    label: "Meaning",
    duration: 16,
    title: ["Pieces find", "their neighbors."],
    card: [0.4, 4.6],
    captions: [
      { at: 1, text: "Each token is placed in a vast space of learned meaning." },
      { at: 6.6, text: "Pieces used in similar ways end up close together." },
      { at: 11.6, text: "Nobody drew this map by hand. It was learned from text." },
    ],
  },
  {
    label: "Attention",
    duration: 18,
    title: ["Context decides", "what matters."],
    card: [0.3, 4.2],
    captions: [
      { at: 1, text: "Now the tokens look at each other." },
      { at: 5.4, text: "Attention lets each one weigh the rest and draw on the context it needs." },
      { at: 12.4, text: "The same word can mean something different in a different sentence." },
    ],
  },
  {
    label: "The layers",
    duration: 20,
    title: ["Layer after layer,", "the pattern deepens."],
    card: [0.4, 4.4],
    captions: [
      { at: 1.4, text: "Then the signal travels through the layers." },
      { at: 6, text: "Each layer mixes context with attention, then transforms it." },
      { at: 12, text: "Layer after layer, the pattern is refined." },
      { at: 16.4, text: "Until one thing remains: a prediction." },
    ],
  },
  {
    label: "A response",
    duration: 22,
    title: ["One token", "at a time."],
    card: [0.4, 4.2],
    captions: [
      { at: 1, text: "The model predicts which token is likely to come next." },
      { at: 6.2, text: "One is chosen and added to the context." },
      { at: 11, text: "Then it predicts again. And again." },
      { at: 16, text: "An answer appears, one piece at a time." },
    ],
  },
  {
    label: "The limits",
    duration: 18,
    // No card here: the statement is written in the world, over the answer itself.
    title: [],
    card: [0, 0],
    captions: [
      { at: 1, text: "But the model predicts what sounds right." },
      { at: 5.6, text: "That is not the same as what is true." },
      { at: 10.2, text: "A fluent answer can still be wrong, so check what matters." },
    ],
  },
  {
    label: "Beyond the answer",
    duration: 22,
    title: ["Now you can see", "beyond the answer."],
    card: [0.8, 7],
    captions: [
      { at: 1.6, text: "Now you have seen beyond the answer." },
      { at: 7.2, text: "Give clear context. Stay curious. Check important claims." },
      { at: 14.2, text: "There is always more to discover." },
    ],
  },
];

/** Chapters with absolute start times, derived so they can never overlap. */
export const CHAPTERS = SPECS.map((spec, index) => ({
  ...spec,
  index,
  at: SPECS.slice(0, index).reduce((sum, s) => sum + s.duration, 0),
}));
export const CINEMA_DURATION = SPECS.reduce((sum, s) => sum + s.duration, 0);
export const LAST_CHAPTER = CHAPTERS.length - 1;

export type CinemaClock = {
  time: number;
  chapter: number;
  playing: boolean;
  /** Set on a seek so the world cuts instead of gliding. Cleared by the world. */
  jump?: boolean;
};

export const cinemaChapter = (time: number) =>
  Math.max(
    0,
    CHAPTERS.findLastIndex((c) => time >= c.at),
  );

export const watchedWholeCinema = (seen: number[]) => CHAPTERS.every((c) => seen.includes(c.index));

/** A representative still moment of a chapter, used for reduced motion. */
export const heroTime = (chapter: number) => CHAPTERS[chapter].at + CHAPTERS[chapter].duration * 0.66;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number, a = 0, b = 1) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeOutBack = (x: number) => {
  const t = clamp01(x) - 1;
  return 1 + 2.7 * t * t * t + 1.7 * t * t;
};

/* ── Narration ─────────────────────────────────────────────────────────── */

/** How long a caption stays up when nothing replaces it. */
const captionHold = (text: string) => Math.max(3, text.split(/\s+/).length / 2.3 + 1.4);

/** Every narration line with its absolute time and voiceover clip id. */
export const NARRATION = CHAPTERS.flatMap((c) =>
  c.captions.map((caption, line) => {
    const next = c.captions[line + 1];
    const start = c.at + caption.at;
    const end = Math.min(next ? c.at + next.at : c.at + c.duration, start + captionHold(caption.text));
    return { id: `${c.index + 1}-${line + 1}`, chapter: c.index, start, end, text: caption.text };
  }),
);

export const captionAt = (time: number) => NARRATION.find((n) => time >= n.start && time < n.end)?.text ?? "";

/** Title-card opacity for a moment in the film. */
export function cardOpacity(time: number) {
  const c = CHAPTERS[cinemaChapter(time)];
  if (!c.title.length) return 0;
  const t = time - c.at;
  return smooth(t, c.card[0], c.card[0] + 0.9) * (1 - smooth(t, c.card[1], c.card[1] + 0.9));
}

/* ── Places ────────────────────────────────────────────────────────────── */

/** Where each part of the tour happens in the world. */
export const PLACE = {
  origin: [0, 0, 0] as Vec3,
  tokens: [0, 0, -46] as Vec3,
  galaxy: [16, 5, -96] as Vec3,
  core: [0, 0, -214] as Vec3,
};
export const TUNNEL = { z0: -130, gap: 4, rings: 14, radius: 3.6 };
export const ringZ = (i: number) => TUNNEL.z0 - i * TUNNEL.gap;

/* ── Camera path ───────────────────────────────────────────────────────── */

type Key = { t: number; pos: Vec3; look: Vec3; fov: number; tan?: "hold" | "aim" };

// One continuous flight for the whole film. A "hold" key arrives from the
// previous key and leaves straight for the next (the crash zoom). An "aim" key
// arrives already pointing at the next key (lining up with the tunnel mouth).
const KEYS: Key[] = [
  { t: 0, pos: [0, 0.1, 9.2], look: [0, 0, 0], fov: 36 },
  { t: 10, pos: [0, 0.1, 7.6], look: [0, 0, 0], fov: 36, tan: "hold" },
  { t: 10.6, pos: [0, 0.1, 3.2], look: [0, 0, 0], fov: 64 },
  { t: 12.4, pos: [0.8, 0.6, 15], look: [0, 0, 0], fov: 54 },
  { t: 18, pos: [5.5, 1.6, 12.5], look: [0, 0, 0], fov: 46 },
  { t: 22.5, pos: [-3.5, 1, -33.5], look: [0, 0, -46], fov: 46 },
  { t: 34, pos: [3.5, 1.2, -35.5], look: [0, 0, -46], fov: 42 },
  { t: 39.5, pos: [13, 15, -74], look: [16, 5, -96], fov: 54 },
  { t: 50, pos: [4, 8.5, -82], look: [16, 5, -96], fov: 48 },
  { t: 59, pos: [19.5, 6, -81], look: [16, 5, -96], fov: 44 },
  { t: 68, pos: [29, 8.5, -84], look: [16, 5, -96], fov: 46 },
  { t: 72, pos: [0, 0, -121], look: [0, 0, -140], fov: 64, tan: "aim" },
  { t: 86, pos: [0, 0, -184], look: [0, 0, -204], fov: 74 },
  { t: 88, pos: [0, 0.2, -195], look: [0, 0, -214], fov: 58 },
  { t: 92.5, pos: [-3, 0.7, -199.5], look: [0, 0.3, -214], fov: 48 },
  { t: 110, pos: [3, 0.9, -201], look: [0, 0.3, -214], fov: 45 },
  { t: 119, pos: [0.4, 0.2, -204], look: [0, 0, -214], fov: 50 },
  { t: 128, pos: [-1.6, -0.3, -205], look: [0, 0, -214], fov: 52 },
  { t: 134, pos: [0, 1, -200], look: [-3.2, 0, -214], fov: 50 },
  { t: 150, pos: [0, 2.6, -190], look: [-4.4, 0.4, -214], fov: 46 },
];

type Channel = (k: Key) => number;
const slope = (a: Key, b: Key, get: Channel) => (get(b) - get(a)) / (b.t - a.t);
/** Velocity at key `i`, as seen by the segment leaving it or arriving at it. */
const tangent = (i: number, leaving: boolean, get: Channel) => {
  const k = KEYS[i];
  const next = KEYS[i + 1];
  const prev = KEYS[i - 1];
  if (!next) return slope(prev, k, get);
  if (!prev || k.tan === "aim") return slope(k, next, get);
  if (k.tan === "hold") return leaving ? slope(k, next, get) : slope(prev, k, get);
  return slope(prev, next, get);
};
// Keeps a segment from overshooting its two keys, so a long flight never
// carries the camera past the place it is flying to.
const limit = (velocity: number, average: number) =>
  average === 0 ? 0 : Math.min(3, Math.max(0, velocity / average)) * average;
const hermite = (i: number, u: number, get: Channel) => {
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const dt = b.t - a.t;
  const average = slope(a, b, get);
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * get(a) +
    (u3 - 2 * u2 + u) * dt * limit(tangent(i, true, get), average) +
    (-2 * u3 + 3 * u2) * get(b) +
    (u3 - u2) * dt * limit(tangent(i + 1, false, get), average)
  );
};

type CameraPose = { pos: Vec3; look: Vec3; fov: number };

/** The camera's pose at any moment of the film. */
export function sampleCamera(time: number): CameraPose {
  const t = Math.min(CINEMA_DURATION, Math.max(0, time));
  const i = Math.min(KEYS.length - 2, Math.max(0, KEYS.findLastIndex((k) => t >= k.t)));
  const u = (t - KEYS[i].t) / (KEYS[i + 1].t - KEYS[i].t);
  const axis = (pick: "pos" | "look", n: number) => hermite(i, u, (k) => k[pick][n]);
  return {
    pos: [axis("pos", 0), axis("pos", 1), axis("pos", 2)],
    look: [axis("look", 0), axis("look", 1), axis("look", 2)],
    fov: hermite(i, u, (k) => k.fov),
  };
}

/* ── Flights the viewer makes ──────────────────────────────────────────── */

// Between places, the viewer flies instead of the camera. When the chapter
// before one of these ends, the film holds and a gate opens where the camera
// would have arrived; the chapter starts when the viewer reaches it. Keyed
// by chapter, valued by the film time the camera arrives at that place.
export const FLIGHTS: Partial<Record<number, number>> = { 2: 22.5, 3: 39.5, 5: 72 };

/** Where the gate in front of `chapter` stands, if the viewer flies there. */
export const gateFor = (chapter: number): Vec3 | null => {
  const arrive = FLIGHTS[chapter];
  return arrive === undefined ? null : sampleCamera(arrive).pos;
};

/** The camera's pose with the flights taken out: until the film reaches a
 *  place's arrival time, the camera waits there instead of flying in. */
export function stationCamera(time: number): CameraPose {
  const arrive = FLIGHTS[cinemaChapter(time)];
  return sampleCamera(arrive !== undefined && time < arrive ? arrive : time);
}

/* ── Beats ─────────────────────────────────────────────────────────────── */

const at = (chapter: number, offset: number) => CHAPTERS[chapter].at + offset;

/** Moments of impact: camera shake, lens flash and a shockwave. */
export const IMPACTS = [at(1, 0.6), at(7, 0.3), at(8, 0.4)];
export const impactAt = (time: number) =>
  IMPACTS.reduce((most, hit) => {
    const t = time - hit;
    return t < 0 || t > 1.6 ? most : Math.max(most, (1 - t / 1.6) ** 2);
  }, 0);

/** The prompt types itself out during the cold open. */
const TYPE_START = 1;
const typeDuration = (chars: number) => Math.min(5.6, chars * 0.075);
export const typedCount = (time: number, chars: number) =>
  Math.floor(clamp01((time - TYPE_START) / Math.max(0.01, typeDuration(chars))) * chars);

export const TOKEN_LIMIT = 12;
export const SHATTER_AT = at(2, 4.6);
export const tokenRevealAt = (i: number) => at(2, 5.2 + i * 0.5);

/** Enough for a whole short answer: the tour asks the model for at most 40 words. */
export const WORD_LIMIT = 42;
export const WORD_STEP = 0.36;
export const wordRevealAt = (i: number) => at(6, 4.6 + i * WORD_STEP);

/** Attention moves from token to token; each move gets a tonal swell. */
const FOCUS_START = at(4, 1.5);
const FOCUS_STEP = 2.6;
export function attentionFocus(time: number, count: number) {
  if (count < 2 || time < FOCUS_START || time >= CHAPTERS[5].at) return -1;
  const k = Math.floor((time - FOCUS_START) / FOCUS_STEP);
  return count % 5 === 0 ? k % count : (k * 5 + 1) % count;
}

/** The guiding light flies this far ahead of the camera while traveling. */
export const ORB_LEAD = 1.1;
/** Stretches of the film where the light leads the camera between places. */
export const TRANSITS: [number, number][] = [
  [18, 22.5],
  [34, 39.5],
  [68, 89],
];

/* ── Sound cues ────────────────────────────────────────────────────────── */

type CueKind =
  | "heart"
  | "key"
  | "riser"
  | "braam"
  | "whoosh"
  | "shatter"
  | "blip"
  | "shimmer"
  | "swell"
  | "thud"
  | "tick"
  | "glitch"
  | "resolve";

export type Cue = { t: number; kind: CueKind; dur?: number; pitch?: number };

/** When the guiding light passes each ring of the layer tunnel. */
export function ringPassTimes() {
  const times: number[] = [];
  let ring = 0;
  for (let t = 68; t < 90 && ring < TUNNEL.rings; t += 0.02) {
    if (sampleCamera(t + ORB_LEAD).pos[2] <= ringZ(ring)) {
      times.push(t);
      ring += 1;
    }
  }
  return times;
}

/** Every sound-design cue for one viewing, in time order. */
export function buildCues(input: { tokenIds: number[]; wordCount: number; typedChars: number }): Cue[] {
  const cues: Cue[] = [];
  for (let t = 0.5; t < 9.6; t += 1.25) cues.push({ t, kind: "heart" });
  const typing = typeDuration(input.typedChars);
  for (let i = 0; i < input.typedChars; i++)
    cues.push({ t: TYPE_START + (i / input.typedChars) * typing, kind: "key", pitch: i % 5 });

  cues.push({ t: at(1, -2.2), kind: "riser", dur: 2.7 });
  cues.push({ t: IMPACTS[0], kind: "braam" });
  cues.push({ t: at(2, 0.3), kind: "whoosh" });
  cues.push({ t: SHATTER_AT, kind: "shatter" });
  input.tokenIds.forEach((id, i) => cues.push({ t: tokenRevealAt(i), kind: "blip", pitch: id % 10 }));

  cues.push({ t: at(3, 0.3), kind: "whoosh" });
  cues.push({ t: at(3, 2.4), kind: "shimmer" });
  cues.push({ t: at(4, 0.4), kind: "shimmer" });
  for (let k = 0; FOCUS_START + k * FOCUS_STEP < CHAPTERS[5].at - 0.8; k++)
    cues.push({ t: FOCUS_START + k * FOCUS_STEP, kind: "swell", pitch: k });

  cues.push({ t: at(5, -2), kind: "riser", dur: 2.3 });
  cues.push({ t: at(5, 0.3), kind: "whoosh" });
  ringPassTimes().forEach((t, i) => cues.push({ t, kind: "thud", pitch: i }));
  cues.push({ t: at(6, -3.6), kind: "riser", dur: 3.2 });
  cues.push({ t: at(6, -0.3), kind: "whoosh" });

  for (let i = 0; i < input.wordCount; i++) cues.push({ t: wordRevealAt(i), kind: "tick", pitch: i % 7 });

  cues.push({ t: IMPACTS[1], kind: "glitch", dur: 0.7 });
  cues.push({ t: at(7, 4.1), kind: "glitch", dur: 0.3 });
  cues.push({ t: at(7, 8.7), kind: "glitch", dur: 0.25 });
  cues.push({ t: at(8, -2.4), kind: "riser", dur: 2.7 });
  cues.push({ t: IMPACTS[2], kind: "braam" });
  cues.push({ t: at(8, 1), kind: "resolve" });
  cues.push({ t: at(8, 12), kind: "shimmer" });

  return cues.filter((c) => c.t >= 0 && c.t < CINEMA_DURATION).sort((a, b) => a.t - b.t);
}
