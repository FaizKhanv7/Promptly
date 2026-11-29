import { Link } from 'react-router-dom';
import { Target } from 'lucide-react';
import { localDay } from '../../lib/calendarDate';
import { weekDays, useStudyDays } from '../../lib/studyDays';
import { saveLearner, useLearner } from '../../lib/useLearner';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** This week's study days against the learner's weekly goal. */
export default function WeeklyGoal({ compact = false }: { compact?: boolean }) {
  const learner = useLearner();
  const studied = useStudyDays();
  const week = weekDays();
  const today = localDay(new Date());
  const done = week.filter((d) => studied.has(d)).length;
  const goal = learner?.weeklyGoal ?? null;

  if (!goal) {
    return (
      <section aria-label="Weekly goal" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E3E8E4] bg-white p-5">
        <p className="flex items-center gap-2.5 text-sm text-[#3A302A]">
          <Target className="h-5 w-5 text-[#136E37]" aria-hidden="true" /> Set a weekly goal to keep a rhythm going.
        </p>
        {learner ? (
          <div className="flex gap-1.5">
            {[2, 3, 5].map((days) => (
              <button key={days} type="button" onClick={() => saveLearner({ ...learner, weeklyGoal: days })} className="rounded-full border border-[#E3E8E4] px-3 py-1.5 text-xs font-semibold text-[#241C18] hover:border-[#1FB85A]">
                {days} days a week
              </button>
            ))}
          </div>
        ) : (
          <Link to="/welcome" className="text-sm font-semibold text-[#136E37] underline underline-offset-2">Make it yours</Link>
        )}
      </section>
    );
  }

  const met = done >= goal;
  const r = 26;
  const circumference = 2 * Math.PI * r;
  const share = Math.min(done / goal, 1);
  return (
    <section aria-label="Weekly goal" className={`flex items-center gap-5 rounded-3xl border p-5 ${met ? 'border-[#BBF7D2] bg-[#F0FDF5]' : 'border-[#E3E8E4] bg-white'}`}>
      <svg viewBox="0 0 64 64" className={`${compact ? 'h-14 w-14' : 'h-16 w-16'} flex-none -rotate-90`} aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#E5E7EB" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="#1FB85A" strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - share)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#241C18]">
          {met ? `Weekly goal met: ${done} of ${goal} days` : `${done} of ${goal} study days this week`}
        </p>
        <p className="mt-0.5 text-xs text-[#5B4F45]">
          {met ? 'Anything more this week is a bonus.' : `${goal - done} more ${goal - done === 1 ? 'day' : 'days'} to go. Any lesson, quiz or game counts.`}
        </p>
        <ol className="mt-2.5 flex gap-1.5" aria-label="This week">
          {week.map((day, i) => {
            const on = studied.has(day);
            return (
              <li key={day} title={day} aria-label={`${LETTERS[i]}: ${on ? 'studied' : 'not yet'}`}
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${on ? 'keep-white bg-[#1FB85A] text-white' : day === today ? 'border border-[#1FB85A] text-[#136E37]' : 'bg-[#F3F4F6] text-[#75685B]'}`}>
                {LETTERS[i]}
              </li>
            );
          })}
        </ol>
      </div>
      {!compact && <Link to="/profile" className="self-start text-xs font-medium text-[#136E37] underline underline-offset-2">Change</Link>}
    </section>
  );
}
