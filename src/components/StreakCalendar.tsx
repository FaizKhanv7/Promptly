import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Trophy } from 'lucide-react';
import { localDay, parseLocalDay } from '../lib/calendarDate';
import type { LearningEvent } from '../lib/learningEvents';
import { dateFormat, uiLocale } from '../lib/locale';

const HEAT = ['#E8ECE9', '#BBF7D2', '#84F1AE', '#3EEA80', '#188F46'];
// Whole sentences, so each one can be translated.
const STREAK_LINE: Record<string, string> = {
  'one-done': 'day in a row, including today',
  'one-due': 'day in a row. Study today to keep it going',
  'many-done': 'days in a row, including today',
  'many-due': 'days in a row. Study today to keep it going',
};
const LEVEL_LABEL = ['No activity', '1–2 activities', '3–5', '6–8', '9 or more'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const monthLabel = dateFormat({ month: 'long', year: 'numeric' });
const dayLabel = dateFormat({ dateStyle: 'full' });
const weekdayLabel = dateFormat({ weekday: 'narrow' });
// 5 Jan 2026 was a Monday: the header in the chosen language's own letters, or "Mo", "Tu"… in English.
const weekdayHeader = (i: number) => (uiLocale() ? weekdayLabel.format(new Date(2026, 0, 5 + i)) : WEEKDAYS[i].slice(0, 2));

function previousDay(day: string) {
  const date = parseLocalDay(day);
  date.setDate(date.getDate() - 1);
  return localDay(date);
}

type PlannerDates = {
  selectedDay: string;
  onSelectDay: (day: string) => void;
  scheduledDays: ReadonlySet<string>;
};

type Props = {
  events: LearningEvent[];
  shown?: boolean;
  streak?: { current: number; longest: number; lastActive: string | null };
  plan?: PlannerDates;
};

export default function StreakCalendar({ events, shown = true, streak, plan }: Props) {
  const today = localDay(new Date());
  const yesterday = previousDay(today);
  const byDay = useMemo(() => {
    const counts = new Map<string, number>();
    for (const event of events) {
      const day = localDay(new Date(event.at));
      if (day <= today) counts.set(day, (counts.get(day) ?? 0) + 1);
    }
    return counts;
  }, [events, today]);
  const activeDays = [...byDay.keys()].sort();

  let longest = 0;
  let run = 0;
  let lastActive: string | undefined;
  for (const day of activeDays) {
    run = previousDay(day) === lastActive ? run + 1 : 1;
    longest = Math.max(longest, run);
    lastActive = day;
  }
  const current = lastActive === today || lastActive === yesterday ? run : 0;
  const serverActive = streak?.lastActive === today || streak?.lastActive === yesterday;
  const shownCurrent = Math.max(current, serverActive ? (streak?.current ?? 0) : 0);
  const shownLongest = Math.max(longest, streak?.longest ?? 0, shownCurrent);
  const doneToday = byDay.has(today) || streak?.lastActive === today;

  const [viewDay, setViewDay] = useState(today);
  const viewDate = parseLocalDay(plan?.selectedDay ?? viewDay);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const first = new Date(year, month, 1);
  const monthKey = localDay(first).slice(0, 7);
  const monthName = monthLabel.format(first);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const activeThisMonth = activeDays.filter((day) => day.startsWith(monthKey)).length;
  const visibleDays = [today, ...(plan?.scheduledDays ?? []), ...(plan ? [plan.selectedDay] : [])].sort();
  const canGoBack = monthKey > (activeDays[0] ?? today).slice(0, 7) || monthKey > today.slice(0, 7);
  const canGoForward = monthKey < visibleDays.at(-1)!.slice(0, 7);
  const moveMonth = (by: number) => {
    const day = localDay(new Date(year, month + by, 1));
    if (plan) plan.onSelectDay(day);
    else setViewDay(day);
  };

  return (
    <div className={`la min-w-0 rounded-3xl bg-surface-inset p-4 sm:p-5 ${shown ? 'is-shown' : ''}`}>
      <h2 className="font-semibold text-ink">Daily streak</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-white px-3 py-2.5">
          <p className="inline-flex items-center gap-1.5 text-2xl font-bold tabular-nums text-ink"><Flame className="h-5 w-5 text-[#E8590C]" aria-hidden="true" />{shownCurrent}</p>
          <p className="text-xs leading-snug text-ink-body">
            {shownCurrent === 0 ? 'Study today to start a streak.' : STREAK_LINE[`${shownCurrent === 1 ? 'one' : 'many'}-${doneToday ? 'done' : 'due'}`]}
          </p>
        </div>
        <div className="rounded-2xl bg-white px-3 py-2.5">
          <p className="inline-flex items-center gap-1.5 text-2xl font-bold tabular-nums text-ink"><Trophy className="h-5 w-5 text-[#B96000]" aria-hidden="true" />{shownLongest}</p>
          <p className="text-xs leading-snug text-ink-body">Longest streak, in days</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <button type="button" onClick={() => moveMonth(-1)} disabled={!canGoBack} aria-label="Previous month" className="rounded-full p-2 text-ink-soft hover:bg-white disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="text-center" aria-live="polite">
          <p className="text-sm font-semibold text-ink">{monthName}</p>
          <p className="mt-1 text-xs text-ink-muted">Studied on {activeThisMonth} day{activeThisMonth === 1 ? '' : 's'} this month</p>
        </div>
        <button type="button" onClick={() => moveMonth(1)} disabled={!canGoForward} aria-label="Next month" className="rounded-full p-2 text-ink-soft hover:bg-white disabled:opacity-30">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label={`Activity calendar for ${monthName}`}>
        {WEEKDAYS.map((day, i) => (
          <span key={day} className="pb-1 text-center text-xs font-semibold text-ink-muted" aria-hidden="true">{weekdayHeader(i)}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`pad-${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const date = new Date(year, month, i + 1);
          const key = localDay(date);
          const count = byDay.get(key) ?? 0;
          const heat = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 9 ? 3 : 4;
          const scheduled = plan?.scheduledDays.has(key);
          const picked = key === plan?.selectedDay;
          const label = `${dayLabel.format(date)}${key === today ? ', today' : ''}, ${count} ${count === 1 ? 'activity' : 'activities'}${scheduled ? ', study session planned' : ''}`;
          const shared = {
            className: `la-cell relative flex min-h-9 items-center justify-center rounded-md text-xs font-semibold tabular-nums ${picked ? 'ring-2 ring-inset ring-brand-deep' : key === today ? 'ring-1 ring-inset ring-ink' : ''} ${heat === 4 ? 'keep-white text-white' : 'text-ink'}`,
            style: { background: key > today ? '#FFFFFF' : HEAT[heat], transitionDelay: shown ? `${i * 12}ms` : undefined },
            'aria-label': label,
            'aria-current': key === today ? 'date' as const : undefined,
          };

          return plan ? (
            <button key={key} type="button" {...shared} aria-pressed={picked} onClick={() => plan.onSelectDay(key)}>
              {i + 1}
              {scheduled && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand-deep" aria-hidden="true" />}
            </button>
          ) : <span key={key} {...shared} title={label}>{i + 1}</span>;
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-body" aria-hidden="true">
        {HEAT.map((color, i) => (
          <span key={color} className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded" style={{ background: color }} />{LEVEL_LABEL[i]}</span>
        ))}
        {plan && <span className="inline-flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-brand-deep" />Planned session</span>}
      </div>
    </div>
  );
}
