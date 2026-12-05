import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useAccessibility } from '../context/AccessibilityContext';
import { getModule } from '../data/modules';

/*
 * Photo and module cards sliding along one straight diagonal as you scroll,
 * inside a pinned ink panel. Only rotateX changes with position, so the path
 * stays straight and the card in the middle faces you flat. Spacing and slope
 * are measured from the stage. Reduced motion gets a plain grid.
 */

type Item =
  | { kind: 'photo'; src: string; alt: string; label: string; focus?: string; wide?: boolean }
  | { kind: 'module'; id: string; src: string }
  | { kind: 'fact'; figure: string; text: string; tone: 'leaf' | 'marker' | 'paper' };

const ITEMS: Item[] = [
  { kind: 'photo', src: '/images/student-laptop.jpg', alt: 'A student typing on a laptop by a window', label: 'Learn', wide: true },
  { kind: 'fact', figure: '7', text: 'modules, from what AI is to where it’s going', tone: 'leaf' },
  { kind: 'photo', src: '/images/classroom.jpg', alt: 'Students listening to their teacher in a classroom', label: 'Practice together', focus: '50% 40%', wide: true },
  { kind: 'module', id: 'fundamentals', src: '/aifundamentals.png' },
  { kind: 'photo', src: '/images/study-floor.jpg', alt: 'A student working on a laptop in the sun', label: 'At your pace', focus: '50% 30%' },
  { kind: 'fact', figure: '5', text: 'ways into every module: a reading, flashcards, a video, a mini-game and a quiz', tone: 'marker' },
  { kind: 'photo', src: '/images/laptop-lap.jpg', alt: 'A student laughing with a laptop on her lap', label: 'Anywhere', focus: '60% 35%', wide: true },
  { kind: 'module', id: 'ethics', src: '/ethicalai.png' },
  { kind: 'photo', src: '/images/students-reading.jpg', alt: 'Students taking notes in a sunlit classroom', label: 'Read, then try it', focus: '50% 40%' },
  { kind: 'fact', figure: '$0', text: 'Free, and you don’t need an account to start', tone: 'paper' },
  { kind: 'module', id: 'creativity', src: '/creativeai.png' },
  { kind: 'photo', src: '/images/teacher-whiteboard.jpg', alt: 'A smiling teacher at a whiteboard', label: 'With your class', focus: '75% 30%', wide: true },
];

// Rise as a fraction of stage height over the full stage width.
const SLOPE = 0.62;
// Ramp distance per scrolled pixel.
const SPEED = 1.05;
// Dead zone at both ends of the scroll range.
const HOLD = 0.05;
// rotateX at the ends of the ramp, in degrees.
const TILT = 42;

const CARD_H = 'h-[min(420px,72cqh,max(300px,50cqh))]';
const widthOf = (item: Item) =>
  item.kind === 'photo' && item.wide
    ? 'w-[min(380px,84cqw)] sm:w-[min(640px,70cqw)] lg:w-[min(640px,48cqw)]'
    : 'w-[min(340px,80cqw)] sm:w-[min(360px,56cqw)]';

const TONES = {
  leaf: 'bg-[#5C9C63] text-ink keep-white',
  marker: 'bg-[#F2EE9C] text-ink',
  paper: 'bg-[#F4F2EC] text-ink',
} as const;

function Card({ item, fill }: { item: Item; fill: boolean }) {
  const base = `relative flex overflow-hidden rounded-3xl border-2 border-ink ${fill ? 'h-full w-full' : 'min-h-[320px] w-full'}`;
  if (item.kind === 'photo') {
    return (
      <figure className={`${base} bg-white`}>
        <img src={item.src} alt={item.alt} loading="lazy" decoding="async" draggable={false} style={{ objectPosition: item.focus }} className="h-full w-full select-none object-cover" />
        <figcaption className="keep-white absolute bottom-4 left-4 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">{item.label}</figcaption>
      </figure>
    );
  }
  if (item.kind === 'module') {
    const mod = getModule(item.id);
    return (
      <article className={`${base} flex-col bg-white`}>
        <img src={item.src} alt="" loading="lazy" decoding="async" draggable={false} className="min-h-0 w-full flex-1 select-none border-b-2 border-ink object-cover" />
        <div className="p-5">
          <p className="text-xl font-bold leading-tight text-ink">{mod?.title}</p>
          <p className="mt-1 text-[15px] leading-snug text-[#4E4338]">{mod?.tagline}</p>
        </div>
      </article>
    );
  }
  return (
    <article className={`${base} flex-col justify-between p-7 ${TONES[item.tone]}`}>
      <p className="text-[88px] font-bold leading-none tracking-tight">{item.figure}</p>
      <p className="max-w-[24ch] text-xl font-semibold leading-snug">{item.text}</p>
    </article>
  );
}

type Layout = {
  w: number;
  h: number;
  ux: number;
  uy: number;
  reach: number;
  depth: number;
  sizes: { w: number; h: number }[];
  starts: number[];
  total: number;
  /** Past this distance along the ramp a card is off the stage. */
  cull: number;
};

