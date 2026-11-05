import raw from './manifest.json';

export type SpriteAnim = { row: number; frames: number; fps: number };
export type SpriteDef = {
  src: string;
  frameW: number;
  frameH: number;
  sheetW: number;
  sheetH: number;
  /** Where effects start from, as fractions of the frame. */
  hand?: { x: number; y: number };
  anims: Record<string, SpriteAnim>;
};

export const SPRITES = raw.sprites as Record<string, SpriteDef>;
export const BACKDROPS = raw.backdrops as Record<string, string>;
export const TERRAIN = raw.terrain as unknown as { src: string; tile: number; tiles: Record<string, [number, number]> };

export const hasSprite = (id: string) => id in SPRITES;
