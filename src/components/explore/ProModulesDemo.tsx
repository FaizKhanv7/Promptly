import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, CheckCircle2, ChevronDown, ChevronRight, Clock, Copy, Sparkles } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { PRO_DEMO_QUESTIONS } from '../../data/proDemoQuestions';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, type Beat } from './demoKit';

// A Pro lesson exactly as it's laid out on the real lesson page (ProLayout's
// sidebar, breadcrumbs and outline around ProLessonPage), played by a cursor:
// read, scroll to the code, answer the checkpoint, mark the lesson complete.
// The checkpoint question is a demo question, never one of the graded ones.
const TRACK = PRO_TRACKS[0];
const LESSON = TRACK.lessons[0];
const SECTIONS = LESSON.sections.slice(0, 2);
const CODE = SECTIONS.find((s) => s.codeSnippet)?.codeSnippet;
const Q = PRO_DEMO_QUESTIONS[TRACK.id][0];
const OUTLINE = [...LESSON.sections.map((s) => s.heading), 'Knowledge Checkpoint'];

type B = 'read' | 'toCode' | 'toCheck' | 'aimChoice' | 'picked' | 'aimSubmit' | 'submitted' | 'toFinish' | 'aimDone' | 'done';
const BEATS: Beat<B>[] = [
  { beat: 'read', ms: 1800 }, { beat: 'toCode', ms: 2000 }, { beat: 'toCheck', ms: 1100 },
  { beat: 'aimChoice', ms: 800 }, { beat: 'picked', ms: 800 }, { beat: 'aimSubmit', ms: 800 },
  { beat: 'submitted', ms: 2200 }, { beat: 'toFinish', ms: 1100 }, { beat: 'aimDone', ms: 800 }, { beat: 'done', ms: 2800 },
];
const order = (b: B) => BEATS.findIndex((x) => x.beat === b);

