import { ENEMY_BY_ID } from '../data/enemies';
import { SPRITES_ON } from '../sprites/flag';
import { hasSprite } from '../sprites/manifest';
import { SpriteFit } from '../sprites/Sprite';

type Props = { enemyId: string; size?: number; hurt?: boolean; className?: string };

const OUT = '#3B2F27';

function Blob() {
  return (
    <g>
      <path d="M22 80 Q14 46 44 36 Q60 14 80 34 Q112 34 106 70 Q104 102 62 102 Q26 104 22 80 Z" fill="#B68AD6" stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="48" cy="62" r="9" fill="#fff" stroke={OUT} strokeWidth="2.5" />
      <circle cx="76" cy="62" r="9" fill="#fff" stroke={OUT} strokeWidth="2.5" />
      <circle cx="50" cy="63" r="4" fill={OUT} />
      <circle cx="74" cy="63" r="4" fill={OUT} />
      <path d="M44 82 Q62 98 82 82 Q62 88 44 82 Z" fill="#fff" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
      <g fill="#8A5BB8" stroke={OUT} strokeWidth="2">
        <rect x="8" y="22" width="26" height="14" rx="7" />
        <rect x="88" y="14" width="26" height="14" rx="7" />
      </g>
      <text x="21" y="33" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">SYN</text>
      <text x="101" y="25" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">?!</text>
    </g>
  );
}

function Gremlin() {
  return (
    <g>
      <path d="M30 56 L6 30 L40 38 Z M90 56 L114 30 L80 38 Z" fill="#55C982" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="60" cy="86" rx="30" ry="22" fill="#55C982" stroke={OUT} strokeWidth="3.5" />
      <ellipse cx="60" cy="58" rx="32" ry="28" fill="#65D992" stroke={OUT} strokeWidth="3.5" />
      <circle cx="46" cy="54" r="9" fill="#F2E27A" stroke={OUT} strokeWidth="2.5" />
      <circle cx="74" cy="54" r="9" fill="#F2E27A" stroke={OUT} strokeWidth="2.5" />
      <rect x="44" y="50" width="4" height="9" rx="2" fill={OUT} />
      <rect x="72" y="50" width="4" height="9" rx="2" fill={OUT} />
      <path d="M40 72 Q60 90 80 72 Q60 78 40 72 Z" fill="#fff" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M48 74 L51 80 L54 75 M60 76 L63 82 L66 76 M70 75 L73 80" stroke={OUT} strokeWidth="2" fill="none" strokeLinejoin="round" />
      <g stroke={OUT} strokeWidth="2" fill="#42AF6C">
        <rect x="14" y="88" width="20" height="14" rx="3" />
        <rect x="86" y="88" width="20" height="14" rx="3" />
      </g>
      <text x="24" y="99" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="monospace">101</text>
      <text x="96" y="99" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="monospace">???</text>
    </g>
  );
}

