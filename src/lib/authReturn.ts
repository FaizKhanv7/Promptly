const RETURN_KEY = 'promptly:auth-return';

/** Accept only app destinations, even if a stored value was edited. */
function returnPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return;
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || /^\/(login|sign-in|signin|portal|username)(\/|$)/.test(url.pathname)) return;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function saveAuthReturn(value: unknown) {
  try {
    const path = returnPath(value);
    if (path) sessionStorage.setItem(RETURN_KEY, path);
    else sessionStorage.removeItem(RETURN_KEY);
  } catch {
    // Signing in still works when session storage is unavailable.
  }
}

export function loadAuthReturn(): string | undefined {
  try {
    return returnPath(sessionStorage.getItem(RETURN_KEY));
  } catch {
    return undefined;
  }
}
