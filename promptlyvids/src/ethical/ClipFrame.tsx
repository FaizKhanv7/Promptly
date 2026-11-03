import React from 'react';
import {C, FONT_UI} from '../lib/theme';
import {useT} from '../lib/anim';

/**
 * A deliberately generic, diagrammatic "video clip": a plain silhouette (no face, no real person), a waveform and a play/pause button.
 * It is always tagged as a fictional example so it can never be mistaken for real footage.
 */
export const ClipFrame: React.FC<{w: number; h: number; paused?: boolean; tag?: string; dim?: number; style?: React.CSSProperties}> = ({w, h, paused, tag = 'fictional example', dim = 0, style}) => {
  const t = useT();
  const bars = Array.from({length: 28}, (_, i) => {
    const base = 0.35 + 0.5 * Math.abs(Math.sin(i * 1.7 + 0.8));
    return paused ? base * 0.5 : base * (0.55 + 0.45 * Math.abs(Math.sin(t * 5 + i * 0.9)));
  });
  const cx = w / 2;
  return (
    <div style={{position: 'relative', width: w, height: h, border: `5px solid ${C.ink}`, borderRadius: 24, overflow: 'hidden', background: `linear-gradient(180deg, ${C.mintSoft}, ${C.white} 90%)`, boxSizing: 'border-box', ...style}}>
      <svg width={w - 10} height={h - 10} viewBox={`0 0 ${w - 10} ${h - 10}`} style={{position: 'absolute', left: 0, top: 0}}>
        {/* generic silhouette: no features, not a portrait of anyone */}
        <circle cx={cx - 5} cy={h * 0.36} r={h * 0.15} fill="#CBD3CF" stroke={C.ink} strokeWidth={4} strokeDasharray="10 8" />
        <path d={`M ${cx - 5 - h * 0.3} ${h * 0.82} Q ${cx - 5 - h * 0.3} ${h * 0.56} ${cx - 5} ${h * 0.56} Q ${cx - 5 + h * 0.3} ${h * 0.56} ${cx - 5 + h * 0.3} ${h * 0.82} Z`} fill="#CBD3CF" stroke={C.ink} strokeWidth={4} strokeDasharray="10 8" />
        {/* waveform */}
        {bars.map((b, i) => (
          <rect key={i} x={(w - 10) * 0.12 + i * ((w - 10) * 0.76 / 28)} y={h - 44 - b * 26} width={(w - 10) * 0.76 / 28 - 5} height={b * 26} rx={3} fill={C.ink} opacity={0.85} />
        ))}
      </svg>
      {/* play / pause */}
      <div style={{position: 'absolute', left: 34, top: '46%', width: h * 0.26, height: h * 0.26, marginTop: -h * 0.13, borderRadius: '50%', background: paused ? C.ink : C.white, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
        {paused ? (
          <svg width={h * 0.14} height={h * 0.14} viewBox="0 0 24 24">
            <rect x="4" y="3" width="6" height="18" rx="1.6" fill={C.white} />
            <rect x="14" y="3" width="6" height="18" rx="1.6" fill={C.white} />
          </svg>
        ) : (
          <svg width={h * 0.14} height={h * 0.14} viewBox="0 0 24 24">
            <path d="M6 3.5l15 8.5-15 8.5z" fill={C.ink} />
          </svg>
        )}
      </div>
      <div style={{position: 'absolute', left: 16, top: 14, padding: '4px 14px', borderRadius: 999, border: `3px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 22, letterSpacing: 0.4}}>{tag}</div>
      <div style={{position: 'absolute', inset: 0, background: C.white, opacity: dim}} />
    </div>
  );
};
