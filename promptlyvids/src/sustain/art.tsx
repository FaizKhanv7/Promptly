import React from 'react';
import {C, FONT_UI} from '../lib/theme';

/** A data center: a real, low building with rack windows, rooftop cooling fans and a power pole. */
export const DataCenter: React.FC<{w: number; t: number; lit?: number; power?: boolean}> = ({w, t, lit = 1, power = true}) => {
  const h = (w * 300) / 460;
  return (
    <svg width={w} height={h} viewBox="0 0 460 300" style={{display: 'block', overflow: 'visible'}}>
      {/* ground */}
      <path d="M0 280H460" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
      {/* power pole + line */}
      {power ? (
        <g stroke={C.ink} strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M416 280V70M394 92H438M400 118H432" />
          <path d="M416 92C380 120 350 120 322 104" strokeDasharray="10 10" />
        </g>
      ) : null}
      {/* building */}
      <rect x="22" y="100" width="300" height="180" rx="10" fill={C.white} stroke={C.ink} strokeWidth="7" />
      <rect x="22" y="100" width="300" height="34" rx="10" fill={C.mintSoft} stroke={C.ink} strokeWidth="7" />
      {/* rooftop cooling fans */}
      {[0, 1, 2].map((i) => {
        const cx = 80 + i * 90;
        const a = (t * 360 * 1.4 + i * 40) % 360;
        return (
          <g key={i} transform={`translate(${cx} 78) rotate(${a})`}>
            <circle r="26" fill={C.white} stroke={C.ink} strokeWidth="6" />
            <path d="M0 0L0 -20M0 0L17 10M0 0L-17 10" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
          </g>
        );
      })}
      {/* server racks behind windows */}
      {[0, 1, 2, 3].map((r) => (
        <g key={r}>
          <rect x={48 + r * 66} y="152" width="48" height="104" rx="6" fill={C.mintSoft} stroke={C.ink} strokeWidth="5" />
          {[0, 1, 2, 3].map((k) => {
            const on = (Math.floor(t * 3) + r + k) % 3 === 0 ? 1 : 0.25;
            return (
              <g key={k}>
                <rect x={56 + r * 66} y={162 + k * 22} width="32" height="12" rx="3" fill={C.white} stroke={C.ink} strokeWidth="3" />
                <circle cx={80 + r * 66} cy={168 + k * 22} r="3.5" fill={C.mint} opacity={on * lit} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
};

/** A model drawn as a block of adjustable dials (its parameters). */
export const DialBlock: React.FC<{w: number; h: number; cols: number; rows: number; t: number; spin?: boolean; fill?: string}> = ({w, h, cols, rows, t, spin = true, fill = C.white}) => {
  const cw = w / cols;
  const ch = h / rows;
  const r = Math.min(cw, ch) * 0.34;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{display: 'block', overflow: 'visible'}}>
      {Array.from({length: cols * rows}).map((_, i) => {
        const cx = (i % cols) * cw + cw / 2;
        const cy = Math.floor(i / cols) * ch + ch / 2;
        const a = spin ? Math.sin(t * 1.3 + i * 1.7) * 70 - 20 : -20 + (i % 5) * 18;
        return (
          <g key={i} transform={`translate(${cx} ${cy})`}>
            <circle r={r} fill={fill} stroke={C.ink} strokeWidth={Math.max(3, r * 0.2)} />
            <path d={`M0 0L${Math.sin((a * Math.PI) / 180) * r * 0.8} ${-Math.cos((a * Math.PI) / 180) * r * 0.8}`} stroke={i % 4 === 0 ? C.mintDeep : C.ink} strokeWidth={Math.max(3, r * 0.22)} strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
};

/** A biological neuron: cell body, branching dendrites, a long axon and a synapse gap at the end. */
export const Neuron: React.FC<{w: number; pulse: number}> = ({w, pulse}) => {
  const h = w * 0.62;
  return (
    <svg width={w} height={h} viewBox="0 0 500 310" style={{display: 'block', overflow: 'visible'}}>
      <g fill="none" stroke={C.ink} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M120 150C80 120 50 90 30 40M120 150C70 160 40 190 18 240M120 150C100 200 90 250 70 292M120 150C110 95 120 60 130 18" />
        <path d="M200 150H370" />
        <path d="M370 150C400 150 410 120 438 118M370 150C400 150 410 190 438 196" />
      </g>
      <circle cx="160" cy="150" r="52" fill={C.mint} stroke={C.ink} strokeWidth="9" />
      <circle cx="160" cy="150" r="17" fill={C.ink} />
      {/* the signal travelling along the axon */}
      <circle cx={210 + 160 * pulse} cy="150" r="12" fill={C.white} stroke={C.ink} strokeWidth="6" opacity={pulse > 0 && pulse < 1 ? 1 : 0} />
      {/* synapse terminals */}
      <circle cx="448" cy="118" r="14" fill={C.white} stroke={C.ink} strokeWidth="7" />
      <circle cx="448" cy="196" r="14" fill={C.white} stroke={C.ink} strokeWidth="7" />
    </svg>
  );
};

/** A chip whose cores are neuron-like nodes joined by synapse-like links; pulses travel along the links. */
const NODES: [number, number][] = [
  [70, 70], [70, 170], [70, 270],
  [190, 40], [190, 120], [190, 220], [190, 300],
  [310, 70], [310, 170], [310, 270],
  [430, 120], [430, 220],
];
const LINKS: [number, number][] = [
  [0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 6],
  [3, 7], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9],
  [7, 10], [8, 10], [8, 11], [9, 11],
];
export const ChipNet: React.FC<{w: number; t: number; links?: number}> = ({w, t, links = 1}) => {
  const h = (w * 340) / 500;
  return (
    <svg width={w} height={h} viewBox="0 0 500 340" style={{display: 'block', overflow: 'visible'}}>
      {/* chip body and pins */}
      <rect x="20" y="6" width="460" height="328" rx="34" fill={C.white} stroke={C.ink} strokeWidth="9" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} stroke={C.ink} strokeWidth="8" strokeLinecap="round">
          <path d={`M${70 + i * 72} 6V-14M${70 + i * 72} 334V354`} />
        </g>
      ))}
      {LINKS.map(([a, b], i) => {
        const k = Math.min(1, Math.max(0, links * LINKS.length - i));
        const [x1, y1] = NODES[a];
        const [x2, y2] = NODES[b];
        const p = (t * 0.7 + i * 0.173) % 1;
        return (
          <g key={i} opacity={k}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
            <circle cx={x1 + (x2 - x1) * p} cy={y1 + (y2 - y1) * p} r="8" fill={C.mint} stroke={C.ink} strokeWidth="3.5" />
          </g>
        );
      })}
      {NODES.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="19" fill={i % 3 === 0 ? C.mint : C.white} stroke={C.ink} strokeWidth="6" />
      ))}
    </svg>
  );
};

export const Phone: React.FC<{w: number; h: number; children?: React.ReactNode}> = ({w, h, children}) => (
  <div style={{position: 'relative', width: w, height: h, borderRadius: w * 0.14, border: `8px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', overflow: 'hidden', fontFamily: FONT_UI}}>
    <div style={{position: 'absolute', left: '50%', top: 12, width: w * 0.28, height: 12, marginLeft: -w * 0.14, borderRadius: 6, background: C.ink}} />
    {children}
  </div>
);

/** A tiny car (side view) for the "five average cars" comparison. */
export const MiniCar: React.FC<{w: number}> = ({w}) => (
  <svg width={w} height={w * 0.5} viewBox="0 0 160 80" style={{display: 'block', overflow: 'visible'}}>
    <path d="M8 56V40a7 7 0 0 1 4.8-6.6L36 26 52 8a9 9 0 0 1 7-3.5H100a9 9 0 0 1 7.4 4L124 30l20 5a8 8 0 0 1 6 7.8V56a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill={C.white} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
    <path d="M46 28 58 13H78V28zM84 28V13H100L112 28z" fill={C.mintSoft} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
    <circle cx="38" cy="62" r="12" fill={C.ink} />
    <circle cx="38" cy="62" r="4.5" fill={C.white} />
    <circle cx="122" cy="62" r="12" fill={C.ink} />
    <circle cx="122" cy="62" r="4.5" fill={C.white} />
  </svg>
);
