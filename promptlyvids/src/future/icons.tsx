import React from 'react';
import {C} from '../lib/theme';

export * from '../real/icons';

type IconProps = {size?: number; color?: string; stroke?: number; style?: React.CSSProperties};
const Svg: React.FC<IconProps & {children: React.ReactNode}> = ({size = 64, color = C.ink, stroke = 2.2, style, children}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={style}>
    {children}
  </svg>
);
export const PhoneIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="7" y="2.5" width="10" height="19" rx="2.6" />
    <path d="M10.5 18.5h3" />
  </Svg>
);
export const LaptopIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="5" width="14" height="10" rx="1.8" />
    <path d="M2.5 19h19l-1.6-4H4.100z" />
  </Svg>
);
export const ServerIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="6" rx="1.8" />
    <rect x="4" y="14" width="16" height="6" rx="1.8" />
    <path d="M7.500 7h.01M7.500 17h.01M12 7h5M12 17h5" />
  </Svg>
);
export const BoltIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z" />
  </Svg>
);
export const ChipIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6.500" y="6.500" width="11" height="11" rx="2" />
    <path d="M10 3v3.500M14 3v3.500M10 17.500V21M14 17.500V21M3 10h3.500M3 14h3.500M17.500 10H21M17.500 14H21" />
  </Svg>
);
