// Scenery props for the Data Field: lamps, relay towers, planters, billboards,
// solar arrays, data centers, greenhouses and ruins. All static inline SVG
// (no animation), sized from the tile size so they scale with the camera.

import { SPRITES_ON } from '../sprites/flag';
import { hasSprite, spriteLeft } from '../sprites/manifest';
import { TILE } from '../sprites/scale';
import Sprite from '../sprites/Sprite';
import type { Prop } from '../world/map';

const OUT = '#26322C';
const LED = '#5BE08A';

function wrap(text: string, max = 11): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if ((line + ' ' + word).trim().length > max && line) {
      lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function Lamp({ T }: { T: number }) {
  return (
    <>
      {/* soft pool of light on the ground */}
      <div className="absolute rounded-[50%]" style={{ left: T * 0.5 - T * 0.95, bottom: -T * 0.18, width: T * 1.9, height: T * 0.7, background: 'radial-gradient(ellipse, rgba(91,224,138,0.38), rgba(91,224,138,0) 68%)' }} aria-hidden="true" />
      <svg viewBox="0 0 32 88" width={T * 0.8} height={T * 2.2} className="absolute bottom-0" style={{ left: T * 0.1 }} aria-hidden="true">
        <rect x="8" y="78" width="16" height="7" rx="2" fill="#33433C" stroke={OUT} strokeWidth="2.5" />
        <rect x="13.5" y="22" width="5" height="58" fill="#46584F" stroke={OUT} strokeWidth="2.2" />
        <circle cx="16" cy="18" r="15" fill={LED} opacity="0.16" />
        <rect x="5" y="6" width="22" height="15" rx="4" fill="#33433C" stroke={OUT} strokeWidth="2.5" />
        <rect x="8" y="13" width="16" height="6" rx="2" fill="#D9FFE8" />
        <rect x="7" y="8" width="18" height="3" rx="1.5" fill="#5C6B64" />
      </svg>
    </>
  );
}

function Relay({ T }: { T: number }) {
  return (
    <svg viewBox="0 0 40 80" width={T} height={T * 2} className="absolute bottom-0 left-0" aria-hidden="true">
      <path d="M20 22 L9 76 M20 22 L31 76 M12 58 H28 M15 42 H25 M8 76 H32" stroke={OUT} strokeWidth="3" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M20 22 L9 76 M20 22 L31 76" stroke="#8FA89A" strokeWidth="1" fill="none" />
      <g transform="rotate(-28 20 18)">
        <path d="M6 18 Q20 34 34 18 Z" fill="#E9F2EE" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="20" y1="14" x2="20" y2="4" stroke={OUT} strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <circle cx="20" cy="22" r="3" fill={OUT} />
      <circle cx="31" cy="6" r="3.4" fill="#F26B5E" stroke={OUT} strokeWidth="1.8" />
    </svg>
  );
}

function Planter({ T }: { T: number }) {
  return (
    <svg viewBox="0 0 40 40" width={T * 0.95} height={T * 0.95} className="absolute bottom-0" style={{ left: T * 0.025 }} aria-hidden="true">
      <ellipse cx="20" cy="36" rx="14" ry="3" fill="#241C18" opacity="0.14" />
      <path d="M8 24 L12 36 H28 L32 24 Z" fill="#46584F" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="7" y="21" width="26" height="5" rx="2" fill="#5C6B64" stroke={OUT} strokeWidth="2" />
      {[[13, 12, 6], [20, 7, 7], [27, 13, 5.5]].map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <line x1={x} y1={y + r} x2={x} y2="21" stroke="#2E8F57" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx={x} cy={y} r={r} fill="#6BEF9E" stroke={OUT} strokeWidth="1.8" />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="#D9FFE8" />
        </g>
      ))}
    </svg>
  );
}

function Billboard({ T, text = '' }: { T: number; text?: string }) {
  const lines = wrap(text, 11);
  return (
    <svg viewBox="0 0 80 76" width={T * 2} height={T * 1.9} className="absolute bottom-0 left-0" role="img" aria-label={`Billboard: ${text}`}>
      <rect x="14" y="40" width="5" height="34" fill="#46584F" stroke={OUT} strokeWidth="2.2" />
      <rect x="61" y="40" width="5" height="34" fill="#46584F" stroke={OUT} strokeWidth="2.2" />
      <rect x="4" y="3" width="72" height="40" rx="5" fill="#0F1F18" stroke={OUT} strokeWidth="3" />
      <rect x="7" y="6" width="66" height="34" rx="3" fill="none" stroke={LED} strokeWidth="1.4" opacity="0.9" />
      {lines.map((l, i) => (
        <text key={i} x="40" y={lines.length > 3 ? 14 + i * 8 : lines.length === 3 ? 16 + i * 9 : 20 + i * 11} textAnchor="middle" fontSize="7.4" fontWeight="800" fill="#8CF5B4">
          {l}
        </text>
      ))}
      <circle cx="10" cy="46" r="1.6" fill={LED} />
      <circle cx="70" cy="46" r="1.6" fill={LED} />
    </svg>
  );
}

