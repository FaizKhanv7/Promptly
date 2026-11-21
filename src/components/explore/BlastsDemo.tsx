import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bookmark, Check, Heart, HelpCircle, Share2, X } from 'lucide-react';
import { BLASTS } from '../../data/blasts';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, type Beat } from './demoKit';

type B = 'watch' | 'toLike' | 'liked' | 'toQuiz' | 'open' | 'toAnswer' | 'answered' | 'toDone' | 'done' | 'toScroll' | 'scroll';
const BEATS: Beat<B>[] = [
  { beat: 'watch', ms: 1800 },
  { beat: 'toLike', ms: 800 },
  { beat: 'liked', ms: 700 },
  { beat: 'toQuiz', ms: 800 },
  { beat: 'open', ms: 900 },
  { beat: 'toAnswer', ms: 900 },
  { beat: 'answered', ms: 1700 },
  { beat: 'toDone', ms: 800 },
  { beat: 'done', ms: 1300 },
  { beat: 'toScroll', ms: 700 },
  { beat: 'scroll', ms: 900 },
];
const order = (b: B) => BEATS.findIndex((x) => x.beat === b);

/**
 * A miniature of the real Blasts feed, played by a cursor: the actual Blast
 * video runs (muted), the cursor likes it, opens the Quick Quiz, answers the
 * real question, then scrolls to the next Blast.
 */
