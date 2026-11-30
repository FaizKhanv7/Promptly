import { useEffect, useMemo, useRef, useState } from 'react';
import { MODULES } from '../data/modules';
import type { LearningEvent } from '../lib/learningEvents';
import { prefersReducedMotion } from '../lib/motion';
import StreakCalendar from './StreakCalendar';

const DAY = 86400000;
const WEEKS = 10;
const SOURCE_LABEL: Record<LearningEvent['source'], string> = {
  lesson: 'Lessons',
  quiz: 'Quizzes',
  arena: 'Arena',
  tour: 'AI Tour',
  lab: 'Labs',
};
const SOURCE_COLOR: Record<LearningEvent['source'], string> = {
  lesson: '#1FB85A',
  quiz: '#F59E0B',
  arena: '#6366F1',
  tour: '#3EEA80',
  lab: '#EF4444',
};

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Plays the charts' grow-in animation once they scroll into view. */
function useShown() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true);
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, shown };
}

/** The chart's drawn size: it fills its card, which grows to match the column beside it. */
function useChartSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 560, h: 200 });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ w: Math.round(width), h: Math.round(height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}

/** Deterministic example history for the landing page: steady practice that improves over time. */
export function exampleEvents(now = Date.now()): LearningEvent[] {
  const out: LearningEvent[] = [];
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sources: LearningEvent['source'][] = ['lesson', 'lesson', 'lesson', 'quiz', 'quiz', 'arena', 'tour'];
  for (let d = WEEKS * 7 - 1; d >= 0; d--) {
    const day = startOfDay(now - d * DAY);
    const weekday = new Date(day).getDay();
    if (rand() < (weekday === 0 || weekday === 6 ? 0.45 : 0.25)) continue;
    const progress = 1 - d / (WEEKS * 7);
    const count = 2 + Math.floor(rand() * (3 + progress * 6));
    for (let i = 0; i < count; i++) {
      const concept = MODULES[Math.min(MODULES.length - 1, Math.floor(rand() * (2 + progress * 6)))].id;
      const source = sources[Math.floor(rand() * sources.length)];
      out.push({
        id: `ex-${d}-${i}`,
        concept,
        activity: 'example',
        source,
        correct: source === 'tour' ? null : rand() < 0.5 + progress * 0.35,
        at: new Date(day + 15 * 3600000 + i * 600000).toISOString(),
      });
    }
  }
  return out;
}

/**
 * Weekly activity, accuracy by module, practice mix and a daily heatmap,
 * all computed from learning events. The landing page passes example events;
 * the dashboard passes the learner's own.
 */
