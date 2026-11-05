// The off switch for the sprite renderer. Set VITE_ARENA_SPRITES=0 at build
// time to fall back to the original SVG arena art.
export const SPRITES_ON = import.meta.env.VITE_ARENA_SPRITES !== '0';
