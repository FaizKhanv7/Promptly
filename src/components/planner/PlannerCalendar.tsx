import { ChevronLeft, ChevronRight } from 'lucide-react';
import { localDay } from '../../lib/calendarDate';

export type PlannerItem = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  /** saved = on the learner's planner; suggested = from the automatic plan, not added yet */
  kind: 'saved' | 'suggested';
  inGoogle?: boolean;
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const fmtMonth = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const fmtWeekDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric' });
const fmtShort = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const startOfWeek = (d: Date) => { const s = new Date(d); s.setHours(0, 0, 0, 0); s.setDate(s.getDate() - s.getDay()); return s; };
const addDays = (d: Date, n: number) => { const s = new Date(d); s.setDate(s.getDate() + n); return s; };

function Chip({ item }: { item: PlannerItem }) {
  return (
    <span
      className={`block truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight ${
        item.kind === 'saved' ? 'keep-white bg-[#1FB85A] text-white' : 'border border-dashed border-[#1FB85A] text-[#136E37]'
      }`}
      title={`${fmtTime.format(item.start)} ${item.title}${item.kind === 'suggested' ? ' (suggested)' : ''}`}
    >
      {fmtTime.format(item.start)} {item.title}
    </span>
  );
}

/**
 * The planner's calendar: a large month grid, or a week view. Each day shows
 * its sessions (solid when added, dashed when only suggested) and a dot on
 * days with recorded study activity. Picking a day selects it.
 */
export default function PlannerCalendar({
  view,
  anchor,
  items,
  activity,
  selected,
  onSelect,
  onMove,
  onToday,
  onView,
}: {
  view: 'month' | 'week';
  /** Any date in the month or week to show. */
  anchor: Date;
  items: PlannerItem[];
  /** Study activities recorded per local day (YYYY-MM-DD). */
  activity: Map<string, number>;
  selected: string;
  onSelect: (day: string) => void;
  onMove: (step: number) => void;
  onToday: () => void;
  onView: (view: 'month' | 'week') => void;
}) {
  const today = localDay(new Date());
  const byDay = new Map<string, PlannerItem[]>();
  for (const item of items) {
    const key = localDay(item.start);
    byDay.set(key, [...(byDay.get(key) ?? []), item].sort((a, b) => a.start.getTime() - b.start.getTime()));
  }

  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const days = view === 'month' ? Array.from({ length: 42 }, (_, i) => addDays(startOfWeek(first), i)) : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i));
  const title = view === 'month' ? fmtMonth.format(first) : `${fmtShort.format(days[0])} – ${fmtShort.format(days[6])}`;

  return (
    <div className="rounded-3xl border border-[#E3E8E4] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onMove(-1)} aria-label={`Previous ${view}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E8E4] text-[#241C18] hover:border-[#1FB85A]"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => onMove(1)} aria-label={`Next ${view}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E8E4] text-[#241C18] hover:border-[#1FB85A]"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          <h2 className="ml-1 text-xl font-semibold tracking-tight text-[#241C18] sm:text-2xl" aria-live="polite">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onToday} className="rounded-full border border-[#E3E8E4] px-3.5 py-1.5 text-sm font-medium text-[#241C18] hover:border-[#1FB85A]">Today</button>
          <div className="flex rounded-full bg-[#F4F5F4] p-1" role="group" aria-label="Calendar view">
            {(['month', 'week'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => onView(v)} className={`rounded-full px-3.5 py-1 text-sm font-medium capitalize ${view === v ? 'keep-white bg-[#241C18] text-white' : 'text-[#4A4038]'}`}>{v}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 border-b border-[#EEF1EF] pb-2 text-center text-xs font-semibold uppercase tracking-wider text-[#6F635B]" aria-hidden="true">
        {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-1.5">
        {days.map((d) => {
          const key = localDay(d);
          const inMonth = view === 'week' || d.getMonth() === first.getMonth();
          const list = byDay.get(key) ?? [];
          const did = activity.get(key) ?? 0;
          const isSel = key === selected;
          const shown = view === 'month' ? 3 : 8;
          const label = `${d.toDateString()}${list.length ? `, ${list.length} session${list.length === 1 ? '' : 's'}` : ''}${did ? `, ${did} studied` : ''}`;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-pressed={isSel}
              aria-label={label}
              className={`flex flex-col gap-1 rounded-xl border p-1.5 text-left transition-colors sm:p-2 ${view === 'month' ? 'min-h-[92px] sm:min-h-[120px] lg:min-h-[132px]' : 'min-h-[300px] sm:min-h-[380px]'} ${
                isSel ? 'border-[#1FB85A] bg-[#F0FDF5] ring-1 ring-[#1FB85A]' : 'border-[#EEF1EF] hover:border-[#BBF7D2]'
              } ${inMonth ? '' : 'opacity-45'}`}
            >
              <span className="flex items-center justify-between">
                <span className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-sm font-semibold ${key === today ? 'keep-white bg-[#241C18] text-white' : 'text-[#241C18]'}`}>
                  {view === 'week' ? fmtWeekDay.format(d) : d.getDate()}
                </span>
                {did > 0 && <span className="h-2 w-2 rounded-full bg-[#F59E0B]" title={`${did} study ${did === 1 ? 'activity' : 'activities'}`} />}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                {list.slice(0, shown).map((item) => <Chip key={item.id} item={item} />)}
                {list.length > shown && <span className="text-[11px] font-medium text-[#6F635B]">+{list.length - shown} more</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6F635B]">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-[#1FB85A]" /> In your planner</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-5 rounded border border-dashed border-[#1FB85A]" /> Suggested by your plan</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> You studied</span>
      </div>
    </div>
  );
}
