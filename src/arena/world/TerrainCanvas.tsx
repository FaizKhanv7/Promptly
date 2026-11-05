import { memo, useEffect, useRef } from 'react';
import { TERRAIN } from '../sprites/manifest';
import { tileLayers } from './autotile';
import { GRID, MAP_H, MAP_W, districtAt } from './map';

// The whole 72x44 ground drawn once to one canvas. It never changes as you
// walk, so it costs a single element however big the map is.
type Props = { T: number; hash: (x: number, y: number, s?: number) => number; onFail: () => void };

export default memo(function TerrainCanvas({ T, hash, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = new Image();
    image.onerror = onFail;
    image.onload = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      const t = TERRAIN.tile;
      ctx.imageSmoothingEnabled = false;
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const near = { n: GRID[y - 1]?.[x], e: GRID[y][x + 1], s: GRID[y + 1]?.[x], w: GRID[y][x - 1] };
          const biome = districtAt(x, y)?.id ?? 'plaza';
          for (const name of tileLayers(GRID[y][x], near, x, y, biome, hash(x, y, 21))) {
            const [col, row] = TERRAIN.tiles[name];
            ctx.drawImage(image, col * t, row * t, t, t, x * t, y * t, t, t);
          }
        }
      }
    };
    image.src = TERRAIN.src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [hash, onFail]);

  return (
    <canvas
      ref={ref}
      width={MAP_W * TERRAIN.tile}
      height={MAP_H * TERRAIN.tile}
      className="pointer-events-none absolute left-0 top-0"
      style={{ width: MAP_W * T, height: MAP_H * T, imageRendering: 'pixelated' }}
      aria-hidden="true"
    />
  );
});
