import raw from './manifest.json';
// Sprites exported by `python generate_overworld.py --export-game`; kept apart so `npm run sprites` can't drop them.
import extra from './manifest.extra.json';
// Mob sprites cut from the supplied art sheets by `python scripts/mobs/build_mobs.py`.
import mobs from './manifest.mobs.json';
import hero from './manifest.hero.json';
import arenas from './manifest.arenas.json';
import book from './manifest.book.json';
import pets from './manifest.pets.json';

type SpriteAnim = { row: number; frames: number; fps: number };
type SpriteDef = {
  src: string;
  frameW: number;
  frameH: number;
  sheetW: number;
  sheetH: number;
  /** Where effects start from, as fractions of the frame. */
  hand?: { x: number; y: number };
  /** Mobs: where the drawing sits in its frame, as [top, bottom] fractions of the frame height. */
  ink?: number[];
  /** Game units the sprite's left edge sits from its footprint's left (can be negative): sprites are placed by their front centre. */
  dx?: number;
  anims: Record<string, SpriteAnim>;
};

export const SPRITES = { ...raw.sprites, ...extra.sprites, ...mobs.sprites, ...hero.sprites, ...arenas.sprites, ...book.sprites, ...pets.sprites } as Record<string, SpriteDef>;
export const BACKDROPS = raw.backdrops as Record<string, string>;
export const GROUND = raw.ground;

export const hasSprite = (id: string) => id in SPRITES;
/** CSS left for a footprint-anchored sprite at a pixel scale. */
export const spriteLeft = (id: string, scale: number) => (SPRITES[id]?.dx ?? 0) * scale;
