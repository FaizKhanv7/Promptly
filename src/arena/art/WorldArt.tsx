import { SPRITES_ON } from '../sprites/flag';

// Overworld sprites and tile decorations for the tech field, all inline SVG:
// server racks and antenna masts instead of trees, crates instead of rocks,
// LED clusters instead of flowers, a firewall in place of a gate.

const OUT = '#203829';
const LED = '#50EC8B';

/** Server racks and antenna masts: the "trees" of the data field. */
export function RackSvg({ variant = 0 }: { variant?: number }) {
  const mast = variant === 1; // roughly one in eight is an antenna mast
  return (
    <>
      <div className="absolute bottom-[2%] left-[10%] h-[14%] w-[80%] rounded-[50%] bg-[#062411]/30" aria-hidden="true" />
      <svg
        viewBox="0 0 44 58"
        className="absolute bottom-[4%] h-[160%] w-[120%]"
        style={{ left: '50%', marginLeft: '-60%' }}
        aria-hidden="true"
      >
        {mast ? (
          <g>
            <path d="M22 4 L10 52 M22 4 L34 52 M13 38 H31 M16 26 H28 M19 14 H25 M10 52 H34" stroke={OUT} strokeWidth="2.6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M22 4 L10 52 M22 4 L34 52" stroke="#83B496" strokeWidth="1" fill="none" />
            <circle cx="22" cy="4" r="3.2" fill={LED} stroke={OUT} strokeWidth="1.5" />
            <path d="M28 18 Q36 14 38 6" stroke={LED} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7" />
          </g>
        ) : (
          <g>
            <rect x="8" y="6" width="28" height="46" rx="3" fill="#2B4B37" stroke={OUT} strokeWidth="2.5" />
            <rect x="11" y="9" width="22" height="4" rx="1" fill="#192F21" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x="11" y={16 + i * 8.5} width="22" height="6.5" rx="1.2" fill="#46584F" stroke="#192F21" strokeWidth="1" />
                <line x1="20" y1={19.2 + i * 8.5} x2="30" y2={19.2 + i * 8.5} stroke="#253E2F" strokeWidth="1.2" />
                <circle cx="14.2" cy={19.2 + i * 8.5} r="1.2" fill={(i + variant) % 2 === 0 ? LED : '#F2C94C'} />
              </g>
            ))}
            <rect x="6" y="52" width="32" height="3" rx="1" fill={OUT} />
          </g>
        )}
      </svg>
    </>
  );
}

/** A tiny circuit trace with a node: replaces grass tufts. */
export function CircuitBit({ color = '#59D588' }: { color?: string }) {
  return (
    <svg viewBox="0 0 20 16" className="absolute h-[28%] w-[34%]" aria-hidden="true">
      <path d="M2 13 H8 V6 H16" fill="none" stroke={color} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" opacity="0.75" />
      <circle cx="17" cy="6" r="1.8" fill={color} />
      <circle cx="2" cy="13" r="1.1" fill={color} opacity="0.7" />
    </svg>
  );
}

/** Pulsing rings from an antenna. */
export function AntennaPulse() {
  return (
    <div className="pointer-events-none absolute" aria-hidden="true">
      {[0, 1.3].map((d) => (
        <span key={d} className="arena-pulse absolute block h-5 w-5 rounded-full border-2 border-[#50EC8B]" style={{ animationDelay: `${d}s`, left: -10, top: -10 }} />
      ))}
    </div>
  );
}

export function CrateSvg() {
  return (
    <svg viewBox="0 0 40 40" className="absolute bottom-0 left-0 h-full w-full" aria-hidden="true">
      <path d="M6 14 L20 8 L34 14 L34 32 L20 38 L6 32 Z" fill="#A9B4AE" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M6 14 L20 20 L34 14 M20 20 V38" fill="none" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 14 L20 8 L34 14 L20 20 Z" fill="#C9D3CD" />
      <circle cx="27" cy="29" r="2" fill={LED} />
    </svg>
  );
}

