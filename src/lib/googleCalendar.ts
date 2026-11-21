// Adds study sessions to the learner's own Google Calendar.
//
// With VITE_GOOGLE_CLIENT_ID set (a Google Cloud OAuth "Web application"
// client), the learner signs in with Google once per session and events are
// created directly through the Calendar API. The access token is kept in
// memory only, never stored, and only the calendar.events scope is requested
// (create and edit events; it can't read email or anything else).
//
// Without a client ID, adding a session opens Google Calendar with the event
// already filled in, and the learner clicks Save there.

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export const googleSyncAvailable = CLIENT_ID.length > 0;

export type CalendarEventInput = { title: string; description: string; start: Date; end: Date };

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };
type TokenClient = { requestAccessToken: (opts?: { prompt?: string }) => void };
type GoogleOAuth = {
  accounts: {
    oauth2: {
      initTokenClient: (cfg: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback?: (e: { type: string }) => void }) => TokenClient;
      revoke: (token: string, done?: () => void) => void;
    };
  };
};
declare global {
  interface Window {
    google?: GoogleOAuth;
  }
}

let token: { value: string; expires: number } | null = null;
let scriptLoad: Promise<void> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

/** Subscribe to connect / disconnect changes. Returns an unsubscribe function. */
export function onGoogleChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const googleConnected = () => Boolean(token && token.expires > Date.now() + 30_000);

function loadScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  scriptLoad ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptLoad = null;
      reject(new Error('Couldn’t reach Google. Check your connection and try again.'));
    };
    document.head.appendChild(s);
  });
  return scriptLoad;
}

/** Load Google's sign-in library early, so the sign-in popup opens straight from a click. */
export function preloadGoogle() {
  if (googleSyncAvailable) void loadScript().catch(() => undefined);
}

/** Opens Google's sign-in popup. Call it from a click so the popup isn't blocked. */
export async function connectGoogle(): Promise<void> {
  if (!googleSyncAvailable) throw new Error('Google Calendar sync isn’t set up for this site yet.');
  await loadScript();
  const oauth = window.google?.accounts.oauth2;
  if (!oauth) throw new Error('Couldn’t start Google sign-in.');
  await new Promise<void>((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) {
          reject(new Error('Google sign-in was canceled.'));
          return;
        }
        token = { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 };
        notify();
        resolve();
      },
      error_callback: () => reject(new Error('Google sign-in was canceled.')),
    });
    client.requestAccessToken();
  });
}

export function disconnectGoogle() {
  if (token) window.google?.accounts.oauth2.revoke(token.value);
  token = null;
  notify();
}

async function call(method: 'POST' | 'DELETE', url: string, body?: unknown) {
  if (!googleConnected()) throw new Error('Connect Google Calendar first.');
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token!.value}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    token = null;
    notify();
    throw new Error('Your Google sign-in expired. Connect again to keep syncing.');
  }
  if (!res.ok && !(method === 'DELETE' && (res.status === 404 || res.status === 410))) {
    throw new Error('Google Calendar didn’t accept that. Try again in a moment.');
  }
  return method === 'POST' ? ((await res.json()) as { id: string; htmlLink: string }) : null;
}

/** Creates the event in the learner's primary Google Calendar. */
export async function createGoogleEvent(ev: CalendarEventInput) {
  const result = await call('POST', API, {
    summary: ev.title,
    description: ev.description,
    start: { dateTime: ev.start.toISOString() },
    end: { dateTime: ev.end.toISOString() },
    reminders: { useDefault: true },
    source: { title: 'Promptly study planner', url: window.location.origin + '/calendar' },
  });
  return result!;
}

export async function deleteGoogleEvent(id: string) {
  await call('DELETE', `${API}/${encodeURIComponent(id)}`);
}

/** Calendar timestamps in UTC, as Google Calendar links and .ics files use them. */
export const calendarStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** A Google Calendar page with the event filled in, for when direct sync isn't set up. */
export function googleTemplateLink(ev: CalendarEventInput) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${calendarStamp(ev.start)}/${calendarStamp(ev.end)}`,
    details: ev.description,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
