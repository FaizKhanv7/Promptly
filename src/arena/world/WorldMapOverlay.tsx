// Full-screen world map: every district, your position, linked teleport
// pads (click one to fast-travel) and the current quest target. The pads are
// real buttons so the map works with a keyboard and a screen reader too.

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation2, X } from 'lucide-react';
import { UI_FONT } from '../../lib/typography';
import { translateText } from '../../lib/pageTranslator';
import { DISTRICTS, ENTITIES, GRID, MAP_H, MAP_W, PADS, districtAt, type Gates } from './map';
import { MAP_COLORS } from './palette';
import { btnPrimary } from '../ui';

const PX = 12;

type Props = {
  pos: { x: number; y: number };
  gates: Gates;
  linkedPads: string[];
  cleared: string[];
  chestsOpened: string[];
  target: { x: number; y: number; label: string } | null;
  onTravel: (padId: string) => void;
  onClose: () => void;
};

export default function WorldMapOverlay({ pos, gates, linkedPads, cleared, chestsOpened, target, onTravel, onClose }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    GRID.forEach((row, y) =>
      row.forEach((k, x) => {
        c.fillStyle = (k === 'gateM' && gates.m) || (k === 'gateB' && gates.b) ? MAP_COLORS.path : MAP_COLORS[k];
        c.fillRect(x * PX, y * PX, PX, PX);
      }),
    );
    // Faint district outlines and labels
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(38,50,44,0.35)';
    c.setLineDash([8, 6]);
    for (const d of DISTRICTS) c.strokeRect(d.x1 * PX, d.y1 * PX, (d.x2 - d.x1 + 1) * PX, (d.y2 - d.y1 + 1) * PX);
    c.setLineDash([]);
    c.font = `800 17px ${UI_FONT}`;
    c.textAlign = 'center';
    for (const d of DISTRICTS) {
      const cx = ((d.x1 + d.x2 + 1) / 2) * PX;
      const cy = ((d.y1 + d.y2 + 1) / 2) * PX;
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(255,255,255,0.92)';
      const name = translateText(d.name);
      c.strokeText(name, cx, cy);
      c.fillStyle = '#1B673B';
      c.fillText(name, cx, cy);
    }
    for (const e of ENTITIES) {
      if (e.type === 'pad' || e.type === 'sign' || e.type === 'puzzle') continue;
      if (e.type === 'chest' && chestsOpened.includes(e.id)) continue;
      c.fillStyle = e.type === 'enemy' ? (cleared.includes(e.id) ? '#3F9A62' : '#D1453B') : e.type === 'npc' ? '#7A58A8' : '#F2C94C';
      c.beginPath();
      c.arc((e.x + 0.5) * PX, (e.y + 0.5) * PX, e.type === 'enemy' ? 4.5 : 3.5, 0, 6.283);
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#241C18';
      c.stroke();
    }
  }, [gates, cleared, chestsOpened]);

  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);

  const pct = (v: number, max: number) => `${((v + 0.5) / max) * 100}%`;
  const here = districtAt(pos.x, pos.y);

  return (
    <div className="absolute inset-0 z-[85] flex items-center justify-center bg-ink/75 p-3 sm:p-6">
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-label="World map"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 22 }}
        className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-black/10 bg-surface shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]"
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink bg-gradient-to-b from-[#DEFBE9] to-[#B8EDCD] px-4 py-2.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1F8549]">World map</p>
            <p className="text-lg font-semibold text-ink">{here ? `You are in ${here.name}` : 'The Shattered Reach'}</p>
          </div>
          <button type="button" data-autofocus="" onClick={onClose} aria-label="Close map" className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-surface hover:bg-surface-inset">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 sm:p-4">
          <div className="relative mx-auto w-full max-w-[864px] overflow-hidden rounded-2xl border border-black/10" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
            <canvas ref={ref} width={MAP_W * PX} height={MAP_H * PX} className="block h-full w-full" aria-hidden="true" />
            {PADS.map((p) => {
              const on = linkedPads.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!on}
                  onClick={() => onTravel(p.id)}
                  aria-label={on ? `Travel to ${p.name}` : `${p.name} pad, not yet linked`}
                  title={on ? `Travel to ${p.name}` : `${p.name}: walk to this pad to link it`}
                  className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] transition-transform focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#1F8549] ${on ? 'bg-[#9DF4BE] hover:scale-125' : 'cursor-not-allowed bg-[#D1D5DB]'}`}
                  style={{ left: pct(p.x, MAP_W), top: pct(p.y, MAP_H) }}
                >
                  <MapPin className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                </button>
              );
            })}
            {target && (
              <span className="arena-float pointer-events-none absolute -translate-x-1/2 -translate-y-full text-[#F2A900] drop-shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]" style={{ left: pct(target.x, MAP_W), top: pct(target.y, MAP_H) }} aria-hidden="true">
                <span className="block text-2xl leading-none">★</span>
              </span>
            )}
            <span className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: pct(pos.x, MAP_W), top: pct(pos.y, MAP_H) }} aria-hidden="true">
              <span className="arena-pulse absolute -inset-2 rounded-full bg-[#FFFFFF]/70" />
              <Navigation2 className="relative h-6 w-6 fill-[#FFFFFF] text-ink" />
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PADS.map((p) => {
              const on = linkedPads.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!on}
                  onClick={() => onTravel(p.id)}
                  className={`${on ? btnPrimary : 'inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-surface-inset px-4 py-2 text-sm font-bold text-[#8C7A64]'} !justify-start`}
                >
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {on ? p.name : `${p.name} (not linked)`}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-[#615448]">
            Walk into a teleport pad to link it, then travel to it from here. {target ? `★ marks your quest: ${target.label}.` : ''} Red dots are glitches, green are debugged, gold are data caches, purple are helpers.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