export default function ProModulesDemo() {
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, reduced } = useBeats(BEATS, onScreen, 'submitted');
  const { refs, set } = useTargets<'code' | 'check' | 'choice' | 'submit' | 'finish' | 'done'>();
  const [scroll, setScroll] = useState(0);
  const [cursor, setCursor] = useState({ x: 640, y: 380 });
  const at = (b: B) => order(beat) >= order(b);
  const picked = at('picked');
  const submitted = at('submitted');
  const done = at('done');
  const outlineActive = at('toCheck') ? OUTLINE.length - 1 : at('toCode') ? 1 : 0;

  useLayoutEffect(() => {
    const top = (k: 'code' | 'check' | 'finish') => {
      const el = refs.current[k];
      return el && page.current ? Math.max(0, el.offsetTop - 24) : 0;
    };
    if (beat === 'read') setScroll(0);
    if (beat === 'toCode') setScroll(top('code') - 120);
    if (beat === 'toCheck' || (reduced && beat === 'submitted')) setScroll(top('check'));
    if (beat === 'toFinish') setScroll(top('finish') - 200);

    const aim = (k: 'choice' | 'submit' | 'done', fx = 0.3) => {
      const p = aimAt(root.current, refs.current[k] ?? null, fx);
      if (p) setCursor(p);
    };
    if (beat === 'aimChoice') aim('choice');
    if (beat === 'aimSubmit') aim('submit', 0.5);
    if (beat === 'aimDone') aim('done', 0.5);
  }, [beat, refs, reduced]);

  return (
    <DemoWindow tone="pro" path={`pro / track / ${TRACK.id} / ${LESSON.id}`}>
      <div ref={root} className="keep-white relative flex h-[580px] overflow-hidden bg-[var(--pro-bg)] text-[var(--pro-text)]">
        {/* Left sidebar, as in ProLayout */}
        <aside className="hidden w-[220px] shrink-0 flex-col border-r border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-4 text-sm md:flex">
          <div className="mb-3 border-b border-[var(--pro-border)] pb-3">
            <span className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--pro-text-muted)]"><BookOpen className="h-3.5 w-3.5" /> All Tracks Overview</span>
          </div>
          <div className="space-y-4">
            {PRO_TRACKS.map((track, t) => (
              <div key={track.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--pro-text-muted)]">
                  <span className={`flex-1 truncate py-1 ${t === 0 ? 'text-[var(--pro-text)]' : ''}`}>{track.title}</span>
                  <span className="p-1 text-[var(--pro-text-subtle)]">{t === 0 ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}</span>
                </div>
                {t === 0 && (
                  <ul className="mt-1 space-y-0.5 border-l border-[var(--pro-border)] pl-2">
                    {track.lessons.map((lesson, idx) => {
                      const active = lesson.id === LESSON.id;
                      return (
                        <li key={lesson.id} className={`flex items-center justify-between rounded px-2 py-1.5 text-xs ${active ? 'bg-[var(--pro-accent-bg)] font-medium text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)]'}`}>
                          <span className="flex-1 truncate"><span className="mr-1.5 opacity-60">{idx + 1}.</span>{lesson.title}</span>
                          {active && done ? <CheckCircle2 className="qb-msg ml-1 h-3.5 w-3.5 shrink-0 text-[var(--pro-success)]" /> : active ? <span className="ml-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pro-accent)]" /> : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* Center column: breadcrumbs and the lesson */}
        <div className="relative min-w-0 flex-1 overflow-hidden px-5 sm:px-8">
          <div ref={page} className="pb-24 pt-6 transition-transform duration-[900ms] ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none" style={{ transform: `translateY(${-scroll}px)` }}>
            <ol className="mb-4 flex flex-wrap items-center gap-x-2 text-xs text-[var(--pro-text-muted)]">
              <li>Promptly Pro</li>
              <li className="inline-flex items-center gap-2"><ChevronRight className="h-3 w-3" />{TRACK.title}</li>
              <li className="inline-flex items-center gap-2"><ChevronRight className="h-3 w-3" />{LESSON.title}</li>
            </ol>

            <header className="space-y-4 border-b border-[var(--pro-border)] pb-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--pro-text-muted)]"><ArrowLeft className="h-3.5 w-3.5" /> {TRACK.title}</span>
                {submitted && (
                  <span className={`qb-msg inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold ${done ? 'border border-[var(--pro-success)]/40 bg-[var(--pro-success-bg)] text-[var(--pro-success)]' : 'border border-[var(--pro-accent-muted)]/40 bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]'}`}>
                    {done ? <><CheckCircle2 className="h-3.5 w-3.5" /> Mastered</> : <><Award className="h-3.5 w-3.5" /> Practiced</>}
                  </span>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-3xl font-light tracking-tight">{LESSON.title}</p>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--pro-text-muted)]">
                  <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[var(--pro-text-subtle)]" /> {LESSON.estimatedMinutes} min read</span>
                  <span className="flex items-center gap-1.5 text-[var(--pro-accent)]"><Sparkles className="h-3.5 w-3.5" /> +{LESSON.xpReward} XP Reward</span>
                  {done && <span className="qb-msg flex items-center gap-1 text-[var(--pro-success)]"><CheckCircle2 className="h-3.5 w-3.5" /> Lesson Completed</span>}
                </div>
              </div>
            </header>

            <article className="mt-10 space-y-10">
              {SECTIONS.map((section, idx) => (
                <section key={section.id} className="space-y-4">
                  <p className="flex items-baseline gap-2.5 text-xl font-normal tracking-tight">
                    <span className="text-sm font-normal text-[var(--pro-text-subtle)]">{idx + 1}.0</span>
                    <span>{section.heading}</span>
                  </p>
                  {section.body.split('\n\n').map((paragraph, p) => (
                    <p key={p} className="text-sm leading-relaxed text-[var(--pro-text)]">{paragraph}</p>
                  ))}
                  {section.codeSnippet && CODE && (
                    <div ref={set('code')} className="relative mt-4">
                      <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-1.5 text-xs text-[var(--pro-text-subtle)]">
                        <span>{CODE.language.toUpperCase()}</span>
                        <span className="flex items-center gap-1 p-1 text-[var(--pro-text-muted)]"><Copy className="h-3.5 w-3.5" /><span className="text-[11px]">Copy</span></span>
                      </div>
                      <pre className="pro-code-block max-h-[220px] overflow-hidden rounded-b-lg border border-[var(--pro-border)] bg-[var(--pro-code-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--pro-text)]"><code>{CODE.code}</code></pre>
                    </div>
                  )}
                </section>
              ))}
            </article>

            {/* Knowledge Checkpoint */}
            <section ref={set('check')} className="mt-12 space-y-6 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-6">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--pro-border-subtle)] pb-4">
                <div>
                  <div className="flex items-center gap-2"><Award className="h-4 w-4 text-[var(--pro-accent)]" /><p className="text-lg font-normal">Knowledge Checkpoint</p></div>
                  <p className="mt-1 text-xs text-[var(--pro-text-muted)]">Verify your comprehension of the core mechanisms covered in this module.</p>
                </div>
                {submitted && <span className="qb-msg inline-flex items-center gap-1 self-start rounded border border-[var(--pro-success)]/40 bg-[var(--pro-success-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--pro-success)]"><CheckCircle2 className="h-3.5 w-3.5" /> Checkpoint Passed</span>}
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 text-xs font-bold text-[var(--pro-accent)]">Q1.</span>
                  <p className="text-sm font-medium leading-snug">{Q.prompt}</p>
                </div>
                <div className="space-y-2 pl-6">
                  {Q.choices.map((choice, i) => {
                    const right = i === Q.correctIndex;
                    const chosen = picked && right;
                    const style = submitted && right
                      ? 'border-[var(--pro-success)]/60 bg-[var(--pro-success-bg)] font-medium text-[var(--pro-text)]'
                      : chosen
                        ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] font-medium text-[var(--pro-text)]'
                        : 'border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]/50 text-[var(--pro-text-muted)]';
                    return (
                      <div key={choice} ref={right ? set('choice') : undefined} className={`flex items-start gap-3 rounded-lg border p-3 text-xs transition-colors sm:text-sm ${style}`}>
                        <span className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${chosen ? 'border-[var(--pro-accent)]' : 'border-[var(--pro-text-subtle)]'}`}>{chosen && <span className="h-2 w-2 rounded-full bg-[var(--pro-accent)]" />}</span>
                        <span className="flex-1 leading-relaxed">{choice}</span>
                      </div>
                    );
                  })}
                </div>
                {submitted && (
                  <div className="qb-msg ml-6 rounded-md border border-[var(--pro-success)]/30 bg-[var(--pro-success-bg)] p-3 text-xs leading-relaxed">
                    <div className="mb-1 flex items-center gap-1.5 font-bold"><CheckCircle2 className="h-3.5 w-3.5 text-[var(--pro-success)]" /><span className="text-[var(--pro-success)]">Correct</span></div>
                    {Q.explanation}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-[var(--pro-border-subtle)] pt-4">
                <span className="text-xs text-[var(--pro-text-muted)]">{submitted ? 'Score: 1 / 1' : `${picked ? 1 : 0} of 1 answered`}</span>
                {!submitted && <span ref={set('submit')} className={`rounded-md bg-[var(--pro-accent)] px-4 py-1.5 text-xs font-semibold text-black ${picked ? '' : 'opacity-50'}`}>Submit Checkpoint</span>}
              </div>
            </section>

            {/* Completion footer */}
            <div ref={set('finish')} className="mt-12 space-y-6 border-t border-[var(--pro-border)] pt-6">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-5">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{done ? 'Module Completed' : 'Finish & Claim Experience'}</p>
                  <p className="text-xs text-[var(--pro-text-muted)]">{done ? `You have earned ${LESSON.xpReward} XP for mastering this engineering specification.` : `Mark this module as complete to earn ${LESSON.xpReward} XP and update your mastery profile.`}</p>
                </div>
                <span ref={set('done')} className={`inline-flex shrink-0 items-center gap-2 rounded-md px-5 py-2 text-xs font-semibold ${done ? 'border border-[var(--pro-success)]/40 bg-[var(--pro-success-bg)] text-[var(--pro-success)]' : 'bg-[var(--pro-accent)] text-black'}`}>
                  <CheckCircle2 className="h-4 w-4" /> {done ? 'Completed' : 'Mark Complete'}
                </span>
              </div>
              <div className="flex justify-end">
                <span className="flex items-center gap-2 p-2 text-xs text-[var(--pro-accent)]">Next: <span className="max-w-[180px] truncate font-semibold">{TRACK.lessons[1].title}</span> <ArrowRight className="h-3.5 w-3.5" /></span>
              </div>
            </div>
          </div>
          {done && <span className="qd-xp absolute right-6 top-5 rounded-full bg-[var(--pro-accent)] px-3 py-1 text-xs font-bold text-black">+{LESSON.xpReward} XP</span>}
        </div>

        {/* Right "On this page" outline */}
        <aside className="hidden w-[190px] shrink-0 p-4 text-xs xl:block">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">On this page</span>
          <ul className="mt-2 space-y-1 border-l border-[var(--pro-border)] pl-2.5">
            {OUTLINE.map((heading, i) => (
              <li key={heading} className={`truncate py-1 leading-relaxed transition-colors ${i === outlineActive ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)]'}`}>{heading}</li>
            ))}
          </ul>
        </aside>

        <Cursor x={cursor.x} y={cursor.y} clicking={(beat === 'picked' || beat === 'submitted' || beat === 'done') && !reduced} hidden={beat === 'read' || beat === 'toCode'} />
      </div>
    </DemoWindow>
  );
}
