# Arena sprites

Everything visual in the arena comes from PNG sheets in `public/assets/arena/`.
They're pixel art in one fixed palette (Resurrect 64), and `npm run sprites`
rebuilds them and `src/arena/sprites/manifest.json` from `scripts/sprites/`:

- Creatures, enemies and objects are drawn as vectors, then `pixelate.mjs` turns
  them into pixels.
- The explorer (`explorer.mjs`) is placed pixel by pixel.
- The map (`ground.mjs`) is painted pixel by pixel from the tile layout in
  `src/arena/world/map.ts`, so changing the layout repaints the ground.

Pip is the exception: Pip is always the real mascot image (`public/edupip.png`)
and is never drawn as a sprite.

## Replacing a sprite with your own art

1. Open the sheet you want to redraw from `public/assets/arena/`.
2. Paint over it in Aseprite, or any pixel editor, and keep the same width,
   height and frame order. Export as a PNG with the same file name.
3. Add the file name to `KEEP` in `scripts/sprites/build.mjs`, so the next
   `npm run sprites` doesn't overwrite your work.
4. Run `npm run sprites:check`. It tells you if the sheet is the wrong shape.

If a PNG is missing or fails to load, the game falls back to the original SVG
art instead of showing a blank spot.

## Style rules that keep it looking like one game

- Use only the Resurrect 64 palette (`scripts/sprites/pixelate.mjs` lists it).
- No soft brushes, blur or semi-transparent pixels.
- Thick dark outline (`#2e222f`) around every character and object.
- Light comes from the top left.
- Enemies face left; the player and creatures face right.

## Sheet layouts (art pixels)

| Asset | Frame | Rows |
|---|---|---|
| Map (`ground.png`) | 2304x1408, 32 per tile | One image |
| Trees (`tree`) | 48x64 | One row: two shapes for each of the five areas |
| Player, world (`player-world-*`) | 32x48 | down, up, side (facing right); 4 walk frames each |
| Player, battle (`player-battle-*`) | 64x96 | idle (4), cast (2), hurt (1) |
| Creature, world (`pet-<id>-<stage>-world`) | 48x48 | idle (4), hurt (1) |
| Creature, battle (`pet-<id>-<stage>-battle`) | 64x64 | idle (4), hurt (1) |
| Enemy, world (`enemy-<id>-world`) | 48x48, big enemies 80x80 | idle (4), attack (2), hurt (1) |
| Enemy, battle (`enemy-<id>-battle`) | 128x128, big enemies 144x144 | idle (4), attack (2), hurt (1) |
| Buildings and props | Multiples of 32 | One image, with its base on the tiles it occupies |
| Puzzle rooms, chest, pad, gate | 32 wide | Two frames: closed or broken, then open or fixed |
| Backdrops (`backdrop-*`) | 640x360 | One image each |

The player is a stack of layers: body, jacket, head, hat and tool. Each shop item
has its own layer, generated from its colour in `src/arena/data/shop.ts`.

`<stage>` is 0, 1 or 2, the three evolutions. File names use save IDs (such as
`pet-bitbug-0-world.png`), so they differ from display names.

## Off switch

Build with `VITE_ARENA_SPRITES=0` to use the original SVG art.

## Running the tests

`npm test` needs Node 22.18+ or 24+, which run `.ts` files without flags.
