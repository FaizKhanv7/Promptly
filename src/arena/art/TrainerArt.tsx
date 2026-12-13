import { DEFAULT_EQUIPPED, ITEM_BY_ID } from '../data/shop';
import { SPRITES_ON } from '../sprites/flag';
import type { ReactNode } from 'react';
import { SPRITES, hasSprite } from '../sprites/manifest';
import { snapScale } from '../sprites/scale';
import Sprite from '../sprites/Sprite';
import type { Dir } from '../world/map';
import type { Equipped } from '../types';
import type { WizardLook } from '../wizard/look';
import WizardSprite from '../wizard/WizardSprite';
import { dropin } from '../lib/dropins';
import { DropWalker } from './SheetSprite';
import { WORLD_SIZE, WORLD_UNIT } from '../wizard/render';

type Props = { /** How big the map wizard is drawn (see WORLD_SIZE); the Library passes its own. */ worldSize?: number; equipped?: Equipped; size?: number; className?: string; casting?: boolean; /** The wizard the player designed; when set it replaces the stock explorer. */ wizard?: WizardLook };
type ArtProps = Props & {
  /** 'world' is the small walking sprite, 'battle' the large one. */
  variant?: 'world' | 'battle';
  facing?: Dir;
  moving?: boolean;
  hurt?: boolean;
  pixelScale?: number;
};

const OUT = '#203829';
const HAIR = '#4A3626';

// The player is a young AI engineer: headgear sits on top of short hair, the
// "robe" slot is a hoodie or jacket, and the "wand" slot is the glow color
// of the handheld tablet used to run programs.

function Hair() {
  return <path d="M34 44 Q32 22 52 22 Q72 22 70 44 Q64 34 52 33 Q40 34 34 44 Z" fill={HAIR} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />;
}

function Headgear({ id, color }: { id: string; color: string }) {
  switch (id) {
    case 'hat-crown':
      return (
        <g>
          <Hair />
          <path d="M33 34 H71 L68 26 L60 31 L52 22 L44 31 L36 26 Z" fill={color} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          {[36, 52, 68].map((x) => (
            <circle key={x} cx={x} cy={x === 52 ? 21 : 25} r="2.4" fill="#50EC8B" stroke={OUT} strokeWidth="1.2" />
          ))}
        </g>
      );
    case 'hat-beanie':
      return (
        <g>
          <path d="M31 40 Q31 16 52 16 Q73 16 73 40 Z" fill={color} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="29" y="36" width="46" height="8" rx="4" fill="#F2C94C" stroke={OUT} strokeWidth="2" />
          <circle cx="52" cy="14" r="5" fill="#F2C94C" stroke={OUT} strokeWidth="2" />
        </g>
      );
    case 'hat-hood':
      return (
        <g>
          <path d="M28 54 Q24 14 52 12 Q80 14 76 54 Q64 40 52 40 Q40 40 28 54 Z" fill={color} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="42" cy="26" r="2" fill="#50EC8B" />
          <circle cx="62" cy="22" r="1.6" fill="#50EC8B" />
          <circle cx="54" cy="32" r="1.4" fill="#9DF4BE" />
        </g>
      );
    case 'hat-rift':
      return (
        <g>
          <Hair />
          <path d="M33 36 H71 V31 H33 Z" fill="#3E3546" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          {[
            [38, 22],
            [52, 14],
            [66, 22],
          ].map(([x, top]) => (
            <path key={x} d={`M${x - 5} 31 L${x} ${top} L${x + 5} 31 Z`} fill={color} stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
          ))}
          <circle cx="52" cy="33.5" r="1.8" fill="#30E1B9" />
        </g>
      );
    case 'hat-jester':
      return (
        <g>
          <path d="M32 40 Q16 14 18 28 Q20 36 32 40 Z" fill={color} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M72 40 Q88 14 86 28 Q84 36 72 40 Z" fill="#47BF75" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M38 40 Q52 6 66 40 Z" fill="#E0A93B" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="18" cy="26" r="3.5" fill="#F2C94C" stroke={OUT} strokeWidth="1.5" />
          <circle cx="86" cy="26" r="3.5" fill="#F2C94C" stroke={OUT} strokeWidth="1.5" />
        </g>
      );
    default:
      // Headset: band over the hair, ear cups and a mic boom.
      return (
        <g>
          <Hair />
          <path d="M33 52 Q31 20 52 20 Q73 20 71 52" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <path d="M33 52 Q31 20 52 20 Q73 20 71 52" fill="none" stroke={OUT} strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
          <rect x="28" y="46" width="9" height="14" rx="4" fill={color} stroke={OUT} strokeWidth="2.2" />
          <rect x="67" y="46" width="9" height="14" rx="4" fill={color} stroke={OUT} strokeWidth="2.2" />
          <path d="M70 58 Q68 68 58 66" fill="none" stroke={OUT} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="57" cy="66" r="2.6" fill="#50EC8B" stroke={OUT} strokeWidth="1.5" />
        </g>
      );
  }
}

