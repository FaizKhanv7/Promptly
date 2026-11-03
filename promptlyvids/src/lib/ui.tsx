import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from './theme';
import {map, pop, useT} from './anim';
import {idxOf, words} from './cues';

/* ---------------------------------- Scene --------------------------------- */

/** Shows children only inside [from, to]; fades/slides in and out so scenes hand over smoothly. */
export const Scene: React.FC<{from: number; to: number; children: React.ReactNode; inDur?: number; outDur?: number}> = ({
  from,
  to,
  children,
  inDur = 0.35,
  outDur = 0.35,
}) => {
  const t = useT();
  if (t < from - 0.001 || t > to + 0.001) return null;
  const a = map(t, from, from + inDur, 0, 1);
  const b = map(t, to - outDur, to, 1, 0);
  const o = Math.min(a, b);
  const ty = map(t, from, from + inDur, 26, 0) + map(t, to - outDur, to, 0, -18);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, transform: `translateY(${ty}px)`}}>{children}</div>
  );
};

/* ---------------------------------- Boxes --------------------------------- */

export const Card: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  shadow?: string | null;
  dashed?: boolean;
  bg?: string;
  radius?: number;
}> = ({x, y, w, h, children, style, shadow = C.mint, dashed, bg = C.white, radius = 34}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      background: bg,
      border: `5px ${dashed ? 'dashed' : 'solid'} ${C.ink}`,
      borderRadius: radius,
      boxShadow: shadow ? `12px 12px 0 ${shadow}` : 'none',
      boxSizing: 'border-box',
      overflow: 'hidden',
      fontFamily: FONT_UI,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Small pill label (e.g. "AI at work"). */
export const Sticker: React.FC<{
  children: React.ReactNode;
  bg?: string;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({children, bg = C.mint, color = C.ink, size = 30, style}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: `${size * 0.22}px ${size * 0.6}px`,
      background: bg,
      color,
      border: `4px solid ${C.ink}`,
      borderRadius: 999,
      fontFamily: FONT_UI,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: 0.3,
      lineHeight: 1.1,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Positions children by center point so pop/scale animations stay centred on the target. */
export const At: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  opacity?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({x, y, scale = 1, rotate = 0, opacity = 1, children, style}) => {
  // A caller-supplied transform/opacity (e.g. from enter()) must be *added to* the centring transform,
  // not replace it — otherwise the box is pinned by its top-left corner instead of its centre.
  const {transform: extraTransform, opacity: extraOpacity, ...rest} = style ?? {};
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg) ${extraTransform ?? ''}`,
        opacity: opacity * (extraOpacity === undefined ? 1 : Number(extraOpacity)),
        // without this an absolutely-positioned box shrinks to the space left of `x`, so -50% lands off-centre near the right edge
        width: 'max-content',
        ...rest,
      }}
    >
      {children}
    </div>
  );
};

export const Display: React.FC<{size: number; children: React.ReactNode; color?: string; style?: React.CSSProperties}> = ({
  size,
  children,
  color = C.ink,
  style,
}) => (
  <div
    style={{
      fontFamily: FONT_DISPLAY,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 1.02,
      color,
      letterSpacing: -size * 0.015,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Kinetic text: every word pops in at the moment the narrator says it.
 * `phrase` must exist in the narration; `shown` optionally overrides the displayed text per word.
 */
export const Spoken: React.FC<{
  phrase: string;
  nth?: number;
  size: number;
  color?: string;
  highlight?: number[]; // word offsets that get the mint highlighter
  shown?: string[];
  align?: 'center' | 'left';
  font?: 'display' | 'ui';
  gap?: number;
  weight?: number;
  style?: React.CSSProperties;
}> = ({phrase, nth = 1, size, color = C.ink, highlight = [], shown, align = 'center', font = 'display', gap, weight, style}) => {
  const t = useT();
  const start = idxOf(phrase, nth);
  const parts = shown ?? phrase.split(/\s+/);
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: gap ?? size * 0.26,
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
        const w0 = words[start + k].s;
        const v = pop(t, w0, 15, 190);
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

/* ---------------------------------- Icons --------------------------------- */

type IconProps = {size?: number; color?: string; stroke?: number; style?: React.CSSProperties};
const Svg: React.FC<IconProps & {children: React.ReactNode}> = ({size = 64, color = C.ink, stroke = 2.2, style, children}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={style}
  >
    {children}
  </svg>
);

export const MailIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3.5 7.5 12 13l8.5-5.5" />
  </Svg>
);
export const PlayIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="4" />
    <path d="M10 9l5 3-5 3z" fill={p.color ?? C.ink} />
  </Svg>
);
export const MicIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
  </Svg>
);
export const ShieldIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3l7 3v5.5c0 4.2-2.8 7.4-7 9.5-4.2-2.1-7-5.3-7-9.5V6z" />
    <path d="M8.8 12l2.3 2.3L15.5 10" />
  </Svg>
);
export const CheckIcon = (p: IconProps) => (
  <Svg {...p} stroke={p.stroke ?? 3}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const XIcon = (p: IconProps) => (
  <Svg {...p} stroke={p.stroke ?? 3}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);
export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </Svg>
);
export const DocIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4M9 12h6M9 16h6" />
  </Svg>
);
export const GlobeIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
  </Svg>
);
export const PersonIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 21c.8-4.2 3.6-6.5 7.5-6.5s6.7 2.3 7.5 6.5" />
  </Svg>
);
export const FlagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Svg>
);
export const ArrowIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Svg>
);
export const GearIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
  </Svg>
);
export const PencilIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" />
    <path d="M14.5 6.5l3 3" />
  </Svg>
);
export const RobotIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="8" width="16" height="12" rx="3.5" />
    <path d="M12 8V4.5M10.5 4.5h3" />
    <circle cx="9" cy="14" r="1.4" fill={p.color ?? C.ink} />
    <circle cx="15" cy="14" r="1.4" fill={p.color ?? C.ink} />
    <path d="M9.5 17.5h5" />
  </Svg>
);
export const ClockIcon = (p: IconProps & {hand?: number}) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 12V6.5" style={{transformOrigin: '12px 12px', transform: `rotate(${p.hand ?? 0}deg)`}} />
    <path d="M12 12l3.5 2" />
  </Svg>
);
export const ImageIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="2" />
    <path d="M3.5 17l5-5 4 4 3-3 5 5" />
  </Svg>
);
export const SparkIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
  </Svg>
);
