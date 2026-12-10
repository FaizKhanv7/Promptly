import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CalendarPlus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { prefersReducedMotion } from '../lib/motion';
import { uiLocale } from '../lib/locale';

/** "4pm" in English; the chosen language's own way of writing an hour otherwise. */
/** "4:00 – 4:20pm", or the chosen language's form. */
const timeRange = (hour: number) => {
  const locale = uiLocale();
  if (!locale) return `${hour > 12 ? hour - 12 : hour}:00 – ${hour > 12 ? hour - 12 : hour}:20${hour >= 12 ? 'pm' : 'am'}`;
  const t = (m: number) => new Date(2026, 0, 1, hour, m).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  return `${t(0)} – ${t(20)}`;
};
const hourLabel = (hour: number) => (uiLocale() ? new Date(2026, 0, 1, hour).toLocaleTimeString(uiLocale(), { hour: 'numeric' }) : `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'pm' : 'am'}`);

// The week's study sessions: [weekday 0-6 from Monday, start hour, label, color].
const SESSIONS: [number, number, string, string][] = [
  [0, 16, 'Article · AI Fundamentals', '#0B8043'],
  [2, 17, 'Flashcards · AI Fundamentals', '#0B8043'],
  [3, 16, 'Video · AI Fundamentals', '#0B8043'],
  [4, 18, 'Mini-game · AI Fundamentals', '#0B8043'],
  [5, 10, 'Quiz · AI Fundamentals', '#0B8043'],
];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const ROW = 34;
const ADD_MS = 1100;

/**
 * A watch-only week view in the style of Google Calendar. A cursor clicks
 * "Add to Google Calendar" and each study session drops into its slot, then
 * a confirmation shows and the week resets. Decorative: hidden from
 * screen readers and not clickable; a filled, still week with reduced motion.
 */
