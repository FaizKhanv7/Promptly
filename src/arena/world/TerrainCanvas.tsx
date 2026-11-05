import { memo, useEffect, useRef } from 'react';
import { GROUND } from '../sprites/manifest';
import { MAP_H, MAP_W } from './map';

// The whole map drawn once to one canvas. It never changes as you walk, so it
// costs a single element however big the map is.
const PX_PER_TILE = 32;

type Props = { T: number; onFail: () => void };

export default memo(function TerrainCanvas({ T, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = new Image();
    image.onerror = onFail;
    image.onload = () => ref.current?.getContext('2d')?.drawImage(image, 0, 0);
    image.src = GROUND;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [onFail]);

  return <canvas ref={ref} width={MAP_W * PX_PER_TILE} height={MAP_H * PX_PER_TILE} className="pointer-events-none absolute left-0 top-0" style={{ width: MAP_W * T, height: MAP_H * T, imageRendering: 'pixelated' }} aria-hidden="true" />;
});