function TrainerSvg({ equipped = DEFAULT_EQUIPPED, size = 120, className, casting = false }: Props) {
  const hat = ITEM_BY_ID[equipped.hat] ?? ITEM_BY_ID[DEFAULT_EQUIPPED.hat];
  const robe = ITEM_BY_ID[equipped.robe] ?? ITEM_BY_ID[DEFAULT_EQUIPPED.robe];
  const wand = ITEM_BY_ID[equipped.wand] ?? ITEM_BY_ID[DEFAULT_EQUIPPED.wand];

  return (
    <svg viewBox="0 0 104 124" width={size} height={(size * 124) / 104} className={className} role="img" aria-label="Your engineer">
      <ellipse cx="52" cy="118" rx="26" ry="4.5" fill="#241C18" opacity="0.12" />
      {/* legs */}
      <rect x="38" y="100" width="11" height="16" rx="3" fill="#2B4B37" stroke={OUT} strokeWidth="2.5" />
      <rect x="55" y="100" width="11" height="16" rx="3" fill="#2B4B37" stroke={OUT} strokeWidth="2.5" />
      <rect x="35" y="112" width="16" height="6" rx="3" fill="#F3F9F5" stroke={OUT} strokeWidth="2.2" />
      <rect x="53" y="112" width="16" height="6" rx="3" fill="#F3F9F5" stroke={OUT} strokeWidth="2.2" />
      {/* hoodie / jacket */}
      <path d="M28 104 Q24 78 38 66 L66 66 Q80 78 76 104 Z" fill={robe.color} stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M44 66 Q52 78 60 66" fill="#F5D9BF" stroke={OUT} strokeWidth="2" />
      <line x1="52" y1="76" x2="52" y2="104" stroke={OUT} strokeWidth="2" opacity="0.55" />
      <rect x="38" y="88" width="28" height="12" rx="4" fill="#FFFFFF" opacity="0.18" stroke={OUT} strokeWidth="1.5" />
      <circle cx="46" cy="72" r="1.8" fill="#FFFFFF" opacity="0.8" />
      <circle cx="58" cy="72" r="1.8" fill="#FFFFFF" opacity="0.8" />
      {/* head */}
      <circle cx="52" cy="52" r="17" fill="#F5D9BF" stroke={OUT} strokeWidth="3" />
      <circle cx="45" cy="52" r="2.6" fill={OUT} />
      <circle cx="59" cy="52" r="2.6" fill={OUT} />
      <path d="M46 60 Q52 65 58 60" stroke={OUT} strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="58" r="3" fill="#F0A8A0" opacity="0.7" />
      <circle cx="64" cy="58" r="3" fill="#F0A8A0" opacity="0.7" />
      <Headgear id={hat.id} color={hat.color} />
      {/* arm and handheld tablet; its screen glows in the chosen cursor color */}
      <path d="M76 86 Q86 80 88 68" fill="none" stroke={robe.color} strokeWidth="9" strokeLinecap="round" />
      <path d="M76 86 Q86 80 88 68" fill="none" stroke={OUT} strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
      {casting && <circle cx="95" cy="58" r="17" fill={wand.color} opacity="0.32" />}
      <g transform="rotate(-12 95 58)">
        <rect x="85" y="47" width="21" height="22" rx="3.5" fill="#203829" stroke={OUT} strokeWidth="2.2" />
        <rect x="88" y="50" width="15" height="16" rx="2" fill={wand.color} />
        <path d="M90 56 H99 M90 60 H96" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      </g>
    </svg>
  );
}

// The sprite explorer is a stack of layers, so each outfit shows on the character.
function PlayerStack({ view, equipped, anim, frame, flip, width, height, scale, svg, className }: {
  view: 'world' | 'battle';
  equipped: Equipped;
  anim: string;
  frame?: number;
  flip: boolean;
  width: number;
  height: number;
  scale: number;
  svg: ReactNode;
  className?: string;
}) {
  const id = (name: string) => `player-${view}-${name}`;
  const layers = [id('body'), id(`jacket-${equipped.robe}`), id('head'), id(`hat-${equipped.hat}`), id(`tool-${equipped.wand}`)];
  return (
    <div role="img" aria-label="Your explorer" className={className} style={{ position: 'relative', width, height }}>
      {layers.map((layer, i) => (
        <Sprite key={layer} id={layer} anim={anim} frame={frame} flip={flip} scale={scale} fallback={i === 0 ? svg : null} style={{ position: 'absolute', left: '50%', bottom: 0, marginLeft: -(SPRITES[layer]?.frameW ?? 0) * scale / 2 }} />
      ))}
    </div>
  );
}

