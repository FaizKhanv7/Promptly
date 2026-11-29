import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck2, CalendarPlus, Download, ExternalLink, Flame, Loader2, Plus, Trash2, Trophy } from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, stepId, type StepId } from '../data/modules';
import { useProgress } from '../context/ProgressContext';
import { accountStorageKey } from '../lib/accountStorage';
import { localDay, parseLocalDay } from '../lib/calendarDate';
import { useLearningEvents } from '../lib/useLearningEvents';
import {
  calendarStamp,
  connectGoogle,
  createGoogleEvent,
  deleteGoogleEvent,
  disconnectGoogle,
  googleConnected,
  googleSyncAvailable,
  googleTemplateLink,
  onGoogleChange,
  preloadGoogle,
  type CalendarEventInput,
} from '../lib/googleCalendar';
import PlannerCalendar, { type PlannerItem } from '../components/planner/PlannerCalendar';
import GoogleCalendarEmbed from '../components/GoogleCalendarEmbed';
import WeeklyGoal from '../components/learner/WeeklyGoal';
import { loadLearner } from '../lib/useLearner';
import { useStudyDays } from '../lib/studyDays';

const PLAN_KEY = 'promptly-study-plan-v1';
const SESSIONS_KEY = 'promptly-planner-sessions-v1';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LENGTHS = [15, 20, 30, 45, 60];
const MAX_SESSIONS = 40;

type Settings = { days: number[]; time: string; minutes: number; start: string; goal: string };
type Step = { moduleId: string; moduleTitle: string; step: StepId };
type Suggestion = Step & { start: Date; end: Date };
/** A session on the learner's own planner. */
type Saved = { id: string; title: string; start: string; minutes: number; path?: string; googleId?: string };

const today = () => localDay(new Date());
const validDay = (day: unknown): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && localDay(parseLocalDay(day)) === day;
const stepPath = (s: Step) => `/modules/${s.moduleId}${s.step === 'article' ? '' : `?step=${s.step}`}`;
const stepTitle = (s: Step) => `Promptly: ${STEP_LABELS[s.step]} · ${s.moduleTitle}`;
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const savedEnd = (s: Saved) => new Date(new Date(s.start).getTime() + s.minutes * 60000);
const toEvent = (s: Saved): CalendarEventInput => ({
  title: s.title,
  description: s.path ? `Your Promptly study session.\n${window.location.origin}${s.path}` : 'A study session planned in Promptly.',
  start: new Date(s.start),
  end: savedEnd(s),
});

// Study days spread across the week (0 = Sunday) for each weekly goal.
const GOAL_DAYS: Record<number, number[]> = { 1: [3], 2: [2, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };

function loadSettings(): Settings {
  // A new plan starts from the learner's weekly goal.
  const defaults: Settings = { days: GOAL_DAYS[loadLearner()?.weeklyGoal ?? 3], time: '16:00', minutes: 20, start: today(), goal: '' };
  try {
    const raw = JSON.parse(localStorage.getItem(accountStorageKey(PLAN_KEY)) || 'null');
    if (raw) return {
      days: Array.isArray(raw.days) ? [...new Set<number>(raw.days.filter((day: unknown) => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day < 7))] : defaults.days,
      time: typeof raw.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time) ? raw.time : defaults.time,
      minutes: LENGTHS.includes(raw.minutes) ? raw.minutes : defaults.minutes,
      start: validDay(raw.start) && raw.start >= defaults.start ? raw.start : defaults.start,
      goal: validDay(raw.goal) ? raw.goal : defaults.goal,
    };
  } catch {
    /* A saved plan is optional. */
  }
  return defaults;
}

function loadSaved(): Saved[] {
  try {
    const raw = JSON.parse(localStorage.getItem(accountStorageKey(SESSIONS_KEY)) || '[]');
    return Array.isArray(raw)
      ? raw.filter((s) => s && typeof s.id === 'string' && typeof s.title === 'string' && !Number.isNaN(Date.parse(s.start)) && typeof s.minutes === 'number')
      : [];
  } catch {
    return [];
  }
}

