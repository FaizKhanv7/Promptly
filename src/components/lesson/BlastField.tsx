import { memo, useEffect, useRef, useState } from 'react';
import type { GameCard } from '../../data/modules';
import { mulberry32 } from '../../lib/gameLogic';

type Ball = { x: number; y: number; vx: number; vy: number; radius: number };
type Shot = { id: string; x0: number; y0: number; x1: number; y1: number; angle: number; dur: number; color: string };
type Impact = { id: string; x: number; y: number; color: string; seed: number; rotation: number; delay: number };
type Splat = { id: string; x: number; y: number; size: number; color: string; seed: number; delay: number };

/** Paint colors the gun cycles through; the hopper always shows the color of the next shot. */
const PAINT = ['#ff3d81', '#2ee6a6', '#ffd23f', '#3ec1ff', '#b072ff', '#ff8a3d'];
const MAX_SPLATS = 10;

const MAX_AIM = 86;
const shipDiameter = (width: number) => Math.round(Math.max(120, Math.min(190, width * 0.34)));

/** Ball size grows with the amount of text it has to hold, then shrinks to fit the field. */
function pickDiameters(texts: string[], width: number, height: number) {
  const base = texts.map((text) => (text.length <= 18 ? 160 : text.length <= 40 ? 190 : text.length <= 75 ? 220 : 250));
  const used = base.reduce((sum, d) => sum + (Math.PI * d * d) / 4, 0);
  const scale = Math.min(1, Math.sqrt((width * height * 0.3) / Math.max(1, used)));
  return base.map((d) => Math.max(104, Math.round(d * scale)));
}

/**
 * Blast field: answer targets drift around the sky, a pod sits half off the bottom edge,
 * its paintball gun follows the pointer, and clicking a target fires a paintball that
 * pops it into confetti and a splat that stays on the sky. One rAF loop moves everything so React never
 * re-renders per frame.
 */
