import React from 'react';
import {C} from '../lib/theme';

export * from '../ethical/icons';

type IconProps = {size?: number; color?: string; stroke?: number; style?: React.CSSProperties};
const Svg: React.FC<IconProps & {children: React.ReactNode}> = ({size = 64, color = C.ink, stroke = 2.2, style, children}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={style}>
    {children}
  </svg>
);

export const FlaskIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9.5 3h5M10.5 3v6.2L5 19a1.6 1.6 0 0 0 1.4 2.4h11.2A1.6 1.6 0 0 0 19 19l-5.5-9.8V3" />
    <path d="M7.6 15h8.8" />
  </Svg>
);
export const HospitalIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M12 8.5v6M9 11.5h6M10 20v-3h4v3" />
  </Svg>
);
export const CarIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 14.5V12a2 2 0 0 1 1.5-1.9L7 9.5l2-3.2a2 2 0 0 1 1.7-1h3.4a2 2 0 0 1 1.7 1L18 10l1.6.4A2 2 0 0 1 21 12.3v2.2a1 1 0 0 1-1 1h-1.2M3 14.5v1a1 1 0 0 0 1 1h1.2" />
    <circle cx="7.4" cy="16.6" r="2" />
    <circle cx="16.6" cy="16.6" r="2" />
    <path d="M9.4 16.6h5.2M8.6 9.8h6.8" />
  </Svg>
);
export const BagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 8h14l-1 12H6z" />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
  </Svg>
);
export const BankIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 9.5 12 4l9 5.5z" />
    <path d="M5.5 10.5v7M9.8 10.5v7M14.2 10.5v7M18.5 10.5v7M3.5 20h17" />
  </Svg>
);
export const MusicIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 17V6l10-2v11" />
    <circle cx="6.5" cy="17.5" r="2.5" />
    <circle cx="16.5" cy="15.5" r="2.5" />
  </Svg>
);
export const WheelIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2.2" />
    <path d="M3.2 11h6.6M14.2 11h6.6M12 14.2V21" />
  </Svg>
);
export const GaugeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 17a8.5 8.5 0 1 1 16 0" />
    <path d="M12 17l4-5" />
    <circle cx="12" cy="17" r="1.2" />
  </Svg>
);
export const BellIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </Svg>
);
export const SunIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7" />
  </Svg>
);
export const RainIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 15a4 4 0 0 1-.6-7.9A5.5 5.5 0 0 1 17 8.5a3.3 3.3 0 0 1 .5 6.5H7z" />
    <path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5" />
  </Svg>
);
export const SnowIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
    <path d="M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2" />
  </Svg>
);
export const MoonIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z" />
  </Svg>
);
export const PinIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s6-5.6 6-11a6 6 0 0 0-12 0c0 5.4 6 11 6 11z" />
    <circle cx="12" cy="10" r="2.2" />
  </Svg>
);
export const ThumbIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 11v9H4v-9z" />
    <path d="M7 11l4-7a2 2 0 0 1 2 2.2L12.5 9H18a2 2 0 0 1 2 2.4l-1.3 6.6A2 2 0 0 1 16.7 19H7" />
  </Svg>
);
export const MedIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M12 8v8M8 12h8" />
  </Svg>
);
export const TableIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <path d="M3.5 10h17M3.5 14.5h17M10 5v14" />
  </Svg>
);
export const ChartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20V4M4 20h16M8 15l3-4 3 2 5-6" />
  </Svg>
);
export const LanesIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 3 4 21M16 3l4 18M12 4v3M12 10v4M12 17v3" />
  </Svg>
);
export const EyeOffIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
    <path d="M4 20 20 4" />
  </Svg>
);
export const CellIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5c4.6 0 8.5 3 8.5 8s-3.2 9-8.6 9S3.5 16.800 3.5 12 7.400 3.5 12 3.5z" />
    <circle cx="10" cy="10.500" r="2.300" />
    <circle cx="15.500" cy="14.500" r="1.500" />
    <circle cx="14.500" cy="8" r="1" />
  </Svg>
);
export const DbIcon = (p: IconProps) => (
  <Svg {...p}>
    <ellipse cx="12" cy="6" rx="7" ry="3" />
    <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
  </Svg>
);
