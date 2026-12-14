// How each module's flashcards look. A module is bound to one map region (see arena/data/regionBooks.ts), so its deck wears that
// region's colours and a skyline of what the region is known for: floating islands, purple trees and crystal, orchards and
// solar panels, lava peaks, a glowing crystal gate, snowy pines, and the Undercity's pipes and gears.

import type { ReactNode } from 'react';
import { Cloud, Cog, Flame, Gem, Snowflake, Sparkles, Sun, type LucideIcon } from 'lucide-react';

export type FlashcardTheme = {
  region: string;
  Icon: LucideIcon;
  /** Card paper (flat, tinted toward the region), a darker shade of the region colour for text on paper, and the text colour. */
  paper: [string, string];
  border: string;
  shadow: string;
  ink: string;
  /** The coloured band at the top of the card (sky) and the silhouette standing in it. */
  sky: [string, string];
  land: string;
  /** Buttons, badges and the current dot. */
  accent: string;
  accentInk: string;
  Skyline: () => ReactNode;
};

const W = 300;
const H = 56;
const svg = (children: ReactNode) => (
  <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-full w-full" aria-hidden="true">
    {children}
  </svg>
);
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const jitter = (i: number, salt: number) => ((i * 7919 + salt * 104729) % 1000) / 1000;

/** Floating islands over a meadow (Waystation Deck). */
const islands = (land: string) => () =>
  svg(
    <>
      {[[48, 16, 22], [150, 10, 28], [248, 20, 18]].map(([x, y, r]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.28} fill={land} />
          <path d={`M${x - r * 0.8} ${y} L${x} ${y + r * 0.75} L${x + r * 0.8} ${y}Z`} fill={land} opacity=".75" />
        </g>
      ))}
      <path d={`M0 ${H} L0 46 Q40 36 80 46 T170 44 T260 46 L${W} 42 L${W} ${H}Z`} fill={land} />
    </>,
  );

/** Round-topped trees and glowing crystals (Shardwood). */
const purpleWood = (land: string, crystal: string) => () =>
  svg(
    <>
      <path d={`M0 ${H} L0 50 Q75 44 150 50 T${W} 48 L${W} ${H}Z`} fill={land} />
      {seq(9).map((i) => {
        const x = 14 + i * 34 + jitter(i, 1) * 10;
        const r = 11 + jitter(i, 2) * 8;
        return (
          <g key={i}>
            <rect x={x - 1.6} y={H - 26} width="3.2" height="26" fill={land} />
            <circle cx={x} cy={H - 28 - r * 0.2} r={r} fill={land} />
          </g>
        );
      })}
      {[60, 148, 232].map((x, i) => (
        <path key={x} d={`M${x} ${H} L${x - 4} ${H - 18 - i * 3} L${x} ${H - 30 - i * 4} L${x + 4} ${H - 18 - i * 3}Z`} fill={crystal} />
      ))}
    </>,
  );

/** Orchard trees and tilted solar panels at sunset (Lumen Flats). */
const orchard = (land: string, panel: string) => () =>
  svg(
    <>
      <path d={`M0 ${H} L0 48 Q80 42 150 48 T${W} 46 L${W} ${H}Z`} fill={land} />
      {seq(5).map((i) => {
        const x = 20 + i * 62;
        return (
          <g key={i}>
            <rect x={x - 1.5} y={H - 24} width="3" height="24" fill={land} />
            <circle cx={x} cy={H - 28} r={13 + jitter(i, 3) * 4} fill={land} />
          </g>
        );
      })}
      {[92, 188, 262].map((x) => (
        <g key={x}>
          <rect x={x - 1} y={H - 18} width="2" height="18" fill={land} />
          <polygon points={`${x - 12},${H - 22} ${x + 12},${H - 30} ${x + 12},${H - 24} ${x - 12},${H - 16}`} fill={panel} />
        </g>
      ))}
    </>,
  );

