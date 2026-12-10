import { useEffect, useRef, useState } from 'react';
import Sprite from '../../arena/sprites/Sprite';
import TrainerArt from '../../arena/art/TrainerArt';
import type { Dir } from '../../arena/world/map';
import { prefersReducedMotion } from '../../lib/motion';

// A slice of the Arena overworld, built from the game's own ground map and
// sprites. The map is laid out at its native 960×600 and scaled to fit.

const MAP_W = 960;
// Which part of ground.png (the whole overworld) to show: the green meadow's crossroads, by the river.
const CROP = { x: 836, y: 1500 };

type Thing = { id: string; x: number; y: number; scale?: number; frame?: number; anim?: string; flip?: boolean; className?: string };

const THINGS: Thing[] = [
  { id: 'tree', x: 60, y: 120, frame: 0 }, { id: 'tree', x: 128, y: 168, frame: 1 }, { id: 'tree', x: 34, y: 230, frame: 4 },
  { id: 'tree', x: 770, y: 100, frame: 1 }, { id: 'tree', x: 820, y: 200, frame: 0 }, { id: 'tree', x: 690, y: 150, frame: 5 },
  { id: 'tree', x: 40, y: 560, frame: 0 }, { id: 'tree', x: 250, y: 592, frame: 4 }, { id: 'tree', x: 470, y: 598, frame: 1 }, { id: 'tree', x: 610, y: 598, frame: 0 },
  { id: 'building-lab', x: 330, y: 312 },
  { id: 'building-dome', x: 820, y: 312 },
  { id: 'building-kiosk', x: 452, y: 522 },
  { id: 'prop-lamp', x: 470, y: 330 }, { id: 'prop-lamp', x: 700, y: 330 },
  { id: 'prop-planter', x: 250, y: 300 }, { id: 'prop-planter', x: 400, y: 300 },
  { id: 'pad', x: 556, y: 96, anim: 'idle' },
  { id: 'prop-solar', x: 200, y: 140 },
  { id: 'npc-tipbot', x: 610, y: 150, anim: 'idle' },
];

type Hot = { key: string; sprite: string; x: number; y: number; scale?: number; anim?: string; flip?: boolean; className?: string; title: string; text: string };

const HOTSPOTS: Hot[] = [
  { key: 'vendor', sprite: 'npc-vendor', x: 516, y: 526, anim: 'idle', title: 'The trader', text: 'Spend battle credits on hats, robes and tablets.' },
  { key: 'terminal', sprite: 'terminal', x: 640, y: 316, title: 'Old terminal', text: 'Crack a puzzle room to repower part of the Reach.' },
  { key: 'crab', sprite: 'enemy-data-gremlin-world', x: 850, y: 430, anim: 'idle', className: 'ws__bob', title: 'Wild Scrap Crab', text: 'Walk into it to start a battle. Answer to cast.' },
  { key: 'chest', sprite: 'chest', x: 660, y: 420, anim: 'idle', title: 'Loot chest', text: 'Rare gear and pet treats for curious explorers.' },
  { key: 'wisp', sprite: 'enemy-static-sprite-world', x: 250, y: 420, anim: 'idle', className: 'ws__bob', title: 'Static Wisp', text: 'Weak to AI Tools questions. Bring the right spell.' },
];

// The explorer's loop along the stone paths, in map pixels (feet position).
const PATH: [number, number][] = [
  [556, 120], [556, 340], [860, 340], [860, 340], [556, 340], [150, 340], [108, 340], [108, 430], [108, 340], [556, 340], [556, 120],
];
const SPEED = 70; // map px per second

function segments() {
  const segs = PATH.slice(1).map((p, i) => {
    const a = PATH[i];
    const len = Math.hypot(p[0] - a[0], p[1] - a[1]);
    return { a, b: p, len: Math.max(len, 0.0001), pause: len === 0 ? 1.2 : 0 };
  });
  const total = segs.reduce((s, g) => s + g.len / SPEED + g.pause, 0);
  return { segs, total };
}
const ROUTE = segments();

function at(time: number): { x: number; y: number; dir: Dir; moving: boolean } {
  let t = ((time % ROUTE.total) + ROUTE.total) % ROUTE.total;
  for (const g of ROUTE.segs) {
    const d = g.len / SPEED + g.pause;
    if (t <= d) {
      if (g.pause) return { x: g.a[0], y: g.a[1], dir: 'down', moving: false };
      const k = t / d;
      const dx = g.b[0] - g.a[0];
      const dy = g.b[1] - g.a[1];
      const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      return { x: g.a[0] + dx * k, y: g.a[1] + dy * k, dir, moving: true };
    }
    t -= d;
  }
  return { x: PATH[0][0], y: PATH[0][1], dir: 'down', moving: false };
}

