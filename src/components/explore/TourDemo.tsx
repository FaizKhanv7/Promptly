import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, useTyping, type Beat } from './demoKit';

// Real GPT o200k token IDs for each question (the tour's own tokenizer),
// and a short, accurate answer for the "A response" scene.
const RUNS = [
  { q: 'Why is the sky blue?', tokens: [['Why', 13903], ['is', 382], ['the', 290], ['sky', 17307], ['blue', 9861], ['?', 30]], a: 'Sunlight scatters off air molecules, and blue light scatters the most, so the sky looks blue.' },
  { q: 'Why is the Earth round?', tokens: [['Why', 13903], ['is', 382], ['the', 290], ['Earth', 16464], ['round', 7353], ['?', 30]], a: 'Gravity pulls a large mass evenly toward its center, which shapes it into a sphere.' },
  { q: 'How do vaccines work?', tokens: [['How', 5299], ['do', 621], ['vaccines', 58185], ['work', 1101], ['?', 30]], a: 'They train your immune system to recognize a germ without making you sick, so it responds faster later.' },
] as const;

// The tour's own palette: black space and green light.
const INK = '#D9FFE6';
const MUTED = '#7FD9A0';
const GLOW = '#3EEA80';
const HOT = '#9CFFC0';

type B = 'toInput' | 'typing' | 'toGo' | 'go' | 'dive' | 'open' | 'tokens' | 'travel' | 'meaning' | 'attention' | 'layers' | 'answer' | 'limits';
const BEATS: Beat<B>[] = [
  { beat: 'toInput', ms: 1100 },
  { beat: 'typing', ms: 1500 },
  { beat: 'toGo', ms: 700 },
  { beat: 'go', ms: 400 },
  { beat: 'dive', ms: 1300 },
  { beat: 'open', ms: 1800 },
  { beat: 'tokens', ms: 2300 },
  { beat: 'travel', ms: 2000 },
  { beat: 'meaning', ms: 2000 },
  { beat: 'attention', ms: 2000 },
  { beat: 'layers', ms: 1900 },
  { beat: 'answer', ms: 2800 },
  { beat: 'limits', ms: 2000 },
];
const FILM: B[] = ['open', 'tokens', 'travel', 'meaning', 'attention', 'layers', 'answer', 'limits'];
const CAPTIONS: Partial<Record<B, string>> = {
  open: 'Every answer begins the same way.',
  tokens: 'Tokens are small pieces of text. Each one becomes a number.',
  meaning: 'Pieces used in similar ways end up close together.',
  attention: 'Now the tokens look at each other.',
  layers: 'Layer after layer, the pattern is refined.',
  answer: 'One is chosen and added to the context.',
  limits: 'That is not the same as what is true.',
};
const LABELS: Partial<Record<B, string>> = {
  open: '01 / The question',
  tokens: '03 / Tokens',
  travel: 'Fly to 04 / Meaning',
  meaning: '04 / Meaning',
  attention: '05 / Attention',
  layers: '06 / The layers',
  answer: '07 / A response',
  limits: '08 / The limits',
};

/** A repeatable 0..1 number for index `i`, so the drawing is the same every render. */
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** Whether (x, y) is inside a brain seen from the side; `k` below 1 shrinks it, to find the rim. */
function inBrain(x: number, y: number, k = 1) {
  const cerebrum = inEllipse(x, y, 48, 40, 37 * k, 26 * k) && y < 62;
  const temporal = inEllipse(x, y, 47, 56, 25 * k, 11 * k);
  const cerebellum = inEllipse(x, y, 74, 63, 12 * k, 7.5 * k);
  const stem = x > 60 + (1 - k) * 8 && x < 67 - (1 - k) * 8 && y > 60 && y < 80 - (x - 60) * 0.6;
  return { any: cerebrum || temporal || cerebellum || stem, cerebellum };
}