function Solar({ T }: { T: number }) {
  return (
    <svg viewBox="0 0 120 84" width={T * 3} height={T * 2.1} className="absolute bottom-0 left-0" aria-hidden="true">
      <rect x="4" y="68" width="112" height="9" rx="3" fill="#8FA89A" stroke={OUT} strokeWidth="2.5" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${6 + i * 37} 0)`}>
          <line x1="16" y1="68" x2="16" y2="58" stroke={OUT} strokeWidth="3" />
          <line x1="24" y1="68" x2="24" y2="58" stroke={OUT} strokeWidth="3" />
          <path d="M2 58 L10 14 H40 L32 58 Z" fill="#14402F" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M6 36 H36 M4 47 H34 M13 14 L7 58 M21 14 L16 58 M30 14 L26 58" stroke="#5BE08A" strokeWidth="1" opacity="0.7" />
          <path d="M10 14 L18 14 L12 36 L5 36 Z" fill="#FFFFFF" opacity="0.14" />
        </g>
      ))}
    </svg>
  );
}

function DataCenter({ T }: { T: number }) {
  return (
    <svg viewBox="0 0 160 148" width={T * 4} height={T * 3.7} className="absolute bottom-0 left-0" aria-hidden="true">
      <rect x="6" y="44" width="148" height="98" rx="5" fill="#EDF5F1" stroke={OUT} strokeWidth="3" />
      <rect x="6" y="44" width="148" height="14" fill="#5BE08A" stroke={OUT} strokeWidth="3" />
      {[0, 1].map((r) =>
        [0, 1, 2, 3, 4, 5].map((c) => (
          <g key={`${r}-${c}`}>
            <rect x={16 + c * 22} y={68 + r * 22} width="17" height="14" rx="2" fill="#26322C" />
            <line x1={19 + c * 22} y1={73 + r * 22} x2={30 + c * 22} y2={73 + r * 22} stroke="#5C6B64" strokeWidth="1.4" />
            <line x1={19 + c * 22} y1={77 + r * 22} x2={30 + c * 22} y2={77 + r * 22} stroke="#5C6B64" strokeWidth="1.4" />
            <circle cx={30 + c * 22} cy={71 + r * 22} r="1.5" fill={(r + c) % 3 === 0 ? '#F2C94C' : LED} />
          </g>
        )),
      )}
      <rect x="62" y="112" width="36" height="30" rx="3" fill="#2F3B36" stroke={OUT} strokeWidth="2.6" />
      <line x1="80" y1="112" x2="80" y2="142" stroke={LED} strokeWidth="1.6" />
      <rect x="54" y="20" width="52" height="24" rx="4" fill="#26322C" stroke={OUT} strokeWidth="3" />
      <text x="80" y="37" textAnchor="middle" fontSize="13" fontWeight="800" fill="#5BE08A">DATA</text>
      {[30, 130].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="30" r="13" fill="#DDE8E2" stroke={OUT} strokeWidth="2.6" />
          <path d={`M${cx - 9} 30 H${cx + 9} M${cx} 21 V39 M${cx - 6} 24 L${cx + 6} 36 M${cx + 6} 24 L${cx - 6} 36`} stroke="#5C6B64" strokeWidth="1.6" />
          <circle cx={cx} cy="30" r="2.6" fill={OUT} />
        </g>
      ))}
    </svg>
  );
}

function Greenhouse({ T }: { T: number }) {
  return (
    <svg viewBox="0 0 120 96" width={T * 3} height={T * 2.4} className="absolute bottom-0 left-0" aria-hidden="true">
      <rect x="6" y="70" width="108" height="18" rx="3" fill="#8FA89A" stroke={OUT} strokeWidth="2.8" />
      <path d="M8 72 V46 Q8 14 60 8 Q112 14 112 46 V72 Z" fill="#CFF3DD" fillOpacity="0.7" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 72 V22 M60 72 V8 M84 72 V22 M8 52 H112 M12 32 Q60 24 108 32" stroke={OUT} strokeWidth="1.8" fill="none" opacity="0.6" />
      {[[22, 60, 9], [42, 56, 11], [60, 52, 12], [80, 56, 11], [98, 60, 9]].map(([x, y, r]) => (
        <g key={`${x}`}>
          <line x1={x} y1={y + r} x2={x} y2="72" stroke="#2E8F57" strokeWidth="3" strokeLinecap="round" />
          <circle cx={x} cy={y} r={r} fill="#5BE08A" stroke={OUT} strokeWidth="2" />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="#D9FFE8" />
        </g>
      ))}
      <rect x="50" y="62" width="20" height="26" rx="2" fill="#E9F5EE" fillOpacity="0.8" stroke={OUT} strokeWidth="2.4" />
      <path d="M14 20 Q22 12 30 18" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
    </svg>
  );
}

function Ruin({ T }: { T: number }) {
  return (
    <svg viewBox="0 0 80 88" width={T * 2} height={T * 2.2} className="absolute bottom-0 left-0" aria-hidden="true">
      <ellipse cx="40" cy="82" rx="34" ry="6" fill="#241C18" opacity="0.18" />
      <path d="M8 80 V34 L18 28 L26 36 L36 20 L46 30 L56 22 L66 34 V80 Z" fill="#46584F" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 36 L30 52 L24 64 M46 30 L42 48 L50 60" stroke="#26322C" strokeWidth="2" fill="none" strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="14" y={44 + i * 11} width="22" height="8" rx="1.5" fill="#33433C" stroke={OUT} strokeWidth="1.6" />
          <circle cx="18" cy={48 + i * 11} r="1.5" fill={i === 1 ? '#F26B5E' : '#6B7A72'} />
        </g>
      ))}
      <path d="M52 68 L72 56 L76 72 L56 80 Z" fill="#5C6B64" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="58" cy="74" r="2" fill="#F26B5E" />
      <path d="M10 66 Q20 58 30 64" stroke="#1B2420" strokeWidth="3" fill="none" opacity="0.35" strokeLinecap="round" />
    </svg>
  );
}

function PropSvg({ prop, T }: { prop: Prop; T: number }) {
  switch (prop.kind) {
    case 'lamp': return <Lamp T={T} />;
    case 'relay': return <Relay T={T} />;
    case 'planter': return <Planter T={T} />;
    case 'billboard': return <Billboard T={T} text={prop.text} />;
    case 'solar': return <Solar T={T} />;
    case 'datacenter': return <DataCenter T={T} />;
    case 'greenhouse': return <Greenhouse T={T} />;
    default: return <Ruin T={T} />;
  }
}

/** Living details on top of the still prop art, placed as fractions of the sprite so they follow its size: a flickering lantern flame, drifting
 *  steam and smoke, and a slow shine on crystals, towers and gates. Each starts on its own beat so a row of lamps never flickers together. */
type Fx = { type: 'flame' | 'puff' | 'shine'; x: number; y: number; w: number; h: number; color?: string };
const FX: Record<string, Fx[]> = {
  lamp: [
    { type: 'shine', x: 0.68, y: 0.4, w: 1.1, h: 0.6, color: 'rgba(255,170,70,0.38)' },        // warm light thrown by the lantern, behind the sprite
  ],
  vent: [{ type: 'puff', x: 0.5, y: 0.1, w: 0.22, h: 0.18 }, { type: 'puff', x: 0.42, y: 0.1, w: 0.18, h: 0.14 }, { type: 'puff', x: 0.58, y: 0.1, w: 0.2, h: 0.16 }],
  pumphouse: [{ type: 'puff', x: 0.78, y: 0.08, w: 0.1, h: 0.16 }, { type: 'puff', x: 0.82, y: 0.08, w: 0.08, h: 0.14 }],
  foundry: [{ type: 'puff', x: 0.72, y: 0.04, w: 0.1, h: 0.14, color: 'rgba(90,80,86,0.8)' }, { type: 'puff', x: 0.76, y: 0.04, w: 0.08, h: 0.12, color: 'rgba(90,80,86,0.8)' }, { type: 'shine', x: 0.5, y: 0.7, w: 0.5, h: 0.3, color: 'rgba(255,120,40,0.45)' }],
  reactor: [{ type: 'shine', x: 0.5, y: 0.5, w: 0.5, h: 0.4, color: 'rgba(110,255,220,0.55)' }],
  pylonlive: [{ type: 'shine', x: 0.5, y: 0.12, w: 0.9, h: 0.2, color: 'rgba(120,230,255,0.7)' }],
  icetowera: [{ type: 'shine', x: 0.5, y: 0.18, w: 0.4, h: 0.2, color: 'rgba(170,230,255,0.7)' }],
  icetowerb: [{ type: 'shine', x: 0.5, y: 0.18, w: 0.4, h: 0.2, color: 'rgba(170,230,255,0.7)' }],
  icetowerc: [{ type: 'shine', x: 0.5, y: 0.18, w: 0.4, h: 0.2, color: 'rgba(170,230,255,0.7)' }],
  sanctumgate: [{ type: 'shine', x: 0.5, y: 0.4, w: 0.4, h: 0.4, color: 'rgba(200,150,255,0.5)' }],
  relay: [{ type: 'shine', x: 0.5, y: 0.08, w: 0.6, h: 0.1, color: 'rgba(255,110,100,0.6)' }],
};

function PropFx({ kind, seed, k }: { kind: string; seed: number; k: number }) {
  const list = FX[kind];
  if (!list) return null;
  const u = Math.max(1, Math.round(k));
  return (
    <>
      {list.map((f, i) => {
        const delay = `${-(((seed * 37 + i * 211) % 1700) | 0)}ms`;
        const box = { left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%`, transform: 'translate(-50%, -50%)' } as const;
        if (f.type === 'flame') return <span key={i} className="wx-flame" aria-hidden="true" style={{ ...box, background: f.color, borderRadius: `${u}px ${u}px 0 0`, animationDelay: delay, ['--u' as string]: `${u}px` }} />;
        if (f.type === 'puff') return <span key={i} className="wx-puff" aria-hidden="true" style={{ ...box, animationDelay: `${-(((seed * 53 + i * 977) % 3200) | 0)}ms`, ['--rise' as string]: `${24 * k}px`, ['--drift' as string]: `${(i % 2 ? 6 : -4) * k}px`, ...(f.color ? { ['--puff' as string]: f.color } : {}) }} />;
        return <span key={i} className={kind === 'lamp' ? 'wx-glow' : 'wx-shine'} aria-hidden="true" style={{ ...box, background: `radial-gradient(circle, ${f.color ?? 'rgba(255,255,255,0.6)'}, transparent 70%)`, animationDelay: delay }} />;
      })}
    </>
  );
}

