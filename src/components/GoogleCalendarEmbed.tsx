import { useState } from 'react';

import { accountStorageKey } from '../lib/accountStorage';

const CAL_KEY = 'promptly-google-calendar-id-v1';

/**
 * The learner's own Google Calendar, embedded in the planner. Google's embed
 * shows whatever the browser's signed-in Google account can see, so the
 * learner enters their calendar's address (usually their Gmail address).
 * Nothing is sent anywhere except to Google, inside the frame.
 */
type View = 'WEEK' | 'MONTH' | 'AGENDA';
const VIEWS: { id: View; label: string }[] = [
  { id: 'WEEK', label: 'Week' },
  { id: 'MONTH', label: 'Month' },
  { id: 'AGENDA', label: 'Agenda' },
];

export default function GoogleCalendarEmbed({ compact = false, large = false }: { compact?: boolean; /** The Calendar tab: fills most of the screen. */ large?: boolean }) {
  const [saved, setSaved] = useState(() => {
    try {
      return localStorage.getItem(accountStorageKey(CAL_KEY)) ?? '';
    } catch {
      return '';
    }
  });
  const [draft, setDraft] = useState(saved);
  const [reload, setReload] = useState(0);
  const [view, setView] = useState<View>('WEEK');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const save = (value: string) => {
    const id = value.trim();
    setSaved(id);
    try {
      if (id) localStorage.setItem(accountStorageKey(CAL_KEY), id);
      else localStorage.removeItem(accountStorageKey(CAL_KEY));
    } catch {
      /* Optional persistence. */
    }
  };
  const src = `https://calendar.google.com/calendar/embed?${new URLSearchParams({ src: saved, ctz: tz, mode: view, showTitle: '0', showPrint: '0', showCalendars: '0', showTz: '0' }).toString()}`;

  return (
    <div className={`rounded-3xl border border-edge bg-white p-5 sm:p-6 ${compact || large ? '' : 'mt-10'}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink">Your Google Calendar</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-body">Enter a calendar address to open it here. Google controls which events can appear in the embedded view.</p>
        </div>
        {saved && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full bg-surface-inset p-1" role="group" aria-label="Calendar view">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={view === v.id}
                  onClick={() => setView(v.id)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${view === v.id ? 'keep-white bg-ink text-white' : 'text-ink-soft'}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setReload((n) => n + 1)} className="rounded-full border border-edge px-3.5 py-2 text-sm font-medium text-ink hover:border-[#1FB85A]">Refresh</button>
            <button type="button" onClick={() => { save(''); setDraft(''); }} className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-muted hover:text-ink">Change calendar</button>
          </div>
        )}
      </div>
      {saved ? (
        <iframe
          key={`${saved}-${reload}-${view}`}
          title="Your Google Calendar"
          src={src}
          className={`mt-5 w-full rounded-2xl border border-edge ${large ? 'h-[78vh] min-h-[620px]' : compact ? 'h-[420px]' : 'h-[560px]'}`}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <form
          className={`mt-5 flex flex-col gap-3 ${large ? 'items-center justify-center rounded-2xl border border-dashed border-[#C9D3CB] bg-surface-inset px-6 py-16 text-center sm:min-h-[460px]' : 'sm:flex-row sm:items-end'}`}
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
        >
          {large && (
            <>
              <p className="text-lg font-semibold text-ink">Connect your Google Calendar</p>
              <p className="max-w-md text-sm text-ink-body">Enter the Gmail address of your Google account to see your calendar right here.</p>
            </>
          )}
          <label className={`text-sm font-semibold text-ink ${large ? 'w-full max-w-md text-left' : 'flex-1'}`}>
            Calendar address
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="you@gmail.com"
              autoComplete="email"
              className="mt-2 block w-full rounded-xl border border-edge px-3 py-2.5 font-normal"
            />
          </label>
          <button type="submit" disabled={!draft.trim()} className="keep-white rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Show my calendar</button>
        </form>
      )}
      <p className="mt-3 text-xs text-ink-muted">
        Sign in to Google in this browser to view a private calendar you can access. If the embed is unavailable, <a href="https://calendar.google.com/" target="_blank" rel="noreferrer" className="font-medium text-brand-deep underline">open Google Calendar<span className="sr-only"> in a new tab</span></a>.
      </p>
    </div>
  );
}

