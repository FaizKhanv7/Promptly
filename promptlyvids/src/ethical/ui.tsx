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

/* ------------------------- chat + document pieces ------------------------- */
import {enter, prog} from '../lib/anim';
import {RobotIcon} from '../lib/ui';

/** Chat bubble placed by its top-left corner; it pops in exactly at `at`. */
export const Bubble: React.FC<{from: 'user' | 'ai'; at: number; x: number; y: number; w: number; size?: number; children: React.ReactNode; bg?: string; icon?: React.ReactNode}> = ({
  icon,
  from,
  at,
  x,
  y,
  w,
  size = 32,
  children,
  bg,
}) => {
  const t = useT();
  const user = from === 'user';
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, ...enter(t, at, {dy: 26, s: 0.86}), transformOrigin: user ? 'right bottom' : 'left bottom'}}>
      <div style={{display: 'flex', gap: 14, alignItems: 'flex-start', flexDirection: user ? 'row-reverse' : 'row'}}>
        <div
          style={{
            width: 64,
            height: 64,
            flex: '0 0 64px',
            borderRadius: '50%',
            border: `4px solid ${C.ink}`,
            background: user ? C.mint : C.white,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon ?? (user ? <span style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 24}}>you</span> : <RobotIcon size={34} stroke={2.2} />)}
        </div>
        <div
          style={{
            flex: 1,
            background: bg ?? (user ? C.mintSoft : C.white),
            border: `4px solid ${C.ink}`,
            borderRadius: user ? '26px 6px 26px 26px' : '6px 26px 26px 26px',
            padding: '14px 20px',
            fontFamily: FONT_UI,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.22,
            color: C.ink,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

/** Placeholder text lines that can "write themselves" left→right, one after another, starting at `writeAt`. */
export const Lines: React.FC<{w: number[]; t: number; color?: string; gap?: number; h?: number; writeAt?: number; writeDur?: number}> = ({
  w,
  t,
  color = C.grayLight,
  gap = 22,
  h = 16,
  writeAt,
  writeDur = 2,
}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap}}>
    {w.map((x, i) => {
      const per = writeDur / (w.length + 1);
      const k = writeAt === undefined ? 1 : Math.min(1, Math.max(0, (t - writeAt - i * per) / (per + 0.35)));
      return <div key={i} style={{height: h, borderRadius: h / 2, background: color, width: `${x * k}%`}} />;
    })}
  </div>
);

/** A sheet of paper with a heading and ruled lines. Children are positioned inside it. */
export const Paper: React.FC<{x: number; y: number; w: number; h: number; title?: string; children?: React.ReactNode; style?: React.CSSProperties; bg?: string}> = ({
  x,
  y,
  w,
  h,
  title,
  children,
  style,
  bg = C.white,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      background: bg,
      border: `4px solid ${C.ink}`,
      borderRadius: 18,
      boxShadow: `8px 8px 0 ${C.grayLight}`,
      boxSizing: 'border-box',
      padding: '20px 24px',
      fontFamily: FONT_UI,
      overflow: 'hidden',
      ...style,
    }}
  >
    {title ? <div style={{fontWeight: 800, fontSize: 28, color: C.inkSoft, marginBottom: 20}}>{title}</div> : null}
    {children}
  </div>
);

/** Numbered mint pin used for margin comments / flags. */
export const Pin: React.FC<{n: number | string; at: number; x: number; y: number; bg?: string; size?: number}> = ({n, at, x, y, bg = C.mint, size = 52}) => {
  const t = useT();
  const v = pop(t, at, 11, 230);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: '50%',
        background: bg,
        border: `4px solid ${C.ink}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: size * 0.52,
        transform: `scale(${Math.min(1.1, v)})`,
        opacity: Math.min(1, v * 2),
      }}
    >
      {n}
    </div>
  );
};

export const fadeIn = (t: number, at: number, dur = 0.4) => prog(t, at, dur);