/** Points of light in the shape of a brain seen from the side, brightest along its folds and rim. */
function brainPoints() {
  const points: { x: number; y: number; r: number; o: number; spark: boolean }[] = [];
  for (let i = 0; points.length < 950 && i < 9000; i++) {
    const x = 8 + rand(i, 1) * 84;
    const y = 10 + rand(i, 2) * 72;
    const at = inBrain(x, y);
    if (!at.any) continue;
    const rim = !inBrain(x, y, 0.93).any;
    // Ridges and grooves: a wavy stripe pattern, so the surface reads as folded.
    const fold = Math.sin(x * 0.55 + Math.sin(y * 0.35) * 3.4 + Math.cos(x * 0.23) * 2.2);
    const ridge = Math.max(0, fold) ** 1.5;
    points.push({
      x,
      y,
      r: rim ? 0.42 : at.cerebellum ? 0.3 : 0.24 + ridge * 0.26,
      o: rim ? 0.95 : at.cerebellum ? 0.7 : 0.1 + ridge * 0.85,
      spark: rand(i, 3) > 0.95,
    });
  }
  return points;
}

/** The brain's grooves, drawn in black over the points: its two main fissures, then smaller folds. */
const GROOVES = [
  { d: 'M24,54 Q38,50 50,46 T66,40', w: 1.5 },
  { d: 'M50,15 Q47,24 49,31 T45,46', w: 1.2 },
  { d: 'M64,62 Q70,57 84,60', w: 1.1 },
  { d: 'M20,34 Q26,30 30,36 T38,30', w: 0.7 },
  { d: 'M30,20 Q36,26 34,32 T40,40', w: 0.7 },
  { d: 'M58,18 Q62,26 60,32 T66,36', w: 0.7 },
  { d: 'M68,24 Q74,30 72,36 T80,40', w: 0.7 },
  { d: 'M56,50 Q62,48 64,52 T72,50', w: 0.6 },
  { d: 'M30,60 Q38,57 44,61 T56,58', w: 0.6 },
  { d: 'M16,44 Q22,40 26,46', w: 0.6 },
  { d: 'M40,20 Q42,14 46,18', w: 0.6 },
];

/** A neuron: a glowing body and branches curling out from it. */
function neurons(count: number) {
  return Array.from({ length: count }, (_, n) => {
    const x = 4 + rand(n, 11) * 92;
    const y = 4 + rand(n, 12) * 52;
    const branches = Array.from({ length: 5 }, (_, b) => {
      let angle = rand(n * 7 + b, 13) * Math.PI * 2;
      const length = 3 + rand(n * 7 + b, 14) * 6;
      let px = x;
      let py = y;
      let d = `M${x.toFixed(1)},${y.toFixed(1)}`;
      for (let k = 0; k < 4; k++) {
        angle += (rand(n * 31 + b * 5 + k, 15) - 0.5) * 1.1;
        const cx = px + Math.cos(angle) * (length / 8);
        const cy = py + Math.sin(angle) * (length / 8);
        px += Math.cos(angle) * (length / 4);
        py += Math.sin(angle) * (length / 4);
        d += ` Q${cx.toFixed(1)},${cy.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}`;
      }
      return d;
    });
    return { x, y, branches, delay: rand(n, 16) * 2.4, far: rand(n, 17) > 0.55 };
  });
}

/**
 * A miniature AI Tour, played by a cursor: it types a question under the
 * brain, goes inside, and the tour plays in a small window: the dive through
 * the brain's surface, stops among firing neurons, and a flight along a nerve
 * fiber to the next stop, with the full tour's own captions.
 */
