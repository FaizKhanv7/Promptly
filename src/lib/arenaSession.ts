export type ArenaSession = { token: string; username: string; expiresAt: string };
const KEY = 'neuron-arena-session-v1';

export function loadArenaSession(): ArenaSession | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as ArenaSession | null;
    if (!value?.token || !value.username || !value.expiresAt || new Date(value.expiresAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return value;
  } catch { return null; }
}

export function saveArenaSession(session: ArenaSession) {
  window.localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearArenaSession() {
  window.localStorage.removeItem(KEY);
}
