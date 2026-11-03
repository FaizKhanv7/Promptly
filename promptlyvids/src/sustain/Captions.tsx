import React from 'react';
import {C, FONT_UI, H, W} from '../lib/theme';
import {map, useT} from '../lib/anim';
import {norm, words, Word} from './cues';

/* ----------------------------- caption chunking ---------------------------- */

const MAX_CHARS = 34;
const strongBreak = /[.?!;:]["”’']?$/;
const softBreak = /,["”’']?$/;
// words that read better at the START of a new caption line
const startersWithNew = new Set(['and', 'or', 'but', 'that', 'to', 'of', 'for', 'when', 'whether', 'while', 'across', 'through', 'like', 'if', 'so', 'it', 'before', 'because', 'even']);

type Chunk = {start: number; end: number; idx: number[]};

const buildChunks = (): Chunk[] => {
  // 1) clauses: split at spoken punctuation
  const clauses: number[][] = [];
  let cur: number[] = [];
  words.forEach((w, i) => {
    cur.push(i);
    if (strongBreak.test(w.text) || (softBreak.test(w.text) && cur.length >= 2)) {
      clauses.push(cur);
      cur = [];
    }
  });
  if (cur.length) clauses.push(cur);

  // 2) long clauses are split into balanced pieces, preferring natural break points
  const chunks: Chunk[] = [];
  const len = (ids: number[]) => ids.map((i) => words[i].text).join(' ').length;
  const split = (ids: number[]): number[][] => {
    if (len(ids) <= MAX_CHARS) return [ids];
    const parts = Math.ceil(len(ids) / (MAX_CHARS - 4));
    const target = len(ids) / parts;
    let best = 1,
      bestScore = Infinity;
    for (let k = 1; k < ids.length; k++) {
      const left = ids.slice(0, k);
      const right = ids.slice(k);
      let score = Math.abs(len(left) - target);
      if (startersWithNew.has(norm(words[ids[k]].text))) score -= 6;
      if (right.length === 1 && !strongBreak.test(words[right[0]].text)) score += 8;
      if (left.length === 1) score += 8;
      if (len(left) > MAX_CHARS + 2) score += 40;
      if (score < bestScore) {
        bestScore = score;
        best = k;
      }
    }
    return [...split(ids.slice(0, best)), ...split(ids.slice(best))];
  };
  clauses.forEach((c) => split(c).forEach((ids) => chunks.push({idx: ids, start: words[ids[0]].s, end: words[ids[ids.length - 1]].e})));
  return chunks;
};

const CHUNKS = buildChunks();

const CONTINUOUS = 0.55; // gap (s) under which two caption chunks count as one continuous stretch of speech
const FADE_IN = 0.12;
const isContinuous = (i: number) => i > 0 && CHUNKS[i].start - CHUNKS[i - 1].end < CONTINUOUS;

// The seven flashcard terms keep a soft-mint wash so they stand out even when not being spoken.
// `phrase` is matched in the narration; only words [from, from+len) of it are washed.
const TERMS: {phrase: string[]; from: number; len: number}[] = [
  {phrase: ['training', 'from', 'inference'], from: 0, len: 3},
  {phrase: ['carbon', 'footprint'], from: 0, len: 2},
  {phrase: ['data', 'center'], from: 0, len: 2},
  {phrase: ['datacenter'], from: 0, len: 1},
  {phrase: ['international', 'energy', 'agency'], from: 0, len: 3},
  {phrase: ['iea'], from: 0, len: 1},
  {phrase: ['the', 'size', 'of', 'a', 'model'], from: 1, len: 4},
  {phrase: ['parameters'], from: 0, len: 1},
  {phrase: ['neuromorphic', 'computing'], from: 0, len: 2},
  {phrase: ['energydelay', 'product'], from: 0, len: 2},
];
const TERM_WORDS = (() => {
  const set = new Set<number>();
  const nw = words.map((w) => norm(w.text));
  TERMS.forEach(({phrase, from, len}) => {
    for (let i = 0; i + phrase.length <= nw.length; i++)
      if (phrase.every((x, k) => nw[i + k] === x)) for (let k = from; k < from + len; k++) set.add(i + k);
  });
  return set;
})();

export const captionChunks = CHUNKS.map((c) => c.idx.map((i) => words[i].text).join(' '));

/* --------------------------------- component -------------------------------- */

const FONT_SIZE = 70;

export const Captions: React.FC = () => {
  const t = useT();
  // A chunk that follows another within CONTINUOUS seconds swaps in instantly, on the exact frame its first word starts
  // (no fade, so the caption never blinks out mid-sentence). Only a chunk that follows a pause fades in — and it is
  // fully visible by the time its first word is spoken.
  let ci = -1;
  for (let i = 0; i < CHUNKS.length; i++) {
    const lead = isContinuous(i) ? 0.005 : FADE_IN;
    if (t >= CHUNKS[i].start - lead) ci = i;
  }
  if (ci < 0) return null;
  const ch = CHUNKS[ci];
  const next = CHUNKS[ci + 1];
  const holdUntil = next && next.start - ch.end < CONTINUOUS ? next.start : ch.end + 0.3;
  if (t > holdUntil) return null;

  const enter = isContinuous(ci) ? 1 : map(t, ch.start - FADE_IN, ch.start, 0, 1);
  const exitFade = next && next.start - ch.end < CONTINUOUS ? 1 : map(t, ch.end + 0.12, holdUntil, 1, 0);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        width: W,
        top: H - 196,
        height: 150,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: Math.min(enter, exitFade),
        transform: `translateY(${(1 - enter) * 10}px)`,
        fontFamily: FONT_UI,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'nowrap',
          alignItems: 'center',
          columnGap: 14,
          padding: '16px 34px',
          background: C.white,
          border: `5px solid ${C.ink}`,
          borderRadius: 40,
          boxShadow: `0 10px 0 ${C.ink}`,
          whiteSpace: 'nowrap',
        }}
      >
        {ch.idx.map((wi, k) => {
          const w: Word = words[wi];
          const nextWordStart = k < ch.idx.length - 1 ? words[ch.idx[k + 1]].s : Infinity;
          const lit = t >= w.s - 0.005 && t < nextWordStart;
          const isTerm = TERM_WORDS.has(wi);
          return (
            <span
              key={wi}
              style={{
                display: 'inline-block',
                padding: '2px 11px',
                margin: '0 1px',
                borderRadius: 18,
                background: lit ? C.mint : isTerm ? C.mintSoft : 'transparent',
                color: C.ink,
                fontWeight: 800,
                fontSize: FONT_SIZE,
                lineHeight: 1.18,
                letterSpacing: -0.8,
                transform: lit ? 'scale(1.045)' : 'scale(1)',
                boxShadow: lit ? `0 0 0 3px ${C.ink}` : 'none',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
