import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, useTyping, type Beat } from './demoKit';

// Real GPT o200k token IDs for each question (the tour's own tokenizer),
// and a short, accurate answer for the "A response" scene.
const RUNS = [
  { q: 'Why is the sky blue?', tokens: [['Why', 13903], ['is', 382], ['the', 290], ['sky', 17307], ['blue', 9861], ['?', 30]], a: 'Sunlight scatters off air molecules, and blue light scatters the most, so the sky looks blue.' },
  { q: 'Why is the Earth round?', tokens: [['Why', 13903], ['is', 382], ['the', 290], ['Earth', 16464], ['round', 7353], ['?', 30]], a: 'Gravity pulls a large mass evenly toward its center, which shapes it into a sphere.' },
  { q: 'How do vaccines work?', tokens: [['How', 5299], ['do', 621], ['vaccines', 58185], ['work', 1101], ['?', 30]], a: 'They train your immune system to recognize a germ without making you sick, so it responds faster later.' },
] as const;

type B = 'toInput' | 'typing' | 'toBegin' | 'begin' | 'open' | 'title' | 'tokens' | 'meaning' | 'attention' | 'layers' | 'answer' | 'limits';
const BEATS: Beat<B>[] = [
  { beat: 'toInput', ms: 900 },
  { beat: 'typing', ms: 1500 },
  { beat: 'toBegin', ms: 800 },
  { beat: 'begin', ms: 500 },
  { beat: 'open', ms: 1700 },
  { beat: 'title', ms: 1500 },
  { beat: 'tokens', ms: 2200 },
  { beat: 'meaning', ms: 2000 },
  { beat: 'attention', ms: 2000 },
  { beat: 'layers', ms: 1900 },
  { beat: 'answer', ms: 2800 },
  { beat: 'limits', ms: 2000 },
];
const FILM: B[] = ['open', 'title', 'tokens', 'meaning', 'attention', 'layers', 'answer', 'limits'];
const CAPTIONS: Partial<Record<B, string>> = {
  open: 'Every answer begins the same way.',
  title: 'This is what happens next, inside the model.',
  tokens: 'Tokens are small pieces of text. Each one becomes a number.',
  meaning: 'Pieces used in similar ways end up close together.',
  attention: 'Now the tokens look at each other.',
  layers: 'Layer after layer, the pattern is refined.',
  answer: 'One is chosen and added to the context.',
  limits: 'That is not the same as what is true.',
};
const LABELS = ['The question', 'Inside the model', 'Tokens', 'Meaning', 'Attention', 'The layers', 'A response', 'The limits'];

/**
 * A miniature AI Tour, played by a cursor: it types a question into the tour,
 * presses Begin, and the tour's scenes play in a small window with the same
 * captions and timeline as the full 3D film.
 */
