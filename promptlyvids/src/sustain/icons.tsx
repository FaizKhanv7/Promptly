import React from 'react';
import {C} from '../lib/theme';

export * from '../future/icons';

type IconProps = {size?: number; color?: string; stroke?: number; style?: React.CSSProperties};
const Svg: React.FC<IconProps & {children: React.ReactNode}> = ({size = 64, color = C.ink, stroke = 2.2, style, children}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={style}>
    {children}
  </svg>
);
export const BuildingIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="7" width="17" height="13" rx="1.6" />
    <path d="M3.500 11h17M3.500 15.500h17M8 7V4h8v3M7.500 18h.01M11 18h.01" />
  </Svg>
);
export const CalendarIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2.4" />
    <path d="M3.500 10h17M8 3v4M16 3v4" />
  </Svg>
);
export const DialIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.500" />
    <path d="M12 12l3.500-4" />
    <circle cx="12" cy="12" r="1.200" />
  </Svg>
);
export const CalcIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="2.500" width="14" height="19" rx="2.400" />
    <path d="M8 6.500h8M8.500 11h.01M12 11h.01M15.500 11h.01M8.500 14.500h.01M12 14.500h.01M15.500 14.500h.01M8.500 18h.01M12 18h3.500" />
  </Svg>
);
export const PlugIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 3v5M15 3v5M6.500 8h11v3a5.500 5.500 0 0 1-11 0zM12 16.500V21" />
  </Svg>
);
