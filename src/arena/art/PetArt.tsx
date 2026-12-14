import { SPRITES, hasSprite } from '../sprites/manifest';
import { SPRITES_ON } from '../sprites/flag';
import { SpriteFit } from '../sprites/Sprite';
import { SPECIES_BY_ID } from '../data/pets';
import type { Dir } from '../world/map';

type Props = {
  speciesId: string;
  /** 0 = base form, 1 = second evolution, 2 = final evolution. */
  stage?: 0 | 1 | 2;
  size?: number;
  shiny?: boolean;
  /** Draws an undiscovered-pet silhouette instead of the pet. */
  silhouette?: boolean;
  className?: string;
  anim?: 'idle' | 'walk' | 'attack' | 'hurt';
};

function Eyes({ x1, x2, y, r = 3.2 }: { x1: number; x2: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x1} cy={y} r={r} fill="#241C18" />
      <circle cx={x2} cy={y} r={r} fill="#241C18" />
      <circle cx={x1 + 1} cy={y - 1} r={r * 0.35} fill="#fff" />
      <circle cx={x2 + 1} cy={y - 1} r={r * 0.35} fill="#fff" />
    </g>
  );
}

function Bitbug({ color, accent, stage }: { color: string; accent: string; stage: number }) {
  return (
    <g>
      {stage >= 1 && (
        <g opacity="0.55">
          <ellipse cx="34" cy="62" rx="20" ry="11" fill={accent} transform="rotate(-25 34 62)" />
          <ellipse cx="86" cy="62" rx="20" ry="11" fill={accent} transform="rotate(25 86 62)" />
        </g>
      )}
      {[0, 1, 2].map((i) => (
        <g key={i} stroke="#3B2F27" strokeWidth="3" strokeLinecap="round">
          <line x1="42" y1={70 + i * 9} x2="26" y2={76 + i * 9} />
          <line x1="78" y1={70 + i * 9} x2="94" y2={76 + i * 9} />
        </g>
      ))}
      <ellipse cx="60" cy="74" rx="26" ry="28" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <line x1="60" y1="47" x2="60" y2="101" stroke="#3B2F27" strokeWidth="2.5" />
      <text x="48" y="74" fontSize="13" fontWeight="700" fill="#FFFFFF">0</text>
      <text x="64" y="90" fontSize="13" fontWeight="700" fill="#FFFFFF">1</text>
      <circle cx="60" cy="42" r="15" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <Eyes x1={54} x2={66} y={41} />
      <path d="M53 49 Q60 54 67 49" stroke="#3B2F27" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M52 30 Q46 16 38 14" stroke="#3B2F27" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M68 30 Q74 16 82 14" stroke="#3B2F27" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="37" cy="14" r="3.5" fill={accent} />
      <circle cx="83" cy="14" r="3.5" fill={accent} />
      {stage >= 2 && <path d="M50 29 L54 16 L60 27 L66 16 L70 29 Z" fill={accent} stroke="#3B2F27" strokeWidth="2" strokeLinejoin="round" />}
    </g>
  );
}