export default function CalendarDemo() {
  const root = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const [added, setAdded] = useState(reduced ? SESSIONS.length : 0);
  const [phase, setPhase] = useState<'aim' | 'adding' | 'synced'>(reduced ? 'synced' : 'aim');
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  const week = useMemo(() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return { name: d.toLocaleDateString(uiLocale(), { weekday: 'short' }).toUpperCase(), date: d.getDate(), today: d.toDateString() === now.toDateString() };
    });
  }, []);
  const month = useMemo(() => new Date().toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' }), []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !onScreen) return;
    let t = 0;
    if (phase === 'aim') t = window.setTimeout(() => setPhase('adding'), 1300);
    else if (phase === 'adding') {
      t = window.setTimeout(() => {
        if (added < SESSIONS.length) setAdded(added + 1);
        else setPhase('synced');
      }, added === 0 ? 350 : ADD_MS);
    } else {
      t = window.setTimeout(() => {
        setAdded(0);
        setPhase('aim');
      }, 3200);
    }
    return () => window.clearTimeout(t);
  }, [phase, added, onScreen, reduced]);

  // The cursor rests near the Add button, then clicks it for each session.
  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect();
    const btn = addRef.current?.getBoundingClientRect();
    if (!box || !btn) return;
    const x = btn.left - box.left + btn.width * 0.55;
    const y = btn.top - box.top + btn.height * 0.6;
    setCursor(phase === 'synced' ? { x: x + 40, y: y + 70 } : { x, y });
  }, [phase, added]);

  return (
    <div aria-hidden="true" inert className="gcal relative">
      <div ref={root} className="relative grid grid-cols-1 overflow-hidden rounded-3xl border border-edge bg-surface-inset shadow-[0_24px_60px_-40px_rgba(36,28,24,0.4)] lg:grid-cols-[230px_minmax(0,1fr)]">
        {/* Promptly's side of the planner: the plan, ticking off as sessions are added */}
        <aside className="border-b border-edge p-4 lg:border-b-0 lg:border-r">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-ink"><img src="/edupip.png" alt="" className="h-6 w-6 object-contain" /> Promptly planner</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Up next</p>
          <ul className="mt-2 space-y-2">
            {SESSIONS.map(([, hour, label], i) => (
              <li key={label} className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors ${i < added ? 'bg-[#E9FCEF] text-[#0F5230]' : 'bg-white text-ink'}`}>
                <span className={`flex h-4 w-4 flex-none items-center justify-center rounded-full border ${i < added ? 'keep-white border-[#1FB85A] bg-[#1FB85A] text-white' : 'border-[#C9D3CB]'}`}>
                  {i < added && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="text-xs text-ink-muted">{hourLabel(hour)}</span>
              </li>
            ))}
          </ul>
        </aside>

        <div className="relative min-w-0 bg-white">
        {/* Calendar header */}
        <div className="flex flex-wrap items-center gap-3 border-b border-edge px-4 py-3 sm:px-5">
          <span className="inline-flex items-center gap-2 text-[17px] text-[#3C4043]">
            Google Calendar
          </span>
          <span className="ml-2 rounded-md border border-[#DADCE0] px-3 py-1 text-sm text-[#3C4043]">Today</span>
          <span className="inline-flex text-[#5F6368]"><ChevronLeft className="h-5 w-5" /><ChevronRight className="h-5 w-5" /></span>
          <span className="text-lg text-[#3C4043]">{month}</span>
          <div
            ref={addRef}
            data-pressed={phase === 'adding' || undefined}
            className="gcal-add keep-white ml-auto inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white"
          >
            <CalendarPlus className="h-4 w-4" /> Add to Google Calendar
          </div>
        </div>

        {/* Week grid */}
        <div>
          <div>
            <div className="grid grid-cols-[30px_repeat(7,minmax(0,1fr))] border-b border-edge sm:grid-cols-[52px_repeat(7,minmax(0,1fr))]">
              <span />
              {week.map((d) => (
                <div key={d.name + d.date} className="py-2 text-center">
                  <p className={`text-xs font-medium sm:text-xs ${d.today ? 'text-[#1A73E8]' : 'text-[#70757A]'}`}>{d.name}</p>
                  <p className={`mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm sm:h-9 sm:w-9 sm:text-xl ${d.today ? 'keep-white bg-[#1A73E8] text-white' : 'text-[#3C4043]'}`}>{d.date}</p>
                </div>
              ))}
            </div>
            <div className="relative grid grid-cols-[30px_repeat(7,minmax(0,1fr))] sm:grid-cols-[52px_repeat(7,minmax(0,1fr))]" style={{ height: HOURS.length * ROW }}>
              <div>
                {HOURS.map((h) => (
                  <p key={h} className="pr-1 text-right text-xs text-[#70757A] sm:pr-2 sm:text-xs" style={{ height: ROW, transform: 'translateY(-6px)' }}>
                    {h > 12 ? h - 12 : h} {h >= 12 ? 'PM' : 'AM'}
                  </p>
                ))}
              </div>
              {week.map((d, col) => (
                <div key={d.name + d.date} className="relative border-l border-edge">
                  {HOURS.map((h) => (
                    <div key={h} className="border-b border-[#F1F3F4]" style={{ height: ROW }} />
                  ))}
                  {SESSIONS.map(([day, hour, label, color], i) =>
                    day === col && i < added ? (
                      <div
                        key={label}
                        className="gcal-event keep-white absolute left-0.5 right-0.5 overflow-hidden rounded-md px-0.5 py-1 text-xs font-medium leading-tight text-white sm:left-1 sm:right-1 sm:px-1.5 sm:text-xs"
                        style={{ top: (hour - HOURS[0]) * ROW + 2, height: ROW - 4, background: color }}
                      >
                        <span className="block truncate">{label}</span>
                        <span className="block truncate opacity-85">{timeRange(hour)}</span>
                      </div>
                    ) : null,
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        </div>

        {/* Synced toast */}
        <div className={`gcal-toast keep-white pointer-events-none absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-xl bg-[#202124] px-4 py-2.5 text-sm text-white shadow-lg ${phase === 'synced' ? 'is-shown' : ''}`}>
          <Check className="h-4 w-4 text-[#81C995]" strokeWidth={3} /> {SESSIONS.length} sessions added to your calendar
        </div>

        {!reduced && (
          <svg
            className={`qb-cursor pointer-events-none absolute left-0 top-0 ${phase === 'adding' && added > 0 ? 'is-clicking' : ''}`}
            key={phase === 'adding' ? `click-${added}` : phase}
            style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
            width="26"
            height="30"
            viewBox="0 0 26 30"
          >
            <path d="M3 2l19 12.5-8.2 1.6 4.6 9.3-3.6 1.8-4.6-9.4L4.4 23z" fill="#241C18" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </div>
  );
}
