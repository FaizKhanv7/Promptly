import { useLayoutEffect, useRef, useState } from 'react';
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
const TABS = ['Classes', 'Students', 'Assignments', 'Insights'] as const;

/**
 * A miniature teacher workspace, played by a cursor with an example class:
 * create a class and get its join code, assign a module with a due date,
 * then open Insights for the weakest topic and what to teach next.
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
      <div ref={root} className="relative h-[430px] overflow-hidden bg-[#F4F2EC] p-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-[#241C18]">Teacher workspace</p>
          <span className="text-[11px] text-[#4E4338]">Example class</span>
        </div>
        <div className="mt-3 flex gap-1 text-[12px]">
          {TABS.map((t) => (
            <span
              key={t}
              ref={t === 'Assignments' ? set('assignTab') : t === 'Insights' ? set('insights') : undefined}
              className={`flex-1 rounded-full px-2 py-1.5 text-center font-semibold ${tab === t ? 'keep-white bg-[#241C18] text-white' : 'text-[#241C18]'}`}
            >
              {t}
            </span>
          ))}
        </div>

        <div key={tab} className="td-scene mt-3">
          {tab === 'Classes' &&
            (at('created') ? (
              <div className="qb-msg rounded-2xl border-2 border-[#241C18] bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#241C18]">Period 3 · AI Literacy</p>
                  <span className="text-[11px] font-semibold text-[#4E4338]">0 students</span>
                </div>
                <p className="mt-3 text-[11px] text-[#4E4338]">Class code</p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-[0.2em] text-[#241C18]">PRM4K7</p>
                <span className="keep-white mt-3 inline-flex rounded-xl bg-[#241C18] px-3 py-1.5 text-[11px] font-semibold text-white">Copy invite link</span>
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl border-2 border-[#241C18] bg-white p-8 text-center">
                <p className="text-sm text-[#4E4338]">Make a class to get an invite link.</p>
                <span ref={set('create')} className="keep-white mt-4 inline-flex rounded-xl bg-[#241C18] px-4 py-2 text-xs font-semibold text-white">Create class</span>
              </div>
            ))}

          {tab === 'Assignments' && (
            <div className="space-y-2">
              <div className="rounded-2xl border-2 border-[#241C18] bg-white p-4">
                <p className="text-[13px] font-bold text-[#241C18]">Assign work</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
                  <span className="rounded-xl border-[1.5px] border-[#241C18]/30 px-2.5 py-2 text-[#241C18]">AI Fundamentals</span>
                  <span className="rounded-xl border-[1.5px] border-[#241C18]/30 px-2.5 py-2 text-[#241C18]">Due Friday</span>
                </div>
                <span ref={set('assign')} className="keep-white mt-3 inline-flex rounded-xl bg-[#241C18] px-4 py-1.5 text-xs font-semibold text-white">Assign</span>
              </div>
              {at('assigned') && (
                <div className="qb-msg rounded-2xl border-2 border-[#241C18] bg-white p-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#241C18]">AI Fundamentals · due Friday</span>
                    <span className="text-[#4E4338]">19 of 28 finished</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[rgba(36,28,24,0.08)]"><div className="h-full w-[68%] rounded-full bg-[#241C18]" /></div>
                </div>
              )}
            </div>
          )}

          {tab === 'Insights' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-2xl border-2 border-[#241C18] bg-[#D4EDCF] p-3 sm:col-span-2">
                <p className="text-[13px] font-bold text-[#241C18]">Teach next: Ethical AI Use</p>
                <p className="mt-1 text-[12px] text-[#241C18]">Your class gets 54% of these questions right, the lowest of any topic.</p>
              </div>
              <div className="rounded-2xl border-2 border-[#241C18] bg-white p-3">
                <p className="text-[12px] font-bold text-[#241C18]">Hardest question</p>
                <p className="mt-1 text-[12px] text-[#241C18]">Narrow vs general AI</p>
                <p className="text-[11px] text-[#4E4338]">Missed by 11 students</p>
              </div>
              <div className="rounded-2xl border-2 border-[#241C18] bg-white p-3">
                <p className="text-[12px] font-bold text-[#241C18]">Where students stall</p>
                <p className="mt-1 text-[12px] text-[#241C18]">Practical AI Tools</p>
                <p className="text-[11px] text-[#4E4338]">7 started, not finished</p>
              </div>
            </div>
          )}
        </div>
        <Cursor x={cursor.x} y={cursor.y} clicking={['created', 'assignTab', 'assigned', 'insights'].includes(beat) && !reduced} />
      </div>
    </DemoWindow>
  );
}
