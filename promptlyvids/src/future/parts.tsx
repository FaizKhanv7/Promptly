import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {pop, useT} from '../lib/anim';
import {At, Sticker} from '../lib/ui';
import {BookIcon} from './icons';

/** Dashed empty slot that waits for its spoken word, then is replaced by the real thing. */
export const Slot: React.FC<{x: number; y: number; w: number; h: number; at: number; radius?: number}> = ({x, y, w, h, at, radius = 34}) => {
  const t = useT();
  const v = pop(t, at, 13, 190);
  return <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: radius, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, v)}} />;
};

/** Big mint term pill, popped in on the narrator's word. */
export const TermPill: React.FC<{x: number; y: number; at: number; size?: number; children: React.ReactNode}> = ({x, y, at, size = 72, children}) => {
  const t = useT();
  const v = pop(t, at, 12, 200);
  return (
    <At x={x} y={y} style={{opacity: Math.min(1, v * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, v)})`}}>
      <div style={{padding: '8px 46px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: size, letterSpacing: -1, whiteSpace: 'nowrap'}}>{children}</div>
    </At>
  );
};

/** A small "source note": brief, sourced detail that the narration does not say aloud. */
export const SourceNote: React.FC<{x: number; y: number; at: number; children: React.ReactNode; source: string; w?: number}> = ({x, y, at, children, source, w = 760}) => {
  const t = useT();
  const v = pop(t, at, 12, 210);
  return (
    <At x={x} y={y} style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 20}px)`}}>
      <div style={{width: w, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-start', gap: 18, padding: '14px 26px', background: C.white, border: `5px solid ${C.ink}`, borderRadius: 26, fontFamily: FONT_UI}}>
        <div style={{flex: '0 0 auto', marginTop: 2}}>
          <BookIcon size={48} stroke={2.4} />
        </div>
        <div style={{fontWeight: 800, fontSize: 38, lineHeight: 1.16}}>
          <span style={{background: C.mintSoft, borderRadius: 12, padding: '0 14px', marginRight: 14, fontSize: 30}}>source note</span>
          {children}
          <div style={{fontWeight: 700, fontSize: 29, color: C.inkSoft, marginTop: 6}}>{source}</div>
        </div>
      </div>
    </At>
  );
};

export const Tag: React.FC<{at: number; x: number; y: number; size?: number; bg?: string; rotate?: number; children: React.ReactNode}> = ({at, x, y, size = 36, bg = C.white, rotate = 0, children}) => {
  const t = useT();
  const v = pop(t, at, 11, 230);
  return (
    <At x={x} y={y} opacity={Math.min(1, v * 2)} scale={Math.min(1.05, v)} rotate={rotate}>
      <Sticker size={size} bg={bg}>
        {children}
      </Sticker>
    </At>
  );
};