function Datapup({ color, accent, stage }: { color: string; accent: string; stage: number }) {
  return (
    <g>
      <path d="M86 84 Q104 76 100 58" stroke="#3B2F27" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M86 84 Q104 76 100 58" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="58" cy="86" rx="28" ry="22" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <rect x="40" y="96" width="9" height="14" rx="4" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <rect x="68" y="96" width="9" height="14" rx="4" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <ellipse cx="42" cy="52" rx="9" ry="18" fill="#A87440" stroke="#3B2F27" strokeWidth="3" transform="rotate(14 42 52)" />
      <ellipse cx="78" cy="52" rx="9" ry="18" fill="#A87440" stroke="#3B2F27" strokeWidth="3" transform="rotate(-14 78 52)" />
      <circle cx="60" cy="56" r="22" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <Eyes x1={51} x2={69} y={52} r={3.6} />
      <ellipse cx="60" cy="63" rx="5" ry="3.6" fill="#241C18" />
      <path d="M54 69 Q60 74 66 69" stroke="#3B2F27" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="66" y="78" width="22" height="15" rx="2.5" fill={accent} stroke="#3B2F27" strokeWidth="2" transform="rotate(8 77 85)" />
      <text x="70" y="90" fontSize="8" fontWeight="700" fill="#FFFFFF" transform="rotate(8 77 85)">DATA</text>
      {stage >= 1 && <path d="M40 74 Q60 84 80 74" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" />}
      {stage >= 2 && (
        <g>
          <circle cx="60" cy="86" r="5" fill="#F2C94C" stroke="#3B2F27" strokeWidth="2" />
          <path d="M46 36 L50 26 L55 33 L60 24 L65 33 L70 26 L74 36 Z" fill="#F2C94C" stroke="#3B2F27" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

function NeuronNewt({ color, accent, stage }: { color: string; accent: string; stage: number }) {
  return (
    <g>
      {stage >= 2 && <path d="M44 62 Q20 40 16 62 Q28 64 44 70 Z M76 62 Q100 40 104 62 Q92 64 76 70 Z" fill={accent} opacity="0.6" stroke="#3B2F27" strokeWidth="2" strokeLinejoin="round" />}
      <path d="M72 84 Q108 84 100 54 Q98 40 108 32" stroke="#3B2F27" strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d="M72 84 Q108 84 100 54 Q98 40 108 32" stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="108" cy="32" r="6" fill={accent} stroke="#3B2F27" strokeWidth="2" />
      {stage >= 1 && (
        <g stroke={accent} strokeWidth="2.5" strokeLinecap="round">
          <line x1="108" y1="22" x2="108" y2="14" />
          <line x1="116" y1="28" x2="122" y2="24" />
          <line x1="100" y1="28" x2="94" y2="24" />
        </g>
      )}
      <ellipse cx="54" cy="84" rx="26" ry="17" fill={color} stroke="#3B2F27" strokeWidth="3" />
      {[34, 70].map((x) => (
        <g key={x}>
          <rect x={x} y="94" width="10" height="13" rx="5" fill={color} stroke="#3B2F27" strokeWidth="3" />
        </g>
      ))}
      <circle cx="46" cy="58" r="21" fill={color} stroke="#3B2F27" strokeWidth="3" />
      <Eyes x1={38} x2={54} y={54} r={3.6} />
      <path d="M40 66 Q46 71 52 66" stroke="#3B2F27" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="38" r="3" fill={accent} />
      <circle cx="40" cy="80" r="3" fill={accent} opacity="0.9" />
      <circle cx="56" cy="88" r="3" fill={accent} opacity="0.9" />
      <circle cx="68" cy="80" r="3" fill={accent} opacity="0.9" />
    </g>
  );
}

function Mystery() {
  return (
    <g>
      <ellipse cx="60" cy="78" rx="30" ry="26" />
      <circle cx="60" cy="48" r="22" />
      <circle cx="42" cy="30" r="8" />
      <circle cx="78" cy="30" r="8" />
    </g>
  );
}

function PetSvg({ speciesId, stage = 0, size = 120, shiny = false, silhouette = false, className }: Props) {
  const species = SPECIES_BY_ID[speciesId];
  const hasArt = ['bitbug', 'datapup', 'neuron-newt'].includes(speciesId);
  const showSilhouette = silhouette || !hasArt || !species;
  const color = species?.color ?? '#999';
  const accent = species?.accent ?? '#666';

  return (
    <svg
      viewBox="0 0 130 120"
      width={size}
      height={(size * 120) / 130}
      className={className}
      role="img"
      aria-label={showSilhouette ? 'Undiscovered pet' : `${species.stages[stage]}${shiny ? ' (shiny)' : ''}`}
      style={shiny && !showSilhouette ? { filter: 'hue-rotate(150deg) saturate(1.25)' } : undefined}
    >
      {stage >= 2 && !showSilhouette && <ellipse cx="62" cy="68" rx="56" ry="50" fill={accent} opacity="0.14" />}
      {showSilhouette ? (
        <g fill="#B9AA97" opacity="0.85">
          <Mystery />
          <text x="60" y="64" textAnchor="middle" fontSize="30" fontWeight="700" fill="#FFFFFF">?</text>
        </g>
      ) : speciesId === 'bitbug' ? (
        <Bitbug color={color} accent={accent} stage={stage} />
      ) : speciesId === 'datapup' ? (
        <Datapup color={color} accent={accent} stage={stage} />
      ) : (
        <NeuronNewt color={color} accent={accent} stage={stage} />
      )}
    </svg>
  );
}

type ArtProps = Props & { variant?: 'world' | 'battle'; flip?: boolean; pixelScale?: number; facing?: Dir; moving?: boolean };

export default function PetArt({ variant = 'battle', flip, pixelScale, anim = 'idle', facing = 'down', moving = false, ...props }: ArtProps) {
  const svg = <PetSvg {...props} />;
  const { speciesId, stage = 0, size = 120, shiny, silhouette } = props;
  const id = `pet-${speciesId}-${stage}-${variant}`;
  if (!SPRITES_ON || !hasSprite(id)) return svg;
  const name = SPECIES_BY_ID[speciesId]?.stages[stage];
  const filter = silhouette ? 'brightness(0) opacity(0.35)' : shiny ? 'hue-rotate(150deg) saturate(1.25)' : undefined;
  return (
    <SpriteFit
      id={id}
      anim={variant === 'world' ? facing : anim}
      frame={variant === 'world' && !moving ? 0 : undefined}
      width={size}
      pixelScale={pixelScale && variant === 'world' ? (pixelScale * 24) / SPRITES[id].frameW : pixelScale}
      flip={variant === 'world' ? false : flip}
      fallback={svg}
      style={{ filter }}
      label={silhouette ? 'Undiscovered pet' : `${name}${shiny ? ' (shiny)' : ''}`}
      className={props.className}
    />
  );
}
