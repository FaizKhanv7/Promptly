import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Brain, Check, Globe, Leaf, Palette, Rocket, Scale, Wrench } from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, stepId } from '../data/modules';
import { useProgress } from '../context/ProgressContext';
import { getMasteryLevel, MASTERY_LABELS } from '../lib/mastery';
import { useAccessibility } from '../context/AccessibilityContext';

/*
 * The modules page as a small feed-forward network. Each module is a neuron:
 * the learner is the input, Fundamentals is the first layer, and the course
 * flows through two hidden layers to The Future of AI and, past it, the
 * certificate. Connections leaving a module get darker as it's completed,
 * the way weights strengthen in training.
 */

const ICONS = { brain: Brain, wrench: Wrench, scale: Scale, globe: Globe, palette: Palette, rocket: Rocket, leaf: Leaf };

const LAYERS = [
  { name: 'Input layer', role: 'The basics', ids: ['fundamentals'] },
  { name: 'Hidden layer 1', role: 'Using AI well', ids: ['tools', 'ethics', 'real-world'] },
  { name: 'Hidden layer 2', role: 'Making and its costs', ids: ['creativity', 'sustainability'] },
  { name: 'Output layer', role: 'What comes next', ids: ['future'] },
];

const SHORT: Record<string, string> = {
  fundamentals: 'Fundamentals',
  tools: 'AI tools',
  ethics: 'Ethics',
  'real-world': 'Real world',
  creativity: 'Creativity',
  sustainability: 'Sustainability',
  future: 'Future of AI',
};

const IMAGES: Record<string, string> = {
  fundamentals: '/aifundamentals.png',
  tools: '/aitools.png',
  ethics: '/ethicalai.png',
  'real-world': '/realworldai.png',
  creativity: '/creativeai.png',
  sustainability: '/sustainableai.png',
  future: '/futureai.png',
};

type Point = { x: number; y: number };
type Layout = { w: number; h: number; nodes: Record<string, Point>; output: Point };

/** Spreads each layer's nodes evenly across the cross axis. */
function buildLayout(vertical: boolean): Layout {
  const w = vertical ? 400 : 1000;
  const h = vertical ? 940 : 800;
  const main = vertical ? [90, 330, 570, 790] : [90, 360, 620, 830];
  const crossSize = vertical ? w : h;
  const nodes: Record<string, Point> = {};
  LAYERS.forEach((layer, li) => {
    const n = layer.ids.length;
    const gap = vertical ? 128 : 230;
    layer.ids.forEach((id, i) => {
      const cross = crossSize / 2 + (i - (n - 1) / 2) * gap;
      nodes[id] = vertical ? { x: cross, y: main[li] } : { x: main[li], y: cross };
    });
  });
  return vertical ? { w, h, nodes, output: { x: w / 2, y: 895 } } : { w, h, nodes, output: { x: 968, y: h / 2 } };
}

const EDGES: [string, string][] = LAYERS.slice(1).flatMap((layer, i) =>
  LAYERS[i].ids.flatMap((from) => layer.ids.map((to) => [from, to] as [string, string])),
);
const layerOf = (id: string) => LAYERS.findIndex((l) => l.ids.includes(id));
// The order the network draws itself in on load: one neuron at a time, layer by layer.
const BUILD_ORDER = LAYERS.flatMap((l) => l.ids);
const BUILD_STEP = 300;

