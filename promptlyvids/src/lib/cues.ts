import raw from '../words.json';

export type Word = {text: string; s: number; e: number; para: number};

// Word-level timings (seconds) from CTC forced alignment of the exact script to the narration audio.
export const words: Word[] = (raw as {text: string; start: number; end: number; para: number}[]).map((w) => ({
  text: w.text,
  s: w.start / 1000,
  e: w.end / 1000,
  para: w.para,
}));

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const normWords = words.map((w) => norm(w.text));

const find = (phrase: string, nth: number): number => {
  const parts = phrase.split(/\s+/).map(norm).filter(Boolean);
  let seen = 0;
  for (let i = 0; i + parts.length <= words.length; i++) {
    if (parts.every((p, k) => normWords[i + k] === p)) {
      seen++;
      if (seen === nth) return i;
    }
  }
  throw new Error(`cue: phrase not found in narration: "${phrase}" (occurrence ${nth})`);
};

/** Index of the first word of `phrase` in the narration. */
export const idxOf = (phrase: string, nth = 1): number => find(phrase, nth);
/** Time (s) the narrator starts the k-th word (0-based) of `phrase`. */
export const cueWord = (phrase: string, k: number, nth = 1): number => words[find(phrase, nth) + k].s;

/** Time (s) the narrator starts saying `phrase` (nth occurrence). Every visual cue goes through this. */
export const cue = (phrase: string, nth = 1): number => words[find(phrase, nth)].s;
/** Time (s) the narrator finishes saying `phrase`. */
export const cueEnd = (phrase: string, nth = 1): number => {
  const n = phrase.split(/\s+/).filter(Boolean).length;
  return words[find(phrase, nth) + n - 1].e;
};

export const AUDIO_END = words[words.length - 1].e;