function Sprite() {
  return (
    <g>
      <path d="M26 98 L26 54 Q26 18 60 18 Q94 18 94 54 L94 98 L82 88 L71 100 L60 88 L49 100 L38 88 Z" fill="#8BDAA9" stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
      <g stroke="#fff" strokeWidth="2" opacity="0.65" fill="none" strokeLinecap="round">
        <path d="M34 36 L44 32 L52 38 L62 30" />
        <path d="M66 70 L76 66 L84 72" />
        <path d="M32 74 L40 70 L46 76" />
      </g>
      <circle cx="46" cy="50" r="8" fill="#fff" stroke={OUT} strokeWidth="2.5" />
      <circle cx="74" cy="50" r="8" fill="#fff" stroke={OUT} strokeWidth="2.5" />
      <circle cx="47" cy="51" r="3.5" fill={OUT} />
      <circle cx="73" cy="51" r="3.5" fill={OUT} />
      <path d="M44 72 L50 66 L56 74 L62 66 L68 74 L74 66 L78 72" stroke={OUT} strokeWidth="3" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
}

function Thief() {
  return (
    <g>
      <path d="M24 104 Q18 60 60 22 Q102 60 96 104 Z" fill="#377950" stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
      <ellipse cx="60" cy="58" rx="24" ry="22" fill="#1F2E32" stroke={OUT} strokeWidth="3" />
      <ellipse cx="50" cy="56" rx="6" ry="4.5" fill="#F2E27A" />
      <ellipse cx="70" cy="56" rx="6" ry="4.5" fill="#F2E27A" />
      <rect x="40" y="70" width="40" height="7" rx="3.5" fill="#C0504D" stroke={OUT} strokeWidth="2" />
      <circle cx="88" cy="86" r="14" fill="#F2C94C" stroke={OUT} strokeWidth="3" />
      <text x="88" y="91" textAnchor="middle" fontSize="13" fontWeight="800" fill={OUT}>T</text>
      <path d="M30 88 Q38 78 48 88" stroke={OUT} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Jester() {
  return (
    <g>
      <path d="M30 40 Q10 8 8 28 Q10 34 30 40 Z" fill="#C0504D" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 40 Q110 8 112 28 Q110 34 90 40 Z" fill="#47BF75" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M42 40 Q60 -4 78 40 Z" fill="#E0A93B" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      {[[10, 26], [110, 26], [60, 10]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#F2C94C" stroke={OUT} strokeWidth="2" />
      ))}
      <rect x="28" y="38" width="64" height="9" rx="4.5" fill="#8A5BB8" stroke={OUT} strokeWidth="3" />
      <circle cx="60" cy="68" r="26" fill="#F5E6D3" stroke={OUT} strokeWidth="3.5" />
      <path d="M42 62 L50 56 L58 62 L50 68 Z M62 62 L70 56 L78 62 L70 68 Z" fill="#C0504D" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="50" cy="62" r="2.6" fill={OUT} />
      <circle cx="70" cy="62" r="2.6" fill={OUT} />
      <path d="M42 78 Q60 96 78 78" stroke={OUT} strokeWidth="3.5" fill="#fff" strokeLinecap="round" />
      <path d="M32 96 L60 84 L88 96 L78 112 L42 112 Z" fill="#47BF75" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M44 108 L52 98 L60 108 L68 98 L76 108" stroke="#F2C94C" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
    </g>
  );
}

// The old SVG art only has five drawings; the others are recolours of them.
const SVG_ART: Record<string, [string, number]> = {
  'jargon-jelly': ['buzzword-blob', 70],
  'bit-blob': ['buzzword-blob', 150],
  'cache-gremlin': ['data-gremlin', 140],
  'overflow-gremlin': ['data-gremlin', -70],
  'noise-sprite': ['static-sprite', 90],
  'echo-sprite': ['static-sprite', 200],
};

function MonsterSvg({ enemyId, size = 160, hurt = false, className }: Props) {
  const [art, hue] = SVG_ART[enemyId] ?? [enemyId, 0];
  const filters = [hue ? `hue-rotate(${hue}deg)` : '', hurt ? 'brightness(1.4) saturate(0.6)' : ''].filter(Boolean).join(' ');
  return (
    <svg
      viewBox="-2 -6 124 122"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={enemyId.replace(/-/g, ' ')}
      style={filters ? { filter: filters } : undefined}
    >
      <ellipse cx="60" cy="108" rx="34" ry="5" fill="#241C18" opacity="0.12" />
      {art === 'buzzword-blob' && <Blob />}
      {art === 'data-gremlin' && <Gremlin />}
      {art === 'static-sprite' && <Sprite />}
      {art === 'token-thief' && <Thief />}
      {art === 'jargon-jester' && <Jester />}
    </svg>
  );
}

type ArtProps = Props & { variant?: 'world' | 'battle'; pixelScale?: number; attacking?: boolean };

export default function MonsterArt({ variant = 'battle', pixelScale, attacking = false, ...props }: ArtProps) {
  const svg = <MonsterSvg {...props} />;
  const { enemyId, size = 160, hurt = false } = props;
  const id = `enemy-${enemyId}-${variant}`;
  if (!SPRITES_ON || !hasSprite(id)) return svg;
  const anim = variant === 'world' ? 'idle' : hurt ? 'hurt' : attacking ? 'attack' : 'idle';
  return <SpriteFit id={id} width={size} pixelScale={pixelScale} anim={anim} fallback={svg} label={ENEMY_BY_ID[enemyId]?.name ?? enemyId} className={props.className} />;
}
