import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {pop, useT} from '../lib/anim';
import {idxOf, words} from './cues';

/**
 * Kinetic text for the Practical AI video: every word pops in at the moment the narrator says it.
 * `phrase` must exist in the narration; `shown` optionally overrides the displayed text per word.
 */
export const Spoken: React.FC<{
  phrase: string;
  nth?: number;
  size: number;
  color?: string;
  highlight?: number[];
  shown?: string[];
  align?: 'center' | 'left';
  font?: 'display' | 'ui';
  weight?: number;
  style?: React.CSSProperties;
}> = ({phrase, nth = 1, size, color = C.ink, highlight = [], shown, align = 'center', font = 'display', weight, style}) => {
  const t = useT();
  const start = idxOf(phrase, nth);
  const parts = shown ?? phrase.split(/\s+/);
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: size * 0.26,
        rowGap: size * 0.05,
        fontFamily: font === 'display' ? FONT_DISPLAY : FONT_UI,
        fontWeight: weight ?? 800,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: font === 'display' ? -size * 0.015 : -size * 0.01,
        color,
        ...style,
      }}
    >
      {parts.map((p, k) => {
        const v = pop(t, words[start + k].s, 15, 190);
        const hl = highlight.includes(k);
        return (
          <span
            key={k}
            style={{
              display: 'inline-block',
              opacity: Math.min(1, v * 1.6),
              transform: `translateY(${(1 - Math.min(1, v)) * 34}px) scale(${0.86 + 0.14 * Math.min(1.08, v)})`,
              background: hl ? C.mint : 'transparent',
              padding: hl ? `0 ${size * 0.14}px` : 0,
              margin: hl ? `0 -${size * 0.06}px` : 0,
              borderRadius: size * 0.2,
            }}
          >
            {p}
          </span>
        );
      })}
    </div>
  );
};

/** Plain text revealed word by word on the narrator's words (layout stays fixed; unspoken words are invisible). */
export const Typed: React.FC<{
  phrase: string;
  nth?: number;
  shown?: string[];
  /** per-word style, given the word's offset within the phrase */
  wordStyle?: (k: number, spoken: boolean) => React.CSSProperties;
}> = ({phrase, nth = 1, shown, wordStyle}) => {
  const t = useT();
  const start = idxOf(phrase, nth);
  const parts = shown ?? phrase.split(/\s+/);
  return (
    <>
      {parts.map((p, k) => {
        const spoken = t >= words[start + k].s - 0.02;
        return (
          <span key={k} style={{opacity: spoken ? 1 : 0, ...(wordStyle ? wordStyle(k, spoken) : null)}}>
            {p}
            {k < parts.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </>
  );
};
