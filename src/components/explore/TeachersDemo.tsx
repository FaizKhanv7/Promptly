import { useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, CalendarDays, Check, Lightbulb, Plus, Users } from 'lucide-react';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, type Beat } from './demoKit';

type B = 'empty' | 'toCreate' | 'created' | 'toAssignTab' | 'assignTab' | 'toAssign' | 'assigned' | 'toInsights' | 'insights';
const BEATS: Beat<B>[] = [
  { beat: 'empty', ms: 1000 },
  { beat: 'toCreate', ms: 900 },
  { beat: 'created', ms: 1600 },
  { beat: 'toAssignTab', ms: 900 },
  { beat: 'assignTab', ms: 900 },
  { beat: 'toAssign', ms: 900 },
  { beat: 'assigned', ms: 1700 },
  { beat: 'toInsights', ms: 900 },
  { beat: 'insights', ms: 3800 },
];
const order = (b: B) => BEATS.findIndex((x) => x.beat === b);
const TABS = ['Classes', 'Roster', 'Assignments', 'Insights'] as const;

/**
 * A miniature teacher workspace, played by a cursor with an example class:
 * create a class and get its join code, assign a module with a due date,
 * then open Insights for misconceptions and a suggested teaching focus.
 */
export default function TeachersDemo() {
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, reduced } = useBeats(BEATS, onScreen, 'insights');
  const { refs, set } = useTargets<'create' | 'assignTab' | 'assign' | 'insights'>();
  const [cursor, setCursor] = useState({ x: 420, y: 320 });
  const at = (b: B) => order(beat) >= order(b);
  const tab = at('insights') ? 'Insights' : at('assignTab') ? 'Assignments' : 'Classes';

  useLayoutEffect(() => {
    const aim = (k: 'create' | 'assignTab' | 'assign' | 'insights') => {
      const p = aimAt(root.current, refs.current[k] ?? null);
      if (p) setCursor(p);
    };
    if (beat === 'toCreate') aim('create');
    if (beat === 'toAssignTab') aim('assignTab');
    if (beat === 'toAssign') aim('assign');
    if (beat === 'toInsights') aim('insights');
  }, [beat, refs]);

  return (
    <DemoWindow path="teacher">
      <div ref={root} className="relative h-[430px] overflow-hidden bg-[#F6F7F6] p-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-[#241C18]">Teacher workspace</p>
          <span className="text-[11px] text-[#6F635B]">Example class</span>
        </div>
        <div className="mt-3 flex gap-1 rounded-xl bg-white p-1 text-[12px]">
          {TABS.map((t) => (
            <span
              key={t}
              ref={t === 'Assignments' ? set('assignTab') : t === 'Insights' ? set('insights') : undefined}
              className={`flex-1 rounded-lg px-2 py-1.5 text-center font-medium ${tab === t ? 'keep-white bg-[#241C18] text-white' : 'text-[#4A4038]'}`}
            >
              {t}
            </span>
          ))}
        </div>

        <div key={tab} className="td-scene mt-3">
          {tab === 'Classes' &&
            (at('created') ? (
              <div className="qb-msg rounded-2xl bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#241C18]">Period 3 · AI Literacy</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF5] px-2 py-0.5 text-[11px] font-semibold text-[#136E37]"><Users className="h-3 w-3" /> 0 students</span>
                </div>
                <p className="mt-3 text-[11px] text-[#6F635B]">Share this join code with your students</p>
                <p className="mt-1 inline-block rounded-xl border-2 border-dashed border-[#1FB85A] px-4 py-2 font-mono text-2xl font-bold tracking-[0.2em] text-[#241C18]">PRM-4K7</p>
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl bg-white p-8 text-center">
                <p className="text-sm text-[#5B4F45]">Create a classroom to generate a join code.</p>
                <span ref={set('create')} className="keep-white mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#241C18] px-4 py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Create class</span>
              </div>
            ))}

          {tab === 'Assignments' && (
            <div className="space-y-2">
              <div className="rounded-2xl bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6F635B]">Assign learning</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
                  <span className="rounded-lg border border-[#E3E8E4] px-2.5 py-2 text-[#241C18]">AI Fundamentals</span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8E4] px-2.5 py-2 text-[#241C18]"><CalendarDays className="h-3.5 w-3.5 text-[#136E37]" /> Due Friday</span>
                </div>
                <span ref={set('assign')} className="keep-white mt-3 inline-flex rounded-full bg-[#241C18] px-4 py-1.5 text-xs font-semibold text-white">Assign work</span>
              </div>
              {at('assigned') && (
                <div className="qb-msg rounded-2xl bg-white p-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#241C18]"><Check className="h-3.5 w-3.5 text-[#1FB85A]" strokeWidth={3} /> AI Fundamentals · due Friday</span>
                    <span className="text-[#6F635B]">19 of 28 done</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[#EEF1EF]"><div className="h-full w-[68%] rounded-full bg-[#1FB85A]" /></div>
                </div>
              )}
            </div>
          )}

          {tab === 'Insights' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#FFF7ED] p-3 sm:col-span-2">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B45309]"><AlertTriangle className="h-3 w-3" /> Common misconception</p>
                <p className="mt-1 text-[12px] text-[#241C18]">“An AI that sounds confident is probably correct.” · 11 students</p>
              </div>
              <div className="rounded-2xl bg-white p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6F635B]">Hardest question</p>
                <p className="mt-1 text-[12px] text-[#241C18]">Narrow vs general AI</p>
                <p className="text-[11px] text-[#B42318]">42% answered correctly</p>
              </div>
              <div className="rounded-2xl bg-white p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6F635B]">Where students stall</p>
                <p className="mt-1 text-[12px] text-[#241C18]">Mini-game, step 4</p>
                <p className="text-[11px] text-[#6F635B]">7 students</p>
              </div>
              <div className="rounded-2xl bg-[#F0FDF5] p-3 sm:col-span-2">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#136E37]"><Lightbulb className="h-3 w-3" /> Suggested teaching focus</p>
                <p className="mt-1 text-[12px] text-[#241C18]">Revisit why fluent answers still need checking before the quiz.</p>
              </div>
            </div>
          )}
        </div>
        <Cursor x={cursor.x} y={cursor.y} clicking={['created', 'assignTab', 'assigned', 'insights'].includes(beat) && !reduced} />
      </div>
    </DemoWindow>
  );
}