export default function LearningAnalytics({ events, example = false }: { events: LearningEvent[]; example?: boolean }) {
  const { ref, shown } = useShown();
  const chartBox = useChartSize();
  const now = Date.now();

  const weeks = useMemo(() => {
    const thisWeek = startOfDay(now - new Date(now).getDay() * DAY);
    return Array.from({ length: WEEKS }, (_, i) => {
      const from = thisWeek - (WEEKS - 1 - i) * 7 * DAY;
      const inWeek = events.filter((e) => {
        const t = Date.parse(e.at);
        return t >= from && t < from + 7 * DAY;
      });
      return {
        label: new Date(from).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        right: inWeek.filter((e) => e.correct === true).length,
        missed: inWeek.filter((e) => e.correct === false).length,
        other: inWeek.filter((e) => e.correct === null).length,
      };
    });
  }, [events, now]);
  const peak = Math.max(4, ...weeks.map((w) => w.right + w.missed + w.other));

  const accuracy = useMemo(
    () =>
      MODULES.map((m) => {
        const graded = events.filter((e) => e.concept === m.id && e.correct !== null);
        const right = graded.filter((e) => e.correct).length;
        return { id: m.id, title: m.title, attempts: graded.length, pct: graded.length ? Math.round((right / graded.length) * 100) : null };
      }),
    [events],
  );

  const mix = useMemo(() => {
    const counts = new Map<LearningEvent['source'], number>();
    events.forEach((e) => counts.set(e.source, (counts.get(e.source) ?? 0) + 1));
    const total = events.length || 1;
    let at = 0;
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([source, n]) => {
        const slice = { source, n, from: at / total, to: (at + n) / total };
        at += n;
        return slice;
      });
  }, [events]);

  const heat = useMemo(() => {
    // Keyed by calendar date, not milliseconds: stepping a fixed 24 hours
    // drifts by an hour across a daylight-saving change.
    const byDay = new Map<string, number>();
    events.forEach((e) => {
      const d = new Date(Date.parse(e.at)).toDateString();
      byDay.set(d, (byDay.get(d) ?? 0) + 1);
    });
    const days = 8 * 7;
    const end = startOfDay(now);
    const firstDate = new Date(end);
    firstDate.setDate(firstDate.getDate() - (days - 1));
    const first = firstDate.getTime();
    const lead = (new Date(first).getDay() + 6) % 7; // weeks start on Monday
    const cells: ({ t: number; n: number } | null)[] = Array.from({ length: lead }, () => null);
    const cursor = new Date(first);
    for (let i = 0; i < days; i++) {
      const t = cursor.getTime();
      cells.push({ t, n: byDay.get(cursor.toDateString()) ?? 0 });
      cursor.setDate(cursor.getDate() + 1);
    }
    return cells;
  }, [events, now]);

  const totalGraded = accuracy.reduce((s, a) => s + a.attempts, 0);
  const totalRight = events.filter((e) => e.correct === true).length;
  const overall = totalGraded ? Math.round((totalRight / totalGraded) * 100) : null;
  const activeDays = heat.filter((c) => c && c.n > 0).length;

  // Weekly activity as an area chart: right answers filled, missed as a line.
  const PAD = 10;
  const W = chartBox.w;
  const H = Math.max(140, chartBox.h - 34);
  const x = (i: number) => PAD + (i / (weeks.length - 1)) * (W - PAD * 2);
  const y = (v: number) => H - (v / peak) * (H - 12);
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const rightLine = line(weeks.map((w) => w.right));
  const missedLine = line(weeks.map((w) => w.missed));
  const RING_R = 22;
  const RING_C = 2 * Math.PI * RING_R;

  return (
    <div ref={ref} className={`la ${shown ? 'is-shown' : ''}`}>
      <div className="la-panel rounded-[32px] border border-[#E7EBE8] bg-white p-4 text-[#4A4038] shadow-[0_24px_60px_-44px_rgba(36,28,24,0.35)] sm:p-6">
        {/* Headline numbers */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: 'Activities', value: String(events.length) },
            { label: 'Accuracy', value: overall === null ? '–' : `${overall}%` },
            { label: 'Active days', value: `${activeDays}` },
            { label: 'Modules practiced', value: `${accuracy.filter((a) => a.attempts > 0).length}/${accuracy.length}` },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-[#F6F7F6] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F635B]">{k.label}</p>
              <p className="mt-1 text-2xl font-semibold text-[#241C18]">{k.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          {/* Weekly activity */}
          <div className="flex flex-col rounded-3xl bg-[#F6F7F6] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#241C18]">Weekly activity</p>
              <div className="flex gap-3 text-xs text-[#5B4F45]">
                <span className="inline-flex items-center gap-1.5"><i className="h-2 w-4 rounded-full bg-[#3EEA80]" /> Right</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-2 w-4 rounded-full bg-[#FF6B6B]" /> Missed</span>
              </div>
            </div>
            <div ref={chartBox.ref} className="mt-4 min-h-[220px] flex-1 overflow-hidden">
            <svg width={W} height={H + 30} viewBox={`0 -6 ${W} ${H + 30}`} className="block" role="img" aria-label={`Right and missed answers per week, last ${WEEKS} weeks`}>
              <defs>
                <linearGradient id="la-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3EEA80" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#3EEA80" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((f) => (
                <g key={f}><line x1={PAD} x2={W - PAD} y1={y(peak * f)} y2={y(peak * f)} stroke="#E3E8E4" strokeDasharray="3 5" /><text x={W - PAD} y={y(peak * f) - 5} textAnchor="end" fontSize="10" fill="#9A8F86">{Math.round(peak * f)}</text></g>
              ))}
              <path className="la-area" d={`${rightLine} L${x(weeks.length - 1)},${H} L${PAD},${H} Z`} fill="url(#la-fill)" />
              <path className="la-line" d={rightLine} fill="none" stroke="#3EEA80" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" pathLength={1} />
              <path className="la-line la-line-2" d={missedLine} fill="none" stroke="#FF6B6B" strokeWidth="2.5" strokeDasharray="1 0" strokeLinejoin="round" strokeLinecap="round" pathLength={1} />
              {weeks.map((w, i) => (
                <g key={w.label}>
                  <circle className="la-point" cx={x(i)} cy={y(w.right)} r="4.5" fill="#FFFFFF" stroke="#3EEA80" strokeWidth="2.5" style={{ transitionDelay: `${300 + i * 70}ms` }} />
                  {i % 2 === 0 && <text x={x(i)} y={H + 22} textAnchor={i === 0 ? 'start' : 'middle'} fontSize="11" fill="#6F635B">{w.label}</text>}
                </g>
              ))}
            </svg>
            </div>
          </div>

          {/* Practice mix + daily activity */}
          <div className="flex flex-col gap-3">
            <div className="rounded-3xl bg-[#F6F7F6] p-5">
              <p className="font-semibold text-[#241C18]">How you practice</p>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-[#E3E8E4]">
                {mix.map((m) => (
                  <span key={m.source} className="la-seg h-full" style={{ width: shown ? `${(m.to - m.from) * 100}%` : '0%', background: SOURCE_COLOR[m.source] }} />
                ))}
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#5B4F45]">
                {mix.map((m) => (
                  <li key={m.source} className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: SOURCE_COLOR[m.source] }} />{SOURCE_LABEL[m.source]} <span className="font-semibold text-[#241C18]">{m.n}</span></li>
                ))}
              </ul>
            </div>
            {example ? <StreakCalendar events={events} shown={shown} /> : <StrongAndWeak accuracy={accuracy} />}
          </div>
        </div>

        {/* Accuracy by module as rings */}
        <div className="mt-3 rounded-3xl bg-[#F6F7F6] p-5">
          <p className="font-semibold text-[#241C18]">Accuracy by module</p>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {accuracy.map((a, i) => (
              <li key={a.id} className="flex flex-col items-center text-center">
                <svg viewBox="0 0 56 56" className="h-16 w-16 -rotate-90" aria-hidden="true">
                  <circle cx="28" cy="28" r={RING_R} fill="none" stroke="#E3E8E4" strokeWidth="6" />
                  {a.pct !== null && (
                    <circle
                      className="la-ring"
                      cx="28"
                      cy="28"
                      r={RING_R}
                      fill="none"
                      stroke={a.pct >= 75 ? '#3EEA80' : a.pct >= 50 ? '#FBBF24' : '#FF6B6B'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={`${shown ? (a.pct / 100) * RING_C : 0} ${RING_C}`}
                      style={{ transitionDelay: `${i * 80}ms` }}
                    />
                  )}
                </svg>
                <p className="-mt-[42px] mb-[26px] text-sm font-bold text-[#241C18]">{a.pct === null ? '–' : `${a.pct}%`}</p>
                <p className="line-clamp-2 text-xs font-medium text-[#4A4038]">{a.title}</p>
                <p className="text-[11px] text-[#6F635B]">{a.attempts} answered</p>
              </li>
            ))}
          </ul>
        </div>
        {totalGraded === 0 && !example && <p className="mt-4 text-center text-sm text-[#5B4F45]">Answer a few questions and your analytics will fill in here.</p>}
      </div>
      {example && <p className="mt-3 text-center text-xs text-[#7D6F62]">Example data. Your own analytics appear on your dashboard as you learn.</p>}
    </div>
  );
}