function measure(stage: HTMLElement, cards: (HTMLElement | null)[]): Layout {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const rise = h * SLOPE;
  const len = Math.hypot(w, rise);
  const ux = w / len;
  const uy = -rise / len;
  const gap = Math.min(72, Math.max(24, w * 0.045));
  const sizes = cards.map((el) => ({ w: el?.offsetWidth ?? 0, h: el?.offsetHeight ?? 0 }));
  // The smallest step along the ramp that clears the neighbour sideways or
  // vertically, so the visible gap stays even.
  const starts = [0];
  for (let i = 1; i < sizes.length; i++) {
    const a = sizes[i - 1];
    const b = sizes[i];
    const sideways = ((a.w + b.w) / 2 + gap) / ux;
    const vertical = ((a.h + b.h) / 2 + gap) / -uy;
    starts.push(starts[i - 1] + Math.min(sideways, vertical));
  }
  const biggest = Math.max(0, ...sizes.map((s) => Math.hypot(s.w, s.h)));
  return { w, h, ux, uy, reach: Math.max(360, w * 0.55), depth: Math.min(180, w * 0.12), sizes, starts, total: starts[starts.length - 1], cull: len / 2 + biggest / 2 + gap };
}

function DriftingCard({ item, index, shift, layout, cardRef }: {
  item: Item;
  index: number;
  shift: MotionValue<number>;
  layout: Layout | null;
  cardRef: (el: HTMLDivElement | null) => void;
}) {
  // Signed distance from the stage centre along the ramp; position, depth and
  // tilt all come from it, which keeps the path straight.
  const along = useTransform(shift, (s) => (layout ? s - layout.starts[index] : 0));
  const x = useTransform(along, (a) => (layout ? layout.w / 2 - layout.sizes[index].w / 2 + a * layout.ux : 0));
  const y = useTransform(along, (a) => (layout ? layout.h / 2 - layout.sizes[index].h / 2 + a * layout.uy : 0));
  const rotateX = useTransform(along, (a) => {
    if (!layout) return 0;
    const t = Math.max(-1, Math.min(1, a / layout.reach));
    return TILT * t * (2 - Math.abs(t));
  });
  const z = useTransform(along, (a) => (layout ? -layout.depth * Math.min(1, Math.abs(a) / layout.reach) : 0));
  // Cards off the stage are hidden and drop their GPU layer, so a scroll only
  // composites the three or four cards you can see.
  const offstage = (a: number) => !layout || Math.abs(a) > layout.cull;
  const visibility = useTransform(along, (a) => (offstage(a) ? 'hidden' : 'visible'));
  const willChange = useTransform(along, (a) => (offstage(a) ? 'auto' : 'transform'));

  return (
    <motion.div
      ref={cardRef}
      className={`absolute left-0 top-0 ${CARD_H} ${widthOf(item)}`}
      style={{ x, y, z, rotateX, visibility, willChange, opacity: layout ? 1 : 0 }}
    >
      <Card item={item} fill />
    </motion.div>
  );
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export default function PhotoDrift() {
  const { reduceMotion } = useAccessibility();
  const reduce = (useReducedMotion() ?? false) || reduceMotion;
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [layout, setLayout] = useState<Layout | null>(null);

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
  const shift = useTransform(scrollYProgress, (p) => {
    if (!layout) return 0;
    const t = Math.max(0, Math.min(1, (p - HOLD) / (1 - 2 * HOLD)));
    return t * layout.total;
  });

  useIsoLayoutEffect(() => {
    if (reduce) return;
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => setLayout(measure(stage, cardRefs.current));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [reduce]);

  // Travel distance plus one stage height for the pinned stage.
  const trackHeight = layout ? Math.round(layout.h + layout.total / SPEED / (1 - 2 * HOLD)) : undefined;

  const head = (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
        Short lessons. <span className="text-[#F2EE9C]">Real practice.</span>
      </h2>
      <p className="mt-5 text-lg leading-relaxed text-white/75">Learn at home, in class or on the bus, at whatever pace suits you.</p>
    </div>
  );

  if (reduce) {
    return (
      <section className="px-3 sm:px-5">
        <div ref={trackRef} className="keep-white rounded-[40px] bg-ink px-6 py-24 sm:px-10 md:px-14">
          {head}
          <div className="mx-auto mt-14 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ITEMS.map((item, i) => (
              <div key={i} className="h-[340px]">
                <Card item={item} fill />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Learning on Promptly" className="px-3 sm:px-5">
      {/* overflow-clip, not hidden: hidden makes a scroll container and breaks the sticky stage. */}
      <div className="keep-white relative overflow-clip rounded-[40px] bg-ink">
        <div className="px-6 pt-24 sm:pt-28">{head}</div>
        <div ref={trackRef} className="relative" style={{ height: trackHeight ? `${trackHeight}px` : '520svh' }}>
          <div
            ref={stageRef}
            aria-hidden="true"
            className="sticky top-0 h-[100svh] w-full"
            style={{ containerType: 'size', perspective: layout ? `${Math.max(1200, layout.w * 1.35)}px` : '1600px' }}
          >
            {ITEMS.map((item, i) => (
              <DriftingCard
                key={i}
                item={item}
                index={i}
                shift={shift}
                layout={layout}
                cardRef={(el) => {
                  cardRefs.current[i] = el;
                }}
              />
            ))}
          </div>
          <ul className="sr-only">
            {ITEMS.map((item, i) => (
              <li key={i}>
                {item.kind === 'photo' ? `${item.label}: ${item.alt}` : item.kind === 'module' ? `${getModule(item.id)?.title}: ${getModule(item.id)?.tagline}` : `${item.figure} ${item.text}`}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