function useVertical() {
  const query = '(max-width: 767px)';
  const [vertical, setVertical] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setVertical(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return vertical;
}

function useReducedMotion() {
  const { reduceMotion } = useAccessibility();
  const [system, setSystem] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setSystem(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return system || reduceMotion;
}

export default function NeuralModuleMap() {
  const { moduleProgress, completedSteps } = useProgress();
  const vertical = useVertical();
  const reduced = useReducedMotion();
  const layout = useMemo(() => buildLayout(vertical), [vertical]);

  const nextId = MODULES.find((m) => !moduleProgress[m.id]?.isComplete)?.id ?? null;
  const [selected, setSelected] = useState<string>(nextId ?? 'fundamentals');
  const [hovered, setHovered] = useState<string | null>(null);
  const focus = hovered ?? selected;

  // On load the network builds itself: each neuron appears in turn and its
  // incoming connections draw out to it from the layer before.
  const [built, setBuilt] = useState(() => (reduced ? BUILD_ORDER.length + 1 : 0));
  useEffect(() => {
    if (reduced) {
      setBuilt(BUILD_ORDER.length + 1);
      return;
    }
    const timers = Array.from({ length: BUILD_ORDER.length + 1 }, (_, i) => window.setTimeout(() => setBuilt(i + 1), 250 + i * BUILD_STEP));
    return () => timers.forEach(clearTimeout);
  }, [reduced]);
  const isBuilt = (id: string | null) => (id === null ? built > BUILD_ORDER.length : BUILD_ORDER.indexOf(id) < built);
  const buildDone = 250 + (BUILD_ORDER.length + 1) * BUILD_STEP;

  // Then a forward pass: each layer "fires" in turn, input to output, and again
  // every so often, so the diagram reads as a working network.
  const [firing, setFiring] = useState<number>(-1);
  const [pass, setPass] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timers: number[] = [];
    const run = () => {
      setPass((p) => p + 1);
      for (let step = 0; step <= LAYERS.length + 1; step++) {
        timers.push(window.setTimeout(() => setFiring(step === LAYERS.length + 1 ? -1 : step), step * 420));
      }
    };
    let loop = 0;
    const first = window.setTimeout(() => {
      run();
      loop = window.setInterval(() => {
        if (document.visibilityState === 'visible') run();
      }, 11000);
    }, buildDone + 400);
    return () => {
      clearTimeout(first);
      timers.forEach(clearTimeout);
      clearInterval(loop);
    };
  }, [reduced, buildDone]);

  const percentOf = (id: string) => moduleProgress[id]?.percent ?? 0;
  const pt = (p: Point) => ({ left: `${(p.x / layout.w) * 100}%`, top: `${(p.y / layout.h) * 100}%` });

  const mod = MODULES.find((m) => m.id === selected) ?? MODULES[0];
  const modIndex = MODULES.findIndex((m) => m.id === mod.id);
  const modLayer = LAYERS[layerOf(mod.id)];
  const modPercent = percentOf(mod.id);
  const mastery = getMasteryLevel(mod.id, completedSteps);
  const feedsInto = EDGES.filter(([from]) => from === mod.id).map(([, to]) => to);
  const fedBy = EDGES.filter(([, to]) => to === mod.id).map(([from]) => from);
  const cta = modPercent === 0 ? 'Start module' : modPercent === 100 ? 'Review module' : 'Continue module';

  const allEdges: { key: string; a: Point; b: Point; from: string | null; to: string | null; toLayer: number }[] = [
    ...EDGES.map(([from, to]) => ({ key: `${from}-${to}`, a: layout.nodes[from], b: layout.nodes[to], from, to, toLayer: layerOf(to) })),
    { key: 'out', a: layout.nodes.future, b: layout.output, from: 'future', to: null, toLayer: LAYERS.length },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-stretch">
      <div className="nm-board relative flex flex-col rounded-[32px] border-2 border-[#241C18] bg-white px-3 py-4 sm:px-6 sm:py-6">
        {/* Layer names, along the main axis */}
        {!vertical && (
          <div className="pointer-events-none absolute inset-x-6 top-5 hidden md:block" aria-hidden="true">
            {LAYERS.map((layer, i) => (
              <span
                key={layer.name}
                className={`absolute -translate-x-1/2 whitespace-nowrap text-center text-[13px] leading-tight text-[#7A6D61] transition-opacity duration-500 ${isBuilt(layer.ids[0]) ? 'opacity-100' : 'opacity-0'}`}
                style={{ left: `${(layout.nodes[layer.ids[0]].x / layout.w) * 100}%` }}
              >
                <span className={`block font-semibold ${firing === i ? 'text-[#136E37]' : 'text-[#241C18]'} transition-colors`}>{layer.name}</span>
                {layer.role}
              </span>
            ))}
          </div>
        )}

        <div className="relative my-auto w-full" style={{ aspectRatio: `${layout.w} / ${layout.h}` }}>
          <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${layout.w} ${layout.h}`} aria-hidden="true">
            {allEdges.map((e) => {
              if (!isBuilt(e.to)) return null;
              const strength = e.from ? percentOf(e.from) / 100 : 1;
              const lit = e.from === focus || e.to === focus;
              return (
                <line
                  key={e.key}
                  pathLength={1}
                  x1={e.a.x}
                  y1={e.a.y}
                  x2={e.b.x}
                  y2={e.b.y}
                  stroke={lit ? '#5C9C63' : '#241C18'}
                  strokeOpacity={lit ? 0.9 : 0.12 + strength * 0.55}
                  strokeWidth={lit ? 3 : 1.5 + strength * 1.5}
                  strokeLinecap="round"
                  className="nm-edge transition-[stroke,stroke-opacity,stroke-width] duration-300"
                />
              );
            })}
            {/* Signals: a short dash that travels along each wire */}
            {!reduced &&
              allEdges.map((e) => {
                const lit = e.from === focus || e.to === focus;
                const fire = firing === e.toLayer;
                if ((!lit && !fire) || built <= BUILD_ORDER.length) return null;
                return (
                  <line
                    key={`${e.key}-sig-${lit ? 'lit' : pass}`}
                    x1={e.a.x}
                    y1={e.a.y}
                    x2={e.b.x}
                    y2={e.b.y}
                    pathLength={100}
                    stroke={lit ? '#136E37' : '#E3D96B'}
                    strokeWidth={lit ? 5 : 6}
                    strokeLinecap="round"
                    className={lit ? 'nm-signal nm-signal--loop' : 'nm-signal'}
                  />
                );
              })}
          </svg>

          {MODULES.map((m) => {
            const p = layout.nodes[m.id];
            if (!p) return null;
            const Icon = ICONS[m.icon];
            const percent = percentOf(m.id);
            const isSelected = m.id === selected;
            const done = percent === 100;
            const number = MODULES.findIndex((x) => x.id === m.id) + 1;
            return (
              <div key={m.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={pt(p)}>
                <div className={`nm-pop ${isBuilt(m.id) ? 'is-in' : ''}`}>
                <button
                  tabIndex={isBuilt(m.id) ? 0 : -1}
                  type="button"
                  onClick={() => setSelected(m.id)}
                  onMouseEnter={() => setHovered(m.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(m.id)}
                  onBlur={() => setHovered(null)}
                  aria-pressed={isSelected}
                  aria-controls="module-detail"
                  aria-label={`Module ${number}: ${m.title}, ${percent}% complete`}
                  className={`nm-node group relative block rounded-full outline-none ${isSelected ? 'is-selected' : ''} ${firing === layerOf(m.id) ? 'nm-fire' : ''}`}
                  style={{ '--pct': `${percent * 3.6}deg` } as CSSProperties}
                >
                  <span className="nm-node__mark" aria-hidden="true" />
                  <span className="nm-node__ring" aria-hidden="true" />
                  <span className={`nm-node__core ${done ? 'is-done' : ''}`}>
                    <Icon className="h-[42%] w-[42%]" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="nm-node__num" aria-hidden="true">{number}</span>
                  {m.id === nextId && <span className="nm-node__next" aria-hidden="true">Next</span>}
                </button>
                <span className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-white/90 px-1.5 text-center text-sm font-semibold text-[#241C18]">
                  {SHORT[m.id]}
                </span>
                </div>
              </div>
            );
          })}

          {/* Past the output: the certificate */}
          <Link
            to="/certificate"
            tabIndex={isBuilt(null) ? 0 : -1}
            className={`nm-pop ${isBuilt(null) ? 'is-in' : ''} absolute flex flex-col items-center gap-1 rounded-2xl text-sm font-semibold text-[#241C18] outline-none focus-visible:ring-4 focus-visible:ring-[#5C9C63]/40`}
            style={{ ...pt(layout.output), translate: '-50% -50%' }}
          >
            <span className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-[#241C18] bg-white ${firing === LAYERS.length ? 'nm-fire' : ''}`}>
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className={vertical ? 'absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap' : 'absolute top-full mt-1.5 whitespace-nowrap'}>Certificate</span>
          </Link>
        </div>

        <p className="mt-3 px-2 text-center text-sm text-[#7A6D61]">
          Lines get darker as you finish the module they come from.
        </p>
      </div>

      {/* The selected neuron */}
      <section id="module-detail" aria-live="polite" className="overflow-hidden rounded-[32px] border-2 border-[#241C18] bg-white">
        <div className="relative h-36 overflow-hidden border-b-2 border-[#241C18]">
          <img key={mod.id} src={IMAGES[mod.id]} alt="" className="nm-detail-img h-full w-full object-cover" />
          <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#241C18]">
            {modLayer.name}
          </span>
        </div>
        <div className="p-6">
          <p className="text-sm font-semibold text-[#7A6D61]">Module {modIndex + 1} of {MODULES.length}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#241C18]">{mod.title}</h2>
          <p className="mt-2 leading-relaxed text-[#4E4338]">{mod.tagline}</p>

          <div className="mt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-[#241C18]">{MASTERY_LABELS[mastery]}</span>
              <span className="font-mono text-[#7A6D61]">{modPercent}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFEBE3]">
              <div className="h-full rounded-full bg-[#5C9C63] transition-[width] duration-500" style={{ width: `${modPercent}%` }} />
            </div>
          </div>

          <ol className="mt-5 space-y-2">
            {STEP_ORDER.map((step) => {
              const done = completedSteps.has(stepId(mod.id, step));
              return (
                <li key={step} className="flex items-center gap-3 text-[15px] text-[#241C18]">
                  <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${done ? 'border-[#5C9C63] bg-[#5C9C63] text-white' : 'border-[#CFC6BA]'}`}>
                    {done && <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />}
                  </span>
                  <span className={done ? 'text-[#7A6D61] line-through decoration-[#7A6D61]/40' : ''}>{STEP_LABELS[step]}</span>
                  <span className="sr-only">{done ? '(done)' : '(not done)'}</span>
                </li>
              );
            })}
          </ol>

          <Link
            to={`/modules/${mod.id}`}
            className="keep-white mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#241814] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#3D2C24]"
          >
            {cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          {(fedBy.length > 0 || feedsInto.length > 0) && (
            <div className="mt-5 space-y-2 border-t border-[#EFEBE3] pt-4 text-sm text-[#4E4338]">
              {fedBy.length > 0 && <Connections label="Builds on" ids={fedBy} onPick={setSelected} />}
              {feedsInto.length > 0 && <Connections label="Leads to" ids={feedsInto} onPick={setSelected} />}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Connections({ label, ids, onPick }: { label: string; ids: string[]; onPick: (id: string) => void }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[#7A6D61]">{label}</span>
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          className="rounded-full border border-[#D9D2C7] px-2.5 py-0.5 font-medium text-[#241C18] transition-colors hover:border-[#241C18] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5C9C63]"
        >
          {SHORT[id]}
        </button>
      ))}
    </p>
  );
}