const BlastField = memo(function BlastField({
  order,
  cardById,
  hit,
  wrong,
  onBlast,
  disabled,
}: {
  order: string[];
  cardById: Map<string, GameCard>;
  correctId?: string;
  hit: string[];
  wrong: string[];
  onBlast: (card: GameCard) => void;
  disabled: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const barrelRef = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const balls = useRef(new Map<string, Ball>());
  const ship = useRef({ cx: 0, cy: 0, r: 95 });
  const inactive = useRef(new Set<string>());
  const paused = useRef(disabled);
  const shotLocked = useRef(false);
  const shotTimer = useRef<number | null>(null);
  const [diameters, setDiameters] = useState<number[]>([]);
  const [shipSize, setShipSize] = useState(190);
  const [shots, setShots] = useState<Shot[]>([]);
  const [impacts, setImpacts] = useState<Impact[]>([]);
  const [splats, setSplats] = useState<Splat[]>([]);
  const [paintIndex, setPaintIndex] = useState(0);
  const [shooting, setShooting] = useState(false);
  const paint = PAINT[paintIndex % PAINT.length];

  inactive.current = new Set([...hit, ...wrong]);
  paused.current = disabled;

  useEffect(() => () => { if (shotTimer.current !== null) window.clearTimeout(shotTimer.current); }, []);

  const setBarrel = (degrees: number) => {
    if (barrelRef.current) barrelRef.current.style.transform = `rotate(${degrees}deg)`;
  };

  // Lay the targets out whenever a new prompt arrives or the field changes size.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    shotLocked.current = false;
    setShooting(false);
    let previous = '';
    const layout = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      if (!width || !height) return;
      const key = `${width}x${height}`;
      if (key === previous) return;
      previous = key;
      const size = shipDiameter(width);
      ship.current = { cx: width / 2, cy: height - size * 0.15, r: size / 2 };
      setShipSize(size);
      setBarrel(0);
      const sizes = pickDiameters(order.map((id) => cardById.get(id)?.text ?? ''), width, height);
      setDiameters(sizes);
      const rand = mulberry32(order.join('|').split('').reduce((value, char) => (value * 31 + char.charCodeAt(0)) | 0, 17));
      const placed: Ball[] = [];
      const next = new Map<string, Ball>();
      order.forEach((id, index) => {
        const radius = sizes[index] / 2;
        let spot = { x: width / 2, y: radius + 12 };
        let found = false;
        for (let attempt = 0; attempt < 120 && !found; attempt++) {
          const x = radius + 10 + rand() * Math.max(1, width - radius * 2 - 20);
          const y = radius + 10 + rand() * Math.max(1, height - radius * 2 - 40);
          const clearOfShip = Math.hypot(x - ship.current.cx, y - ship.current.cy) > radius + ship.current.r + 12;
          const clearOfOthers = placed.every((other) => Math.hypot(x - other.x, y - other.y) > radius + other.radius + 10);
          if (clearOfShip && clearOfOthers) { spot = { x, y }; found = true; }
        }
        const angle = rand() * Math.PI * 2;
        const speed = 48 + rand() * 38;
        const ball = { x: spot.x, y: spot.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius };
        placed.push(ball);
        next.set(id, ball);
      });
      balls.current = next;
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(root);
    return () => observer.disconnect();
    // cardById only changes together with order
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  // Drift, wall bounces, ball collisions and the ship acting as an immovable rock.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let previous = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - previous) / 1000, .035);
      previous = now;
      const width = root.clientWidth;
      const height = root.clientHeight;
      const active = order.filter((id) => !inactive.current.has(id)).map((id) => balls.current.get(id)).filter((ball): ball is Ball => !!ball);
      if (!paused.current && !reducedMotion.matches && width && height) {
        const { cx, cy, r: shipR } = ship.current;
        for (const ball of active) {
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          const minX = ball.radius + 4;
          const maxX = width - ball.radius - 4;
          const minY = ball.radius + 4;
          const maxY = height - ball.radius - 4;
          if (ball.x < minX || ball.x > maxX) { ball.x = Math.max(minX, Math.min(maxX, ball.x)); ball.vx *= -1; }
          if (ball.y < minY || ball.y > maxY) { ball.y = Math.max(minY, Math.min(maxY, ball.y)); ball.vy *= -1; }
          const dx = ball.x - cx;
          const dy = ball.y - cy;
          const distance = Math.max(.001, Math.hypot(dx, dy));
          const reach = ball.radius + shipR * .94;
          if (distance < reach) {
            const nx = dx / distance;
            const ny = dy / distance;
            ball.x = cx + nx * reach;
            ball.y = cy + ny * reach;
            const along = ball.vx * nx + ball.vy * ny;
            if (along < 0) { ball.vx -= 2 * along * nx; ball.vy -= 2 * along * ny; }
          }
        }
        for (let i = 0; i < active.length; i++) {
          for (let j = i + 1; j < active.length; j++) {
            const a = active[i];
            const b = active[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let distance = Math.hypot(dx, dy);
            if (distance < .001) { dx = 1; dy = 0; distance = 1; }
            const separation = a.radius + b.radius + 3;
            if (distance >= separation) continue;
            const nx = dx / distance;
            const ny = dy / distance;
            const overlap = (separation - distance) / 2;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (closing < 0) {
              a.vx += closing * nx;
              a.vy += closing * ny;
              b.vx -= closing * nx;
              b.vy -= closing * ny;
            }
          }
        }
      }
      for (const id of order) {
        const ball = balls.current.get(id);
        const button = buttons.current.get(id);
        if (!ball || !button) continue;
        button.style.left = `${ball.x}px`;
        button.style.top = `${ball.y}px`;
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [order]);

  const aim = (event: React.PointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (!root || disabled || shotLocked.current) return;
    const bounds = root.getBoundingClientRect();
    const { cx, cy } = ship.current;
    const angle = Math.atan2(event.clientX - bounds.left - cx, cy - (event.clientY - bounds.top)) * 180 / Math.PI;
    setBarrel(Math.max(-MAX_AIM, Math.min(MAX_AIM, angle)));
  };

  const shoot = (card: GameCard, index: number) => {
    if (shotLocked.current || paused.current) return;
    const ball = balls.current.get(card.id);
    if (!ball) return;
    shotLocked.current = true;
    setShooting(true);
    for (const button of buttons.current.values()) button.disabled = true;
    const { cx, cy, r } = ship.current;
    const aimAngle = Math.max(-MAX_AIM, Math.min(MAX_AIM, Math.atan2(ball.x - cx, cy - ball.y) * 180 / Math.PI));
    setBarrel(aimAngle);
    const radians = aimAngle * Math.PI / 180;
    const muzzle = r + 22;
    const x0 = cx + Math.sin(radians) * muzzle;
    const y0 = cy - Math.cos(radians) * muzzle;
    const dx = ball.x - x0;
    const dy = ball.y - y0;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const travel = Math.max(0, distance - ball.radius * .82);
    const x1 = x0 + dx / distance * travel;
    const y1 = y0 + dy / distance * travel;
    const dur = Math.round(Math.max(110, Math.min(380, travel / 2.3)));
    const seed = (index + 1) * 7919 + Math.round(ball.x * 3 + ball.y * 7);
    const id = `${card.id}-${Date.now()}`;
    setShots((current) => [...current, { id, x0, y0, x1, y1, angle: Math.atan2(dx, -dy) * 180 / Math.PI, dur, color: paint }]);
    setImpacts((current) => [...current, { id, x: ball.x, y: ball.y, color: BALLS[index % BALLS.length].base, seed, rotation: seed % 90 - 45, delay: dur }]);
    setSplats((current) => [...current, { id, x: ball.x, y: ball.y, size: ball.radius * 2.6, color: paint, seed, delay: dur }].slice(-MAX_SPLATS));
    setPaintIndex((current) => current + 1);
    const commitShot = () => {
      if (paused.current) { shotTimer.current = window.setTimeout(commitShot, 100); return; }
      shotTimer.current = null;
      onBlast(card);
    };
    shotTimer.current = window.setTimeout(commitShot, dur);
  };

  return (
    <div
      ref={rootRef}
      onPointerMove={aim}
      role="group"
      aria-label="Blast field"
      className="blast-field absolute inset-0 overflow-hidden"
    >
      {splats.map((splat) => (
        <span
          key={splat.id}
          className="blast-splat pointer-events-none absolute"
          style={{ left: splat.x, top: splat.y, width: splat.size, height: splat.size, marginLeft: -splat.size / 2, marginTop: -splat.size / 2, animationDelay: `${splat.delay}ms` }}
        >
          <PaintSplat color={splat.color} seed={splat.seed} />
        </span>
      ))}
      {order.map((id, index) => {
        const card = cardById.get(id);
        if (!card) return null;
        const cleared = hit.includes(id) || wrong.includes(id);
        const d = diameters[index] ?? 150;
        const fontSize = Math.max(11, Math.min(22, Math.sqrt((d * .5) ** 2 / (.72 * Math.max(8, card.text.length)))));
        return (
          <button
            key={id}
            ref={(element) => { if (element) buttons.current.set(id, element); else buttons.current.delete(id); }}
            type="button"
            disabled={disabled || cleared || shooting}
            data-state={hit.includes(id) ? 'hit' : wrong.includes(id) ? 'wrong' : 'idle'}
            title={card.text}
            aria-label={card.text}
            onClick={() => shoot(card, index)}
            className="blast-target absolute focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ width: d, height: d, marginLeft: -d / 2, marginTop: -d / 2 }}
          >
            <TargetBall index={index} />
            <span className="blast-target-text" style={{ fontSize }}>{card.text}</span>
          </button>
        );
      })}
      {shots.map((shot) => (
        <span
          key={shot.id}
          className="blast-bullet pointer-events-none absolute left-0 top-0 z-20"
          style={{ '--x0': `${shot.x0}px`, '--y0': `${shot.y0}px`, '--x1': `${shot.x1}px`, '--y1': `${shot.y1}px`, '--rot': `${shot.angle}deg`, '--dur': `${shot.dur}ms`, '--paint': shot.color } as React.CSSProperties}
          onAnimationEnd={() => setShots((current) => current.filter((item) => item.id !== shot.id))}
        />
      ))}
      {impacts.map((impact) => (
        <span
          key={impact.id}
          className="blast-impact pointer-events-none absolute z-20"
          style={{ left: impact.x, top: impact.y, animationDelay: `${impact.delay}ms`, '--impact-turn': `${impact.rotation}deg` } as React.CSSProperties}
          onAnimationEnd={() => setImpacts((current) => current.filter((item) => item.id !== impact.id))}
        >
          <ConfettiBurst color={impact.color} seed={impact.seed} />
        </span>
      ))}
      <div
        className="pointer-events-none absolute z-10"
        style={{ left: ship.current.cx, top: ship.current.cy, width: 0, height: 0 }}
        aria-hidden="true"
      >
        <div ref={barrelRef} className="blast-barrel absolute" style={{ left: 0, top: 0, width: 0, height: 0 }}>
          <PaintGun length={shipSize * .5 + 58} paint={paint} />
        </div>
        <ShipBody size={shipSize} />
      </div>
    </div>
  );
});

/** Candy colors for the four answer balls; each also gets its own ring pattern so they're easy to tell apart. */
const BALLS = [
  { base: '#ff4d8d', deep: '#d62a6a', soft: '#ffc2d8' },
  { base: '#2f8bff', deep: '#1a63d1', soft: '#bcdcff' },
  { base: '#ffb400', deep: '#d98a00', soft: '#ffe49a' },
  { base: '#26c76f', deep: '#14994f', soft: '#bdf0d3' },
] as const;

/** Glossy bullseye ball: colored rings around a white center disc that holds the answer text. */
const TargetBall = memo(function TargetBall({ index }: { index: number }) {
  const ball = BALLS[index % BALLS.length];
  const pattern = index % 4;
  return (
    <svg viewBox="-100 -100 200 200" className="blast-target-art absolute inset-0 h-full w-full" aria-hidden="true">
      <circle r="97" fill={ball.base} stroke={ball.deep} strokeWidth="4" />
      <circle r="86" fill={ball.soft} />
      <circle r="79" fill={ball.base} />
      {pattern === 1 && <circle r="82" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="7 7" />}
      {pattern === 2 && <circle r="91.5" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />}
      {pattern === 3 && <circle r="82.5" fill="none" stroke={ball.deep} strokeWidth="2" opacity=".5" />}
      <circle r="71" fill="#fffdf6" stroke={ball.deep} strokeWidth="3" />
      <ellipse cx="-52" cy="-62" rx="30" ry="13" transform="rotate(-38 -52 -62)" fill="#fff" fillOpacity=".55" />
    </svg>
  );
});

/**
 * Paintball marker pointing straight up from the pod's center. Only the part past the pod's
 * rim shows: a banded barrel, a muzzle ring, and a hopper full of the next shot's paint.
 */
function PaintGun({ length, paint }: { length: number; paint: string }) {
  const w = 64;
  const mid = w / 2;
  return (
    <svg viewBox={`0 0 ${w} ${length}`} className="absolute" style={{ left: -mid, bottom: 0, width: w, height: length }} fill="none">
      <rect x={mid - 8} y="10" width="16" height={length} rx="4" fill="#4b5470" stroke="#262c40" strokeWidth="3" />
      <rect x={mid - 8} y="30" width="16" height="7" fill="#262c40" />
      <rect x={mid - 12} y="1" width="24" height="15" rx="4" fill="#262c40" stroke="#6b7494" strokeWidth="2" />
      <circle cx={mid} cy="8" r="4" fill="#0e1020" />
      <rect x={mid - 17} y="52" width="34" height="12" rx="4" fill="#ffb020" stroke="#c77f00" strokeWidth="2.5" />
      <ellipse cx={mid} cy="44" rx="17" ry="19" fill={paint} fillOpacity=".92" stroke="#e9ecff" strokeWidth="3" />
      <circle cx={mid - 6} cy="38" r="4.5" fill="#fff" fillOpacity=".45" />
      <circle cx={mid + 6} cy="48" r="3" fill="#fff" fillOpacity=".3" />
    </svg>
  );
}

/** Irregular blot with spiky arms, flung droplets and a gloss highlight. Deterministic per shot. */
function PaintSplat({ color, seed }: { color: string; seed: number }) {
  const rand = mulberry32(seed ^ 0x9e3779b1);
  const blobPoints = 16;
  const blob = Array.from({ length: blobPoints }, (_, i) => {
    const angle = i / blobPoints * Math.PI * 2;
    const radius = 36 + rand() * 18;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
  });
  const mid = (a: readonly [number, number], b: readonly [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let path = `M${mid(blob[blobPoints - 1], blob[0]).map((n) => n.toFixed(1)).join(' ')}`;
  blob.forEach((point, i) => {
    const m = mid(point, blob[(i + 1) % blobPoints]);
    path += `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
  });
  const arms = Array.from({ length: 14 }, (_, i) => {
    const angle = i / 14 * Math.PI * 2 + (rand() - .5) * .4;
    const long = rand() > .45;
    const reach = long ? 70 + rand() * 28 : 52 + rand() * 14;
    return { angle, reach, half: 6 + rand() * 9, blob: long && rand() > .5 ? 4 + rand() * 4 : 0 };
  });
  const drops = Array.from({ length: 9 }, () => {
    const angle = rand() * Math.PI * 2;
    const distance = 78 + rand() * 20;
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, r: 2 + rand() * 4 };
  });
  return (
    <svg viewBox="-100 -100 200 200" className="h-full w-full overflow-visible" aria-hidden="true">
      <g fill={color} stroke={color} strokeLinecap="round">
        <path d={path} strokeWidth="2" />
        {arms.map((arm, i) => {
          const dx = Math.cos(arm.angle);
          const dy = Math.sin(arm.angle);
          const px = -dy;
          const py = dx;
          const base = 28;
          const f = (n: number) => n.toFixed(1);
          const halfway = (arm.reach + base) / 2;
          const waist = arm.half * .4;
          const d = `M${f(dx * base + px * arm.half)} ${f(dy * base + py * arm.half)}`
            + `Q${f(dx * halfway + px * waist)} ${f(dy * halfway + py * waist)} ${f(dx * arm.reach)} ${f(dy * arm.reach)}`
            + `Q${f(dx * halfway - px * waist)} ${f(dy * halfway - py * waist)} ${f(dx * base - px * arm.half)} ${f(dy * base - py * arm.half)}Z`;
          return (
            <g key={i}>
              <path d={d} strokeWidth="3" strokeLinejoin="round" />
              {arm.blob > 0 && <circle cx={dx * (arm.reach + arm.blob + 3)} cy={dy * (arm.reach + arm.blob + 3)} r={arm.blob} stroke="none" />}
            </g>
          );
        })}
        {drops.map((drop, i) => <circle key={i} cx={drop.x} cy={drop.y} r={drop.r} stroke="none" />)}
      </g>
      <ellipse cx="-14" cy="-16" rx="14" ry="8" transform="rotate(-30 -14 -16)" fill="#fff" fillOpacity=".35" />
    </svg>
  );
}

/** Confetti pop when a ball is hit: streamers, dots and sparkles in the ball's color plus paint colors. */
function ConfettiBurst({ color, seed }: { color: string; seed: number }) {
  const rand = mulberry32(seed);
  const colors = [color, '#ffffff', ...PAINT];
  const pieces = Array.from({ length: 22 }, (_, index) => {
    const angle = index / 22 * Math.PI * 2 + rand() * .3;
    const distance = 44 + rand() * 50;
    const x = 100 + Math.cos(angle) * distance;
    const y = 100 + Math.sin(angle) * distance;
    const fill = colors[Math.floor(rand() * colors.length)];
    const turn = rand() * 360;
    const kind = index % 3;
    return (
      <g key={index} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`} fill={fill}>
        {kind === 0 && <rect x="-3" y="-7" width="6" height="14" rx="2" />}
        {kind === 1 && <circle r={3 + rand() * 3} />}
        {kind === 2 && <path d="M0-8 2.5-2.5 8 0 2.5 2.5 0 8-2.5 2.5-8 0-2.5-2.5Z" />}
      </g>
    );
  });
  return <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true"><circle cx="100" cy="100" r="38" fill={color} opacity=".3" /><circle cx="100" cy="100" r="20" fill="#fff" opacity=".85" />{pieces}</svg>;
}

/** The round pod the gun is mounted on. Centered on its parent's origin so the barrel can pivot around the same point. */
function ShipBody({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 200 200" className="absolute" style={{ left: -size / 2, top: -size / 2, width: size, height: size }} fill="none">
      <circle cx="100" cy="100" r="96" fill="#6f7cff" stroke="#c4caff" strokeWidth="4" />
      <circle cx="100" cy="100" r="78" fill="#5565f2" />
      <g stroke="#ffffff" strokeWidth="13" strokeLinecap="round">
        <path d="M58 52c10-8 22-12 34-12" />
        <path d="M138 66c10 8 16 20 18 32" />
        <path d="M52 140c8 10 18 17 30 20" />
        <path d="M122 42l22 14" opacity=".75" />
      </g>
      <circle cx="100" cy="100" r="41" fill="#f4f5ff" />
      <circle cx="100" cy="100" r="34" fill="#243a63" />
      <circle cx="100" cy="100" r="22" fill="#ffb020" />
      <circle cx="93" cy="98" r="4.5" fill="#243a63" />
      <circle cx="107" cy="98" r="4.5" fill="#243a63" />
      <path d="M92 108q8 7 16 0" stroke="#243a63" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export default BlastField;