/** The wizard: one finished walk sheet (down, up, side x 4 frames). Outfit choices don't change it. */
function Hero({ view, anim, frame, flip, scale, width, height, svg, className, idle }: {
  view: 'world' | 'battle';
  anim: string;
  frame?: number;
  flip: boolean;
  scale: number;
  width: number;
  height: number;
  svg: ReactNode;
  className?: string;
  idle?: boolean;
}) {
  const id = `hero-${view}`;
  const w = (SPRITES[id]?.frameW ?? 0) * scale;
  const h = view === 'battle' ? Math.max(height, (SPRITES[id]?.frameH ?? 0) * scale) : height;
  return (
    <div role="img" aria-label="Your explorer" className={className} style={{ position: 'relative', width, height: h }}>
      <div className={idle ? 'hero-idle' : undefined} style={{ position: 'absolute', left: '50%', bottom: 0, marginLeft: -w / 2, ['--hero-u' as string]: `${scale * (view === 'battle' ? 2 : 1)}px` }}>
        <Sprite id={id} anim={anim} frame={frame} flip={flip} scale={scale} fallback={svg} />
      </div>
    </div>
  );
}

/** The player's own wizard: the same customised image in battle and on the map (a quarter-size version of it). */
function CustomHero({ look, view, facing, moving, idle, scale, width, height, className }: { look: WizardLook; view: 'world' | 'battle'; facing: Dir; moving: boolean; idle: boolean; scale: number; width: number; height: number; className?: string }) {
  return (
    <div role="img" aria-label={look.name ? `${look.name}, your wizard` : 'Your wizard'} className={className} style={{ position: 'relative', width, height }}>
      {/* centred with flex, not a transform: hero-idle animates transform and would throw the sprite half a body to the right */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'center' }}>
      <div className={idle ? 'hero-idle' : undefined} style={{ ['--hero-u' as string]: `${scale * (view === 'battle' ? 2 : 1)}px` }}>
        <WizardSprite look={look} view={view} scale={scale} flip={view === 'world' && facing === 'left'} facing={facing === 'up' ? 'up' : facing === 'down' ? 'down' : 'side'} walking={view === 'world' && moving} />
      </div>
      </div>
    </div>
  );
}

/** The wizard's map sheet, when one has been dropped into assets/wizard/. */
const WIZARD_DROP = dropin('wizard', 'wizard', 'wizard_world', 'world');

export default function TrainerArt(props: ArtProps) {
  // A dropped-in 4-direction sheet replaces the wizard on the map; the built-in wizard shows until it loads.
  if (WIZARD_DROP && props.variant === 'world') {
    const size = props.size ?? 180;
    return <DropWalker drop={WIZARD_DROP} facing={props.facing ?? 'down'} moving={!!props.moving} height={size * 1.4} w={size} h={size * 1.5} fallback={<TrainerArtBase {...props} />} label="You" />;
  }
  return <TrainerArtBase {...props} />;
}

function TrainerArtBase({ variant = 'battle', facing = 'down', moving = false, hurt = false, pixelScale, ...props }: ArtProps) {
  const svg = <TrainerSvg {...props} />;
  if (!SPRITES_ON) return svg;
  const { size = 180, casting, equipped = DEFAULT_EQUIPPED, className } = props;
  const height = size * 1.5;
  if (props.wizard) {
    if (variant === 'world') return <CustomHero look={props.wizard} view="world" facing={facing} moving={moving} idle={!moving} scale={((pixelScale ?? size / 16) / WORLD_UNIT) * (props.worldSize ?? WORLD_SIZE)} width={size} height={height} className={className} />;
    return <CustomHero look={props.wizard} view="battle" facing="right" moving={false} idle={!casting && !hurt} scale={pixelScale ?? snapScale(size, 108)} width={size} height={size * 1.5} className={className} />;
  }
  if (hasSprite(`hero-${variant}`)) {
    if (variant === 'world') {
      const side = facing === 'left' || facing === 'right';
      return <Hero view="world" anim={side ? 'side' : facing} frame={moving ? undefined : 0} flip={facing === 'left'} width={size} height={height} scale={pixelScale ?? size / 16} svg={svg} className={className} idle={!moving} />;
    }
    // In battle the wizard faces right, towards the drifter: standing, staff out when casting, flinching when hit.
    return <Hero view="battle" anim="side" frame={casting ? 2 : 0} flip={false} width={size} height={size * 1.5} scale={pixelScale ?? snapScale(size, 108)} svg={svg} className={className} idle={!casting && !hurt} />;
  }
  if (variant === 'world') {
    const side = facing === 'left' || facing === 'right';
    return <PlayerStack view="world" equipped={equipped} anim={side ? 'side' : facing} frame={moving ? undefined : 0} flip={facing === 'left'} width={size} height={height} scale={pixelScale ?? size / 16} svg={svg} className={className} />;
  }
  return <PlayerStack view="battle" equipped={equipped} anim={hurt ? 'hurt' : casting ? 'cast' : 'idle'} flip={false} width={size} height={height} scale={pixelScale ?? snapScale(size, 64)} svg={svg} className={className} />;
}