export default function TourDemo() {
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, loop, reduced } = useBeats(BEATS, onScreen, 'tokens');
  const { refs, set } = useTargets<'input' | 'begin'>();
  const [cursor, setCursor] = useState({ x: 420, y: 300 });
  const run = RUNS[loop % RUNS.length];
  const typed = useTyping(run.q, beat === 'typing', 22);
  const film = FILM.includes(beat);
  const chapter = Math.max(0, FILM.indexOf(beat));
  const words = run.a.split(' ');
  const answerWords = useTyping(run.a, beat === 'answer', 34).split(' ').filter(Boolean).length;

  useLayoutEffect(() => {
    const aim = (k: 'input' | 'begin', fx = 0.3) => {
      const p = aimAt(root.current, refs.current[k] ?? null, fx);
      if (p) setCursor(p);
    };
    if (beat === 'toInput') aim('input');
    if (beat === 'toBegin') aim('begin', 0.5);
  }, [beat, refs]);

  const dots = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ x: 50 + Math.cos(i * 2.399) * (8 + (i % 30) * 1.25), y: 50 + Math.sin(i * 2.399) * (6 + (i % 30) * 0.9), r: 1 + (i % 3) * 0.6 })), []);

  return (
    <DemoWindow path="tour">
      <div ref={root} className="relative h-[400px] overflow-hidden bg-white">
        {!film ? (
          /* The tour's entry screen */
          <div className="flex h-full flex-col justify-center px-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#317F4F]">■ A guided tour in 3D · 2:30</p>
            <p className="mt-3 text-4xl font-light leading-none tracking-tight text-[#241C18]">Inside<br /><span className="text-[#6E8577]">the model.</span></p>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#46705A]">Ask the model anything</p>
            <div ref={set('input')} className="mt-2 rounded-xl border border-[#C9D3CB] px-4 py-3 text-sm text-[#241C18]">
              {beat === 'toInput' ? <span className="text-[#8A8076]">Why is the Earth round?</span> : typed}
              {beat === 'typing' && <span className="qb-caret" />}
            </div>
            <div ref={set('begin')} className={`keep-white mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#317F4F] px-5 py-3 text-sm font-semibold text-white ${beat === 'begin' ? 'scale-95' : ''} transition-transform`}>
              <Play className="h-4 w-4" fill="currentColor" /> Begin with sound
            </div>
          </div>
        ) : (
          /* The film's scenes, in miniature */
          <div className="absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-10 border-b border-[#EEF0EE] bg-white" />
            <div key={beat} className="td-scene absolute inset-x-0 bottom-16 top-10 flex items-center justify-center px-6">
              {beat === 'open' && <p className="font-mono text-xl text-[#241C18]">{run.q}<span className="qb-caret" /></p>}
              {beat === 'title' && (
                <div className="text-center">
                  <p className="font-mono text-[10px] tracking-[0.4em] text-[#317F4F]">PROMPTLY PRESENTS</p>
                  <p className="mt-1 text-4xl font-light uppercase leading-none text-[#241C18]">Inside<br /><span className="text-[#6E8577]">the model</span></p>
                </div>
              )}
              {(beat === 'tokens' || beat === 'attention') && (
                <div className="relative">
                  {beat === 'attention' && (
                    <svg className="absolute -top-14 left-0 h-14 w-full overflow-visible" viewBox="0 0 100 20" preserveAspectRatio="none">
                      {run.tokens.map((_, i) =>
                        i === run.tokens.length - 2 ? null : (
                          <path key={i} className="td-arc" d={`M${(i + 0.5) * (100 / run.tokens.length)},20 Q${((i + 0.5 + run.tokens.length - 1.5) / 2) * (100 / run.tokens.length)},${-4 - i * 2} ${(run.tokens.length - 1.5) * (100 / run.tokens.length)},20`} fill="none" stroke={i === 3 ? '#C9781A' : '#1FB85A'} strokeWidth={i === 3 ? 1.6 : 0.8} />
                        ),
                      )}
                    </svg>
                  )}
                  <div className="flex gap-2">
                    {run.tokens.map(([t, id], i) => (
                      <span key={i} className="td-token rounded-xl border border-[#2F7D57] bg-white px-2.5 py-1.5 text-center text-sm font-medium text-[#241C18]" style={{ animationDelay: `${i * 140}ms` }}>
                        {t}
                        <span className="block font-mono text-[9px] text-[#4F7A62]">#{id}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {beat === 'meaning' && (
                <svg viewBox="0 0 100 100" className="td-spin h-56 w-56">
                  {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r * 0.6} fill={i % 7 === 0 ? '#C9781A' : '#3EEA80'} opacity={0.75} />)}
                  {['ocean', 'rain', 'joyful', 'planet'].map((w, i) => (
                    <text key={w} x={[18, 70, 78, 30][i]} y={[22, 30, 74, 82][i]} fontSize="5" fill="#2F6B4C">{w}</text>
                  ))}
                </svg>
              )}
              {beat === 'layers' && (
                <div className="relative flex h-56 w-56 items-center justify-center">
                  {[1, 0.78, 0.58, 0.4, 0.24].map((s, i) => (
                    <span key={s} className="td-ring absolute rounded-full border-2" style={{ width: `${s * 100}%`, height: `${s * 100}%`, borderColor: i % 2 ? '#D99A3E' : '#4E9C74', animationDelay: `${i * 160}ms` }} />
                  ))}
                  <span className="h-3 w-3 rounded-full bg-[#C9781A] shadow-[0_0_14px_#F2B24C]" />
                </div>
              )}
              {beat === 'answer' && (
                <p className="max-w-md text-center text-lg leading-relaxed text-[#241C18]">
                  {words.slice(0, Math.max(1, answerWords)).join(' ')}
                  <span className="qb-caret" />
                </p>
              )}
              {beat === 'limits' && <p className="font-mono text-3xl font-medium tracking-tight text-[#241C18]">FLUENCY ≠ PROOF</p>}
            </div>

            <p className="absolute inset-x-0 bottom-[68px] text-center">
              <span key={beat} className="qb-msg inline-block rounded-xl bg-white px-3 py-1.5 text-xs text-[#241C18] shadow-[0_8px_20px_-12px_rgba(36,28,24,0.4)]">{CAPTIONS[beat]}</span>
            </p>
            {/* The tour's timeline */}
            <div className="absolute inset-x-0 bottom-0 flex h-14 items-center gap-3 border-t border-[#EEF0EE] bg-white px-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C9D3CB]"><span className="flex gap-0.5"><i className="h-3 w-0.5 bg-[#241C18]" /><i className="h-3 w-0.5 bg-[#241C18]" /></span></span>
              <span className="font-mono text-[10px] text-[#5E7266]">{LABELS[chapter]}</span>
              <div className="relative h-0.5 flex-1 bg-[#D9DED9]">
                <span className="absolute inset-y-0 left-0 bg-[#317F4F] transition-[width] duration-700" style={{ width: `${((chapter + 1) / FILM.length) * 100}%` }} />
              </div>
            </div>
          </div>
        )}
        <Cursor x={cursor.x} y={cursor.y} clicking={beat === 'begin' || beat === 'typing'} hidden={film && !reduced} />
      </div>
    </DemoWindow>
  );
}