export default function TourDemo() {
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, loop, reduced } = useBeats(BEATS, onScreen, 'tokens');
  const { refs, set } = useTargets<'input' | 'go'>();
  const [cursor, setCursor] = useState({ x: 420, y: 330 });
  const run = RUNS[loop % RUNS.length];
  const typed = useTyping(run.q, beat === 'typing', 22);
  const typedOpen = useTyping(run.q, beat === 'open', 16);
  const entry = !FILM.includes(beat);
  // Whole words appear, as the tour streams them (Chinese has no spaces, so it goes by character).
  const typedAnswer = useTyping(run.a, beat === 'answer', 34);
  const answer = / /.test(typedAnswer) && !/ $/.test(typedAnswer) ? typedAnswer.slice(0, typedAnswer.lastIndexOf(' ')) : typedAnswer;
  const brain = useMemo(brainPoints, []);
  const cells = useMemo(() => neurons(16), []);
  const galaxy = useMemo(() => Array.from({ length: 110 }, (_, i) => ({ x: 50 + Math.cos(i * 2.399) * (6 + (i % 36) * 1.15), y: 50 + Math.sin(i * 2.399) * (5 + (i % 36) * 0.85), r: 0.5 + (i % 3) * 0.35 })), []);
  const streaks = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ angle: (i / 28) * 360 + rand(i, 21) * 8, delay: rand(i, 22) * 0.5, length: 30 + rand(i, 23) * 40 })), []);
  const hasQuestion = beat === 'toGo' || beat === 'go' || beat === 'dive';

  useLayoutEffect(() => {
    const aim = (k: 'input' | 'go', fx = 0.3) => {
      const p = aimAt(root.current, refs.current[k] ?? null, fx);
      if (p) setCursor(p);
    };
    if (beat === 'toInput') aim('input');
    if (beat === 'toGo') aim('go', 0.5);
  }, [beat, refs]);

  return (
    <DemoWindow path="tour">
      <div ref={root} className="keep-white relative h-[400px] overflow-hidden bg-black" style={{ color: INK }}>
        {entry ? (
          /* The tour's start screen: the brain from outside, and a question box */
          <>
            <div className={`absolute inset-x-0 top-2 flex justify-center ${beat === 'dive' ? 'td-dive' : 'td-breathe'}`} style={{ transformOrigin: '50% 52%' }}>
              <svg viewBox="0 0 100 88" className="h-[270px] w-[300px] overflow-visible">
                <defs>
                  <radialGradient id="td-halo">
                    <stop offset="0" stopColor={GLOW} stopOpacity="0.16" />
                    <stop offset="1" stopColor={GLOW} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <ellipse cx="50" cy="46" rx="48" ry="38" fill="url(#td-halo)" />
                {brain.map((p, i) => (
                  <circle key={i} className={p.spark ? 'td-spark' : undefined} cx={p.x} cy={p.y} r={p.r} fill={p.spark ? HOT : GLOW} opacity={p.o} style={p.spark ? { animationDelay: `${(i % 17) * 0.17}s` } : undefined} />
                ))}
                {/* Fades as the dive starts, so the grooves don't swell across the view */}
                <g style={{ opacity: beat === 'dive' ? 0 : 0.9, transition: 'opacity 350ms' }}>
                  {GROOVES.map((g) => (
                    <path key={g.d} d={g.d} fill="none" stroke="#000" strokeWidth={g.w} strokeLinecap="round" />
                  ))}
                </g>
              </svg>
            </div>
            {beat === 'dive' && (
              <div className="pointer-events-none absolute inset-0">
                {streaks.map((s, i) => (
                  <span key={i} className="td-streak absolute left-1/2 top-[45%] h-px origin-left" style={{ width: `${s.length}%`, transform: `rotate(${s.angle}deg)`, animationDelay: `${0.35 + s.delay}s`, background: `linear-gradient(90deg, transparent, ${HOT})` }} />
                ))}
                <span className="td-breach absolute left-1/2 top-[45%] h-40 w-40 -ml-20 -mt-20 rounded-full border-2" style={{ borderColor: HOT, boxShadow: `0 0 18px ${GLOW}` }} />
                <span className="td-cut absolute inset-0 bg-black" />
              </div>
            )}
            <div className={`absolute inset-x-0 bottom-12 flex flex-col items-center px-8 transition-opacity duration-300 ${beat === 'dive' ? 'opacity-0' : ''}`}>
              <div ref={set('input')} className="w-full max-w-[300px] rounded-full border px-5 py-3 text-center text-sm" style={{ borderColor: 'rgba(62,234,128,0.45)', background: 'rgba(62,234,128,0.06)' }}>
                {beat === 'toInput' ? <span style={{ color: MUTED, opacity: 0.6 }}>Type a question…</span> : hasQuestion ? run.q : typed}
                {beat === 'typing' && <span className="qb-caret" style={{ background: INK }} />}
              </div>
              <div className="mt-3 h-10">
                {hasQuestion ? (
                  <span ref={set('go')} className={`td-in inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-black transition-transform ${beat === 'go' ? 'scale-95' : ''}`} style={{ background: GLOW }}>
                    Go inside <span aria-hidden="true">↵</span>
                  </span>
                ) : (
                  <span className="text-xs" style={{ color: MUTED, opacity: 0.7 }}>Ask anything. The tour follows your question.</span>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Inside the brain */
          <div className="absolute inset-0">
            {/* Neurons all around, with signals running out along their branches */}
            <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" className="td-drift absolute inset-0 h-full w-full">
              {cells.map((c, i) => (
                <g key={i} opacity={c.far ? 0.35 : 0.75}>
                  {c.branches.map((d, b) => (
                    <g key={b}>
                      <path d={d} fill="none" stroke={GLOW} strokeWidth={c.far ? 0.12 : 0.18} opacity={0.35} />
                      <path d={d} fill="none" stroke={HOT} strokeWidth={c.far ? 0.2 : 0.3} className="td-pulse" style={{ animationDelay: `${c.delay + b * 0.3}s` }} />
                    </g>
                  ))}
                  <circle cx={c.x} cy={c.y} r={c.far ? 0.6 : 0.9} fill={HOT} className="td-spark" style={{ animationDelay: `${c.delay}s` }} />
                </g>
              ))}
            </svg>
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.75) 100%)' }} />

            <div className="absolute inset-x-0 top-0 flex h-10 items-center px-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: MUTED }}>
              Promptly
            </div>

            <div key={beat} className="td-scene absolute inset-x-0 bottom-16 top-10 flex items-center justify-center px-6">
              {beat === 'open' && (
                <p className="font-mono text-xl" style={{ color: INK }}>
                  {typedOpen}
                  <span className="qb-caret" style={{ background: GLOW }} />
                </p>
              )}
              {(beat === 'tokens' || beat === 'attention') && (
                <div className="relative">
                  {beat === 'attention' && (
                    <svg className="absolute -top-14 left-0 h-14 w-full overflow-visible" viewBox="0 0 100 20" preserveAspectRatio="none">
                      {run.tokens.map((_, i) =>
                        i === run.tokens.length - 2 ? null : (
                          <path key={i} className="td-arc" d={`M${(i + 0.5) * (100 / run.tokens.length)},20 Q${((i + 0.5 + run.tokens.length - 1.5) / 2) * (100 / run.tokens.length)},${-4 - i * 2} ${(run.tokens.length - 1.5) * (100 / run.tokens.length)},20`} fill="none" stroke={i === 3 ? HOT : GLOW} strokeWidth={i === 3 ? 1.6 : 0.7} opacity={i === 3 ? 1 : 0.6} />
                        ),
                      )}
                    </svg>
                  )}
                  <div className="flex gap-2">
                    {run.tokens.map(([t, id], i) => (
                      <span key={i} className="td-token rounded-xl border px-2.5 py-1.5 text-center text-sm font-medium" style={{ animationDelay: `${i * 140}ms`, borderColor: 'rgba(62,234,128,0.6)', background: 'rgba(0,0,0,0.7)', color: INK, boxShadow: '0 0 18px -6px rgba(62,234,128,0.7)' }}>
                        {t}
                        <span className="block font-mono text-xs" style={{ color: MUTED }}>#{id}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {beat === 'travel' && (
                /* Flying along a nerve fiber toward the next stop's gate */
                <div className="relative h-full w-full">
                  <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full overflow-visible">
                    {[-2.4, -1.2, 0, 1.2, 2.4].map((o, i) => {
                      const d = `M${8 + o},${66 + o} Q${30 + o * 2},${18 - o} ${68 + o * 0.3},${26 + o * 0.3}`;
                      return (
                        <g key={i}>
                          <path d={d} fill="none" stroke={GLOW} strokeWidth="0.35" opacity="0.4" />
                          <path d={d} fill="none" stroke={HOT} strokeWidth="0.7" className="td-fiber" style={{ animationDelay: `${i * 0.16}s` }} />
                        </g>
                      );
                    })}
                    <g className="td-gate" style={{ transformOrigin: '68px 26px' }}>
                      <ellipse cx="68" cy="26" rx="7" ry="7" fill="none" stroke={HOT} strokeWidth="0.6" />
                      <ellipse cx="68" cy="26" rx="9.5" ry="9.5" fill="none" stroke={GLOW} strokeWidth="0.25" opacity="0.6" />
                    </g>
                    <text x="68" y="14" textAnchor="middle" fontSize="2.6" letterSpacing="0.3" fill={MUTED}>NEXT · 04 MEANING</text>
                  </svg>
                  <p className="absolute inset-x-0 bottom-1 flex items-center justify-center gap-1 text-xs" style={{ color: MUTED }}>
                    {['W', 'A', 'S', 'D'].map((k) => (
                      <kbd key={k} className="rounded border px-1.5 py-0.5 font-mono text-xs" style={{ borderColor: 'rgba(127,217,160,0.4)' }}>{k}</kbd>
                    ))}
                    <span className="ml-1">fly</span>
                  </p>
                </div>
              )}
              {beat === 'meaning' && (
                <svg viewBox="0 0 100 100" className="td-spin h-56 w-56">
                  {galaxy.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={i % 9 === 0 ? HOT : GLOW} opacity={i % 9 === 0 ? 1 : 0.6} />)}
                  {['ocean', 'rain', 'joyful', 'planet'].map((w, i) => (
                    <text key={w} x={[18, 70, 78, 30][i]} y={[22, 30, 74, 82][i]} fontSize="5" fill={INK}>{w}</text>
                  ))}
                </svg>
              )}
              {beat === 'layers' && (
                <div className="relative flex h-56 w-56 items-center justify-center">
                  {[1, 0.78, 0.58, 0.4, 0.24].map((s, i) => (
                    <span key={s} className="td-ring absolute rounded-full border-2" style={{ width: `${s * 100}%`, height: `${s * 100}%`, borderColor: i % 2 ? HOT : GLOW, opacity: 0.35 + i * 0.13, animationDelay: `${i * 160}ms` }} />
                  ))}
                  <span className="h-3 w-3 rounded-full" style={{ background: HOT, boxShadow: `0 0 16px ${GLOW}` }} />
                </div>
              )}
              {beat === 'answer' && (
                <p className="max-w-md text-center text-lg leading-relaxed" style={{ color: INK }}>
                  {answer}
                  <span className="qb-caret" style={{ background: GLOW }} />
                </p>
              )}
              {beat === 'limits' && <p className="font-mono text-3xl font-medium tracking-tight" style={{ color: INK }}>FLUENCY ≠ PROOF</p>}
            </div>

            <p className="absolute inset-x-0 bottom-[66px] px-6 text-center">
              {CAPTIONS[beat] && (
                <span key={beat} className="qb-msg inline-block text-xs" style={{ color: INK, textShadow: '0 1px 8px #000' }}>
                  {CAPTIONS[beat]}
                </span>
              )}
            </p>
            {/* The tour's timeline */}
            <div className="absolute inset-x-0 bottom-0 flex h-14 items-center gap-3 px-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border" style={{ borderColor: 'rgba(62,234,128,0.4)' }}>
                <span className="flex gap-0.5"><i className="h-3 w-0.5" style={{ background: INK }} /><i className="h-3 w-0.5" style={{ background: INK }} /></span>
              </span>
              <span className="font-mono text-xs" style={{ color: MUTED }}>{LABELS[beat]}</span>
              <div className="relative h-0.5 flex-1" style={{ background: 'rgba(62,234,128,0.18)' }}>
                <span className="absolute inset-y-0 left-0 transition-[width] duration-700" style={{ background: GLOW, width: `${((FILM.indexOf(beat) + 1) / FILM.length) * 100}%` }} />
              </div>
            </div>
          </div>
        )}
        <Cursor x={cursor.x} y={cursor.y} clicking={beat === 'go' || beat === 'typing'} hidden={(!entry || beat === 'dive') && !reduced} />
      </div>
    </DemoWindow>
  );
}