/** Lava peaks with a glowing seam (Ember Reach). */
const volcano = (land: string, lava: string) => () =>
  svg(
    <>
      <path d={`M0 ${H} L0 40 L40 22 L70 38 L120 8 L170 40 L220 18 L260 38 L${W} 26 L${W} ${H}Z`} fill={land} />
      <path d="M120 8 L112 26 L122 22 L118 40" fill="none" stroke={lava} strokeWidth="3" strokeLinejoin="round" />
      <path d="M220 18 L214 30 L222 28" fill="none" stroke={lava} strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M0 ${H} L0 50 Q60 44 130 50 T${W} 48 L${W} ${H}Z`} fill={land} opacity=".9" />
      <rect x="0" y={H - 4} width={W} height="4" fill={lava} opacity=".8" />
    </>,
  );

/** Floating crystals around a glowing gate (The Breach). */
const crystalGate = (land: string, glow: string) => () =>
  svg(
    <>
      <path d={`M0 ${H} L0 48 Q90 44 150 48 T${W} 46 L${W} ${H}Z`} fill={land} />
      {[[24, 34], [54, 22], [248, 28], [276, 38]].map(([x, h], i) => (
        <path key={x} d={`M${x} ${H - 4} L${x - 6} ${H - h * 0.5} L${x} ${H - h - 6} L${x + 6} ${H - h * 0.5}Z`} fill={glow} opacity={0.9 - i * 0.05} />
      ))}
      <path d={`M120 ${H} V28 Q150 2 180 28 V${H}Z`} fill={land} />
      <path d={`M132 ${H} V32 Q150 14 168 32 V${H}Z`} fill={glow} opacity=".55" />
      <path d={`M150 ${H - 6} L144 ${H - 16} L150 ${H - 28} L156 ${H - 16}Z`} fill="#fff" opacity=".9" />
    </>,
  );

/** Snowy pines and a far ice spire (Frostspire). */
const snowPines = (land: string, snow: string) => () =>
  svg(
    <>
      <path d={`M0 ${H} L0 44 L50 30 L90 42 L150 6 L210 40 L260 28 L${W} 40 L${W} ${H}Z`} fill={snow} opacity=".7" />
      {seq(11).map((i) => {
        const x = 10 + i * 28 + jitter(i, 4) * 8;
        const h = 22 + jitter(i, 5) * 16;
        return (
          <g key={i}>
            <polygon points={`${x},${H - h} ${x - 9},${H - 4} ${x + 9},${H - 4}`} fill={land} />
            <polygon points={`${x},${H - h} ${x - 4.5},${H - h + 9} ${x + 4.5},${H - h + 9}`} fill={snow} />
          </g>
        );
      })}
      <rect x="0" y={H - 5} width={W} height="5" fill={snow} />
    </>,
  );

/** Pipes, tanks and a gear over a glowing furnace (The Undercity). */
const factory = (land: string, glow: string) => () =>
  svg(
    <>
      <rect x="0" y={H - 8} width={W} height="8" fill={land} />
      {[[20, 30], [48, 40], [230, 34], [262, 44]].map(([x, h]) => (
        <g key={x}>
          <rect x={x - 9} y={H - h} width="18" height={h} fill={land} />
          <rect x={x - 6} y={H - h + 5} width="12" height="8" fill={glow} opacity=".85" />
        </g>
      ))}
      <rect x="0" y="18" width="300" height="4" fill={land} />
      <rect x="86" y="18" width="4" height={H - 18} fill={land} />
      <rect x="196" y="18" width="4" height={H - 18} fill={land} />
      <circle cx="150" cy="30" r="18" fill={land} />
      <circle cx="150" cy="30" r="8" fill={glow} />
      {seq(8).map((i) => (
        <rect key={i} x="147" y="8" width="6" height="8" fill={land} transform={`rotate(${i * 45} 150 30)`} />
      ))}
    </>,
  );

export const FLASHCARD_THEMES: Record<string, FlashcardTheme> = {
  fundamentals: {
    region: 'Waystation Deck',
    Icon: Cloud,
    paper: ['#FFFDF3', '#F4EBD0'],
    border: '#2F5E9E',
    shadow: '#1D3F6E',
    ink: '#1D2B3E',
    sky: ['#8CCBFF', '#D7F0FF'],
    land: '#3E8F4B',
    accent: '#2F5E9E',
    accentInk: '#FFFFFF',
    Skyline: islands('#4FA85A'),
  },
  tools: {
    region: 'Shardwood',
    Icon: Gem,
    paper: ['#FBF4FF', '#E9D6F7'],
    border: '#6B3FA0',
    shadow: '#43256B',
    ink: '#2C1A45',
    sky: ['#3B2470', '#8B5BC9'],
    land: '#2A1A4A',
    accent: '#7A47B8',
    accentInk: '#FFFFFF',
    Skyline: purpleWood('#2A1A4A', '#D9A8FF'),
  },
  ethics: {
    region: 'Lumen Flats',
    Icon: Sun,
    paper: ['#FFFBEA', '#F6E7B8'],
    border: '#B8741A',
    shadow: '#7E4C0C',
    ink: '#3A2708',
    sky: ['#FFB66B', '#FFE7A8'],
    land: '#8A5A12',
    accent: '#C9801E',
    accentInk: '#2F1D05',
    Skyline: orchard('#8A5A12', '#3E7FC1'),
  },
  'real-world': {
    region: 'Ember Reach',
    Icon: Flame,
    paper: ['#FFF3EA', '#F5D3BC'],
    border: '#A8321C',
    shadow: '#6B1D0F',
    ink: '#3A140C',
    sky: ['#7A1F14', '#E2582B'],
    land: '#2B0E0A',
    accent: '#D2491F',
    accentInk: '#FFFFFF',
    Skyline: volcano('#2B0E0A', '#FF9A2E'),
  },
  creativity: {
    region: 'The Breach',
    Icon: Sparkles,
    paper: ['#F7F2FF', '#DAD0F5'],
    border: '#5B36C2',
    shadow: '#35207A',
    ink: '#1E1442',
    sky: ['#170A44', '#5B2FC4'],
    land: '#1A1042',
    accent: '#6E43E0',
    accentInk: '#FFFFFF',
    Skyline: crystalGate('#1A1042', '#6FE0FF'),
  },
  future: {
    region: 'Frostspire',
    Icon: Snowflake,
    paper: ['#FAFEFF', '#D8EEF7'],
    border: '#3F86B5',
    shadow: '#245679',
    ink: '#14354B',
    sky: ['#7FC3EE', '#EAF8FF'],
    land: '#2B5C7D',
    accent: '#2F7FB0',
    accentInk: '#FFFFFF',
    Skyline: snowPines('#2B5C7D', '#FFFFFF'),
  },
  sustainability: {
    region: 'The Undercity',
    Icon: Cog,
    paper: ['#F4F6F3', '#D5DBD3'],
    border: '#3A4A44',
    shadow: '#1D2824',
    ink: '#1B2420',
    sky: ['#1D2A30', '#3B5258'],
    land: '#11191C',
    accent: '#E58A2B',
    accentInk: '#1B1208',
    Skyline: factory('#11191C', '#FFB347'),
  },
};

export const FALLBACK_THEME: FlashcardTheme = {
  ...FLASHCARD_THEMES.fundamentals,
  region: 'Study deck',
};

export const themeFor = (moduleId?: string): FlashcardTheme => (moduleId && FLASHCARD_THEMES[moduleId]) || FALLBACK_THEME;