export default function WorldScene() {
  const box = useRef<HTMLDivElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const pet = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [dir, setDir] = useState<Dir>('down');
  const [petLeft, setPetLeft] = useState(false);
  const [moving, setMoving] = useState(true);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / MAP_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Walk the loop. Positions go straight to the DOM; React only hears about turns.
  useEffect(() => {
    if (prefersReducedMotion()) {
      setMoving(false);
      return;
    }
    let raf = 0;
    let last = { dir: 'down' as Dir, moving: true, petLeft: false };
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const me = at(t);
      const p = at(t - 0.55);
      if (walker.current) walker.current.style.transform = `translate(${me.x}px, ${me.y}px) translate(-50%, -100%)`;
      if (pet.current) pet.current.style.transform = `translate(${p.x}px, ${p.y + 6}px) translate(-50%, -100%)`;
      const pl = p.dir === 'left';
      if (me.dir !== last.dir || me.moving !== last.moving || pl !== last.petLeft) {
        last = { dir: me.dir, moving: me.moving, petLeft: pl };
        setDir(me.dir);
        setMoving(me.moving);
        setPetLeft(pl);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // One label is always showing, cycling, unless someone is pointing at a spot.
  useEffect(() => {
    if (held !== null || prefersReducedMotion()) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % HOTSPOTS.length), 3200);
    return () => window.clearInterval(id);
  }, [held]);

  const shown = HOTSPOTS[held ?? active];
  // Keep the label inside the frame: half its max width, plus a little air.
  const width = MAP_W * k;
  const half = width < 600 ? 116 : 172;
  const tipX = Math.min(Math.max(shown.x * k, half), width - half);
  const anchorY = shown.y * k - 40 * Math.max(k, 0.6);
  const below = anchorY < (width < 600 ? 104 : 120);
  const start = at(0);

  return (
    <div className="lp-frame">
      <i className="lp-gem lp-gem--tl" /><i className="lp-gem lp-gem--tr" /><i className="lp-gem lp-gem--bl" /><i className="lp-gem lp-gem--br" />
      <div className="lp-frame__inner">
        <div ref={box} className="ws px">
          <div className="ws__map" style={{ transform: `scale(${k})`, backgroundPosition: `-${CROP.x}px -${CROP.y}px` }} aria-hidden="true">
            {[...THINGS].sort((a, b) => a.y - b.y).map((t, i) => (
              <div key={`${t.id}-${i}`} className={`ws__thing ${t.className ?? ''}`} style={{ left: t.x, top: t.y, zIndex: Math.round(t.y) }}>
                <Sprite id={t.id} scale={t.scale ?? 2} frame={t.anim ? undefined : t.frame ?? 0} anim={t.anim} flip={t.flip} />
              </div>
            ))}
            {HOTSPOTS.map((h) => (
              <div key={h.key} className="ws__thing" style={{ left: h.x, top: h.y, zIndex: Math.round(h.y) }}>
                <div className={h.className}>
                  <Sprite id={h.sprite} scale={h.scale ?? 2} anim={h.anim} frame={h.anim ? undefined : 0} flip={h.flip} />
                </div>
              </div>
            ))}
            <div ref={pet} className="ws__thing" style={{ left: 0, top: 0, transform: `translate(${start.x}px, ${start.y + 6}px) translate(-50%, -100%)`, zIndex: 340 }}>
              <Sprite id="pet-bitbug-0-world" anim="idle" scale={2} flip={petLeft} />
            </div>
            <div ref={walker} className="ws__thing" style={{ left: 0, top: 0, transform: `translate(${start.x}px, ${start.y}px) translate(-50%, -100%)`, zIndex: 341 }}>
              <TrainerArt variant="world" facing={dir} moving={moving} size={32} pixelScale={2} />
            </div>
            <div className="ws__thing ws__fly" style={{ left: 380, top: 110, zIndex: 600 }}>
              <Sprite id="enemy-echo-sprite-world" anim="idle" scale={2} />
            </div>
          </div>

          {/* Clickable spots sit outside the scaled map so their labels stay readable. */}
          {HOTSPOTS.map((h, i) => (
            <button
              key={h.key}
              type="button"
              className="ws__hot lp-hot"
              style={{ left: h.x * k, top: h.y * k, width: 56 * Math.max(k, 0.6), height: 56 * Math.max(k, 0.6) }}
              aria-label={`${h.title}: ${h.text}`}
              aria-pressed={held === i}
              onPointerEnter={() => setHeld(i)}
              onPointerLeave={() => setHeld(null)}
              onFocus={() => setHeld(i)}
              onBlur={() => setHeld(null)}
              onClick={() => setHeld(i)}
            />
          ))}
          <div className={`ws__tip lp-plate ${below ? 'ws__tip--below' : ''}`} style={{ left: tipX, top: below ? shown.y * k + 10 : anchorY }} aria-hidden="true">
            <div className="px" style={{ flex: 'none' }}><Sprite id={shown.sprite} scale={2} anim={shown.anim} frame={shown.anim ? undefined : 0} /></div>
            <div>
              <div className="ws__tip-title">{shown.title}</div>
              <div className="ws__tip-text">{shown.text}</div>
            </div>
          </div>

          <div className="ws__banner lp-plate" aria-hidden="true">
            <div className="px"><Sprite id="building-kiosk" scale={1} frame={0} /></div>
            <div>
              <div className="ws__banner-title">The Shattered Reach</div>
              <div className="ws__banner-sub">Zone 1 · explore, trade, battle</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
