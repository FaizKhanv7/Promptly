import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Brain, CheckCircle2, ChevronLeft, ChevronRight, Circle, HelpCircle, Play } from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, XP, type StepId } from '../../data/modules';
import StepSidebar from '../lesson/StepSidebar';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, type Beat } from './demoKit';

// The lesson page exactly as students see it: the real sidebar component and
// the same markup and classes as ArticleStep, InlineCheck, FlashcardsStep,
// VideoStep, GameStep and QuizStep. (The real step components save progress
// and record learning, so they can't run on a public page; this copies them.)
const MOD = MODULES.find((m) => m.id === 'fundamentals')!;
const SECTION = MOD.steps.article.sections.find((s) => s.checkpoint)!;
const CHECKS = MOD.steps.article.sections.flatMap((s) => (s.checkpoint ? [s.checkpoint] : []));
const CHECK = CHECKS[0];
// The quiz scene uses an ungraded quick check, never a real quiz question:
// the cursor clicks the right answer, and this page is public.
const QUIZ_Q = CHECKS[1] ?? CHECK;
const CARDS = MOD.steps.flashcards.cards;
const CARD = CARDS[CARDS.length - 1];
const SORT = MOD.steps.game.cards[2];
// The game step's mode picker (GameModeSelect.tsx).
const GAME_MODES = [
  { title: 'Sort', description: 'Sort each card into the right bucket. There’s no timer.', tag: 'Solo' },
  { title: 'Blast', description: 'Blast the correct moving asteroid for each prompt.', tag: 'Timed · Solo' },
  { title: 'Live', description: 'Answer every question correctly, in a row, before your opponents.', tag: 'Live multiplayer' },
  { title: 'Match', description: 'Match every visible pair against the clock, solo or with friends.', tag: 'Solo or multiplayer' },
  { title: 'Royale', description: 'Answer questions to earn energy, place AI-themed cards, and take down the bot’s towers.', tag: 'Vs. bot' },
];
const QUIZ_TOTAL = MOD.steps.quiz.questions.length;
const PASS = Math.ceil(MOD.steps.quiz.passingScore * QUIZ_TOTAL);

type B =
  | 'read' | 'toCheck' | 'checked' | 'toDone1' | 'done1'
  | 'card' | 'toFlip' | 'flipped' | 'toFinish' | 'finished'
  | 'video' | 'toPlay' | 'playing' | 'toWatched' | 'watched'
  | 'modes' | 'toMode' | 'sort' | 'toBucket' | 'sorted'
  | 'quiz' | 'toQuiz' | 'answered' | 'mastered';
const BEATS: Beat<B>[] = [
  { beat: 'read', ms: 1500 }, { beat: 'toCheck', ms: 900 }, { beat: 'checked', ms: 1300 }, { beat: 'toDone1', ms: 900 }, { beat: 'done1', ms: 600 },
  { beat: 'card', ms: 900 }, { beat: 'toFlip', ms: 800 }, { beat: 'flipped', ms: 1500 }, { beat: 'toFinish', ms: 800 }, { beat: 'finished', ms: 600 },
  { beat: 'video', ms: 800 }, { beat: 'toPlay', ms: 800 }, { beat: 'playing', ms: 1600 }, { beat: 'toWatched', ms: 800 }, { beat: 'watched', ms: 600 },
  { beat: 'modes', ms: 1100 }, { beat: 'toMode', ms: 800 }, { beat: 'sort', ms: 1000 }, { beat: 'toBucket', ms: 900 }, { beat: 'sorted', ms: 1500 },
  { beat: 'quiz', ms: 1200 }, { beat: 'toQuiz', ms: 900 }, { beat: 'answered', ms: 1500 }, { beat: 'mastered', ms: 2800 },
];
const order = (b: B) => BEATS.findIndex((x) => x.beat === b);
const STEP_OF = (b: B): StepId =>
  order(b) < order('card') ? 'article' : order(b) < order('video') ? 'flashcards' : order(b) < order('modes') ? 'video' : order(b) < order('quiz') ? 'game' : 'quiz';