export default function BlastsDemo() {
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, loop, reduced } = useBeats(BEATS, onScreen, 'answered');
  const { refs, set } = useTargets<'like' | 'quiz' | 'answer' | 'done' | 'frame'>();
  const [cursor, setCursor] = useState({ x: 300, y: 380 });
  const video = useRef<HTMLVideoElement>(null);

  const blast = BLASTS[loop % BLASTS.length];
  const next = BLASTS[(loop + 1) % BLASTS.length];
  const q = blast.quiz[0];
  const at = (b: B) => order(beat) >= order(b);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (onScreen && !reduced) void v.play().catch(() => undefined);
    else v.pause();
  }, [onScreen, reduced, loop]);

  useLayoutEffect(() => {
    const aim = (k: 'like' | 'quiz' | 'answer' | 'done' | 'frame', fx?: number, fy?: number) => {
      const p = aimAt(root.current, refs.current[k] ?? null, fx, fy);
      if (p) setCursor(p);
    };
    if (beat === 'toLike') aim('like');
    if (beat === 'toQuiz') aim('quiz');
    if (beat === 'toAnswer') aim('answer', 0.35);
    if (beat === 'toDone') aim('done');
    if (beat === 'toScroll') aim('frame', 0.5, 0.7);
  }, [beat, refs]);

  const open = at('open') && !at('toScroll');
  const answered = at('answered');
  const done = at('done');

  return (
    <DemoWindow path="blasts">
      <div ref={root} className="relative h-[470px] overflow-hidden bg-[#F6F7F6]">
        <div className="flex h-full items-center justify-center gap-3 pr-16 sm:pr-0">
          {/* The feed: the real video, sliding up to the next one on scroll */}
          <div ref={set('frame')} className="keep-white relative h-[420px] w-[236px] overflow-hidden rounded-3xl bg-black shadow-[0_20px_40px_rgba(0,0,0,0.35)]">
            <div className={`h-full ${beat === 'scroll' ? 'bd-scroll' : ''}`}>
              <div className="relative h-full">
                <video
                  key={blast.id}
                  ref={video}
                  src={onScreen || reduced ? blast.src : undefined}
                  poster={blast.src.replace('.mp4', '.jpg')}
                  muted
                  loop
                  playsInline
                  preload="none"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-16">
                  <p className="text-xs font-semibold text-white">{blast.handle}</p>
                  <p className="mt-1 text-sm font-bold leading-snug text-white">{blast.title}</p>
                </div>
              </div>
              <div className="relative h-full">
                <img src={next.src.replace('.mp4', '.jpg')} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-16">
                  <p className="text-xs font-semibold text-white">{next.handle}</p>
                  <p className="mt-1 text-sm font-bold leading-snug text-white">{next.title}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action rail */}
          <div className="flex flex-col items-center gap-4 text-[10px] font-medium text-[#4A4038]">
            <span ref={set('like')} className="flex flex-col items-center gap-1">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm ${at('liked') && !at('scroll') ? 'bd-pop text-[#EF4444]' : 'text-[#241C18]'}`}>
                <Heart className="h-5 w-5" fill={at('liked') && !at('scroll') ? 'currentColor' : 'none'} />
              </span>
              {at('liked') && !at('scroll') ? 'Liked' : 'Like'}
            </span>
            <span ref={set('quiz')} className="flex flex-col items-center gap-1">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm ${open ? 'keep-white bg-[#241C18] text-white' : 'bg-white text-[#241C18]'}`}><HelpCircle className="h-5 w-5" /></span>
              Quiz
            </span>
            <span className="flex flex-col items-center gap-1"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#241C18] shadow-sm"><Bookmark className="h-5 w-5" /></span>Save</span>
            <span className="flex flex-col items-center gap-1"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#241C18] shadow-sm"><Share2 className="h-5 w-5" /></span>Share</span>
          </div>
        </div>

        {/* Quick Quiz drawer */}
        <div className={`bd-drawer absolute inset-y-3 right-3 w-[min(270px,calc(100%-1.5rem))] rounded-2xl bg-white p-4 shadow-[0_20px_50px_-20px_rgba(36,28,24,0.5)] ring-1 ring-[#E3E8E4] ${open ? 'is-open' : ''}`}>
          <div className="flex items-center justify-between">
            <p className="font-bold text-[#241C18]">Quick Quiz</p>
            <X className="h-4 w-4 text-[#8A8076]" />
          </div>
          {!done ? (
            <>
              <p className="mt-3 text-[13px] font-semibold leading-snug text-[#241C18]">{q.prompt}</p>
              <div className="mt-3 space-y-2">
                {q.choices.map((c, i) => {
                  const right = i === q.correctIndex;
                  return (
                    <div
                      key={c}
                      ref={right ? set('answer') : undefined}
                      className={`rounded-xl border px-3 py-2 text-[12px] leading-snug transition-colors ${answered && right ? 'border-[#1FB85A] bg-[#F0FDF5] text-[#0F5230]' : 'border-[#E3E8E4] text-[#241C18]'}`}
                    >
                      {answered && right && <Check className="mr-1 inline h-3.5 w-3.5" strokeWidth={3} />}
                      {c}
                    </div>
                  );
                })}
              </div>
              {answered && <p className="qb-msg mt-3 text-[12px] leading-relaxed text-[#5B4F45]">{q.explanation}</p>}
              <div ref={set('done')} className={`keep-white mt-3 rounded-full py-2 text-center text-xs font-semibold ${answered ? 'bg-[#241C18] text-white' : 'bg-[#E3E8E4] text-[#8A8076]'}`}>Finish quiz</div>
            </>
          ) : (
            <div className="qb-msg flex h-[80%] flex-col items-center justify-center text-center">
              <span className="keep-white flex h-12 w-12 items-center justify-center rounded-full bg-[#1FB85A] text-white"><Check className="h-6 w-6" strokeWidth={3} /></span>
              <p className="mt-3 text-lg font-bold text-[#241C18]">Quiz complete</p>
              <p className="mt-1 rounded-full bg-[#241C18] px-3 py-1 text-xs font-bold text-[#3EEA80]">+10 XP</p>
            </div>
          )}
        </div>

        <Cursor x={cursor.x} y={cursor.y} clicking={['liked', 'open', 'answered', 'done', 'scroll'].includes(beat)} />
      </div>
    </DemoWindow>
  );
}