export function LedsSvg() {
  return (
    <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full" aria-hidden="true">
      {[[10, 26, LED], [27, 15, '#B7F7D0'], [28, 31, '#FFFFFF']].map(([x, y, c]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x as number} cy={y as number} r="5" fill={c as string} opacity="0.25" />
          <circle cx={x as number} cy={y as number} r="2.4" fill={c as string} stroke={OUT} strokeWidth="0.8" />
        </g>
      ))}
    </svg>
  );
}

/** Firewall: two pylons with an energy barrier that drops when the way is open. */
export function GateSvg({ open, locked }: { open: boolean; locked: boolean }) {
  return (
    <svg viewBox="0 0 40 52" className="absolute bottom-0 left-0 h-[130%] w-full" aria-hidden="true">
      <rect x="2" y="12" width="8" height="36" rx="2.5" fill="#2B4B37" stroke={OUT} strokeWidth="2.5" />
      <rect x="30" y="12" width="8" height="36" rx="2.5" fill="#2B4B37" stroke={OUT} strokeWidth="2.5" />
      <circle cx="6" cy="10" r="3.2" fill={open ? LED : '#F26B5E'} stroke={OUT} strokeWidth="1.8" />
      <circle cx="34" cy="10" r="3.2" fill={open ? LED : '#F26B5E'} stroke={OUT} strokeWidth="1.8" />
      {!open && (
        <g>
          <rect x="10" y="14" width="20" height="34" fill="#50EC8B" opacity="0.38" />
          <path d="M10 14 H30 M10 22 H30 M10 30 H30 M10 38 H30 M10 46 H30 M15 14 V48 M20 14 V48 M25 14 V48" stroke="#9DF4BE" strokeWidth="1" opacity="0.8" />
          <rect x="10" y="14" width="20" height="34" fill="none" stroke="#50EC8B" strokeWidth="1.6" />
          {locked && (
            <g>
              <rect x="14.5" y="27" width="11" height="9" rx="2" fill="#F2C94C" stroke={OUT} strokeWidth="1.8" />
              <path d="M17 27 v-3 a3 3 0 0 1 6 0 V27" fill="none" stroke={OUT} strokeWidth="1.8" />
            </g>
          )}
        </g>
      )}
      {open && <path d="M10 48 H30" stroke="#9DF4BE" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.8" />}
    </svg>
  );
}

export function BuildingSvg({ id }: { id: 'lab' | 'kiosk' | 'dome' }) {
  if (id === 'lab') {
    return (
      <svg viewBox="0 0 120 90" preserveAspectRatio="none" className="h-[135%] w-full" style={{ marginTop: '-23.3%' }} aria-hidden="true">
        <rect x="8" y="30" width="104" height="56" rx="3" fill="#F3F9F5" stroke={OUT} strokeWidth="3" />
        <rect x="8" y="30" width="104" height="10" fill="#50EC8B" stroke={OUT} strokeWidth="3" />
        {[14, 84].map((x) => (
          <g key={x}>
            <rect x={x} y="48" width="22" height="22" rx="2" fill="#C9F9DB" stroke={OUT} strokeWidth="2.5" />
            <path d={`M${x + 3} 66 L${x + 10} 51 H${x + 14} L${x + 7} 66 Z`} fill="#FFFFFF" opacity="0.7" />
          </g>
        ))}
        <rect x="52" y="52" width="16" height="34" rx="2" fill="#2F3B36" stroke={OUT} strokeWidth="2.5" />
        <line x1="60" y1="52" x2="60" y2="86" stroke="#50EC8B" strokeWidth="1.5" />
        <rect x="48" y="12" width="24" height="16" rx="3" fill="#203829" stroke={OUT} strokeWidth="2.5" />
        <text x="60" y="24.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="#50EC8B" fontFamily="monospace">AI</text>
        <line x1="96" y1="30" x2="96" y2="8" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
        <path d="M88 10 Q96 2 104 10" fill="none" stroke={OUT} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="96" cy="6" r="2.6" fill="#F26B5E" stroke={OUT} strokeWidth="1.5" />
      </svg>
    );
  }
  if (id === 'kiosk') {
    return (
      <svg viewBox="0 0 80 60" preserveAspectRatio="none" className="h-[130%] w-full" style={{ marginTop: '-15%' }} aria-hidden="true">
        <rect x="8" y="24" width="64" height="32" rx="2" fill="#2B4B37" stroke={OUT} strokeWidth="3" />
        <path d="M2 26 L8 6 H72 L78 26 Z" fill="#FFFFFF" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${8 + i * 16} 6 h8 l-3 20 h-8 z`} fill="#50EC8B" />
        ))}
        <rect x="14" y="31" width="22" height="14" rx="2" fill="#0A2414" stroke="#9DF4BE" strokeWidth="1.5" />
        <text x="25" y="42" textAnchor="middle" fontSize="9" fontWeight="800" fill="#50EC8B" fontFamily="monospace">SHOP</text>
        <rect x="42" y="31" width="24" height="14" rx="2" fill="#46584F" stroke={OUT} strokeWidth="1.5" />
        <circle cx="54" cy="38" r="4" fill="#F2C94C" stroke={OUT} strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 90" preserveAspectRatio="none" className="h-[150%] w-full" style={{ marginTop: '-33.3%' }} aria-hidden="true">
      <path d="M6 86 Q8 30 60 10 Q112 30 114 86 Z" fill="#203829" stroke={OUT} strokeWidth="3" />
      <g stroke="#50EC8B" strokeWidth="1.4" fill="none" opacity="0.85">
        <path d="M14 70 Q60 52 106 70 M22 52 Q60 36 98 52 M36 36 Q60 26 84 36" />
        <path d="M60 10 V86 M34 24 L24 86 M86 24 L96 86 M46 14 L42 86 M74 14 L78 86" />
      </g>
      <path d="M46 86 L60 52 L74 86 Z" fill="#0A2414" stroke="#50EC8B" strokeWidth="2" />
      <path d="M60 10 V-2" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="-2" r="3" fill="#F26B5E" stroke={OUT} strokeWidth="1.5" />
    </svg>
  );
}

export function NpcSvg({ id }: { id: 'pip' | 'vendor' | 'tipbot' }) {
  if (id === 'pip') {
    // Pip is the Promptly mascot, the same logo as the site header.
    return (
      <div className="relative h-full w-full" role="img" aria-label="Pip, your guide">
        {!SPRITES_ON && <div className="absolute inset-[4%] rounded-full bg-[#AAF6C7]/70 blur-[7px]" aria-hidden="true" />}
        <img src="/edupip.png" alt="" draggable={false} className="arena-float relative h-full w-full select-none object-contain drop-shadow-[0_3px_0_rgba(32, 56, 41,0.3)]" />
      </div>
    );
  }
  const tip = id === 'tipbot';
  return (
    <svg viewBox="0 0 60 80" className="h-full w-full" role="img" aria-label={tip ? 'Tip Bot' : 'Vendor Bot'} style={tip ? { filter: 'hue-rotate(35deg) saturate(1.25)' } : undefined}>
      <ellipse cx="30" cy="76" rx="17" ry="3.5" fill="#241C18" opacity="0.14" />
      <line x1="30" y1="8" x2="30" y2="18" stroke={OUT} strokeWidth="2.5" />
      <circle cx="30" cy="7" r="3.2" fill="#F2C94C" stroke={OUT} strokeWidth="2" />
      <rect x="12" y="18" width="36" height="26" rx="9" fill="#E6F8ED" stroke={OUT} strokeWidth="2.5" />
      <rect x="17" y="23" width="26" height="15" rx="6" fill="#112B1B" />
      <circle cx="25" cy="30" r="2.4" fill={LED} />
      <circle cx="35" cy="30" r="2.4" fill={LED} />
      <path d="M26 35 Q30 37.5 34 35" stroke={LED} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <rect x="15" y="46" width="30" height="22" rx="6" fill="#50EC8B" stroke={OUT} strokeWidth="2.5" />
      <text x="30" y="62" textAnchor="middle" fontSize="13" fontWeight="800" fill={OUT} fontFamily="monospace">{tip ? 'i' : '$'}</text>
      <rect x="5" y="48" width="9" height="6" rx="3" fill="#E6F8ED" stroke={OUT} strokeWidth="2" />
      <rect x="46" y="48" width="9" height="6" rx="3" fill="#E6F8ED" stroke={OUT} strokeWidth="2" />
      <rect x="14" y="68" width="32" height="7" rx="3.5" fill="#2B4B37" stroke={OUT} strokeWidth="2" />
    </svg>
  );
}

/** Data cache: a rugged case that opens to a green glow. */
export function CacheSvg({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 48 40" className="h-full w-full" role="img" aria-label={open ? 'Opened data cache' : 'Data cache'}>
      <ellipse cx="24" cy="37" rx="16" ry="3" fill="#241C18" opacity="0.14" />
      <rect x="6" y="18" width="36" height="18" rx="3" fill="#5C6B64" stroke={OUT} strokeWidth="2.5" />
      <rect x="6" y="24" width="36" height="3" fill="#50EC8B" opacity="0.85" />
      {open ? (
        <g>
          <path d="M6 18 L10 5 H38 L42 18 Z" fill="#46584F" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="10" y="18" width="28" height="4" fill="#9DF4BE" opacity="0.95" />
        </g>
      ) : (
        <g>
          <path d="M6 20 Q6 9 24 9 Q42 9 42 20 Z" fill="#6E7F77" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="20" y="18" width="8" height="9" rx="1.5" fill="#F2C94C" stroke={OUT} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

/** Study terminal: a monitor on a post. */
export function TerminalSvg() {
  return (
    <svg viewBox="0 0 40 50" className="h-full w-full" role="img" aria-label="Study terminal">
      <ellipse cx="20" cy="46" rx="12" ry="2.6" fill="#241C18" opacity="0.14" />
      <rect x="17" y="30" width="6" height="14" fill="#46584F" stroke={OUT} strokeWidth="2" />
      <rect x="9" y="42" width="22" height="4" rx="2" fill="#2B4B37" stroke={OUT} strokeWidth="2" />
      <rect x="4" y="6" width="32" height="26" rx="4" fill="#203829" stroke={OUT} strokeWidth="2.5" />
      <rect x="8" y="10" width="24" height="18" rx="2" fill="#0A2414" />
      <text x="20" y="25" textAnchor="middle" fontSize="15" fontWeight="800" fill={LED} fontFamily="monospace">?</text>
    </svg>
  );
}

/** Teleport pad: a glowing plate that lights up once it has been used. */
export function PadSvg({ active }: { active: boolean }) {
  const ring = active ? '#5BE08A' : '#8FA89A';
  return (
    <svg viewBox="0 0 48 40" className="h-full w-full" role="img" aria-label={active ? 'Teleport pad (active)' : 'Teleport pad'}>
      <ellipse cx="24" cy="30" rx="20" ry="8" fill="#26322C" stroke={OUT} strokeWidth="2.5" />
      <ellipse cx="24" cy="28" rx="16" ry="6" fill="#0F1F18" stroke={ring} strokeWidth="2" />
      <ellipse cx="24" cy="28" rx="9" ry="3.2" fill="none" stroke={ring} strokeWidth="1.5" opacity="0.8" />
      {active && (
        <g>
          <path d="M14 27 L18 6 H30 L34 27 Z" fill="#5BE08A" opacity="0.22" />
          <circle cx="24" cy="10" r="2" fill="#B9F5CF" className="arena-twinkle" style={{ transformOrigin: '24px 10px' }} />
          <circle cx="18" cy="18" r="1.4" fill="#B9F5CF" className="arena-twinkle" style={{ animationDelay: '0.7s', transformOrigin: '18px 18px' }} />
          <circle cx="30" cy="16" r="1.4" fill="#B9F5CF" className="arena-twinkle" style={{ animationDelay: '1.4s', transformOrigin: '30px 16px' }} />
        </g>
      )}
    </svg>
  );
}
