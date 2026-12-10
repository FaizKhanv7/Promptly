import { ChevronLeft, ChevronRight } from 'lucide-react';
import { localDay } from '../../lib/calendarDate';
import { dateFormat } from '../../lib/locale';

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
const fmtTime = dateFormat({ hour: 'numeric', minute: '2-digit' });
const fmtMonth = dateFormat({ month: 'long', year: 'numeric' });
const fmtWeekDay = dateFormat({ weekday: 'short', day: 'numeric' });
const fmtShort = dateFormat({ month: 'short', day: 'numeric' });
const startOfWeek = (d: Date) => { const s = new Date(d); s.setHours(0, 0, 0, 0); s.setDate(s.getDate() - s.getDay()); return s; };
const addDays = (d: Date, n: number) => { const s = new Date(d); s.setDate(s.getDate() + n); return s; };

function Chip({ item }: { item: PlannerItem }) {
  return (
    <span
      className={`gp-chip block truncate px-1.5 py-0.5 text-left text-xs font-bold leading-tight ${
        item.kind === 'saved' ? 'keep-white gp-chip--saved' : 'gp-chip--suggested'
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
    <div className="gp-cal lp-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onMove(-1)} aria-label={`Previous ${view}`} className="lp-arrow gp-arrow"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => onMove(1)} aria-label={`Next ${view}`} className="lp-arrow gp-arrow"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          <h2 className="lp-display ml-2 text-2xl text-[var(--lp-forest)] sm:text-3xl" aria-live="polite">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onToday} className="lp-btn lp-btn--sm lp-btn--paper gp-btn">Today</button>
          <div className="gp-seg flex p-1" role="group" aria-label="Calendar view">
            {(['month', 'week'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => onView(v)} className={`px-3.5 py-1 text-sm font-bold capitalize ${view === v ? 'keep-white is-on' : ''}`}>{v}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="gp-weekdays mt-4 grid grid-cols-7 pb-2 text-center text-xs uppercase tracking-wider" aria-hidden="true">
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
              className={`gp-cell flex flex-col gap-1 p-1.5 text-left sm:p-2 ${view === 'month' ? 'min-h-[92px] sm:min-h-[120px] lg:min-h-[132px]' : 'min-h-[300px] sm:min-h-[380px]'} ${
                isSel ? 'is-selected' : inMonth ? '' : 'is-out'
              }`}
            >
              <span className="flex items-center justify-between">
                <span className={`gp-num flex h-7 min-w-7 items-center justify-center px-1 text-sm font-bold ${key === today ? 'keep-white is-today' : inMonth ? '' : 'is-out'}`}>
                  {view === 'week' ? fmtWeekDay.format(d) : d.getDate()}
                </span>
                {did > 0 && <span className="gp-did" title={`${did} study ${did === 1 ? 'activity' : 'activities'}`} />}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                {list.slice(0, shown).map((item) => <Chip key={item.id} item={item} />)}
                {list.length > shown && <span className="text-xs font-medium text-ink-muted">+{list.length - shown} more</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5"><span className="gp-chip--saved h-3 w-5" /> In your planner</span>
        <span className="inline-flex items-center gap-1.5"><span className="gp-chip--suggested h-3 w-5" /> Suggested by your plan</span>
        <span className="inline-flex items-center gap-1.5"><span className="gp-did" /> You studied</span>
      </div>
    </div>
  );
}
