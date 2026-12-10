import { useEffect, useState, type CSSProperties } from 'react';
import { cachedWizardImage, wizardImage, lookKey, WIZ_H, WORLD_H, WORLD_W, CELL, WALK_FRAMES, type WizardImage, type WizardView } from './render';
import type { WizardLook } from './look';

export type WalkView = 'down' | 'up' | 'side';
const VIEW_ROW: Record<WalkView, number> = { down: 0, up: 1, side: 2 };

type Props = {
  look: WizardLook;
  view: 'battle' | 'world';
  /** Whole-number pixel scale. */
  scale: number;
  flip?: boolean;
  /** Overworld only: which way she faces (the sheet has her facing you, away, and to the right). */
  facing?: WalkView;
  /** Overworld only: play the walk cycle. */
  walking?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** The customised wizard as one crisp image: drawn once per look, scaled by a whole number, nearest-neighbour. */
export function useWizardImage(look: WizardLook, view: WizardView): WizardImage | null {
  const key = lookKey(look);
  const [img, setImg] = useState<WizardImage | null>(() => cachedWizardImage(look, view) ?? null);
  useEffect(() => {
    let live = true;
    const hit = cachedWizardImage(look, view);
    if (hit) setImg(hit);
    else
      wizardImage(look, view)
        .then((r) => live && setImg(r))
        .catch(() => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, view]);
  return img;
}

/** The map sprite: one row of the walk sheet for the direction she faces; the four frames step while she moves. */
function Walker({ look, scale, flip, facing = 'down', walking, className, style }: Pick<Props, 'look' | 'scale' | 'flip' | 'facing' | 'walking' | 'className' | 'style'>) {
  const sheet = useWizardImage(look, 'sheet');
  const w = WORLD_W * scale;
  const h = WORLD_H * scale;
  if (!sheet) return <div style={{ width: w, height: h }} aria-hidden="true" />;
  return (
    <div
      className={`${walking ? 'wiz-walk' : ''} ${className ?? ''}`}
      aria-hidden="true"
      style={{
        width: w,
        height: h,
        backgroundImage: `url(${sheet.src})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${w * WALK_FRAMES}px ${sheet.h * scale}px`,
        backgroundPositionX: 0,
        backgroundPositionY: -VIEW_ROW[facing] * h,
        imageRendering: 'pixelated',
        transform: flip ? 'scaleX(-1)' : undefined,
        ['--wiz-sheet' as string]: `${-w * WALK_FRAMES}px`,
        ...style,
      }}
    />
  );
}

export default function WizardSprite({ look, view, scale, flip, facing, walking, className, style }: Props) {
  const img = useWizardImage(look, view);
  if (view === 'world' && (walking !== undefined || facing)) return <Walker look={look} scale={scale} flip={flip} facing={facing} walking={walking} className={className} style={style} />;
  if (!img) return <div style={{ width: (view === 'battle' ? CELL : WORLD_W) * scale, height: (view === 'battle' ? WIZ_H : WORLD_H) * scale }} aria-hidden="true" />;
  return (
    <img
      src={img.src}
      alt=""
      draggable={false}
      className={className}
      style={{ width: img.w * scale, height: img.h * scale, imageRendering: 'pixelated', display: 'block', maxWidth: 'none', maxHeight: 'none', transform: flip ? 'scaleX(-1)' : undefined, ...style }}
    />
  );
}