type ModuleAccuracy = { id: string; title: string; attempts: number; pct: number | null };

/** The learner's best module and the one to review, once they have answered enough to say. */
function StrongAndWeak({ accuracy }: { accuracy: ModuleAccuracy[] }) {
  const rated = accuracy.filter((a) => a.pct !== null && a.attempts >= 3).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
  const best = rated[0];
  const review = rated.length > 1 ? rated[rated.length - 1] : null;
  return (
    <div className="flex-1 rounded-3xl bg-[#F6F7F6] p-5">
      <p className="font-semibold text-[#241C18]">Strengths and next steps</p>
      {best ? (
        <ul className="mt-4 space-y-3">
          <li className="rounded-2xl bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#136E37]">Strongest</p>
            <p className="mt-1 text-sm font-semibold text-[#241C18]">{best.title}</p>
            <p className="text-xs text-[#5B4F45]">{best.pct}% right over {best.attempts} answers</p>
          </li>
          {review && (
            <li className="rounded-2xl bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B45309]">Worth reviewing</p>
              <p className="mt-1 text-sm font-semibold text-[#241C18]">{review.title}</p>
              <p className="text-xs text-[#5B4F45]">{review.pct}% right over {review.attempts} answers</p>
            </li>
          )}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-[#5B4F45]">Answer three or more questions in a module and this shows where you’re strongest and what to review.</p>
      )}
    </div>
  );
}