const icsEscape = (text: string) => text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => `\\${c}`);
function downloadIcs(events: CalendarEventInput[]) {
  const now = calendarStamp(new Date());
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Promptly//Study Planner//EN', 'CALSCALE:GREGORIAN',
    ...events.map((e, i) => ['BEGIN:VEVENT', `UID:promptly-${calendarStamp(e.start)}-${i}@promptly`, `DTSTAMP:${now}`, `DTSTART:${calendarStamp(e.start)}`, `DTEND:${calendarStamp(e.end)}`, `SUMMARY:${icsEscape(e.title)}`, `DESCRIPTION:${icsEscape(e.description)}`, 'END:VEVENT'].join('\r\n')),
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'promptly-study-plan.ics';
  a.click();
  URL.revokeObjectURL(url);
}

/** Days in a row with study activity, ending today (or yesterday, if today isn't done yet). */
function streakFrom(days: Set<string>) {
  const d = new Date();
  if (!days.has(localDay(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(localDay(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** The longest run of consecutive study days on record. */
function longestRun(days: Set<string>) {
  let best = 0;
  for (const day of days) {
    const d = new Date(`${day}T12:00:00`);
    d.setDate(d.getDate() - 1);
    if (days.has(localDay(d))) continue; // not the start of a run
    let n = 0;
    const cursor = new Date(`${day}T12:00:00`);
    while (days.has(localDay(cursor))) { n++; cursor.setDate(cursor.getDate() + 1); }
    best = Math.max(best, n);
  }
  return best;
}

const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const fmtDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const BTN = 'inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-40';
const DARK = `keep-white ${BTN} bg-[#241C18] text-white hover:bg-[#3A302A]`;
const LIGHT = `${BTN} border border-[#E3E8E4] bg-white text-[#241C18] hover:border-[#1FB85A]`;

/**
 * The study planner: a full calendar in Promptly. Add sessions on any day, or
 * let the automatic plan suggest your next unfinished steps. Every session you
 * add also goes to your Google Calendar.
 */
export default function StudyPlanner() {
  const { completedSteps } = useProgress();
  const events = useLearningEvents();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [saved, setSaved] = useState<Saved[]>(loadSaved);
  const [selected, setSelected] = useState(today);
  const [anchor, setAnchor] = useState(() => new Date());
  const [view, setView] = useState<'month' | 'week'>('month');
  const [connected, setConnected] = useState(googleConnected);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => onGoogleChange(() => setConnected(googleConnected())), []);
  useEffect(() => preloadGoogle(), []);
  useEffect(() => {
    try {
      localStorage.setItem(accountStorageKey(PLAN_KEY), JSON.stringify(settings));
    } catch {
      /* Optional persistence. */
    }
  }, [settings]);
  useEffect(() => {
    try {
      localStorage.setItem(accountStorageKey(SESSIONS_KEY), JSON.stringify(saved));
    } catch {
      /* Optional persistence. */
    }
  }, [saved]);

  // Steps not yet completed, and not already on the planner.
  const remaining = useMemo<Step[]>(() => {
    const planned = new Set(saved.map((s) => s.path));
    return MODULES.flatMap((mod) =>
      STEP_ORDER.filter((step) => !completedSteps.has(stepId(mod.id, step)))
        .map((step) => ({ moduleId: mod.id, moduleTitle: mod.title, step }))
        .filter((s) => !planned.has(stepPath(s))),
    );
  }, [completedSteps, saved]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (settings.days.length === 0) return [];
    const [hh, mm] = settings.time.split(':').map(Number);
    const cursor = parseLocalDay(settings.start < today() ? today() : settings.start);
    const taken = new Set(saved.map((s) => localDay(new Date(s.start))));
    const out: Suggestion[] = [];
    const now = Date.now();
    for (let guard = 0; out.length < Math.min(remaining.length, MAX_SESSIONS) && guard < 400; guard++) {
      if (settings.goal && localDay(cursor) > settings.goal) break;
      // one suggestion per study day, skipping days that already have a session
      if (settings.days.includes(cursor.getDay()) && !taken.has(localDay(cursor))) {
        const start = new Date(cursor);
        start.setHours(hh, mm, 0, 0);
        if (start.getTime() > now) out.push({ ...remaining[out.length], start, end: new Date(start.getTime() + settings.minutes * 60000) });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  }, [settings, remaining, saved]);

  const items = useMemo<PlannerItem[]>(
    () => [
      ...saved.map((s) => ({ id: s.id, title: s.title.replace(/^Promptly: /, ''), start: new Date(s.start), end: savedEnd(s), kind: 'saved' as const, inGoogle: Boolean(s.googleId) })),
      ...suggestions.map((s) => ({ id: `sug-${stepPath(s)}`, title: `${STEP_LABELS[s.step]} · ${s.moduleTitle}`, start: s.start, end: s.end, kind: 'suggested' as const })),
    ],
    [saved, suggestions],
  );
  const activity = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) {
      const k = localDay(new Date(e.at));
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [events]);
  // Lesson steps count as study days too, not just checks and quizzes.
  const studyDays = useStudyDays();
  const currentStreak = streakFrom(studyDays);
  const longestStreak = Math.max(currentStreak, longestRun(studyDays));

  const daySaved = saved.filter((s) => localDay(new Date(s.start)) === selected).sort((a, b) => a.start.localeCompare(b.start));
  const daySuggestion = suggestions.find((s) => localDay(s.start) === selected);
  const dayActivity = activity.get(selected) ?? 0;
  const pastDay = selected < today();

  // ── Google Calendar ────────────────────────────────────────────────
  const sendToGoogle = async (session: Saved): Promise<Saved> => {
    if (!googleSyncAvailable) {
      window.open(googleTemplateLink(toEvent(session)), '_blank', 'noopener,noreferrer');
      return session;
    }
    if (!googleConnected()) await connectGoogle();
    const created = await createGoogleEvent(toEvent(session));
    return { ...session, googleId: created.id };
  };

  const add = async (session: Saved) => {
    setMessage(null);
    setSaved((list) => [...list, session]);
    setBusy(session.id);
    try {
      const synced = await sendToGoogle(session);
      setSaved((list) => list.map((s) => (s.id === session.id ? synced : s)));
      setMessage({ tone: 'ok', text: googleSyncAvailable ? 'Added to your planner and your Google Calendar.' : 'Added to your planner. Click Save in the Google Calendar tab that opened.' });
    } catch (e) {
      setMessage({ tone: 'error', text: `Added to your planner, but not to Google Calendar: ${e instanceof Error ? e.message : 'something went wrong.'}` });
    } finally {
      setBusy('');
    }
  };

  const syncOne = async (session: Saved) => {
    setBusy(session.id);
    setMessage(null);
    try {
      const synced = await sendToGoogle(session);
      setSaved((list) => list.map((s) => (s.id === session.id ? synced : s)));
    } catch (e) {
      setMessage({ tone: 'error', text: e instanceof Error ? e.message : 'Couldn’t add it to Google Calendar.' });
    } finally {
      setBusy('');
    }
  };

  const remove = async (session: Saved) => {
    setSaved((list) => list.filter((s) => s.id !== session.id));
    setMessage(null);
    if (!session.googleId) return;
    if (!googleConnected()) {
      setMessage({ tone: 'ok', text: 'Removed from your planner. Connect Google Calendar to remove it there too, or delete it in Google Calendar.' });
      return;
    }
    try {
      await deleteGoogleEvent(session.googleId);
      setMessage({ tone: 'ok', text: 'Removed from your planner and your Google Calendar.' });
    } catch (e) {
      setMessage({ tone: 'error', text: `Removed from your planner, but not from Google Calendar: ${e instanceof Error ? e.message : ''}` });
    }
  };

  const fromSuggestion = (s: Suggestion): Saved => ({ id: newId(), title: stepTitle(s), start: s.start.toISOString(), minutes: settings.minutes, path: stepPath(s) });

  const addWholePlan = async () => {
    const batch = suggestions.map(fromSuggestion);
    if (!batch.length) return;
    setMessage(null);
    setSaved((list) => [...list, ...batch]);
    if (!googleSyncAvailable) {
      downloadIcs(batch.map(toEvent));
      setMessage({ tone: 'ok', text: `Added ${batch.length} sessions. To put them in Google Calendar, import the downloaded file (Google Calendar → Settings → Import & export).` });
      return;
    }
    setBusy('all');
    try {
      if (!googleConnected()) await connectGoogle();
      let done = 0;
      for (const session of batch) {
        const created = await createGoogleEvent(toEvent(session));
        done++;
        setSaved((list) => list.map((s) => (s.id === session.id ? { ...s, googleId: created.id } : s)));
      }
      setMessage({ tone: 'ok', text: `Added ${done} sessions to your planner and your Google Calendar.` });
    } catch (e) {
      setMessage({ tone: 'error', text: `Sessions were added to your planner, but some didn’t reach Google Calendar: ${e instanceof Error ? e.message : ''} Use “Add to Google” on those days to retry.` });
    } finally {
      setBusy('');
    }
  };

  // ── Add-a-session form for the selected day ─────────────────────────
  const nextSteps = remaining.slice(0, 6);
  const [what, setWhat] = useState('next');
  const [custom, setCustom] = useState('');
  const [time, setTime] = useState(settings.time);
  const [minutes, setMinutes] = useState(settings.minutes);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const [hh, mm] = time.split(':').map(Number);
    const start = parseLocalDay(selected);
    start.setHours(hh || 0, mm || 0, 0, 0);
    const step = what === 'custom' ? undefined : nextSteps[what === 'next' ? 0 : Number(what)];
    const title = step ? stepTitle(step) : custom.trim() || 'Study session';
    void add({ id: newId(), title, start: start.toISOString(), minutes, path: step ? stepPath(step) : undefined });
    setCustom('');
  };

  const move = (n: number) => setAnchor((a) => {
    const d = new Date(a);
    if (view === 'month') d.setMonth(d.getMonth() + n, 1);
    else d.setDate(d.getDate() + n * 7);
    return d;
  });

  const toggleDay = (day: number) => setSettings((s) => ({ ...s, days: s.days.includes(day) ? s.days.filter((d) => d !== day) : [...s.days, day].sort() }));
  const range = (start: Date, end: Date) => `${fmtTime.format(start)} – ${fmtTime.format(end)}`;

  return (
    <section className="px-4 pb-20 pt-28 sm:px-8 md:px-12">
      <div className="mx-auto max-w-[1400px]">
        {/* Header: title, streak, Google connection */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#136E37]">Study planner</p>
            <h1 className="mt-3 text-3xl font-light leading-tight tracking-tight text-[#241C18] sm:text-4xl md:text-5xl">Plan your study sessions</h1>
            <p className="mt-2 max-w-xl text-sm text-[#5B4F45]">Pick a day to add a session. Everything you add here also goes to your Google Calendar.</p>
            <div className="mt-5 max-w-md"><WeeklyGoal compact /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E5] px-3 py-1.5 text-sm font-semibold text-[#B45309]"><Flame className="h-4 w-4" aria-hidden="true" /> {currentStreak}-day streak</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F4] px-3 py-1.5 text-sm font-medium text-[#4A4038]"><Trophy className="h-4 w-4" aria-hidden="true" /> Best {longestStreak}</span>
            {googleSyncAvailable ? (
              connected ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D2] bg-[#F0FDF5] px-3 py-1.5 text-sm font-medium text-[#136E37]">
                  <CalendarCheck2 className="h-4 w-4" aria-hidden="true" /> Google Calendar connected
                  <button type="button" onClick={disconnectGoogle} className="text-xs text-[#6F635B] underline hover:text-[#241C18]">Disconnect</button>
                </span>
              ) : (
                <button type="button" onClick={() => connectGoogle().catch((e) => setMessage({ tone: 'error', text: e.message }))} className={DARK}>
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" /> Connect Google Calendar
                </button>
              )
            ) : null}
          </div>
        </div>

        {message && (
          <p role={message.tone === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-2xl px-4 py-3 text-sm ${message.tone === 'error' ? 'bg-[#FFF3F2] text-[#A12721]' : 'bg-[#F0FDF5] text-[#136E37]'}`}>{message.text}</p>
        )}

        {/* The calendar, with the selected day beside it */}
        <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <PlannerCalendar
            view={view}
            anchor={anchor}
            items={items}
            activity={activity}
            selected={selected}
            onSelect={setSelected}
            onMove={move}
            onToday={() => { setAnchor(new Date()); setSelected(today()); }}
            onView={setView}
          />

          <aside className="rounded-3xl border border-[#E3E8E4] bg-white p-5 xl:sticky xl:top-24" aria-labelledby="planner-day">
            <h2 id="planner-day" className="text-lg font-semibold text-[#241C18]">{fmtDay.format(parseLocalDay(selected))}</h2>
            <p className="mt-0.5 text-sm text-[#6F635B]">{dayActivity ? `You completed ${dayActivity} ${dayActivity === 1 ? 'activity' : 'activities'}.` : pastDay ? 'No study recorded.' : selected === today() ? 'Nothing studied yet today.' : 'Coming up.'}</p>

            <ul className="mt-4 space-y-2">
              {daySaved.map((s) => (
                <li key={s.id} className="rounded-2xl bg-[#F0FDF5] p-3.5">
                  <p className="text-xs font-medium text-[#136E37]">{range(new Date(s.start), savedEnd(s))}</p>
                  <p className="mt-0.5 font-semibold text-[#241C18]">{s.title.replace(/^Promptly: /, '')}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                    {s.path && <Link to={s.path} className="inline-flex items-center gap-1 font-semibold text-[#136E37] hover:underline">Open step <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></Link>}
                    {s.googleId ? (
                      <span className="inline-flex items-center gap-1 text-[#136E37]"><CalendarCheck2 className="h-4 w-4" aria-hidden="true" /> In Google Calendar</span>
                    ) : (
                      <button type="button" disabled={busy === s.id} onClick={() => void syncOne(s)} className="inline-flex items-center gap-1 font-semibold text-[#136E37] hover:underline disabled:opacity-50">
                        {busy === s.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarPlus className="h-4 w-4" aria-hidden="true" />} Add to Google
                      </button>
                    )}
                    <button type="button" onClick={() => void remove(s)} className="ml-auto inline-flex items-center gap-1 text-[#6F635B] hover:text-[#A12721]" aria-label={`Remove ${s.title}`}><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove</button>
                  </div>
                </li>
              ))}
              {daySuggestion && (
                <li className="rounded-2xl border border-dashed border-[#1FB85A] p-3.5">
                  <p className="text-xs font-medium text-[#136E37]">Suggested · {range(daySuggestion.start, daySuggestion.end)}</p>
                  <p className="mt-0.5 font-semibold text-[#241C18]">{STEP_LABELS[daySuggestion.step]} · {daySuggestion.moduleTitle}</p>
                  <button type="button" disabled={Boolean(busy)} onClick={() => void add(fromSuggestion(daySuggestion))} className={`${DARK} mt-2.5`}>
                    <Plus className="h-4 w-4" aria-hidden="true" /> Add to planner &amp; Google
                  </button>
                </li>
              )}
              {!daySaved.length && !daySuggestion && <li className="rounded-2xl bg-[#F6F7F6] p-3.5 text-sm text-[#5B4F45]">No sessions on this day.</li>}
            </ul>

            {!pastDay && (
              <form onSubmit={submit} className="mt-5 border-t border-[#EEF1EF] pt-5">
                <p className="text-sm font-semibold text-[#241C18]">Add a study session</p>
                <label className="mt-3 block text-xs font-medium text-[#5B4F45]">
                  What
                  <select value={what} onChange={(e) => setWhat(e.target.value)} className="mt-1 block w-full rounded-xl border border-[#E3E8E4] bg-white px-3 py-2 text-sm text-[#241C18]">
                    {nextSteps.length > 0 && <option value="next">Next step: {STEP_LABELS[nextSteps[0].step]} · {nextSteps[0].moduleTitle}</option>}
                    {nextSteps.slice(1).map((s, i) => <option key={stepPath(s)} value={String(i + 1)}>{STEP_LABELS[s.step]} · {s.moduleTitle}</option>)}
                    <option value="custom">Something else…</option>
                  </select>
                </label>
                {(what === 'custom' || nextSteps.length === 0) && (
                  <label className="mt-2 block text-xs font-medium text-[#5B4F45]">
                    Title
                    <input value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={80} placeholder="e.g. Review flashcards" className="mt-1 block w-full rounded-xl border border-[#E3E8E4] px-3 py-2 text-sm text-[#241C18]" />
                  </label>
                )}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="block text-xs font-medium text-[#5B4F45]">
                    Time
                    <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="mt-1 block w-full rounded-xl border border-[#E3E8E4] px-3 py-2 text-sm text-[#241C18]" />
                  </label>
                  <label className="block text-xs font-medium text-[#5B4F45]">
                    Length
                    <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="mt-1 block w-full rounded-xl border border-[#E3E8E4] bg-white px-3 py-2 text-sm text-[#241C18]">
                      {LENGTHS.map((n) => <option key={n} value={n}>{n} min</option>)}
                    </select>
                  </label>
                </div>
                <button type="submit" disabled={Boolean(busy)} className={`${DARK} mt-3 w-full`}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarPlus className="h-4 w-4" aria-hidden="true" />} Add to planner &amp; Google Calendar
                </button>
                <p className="mt-2 text-[11px] leading-relaxed text-[#8A8076]">
                  {googleSyncAvailable
                    ? connected ? 'Saved straight to your Google Calendar.' : 'You’ll be asked to sign in with Google the first time.'
                    : 'Google Calendar opens with the session filled in, ready to save.'}
                </p>
              </form>
            )}
          </aside>
        </div>

        {/* Automatic plan */}
        <h2 id="plan" className="mt-14 scroll-mt-24 text-2xl font-semibold tracking-tight text-[#241C18]">Automatic plan</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5B4F45]">
          Choose when you like to study and Promptly suggests your next unfinished steps on those days, shown dashed on the calendar. Add them one at a time, or all at once.
        </p>
        <div className="mt-5 grid gap-5 rounded-3xl border border-[#E7EBE8] bg-white p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <fieldset>
            <legend className="text-sm font-semibold text-[#241C18]">Days</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DAYS.map((label, day) => {
                const on = settings.days.includes(day);
                return (
                  <button key={label} type="button" aria-pressed={on} onClick={() => toggleDay(day)} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'keep-white border-[#241C18] bg-[#241C18] text-white' : 'border-[#E3E8E4] bg-white text-[#4A4038] hover:border-[#BBF7D2]'}`}>{label}</button>
                );
              })}
            </div>
          </fieldset>
          <label className="text-sm font-semibold text-[#241C18]">
            Time
            <input type="time" value={settings.time} onChange={(e) => setSettings((s) => ({ ...s, time: e.target.value || s.time }))} className="mt-2 block w-full rounded-xl border border-[#E3E8E4] px-3 py-2 font-normal" />
          </label>
          <label className="text-sm font-semibold text-[#241C18]">
            Length
            <select value={settings.minutes} onChange={(e) => setSettings((s) => ({ ...s, minutes: Number(e.target.value) }))} className="mt-2 block w-full rounded-xl border border-[#E3E8E4] bg-white px-3 py-2 font-normal">
              {LENGTHS.map((n) => <option key={n} value={n}>{n} minutes</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-[#241C18]">
            Start date
            <input type="date" value={settings.start} min={today()} onChange={(e) => { if (validDay(e.target.value)) setSettings((s) => ({ ...s, start: e.target.value })); }} className="mt-2 block w-full rounded-xl border border-[#E3E8E4] px-3 py-2 font-normal" />
          </label>
          <label className="text-sm font-semibold text-[#241C18]">
            Goal date <span className="font-normal text-[#6F635B]">(optional)</span>
            <input type="date" value={settings.goal} min={settings.start} onChange={(e) => { if (!e.target.value || validDay(e.target.value)) setSettings((s) => ({ ...s, goal: e.target.value })); }} className="mt-2 block w-full rounded-xl border border-[#E3E8E4] px-3 py-2 font-normal" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#5B4F45]" aria-live="polite">
            {remaining.length === 0
              ? 'Every remaining step is already finished or on your planner.'
              : settings.days.length === 0
                ? 'Pick at least one day to get suggestions.'
                : `${suggestions.length} suggested session${suggestions.length === 1 ? '' : 's'} for your next ${remaining.length} step${remaining.length === 1 ? '' : 's'}.${settings.goal && remaining.length > suggestions.length ? ' Add study days or move your goal date to fit the rest.' : ''}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!suggestions.length || Boolean(busy)} onClick={() => void addWholePlan()} className={DARK}>
              {busy === 'all' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarPlus className="h-4 w-4" aria-hidden="true" />} Add all {suggestions.length || ''} to planner &amp; Google
            </button>
            <button type="button" disabled={!saved.length} onClick={() => downloadIcs(saved.map(toEvent))} className={LIGHT}>
              <Download className="h-4 w-4" aria-hidden="true" /> Download planner (.ics)
            </button>
          </div>
        </div>

        {suggestions.length > 0 && (
          <ol className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.slice(0, 9).map((s) => (
              <li key={stepPath(s)}>
                <button type="button" onClick={() => { setSelected(localDay(s.start)); setAnchor(new Date(s.start)); }} className="flex w-full items-start gap-3 rounded-2xl border border-dashed border-[#BBF7D2] bg-white p-3.5 text-left hover:border-[#1FB85A]">
                  <span>
                    <span className="block text-sm font-semibold text-[#241C18]">{STEP_LABELS[s.step]} · {s.moduleTitle}</span>
                    <span className="block text-xs text-[#6F635B]">{fmtDate.format(s.start)}, {range(s.start, s.end)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}

        <details className="mt-12 rounded-2xl border border-[#E7EBE8] bg-white">
          <summary className="cursor-pointer p-5 text-sm font-semibold text-[#241C18]">See your whole Google Calendar</summary>
          <div className="px-4 pb-4"><GoogleCalendarEmbed compact /></div>
        </details>
      </div>
    </section>
  );
}