const DONE_AT: Record<StepId, B> = { article: 'done1', flashcards: 'finished', video: 'watched', game: 'quiz', quiz: 'mastered' };

const choiceClass = (right: boolean, show: boolean) =>
  `flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs leading-snug transition-colors sm:text-sm ${show && right ? 'border-emerald-400/40 bg-emerald-400/10 text-brand-deep' : 'border-white/10 text-white/70'}`;

/**
 * A lesson in AI Fundamentals, played by a cursor through all five steps on
 * the real lesson page layout, from the article and its quick check to the quiz.
 */
export default function ModulesDemo() {
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, reduced } = useBeats(BEATS, onScreen, 'checked');
  const { refs, set } = useTargets<'check' | 'done' | 'card' | 'play' | 'mode' | 'bucket' | 'quiz'>();
  const [cursor, setCursor] = useState({ x: 60, y: 150 });
  const step = STEP_OF(beat);
  const at = (b: B) => order(beat) >= order(b);
  const done = (s: StepId) => at(DONE_AT[s]);
  const completed = STEP_ORDER.filter(done);
  const xp = completed.reduce((sum, s) => sum + XP[s], 0) + (done('quiz') ? XP.moduleBonus : 0);

  useLayoutEffect(() => {
    const aim = (k: 'check' | 'done' | 'card' | 'play' | 'mode' | 'bucket' | 'quiz', fx = 0.3) => {
      const p = aimAt(root.current, refs.current[k] ?? null, fx);
      if (p) setCursor(p);
    };
    if (beat === 'toCheck') aim('check');
    if (beat === 'toDone1' || beat === 'toFinish' || beat === 'toWatched') aim('done', 0.4);
    if (beat === 'toFlip') aim('card', 0.5);
    if (beat === 'toPlay') aim('play', 0.5);
    if (beat === 'toMode') aim('mode', 0.4);
    if (beat === 'toBucket') aim('bucket', 0.5);
    if (beat === 'toQuiz') aim('quiz');
  }, [beat, refs]);

  return (
    <DemoWindow path="modules / ai-fundamentals">
      <div ref={root} className="relative h-[440px] overflow-hidden bg-white px-4 pt-4 text-ink sm:h-[420px] sm:px-7 sm:pt-5">
        <div className="flex items-center gap-3 border-b border-edge pb-3">
          <Brain className="h-4 w-4 shrink-0 text-sky-300" strokeWidth={1.5} />
          <div>
            <p className="text-lg font-semibold text-ink sm:text-xl">{MOD.title}</p>
            <p className="text-xs text-ink-body">{MOD.tagline}</p>
          </div>
          <span className="ml-auto rounded-full bg-[#F0FDF5] px-2.5 py-1 text-xs font-medium text-brand-deep md:hidden">{STEP_LABELS[step]}</span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-7">
          <div className="hidden md:block md:[&>nav]:static md:[&>nav]:w-full">
          <StepSidebar
            moduleTitle={MOD.title}
            ModuleIcon={Brain}
            currentStep={step}
            onSelectStep={() => undefined}
            isStepComplete={done}
            isQuizUnlocked={done('game')}
            completedCount={completed.length}
            xpEarned={xp}
          />
          </div>

          <div key={step} className="td-scene min-w-0 flex-1">
            {step === 'article' && (
              <div>
                <h2 className="mb-1.5 text-lg font-semibold text-ink sm:text-xl">{SECTION.heading}</h2>
                <p className="line-clamp-1 text-sm text-ink-body sm:line-clamp-2">{SECTION.paragraphs[0]}</p>
                <div className="my-3 border-l-2 border-[#1FB85A] pl-3 sm:pl-4">
                  <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-brand-deep"><HelpCircle className="h-3.5 w-3.5" /> Quick check</div>
                  <p className="mb-2 text-sm font-normal text-ink">{CHECK.prompt}</p>
                  <div className="grid gap-1.5 lg:grid-cols-2">
                    {CHECK.choices.map((c, i) => {
                      const right = i === CHECK.correctIndex;
                      return (
                        <div key={c} ref={right ? set('check') : undefined} className={choiceClass(right, at('checked'))}>
                          {at('checked') && right && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                          <span>{c}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <span ref={set('done')} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium sm:text-sm ${at('done1') ? 'bg-[#DDFBE8] text-brand-deep' : 'keep-white bg-[#241814] text-white'}`}>
                  {at('done1') ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                  {at('done1') ? 'Article complete' : 'Finish and go to Flashcards'}
                  {!at('done1') && <ArrowRight className="h-3.5 w-3.5" />}
                </span>
              </div>
            )}

            {step === 'flashcards' && (
              <div className="max-w-xl">
                <p className="mb-3 text-xs text-ink-body">Card {CARDS.length} of {CARDS.length}</p>
                <div ref={set('card')} className={`md-card h-44 w-full ${at('flipped') ? 'is-flipped' : ''}`}>
                  <div className="md-face liquid-glass flex flex-col items-center justify-center rounded-2xl px-8 pb-10 pt-8 text-center">
                    <p className="mb-4 text-xs uppercase tracking-widest text-white/30">Term</p>
                    <p className="text-2xl font-normal text-white">{CARD.term}</p>
                  </div>
                  <div className="md-face md-back liquid-glass flex flex-col items-center justify-center rounded-2xl px-8 pb-10 pt-8 text-center">
                    <p className="mb-4 text-xs uppercase tracking-widest text-white/30">Definition</p>
                    <p className="text-sm font-light leading-relaxed text-white/80">{CARD.definition}</p>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-x-3">
                  <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full border border-white/15 px-4 py-2 text-sm text-white/80"><ChevronLeft className="h-4 w-4" /> Previous</span>
                  <div className="hidden gap-1 sm:flex">{CARDS.map((_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === CARDS.length - 1 ? 'bg-sky-300' : 'bg-sky-400/40'}`} />)}</div>
                  <span ref={set('done')} className="inline-flex items-center gap-1 justify-self-end text-sm text-sky-300">
                    {at('finished') ? <><CheckCircle2 className="h-4 w-4" /> Flashcards complete</> : <>Finish deck <ChevronRight className="h-4 w-4" /></>}
                  </span>
                </div>
              </div>
            )}

            {step === 'video' && (
              <div className="max-w-3xl">
                <h2 className="mb-1 text-lg font-semibold text-ink">{MOD.steps.video.title}</h2>
                <p className="mb-3 line-clamp-1 text-sm text-ink-body">{MOD.steps.video.description}</p>
                <div className="liquid-glass relative h-40 w-full overflow-hidden rounded-2xl sm:h-44">
                  {MOD.steps.video.embedUrl && <img src={MOD.steps.video.embedUrl.replace(/\.mp4$/i, '.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                  <span ref={set('play')} className={`keep-white absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition-opacity ${at('playing') ? 'opacity-0' : ''}`}><Play className="ml-0.5 h-6 w-6" fill="currentColor" /></span>
                  <div className="absolute inset-x-3 bottom-3 h-1 rounded-full bg-white/40"><div className={`h-full origin-left rounded-full bg-white ${at('playing') ? 'md-progress' : 'scale-x-0'}`} /></div>
                </div>
                <div className="mt-3">
                  <span ref={set('done')} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm ${at('watched') ? 'border border-sky-400/40 bg-sky-400/10 text-sky-300' : 'bg-white text-black'}`}>
                    {at('watched') ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                    {at('watched') ? 'Video complete' : 'Mark video watched'}
                  </span>
                </div>
              </div>
            )}

            {step === 'game' && !at('sort') && (
              // GameModeSelect: any mode counts toward the step.
              <div className="max-w-3xl">
                <h2 className="mb-1 text-lg font-normal text-white">Choose how to play</h2>
                <p className="mb-5 text-sm font-light text-white/50">Any mode counts toward this step. Pick whichever sounds fun.</p>
                <div className="grid grid-cols-2 gap-3">
                  {GAME_MODES.map((m) => (
                    <div key={m.title} ref={m.title === 'Sort' ? set('mode') : undefined} className={`rounded-xl border p-4 text-left transition-colors ${at('toMode') && m.title === 'Sort' ? 'border-sky-400/40 bg-white/[0.03]' : 'border-white/10'}`}>
                      <p className="mb-1 text-base font-normal text-white">{m.title}</p>
                      <p className="mb-2 text-xs font-light leading-relaxed text-white/50">{m.description}</p>
                      <span className="text-xs text-white/30">{m.tag}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 'game' && at('sort') && (
              <div className="max-w-3xl">
                <div className="mb-2 flex items-center justify-between"><p className="text-xs text-white/40">Card 3 of {MOD.steps.game.cards.length}</p><span className="text-xs text-white/40">Score: {at('sorted') ? 3 : 2}</span></div>
                <div className="mb-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-sky-400/70" style={{ width: `${(2 / MOD.steps.game.cards.length) * 100}%` }} /></div>
                <p className="mb-4 text-sm font-light text-white/60">{MOD.steps.game.prompt}</p>
                <div className="border-t border-white/10 pt-5">
                  <p className="mb-5 text-base font-normal leading-relaxed text-white">{SORT.text}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {MOD.steps.game.buckets.map((b) => {
                      const right = b === SORT.bucket;
                      return (
                        <div key={b} ref={right ? set('bucket') : undefined} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-3 text-center text-sm ${at('sorted') && right ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' : 'border-white/10 text-white/70'}`}>
                          {at('sorted') && right && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                          {b}
                        </div>
                      );
                    })}
                  </div>
                  {at('sorted') && <p className="qb-msg mt-4 border-t border-white/10 pt-4 text-xs font-light leading-relaxed text-white/60">{SORT.why}</p>}
                </div>
              </div>
            )}

            {step === 'quiz' && (
              <div className="max-w-3xl">
                <p className="mb-3 text-sm text-brand-deep">{at('mastered') ? `Module mastered · +${xp} XP` : `Pass this quiz with at least ${PASS} of ${QUIZ_TOTAL} correct.`}</p>
                <div className="mb-3 flex items-center gap-1.5">{Array.from({ length: QUIZ_TOTAL }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < (at('mastered') ? PASS : 1) ? 'bg-[#1FB85A]' : 'bg-white/10'}`} />)}</div>
                <p className="mb-2 text-xs text-ink-body">Question 1 of {QUIZ_TOTAL}</p>
                <p className="mb-3 text-base font-normal leading-snug text-ink">{QUIZ_Q.prompt}</p>
                <div className="grid gap-1.5 lg:grid-cols-2">
                  {QUIZ_Q.choices.map((c, i) => {
                    const right = i === QUIZ_Q.correctIndex;
                    return (
                      <div key={c} ref={right ? set('quiz') : undefined} className={choiceClass(right, at('answered'))}>
                        {at('answered') && right && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        <span>{c}</span>
                      </div>
                    );
                  })}
                </div>
                {at('answered') && <p className="qb-msg mt-4 border-t border-white/10 pt-4 text-xs font-light leading-relaxed text-white/60">{QUIZ_Q.explanation}</p>}
              </div>
            )}
          </div>
        </div>
        <Cursor x={cursor.x} y={cursor.y} clicking={['checked', 'done1', 'flipped', 'finished', 'playing', 'watched', 'sort', 'sorted', 'answered'].includes(beat) && !reduced} />
      </div>
    </DemoWindow>
  );
}