export default function PropArt({ prop, T }: { prop: Prop; T: number }) {
  const svg = <PropSvg prop={prop} T={T} />;
  const id = `prop-${prop.kind}`;
  if (!SPRITES_ON || !hasSprite(id)) return svg;
  const k = T / TILE;
  const lit = prop.kind === 'relay';          // the lamp's own flame is animated in its sprite; only the relay's beacon needs a pulsing glow on top
  return (
    <div className="absolute bottom-0" style={{ left: spriteLeft(id, k) }}>
      {prop.kind === 'lamp' && <PropFx kind="lamp" seed={prop.x * 7 + prop.y * 3} k={k} />}
      <Sprite id={id} scale={k} phase={prop.kind === 'lamp' ? ((prop.x * 7 + prop.y * 3) % 10) / 10 * 0.67 : 0} fallback={svg} />
      {prop.kind !== 'lamp' && <PropFx kind={prop.kind} seed={prop.x * 7 + prop.y * 3} k={k} />}
      {lit && (
        // The lamp's bulb and the relay's beacon breathe; the sprite is a still, so a glow sits on its top.
        <span className="prop-pulse absolute rounded-full" style={{ left: '50%', top: prop.kind === 'lamp' ? 2 * k : 1 * k, width: 12 * k, height: 12 * k, marginLeft: -6 * k, animationDelay: `${-((prop.x * 7 + prop.y * 3) % 5) * 400}ms`, background: prop.kind === 'lamp' ? 'radial-gradient(circle, rgba(140,255,190,0.75), rgba(140,255,190,0) 70%)' : 'radial-gradient(circle, rgba(255,120,110,0.7), rgba(255,120,110,0) 70%)' }} aria-hidden="true" />
      )}
      {prop.kind === 'billboard' && (
        // The tips stay real text: scaled-up pixel lettering would be unreadable at this size.
        <p className="absolute flex items-center justify-center overflow-hidden text-center font-mono font-extrabold uppercase leading-tight text-[#8ff8e2]" style={{ left: 2 * k, right: 2 * k, top: 3 * k, height: 15 * k, fontSize: Math.max(7, 2.7 * k) }}>
          {prop.text}
        </p>
      )}
    </div>
  );
}
