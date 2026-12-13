// Driftfall plays full screen. Browsers only allow full screen from a click,
// tap or key press, so the game asks for it on the player's first one (see
// ArenaShell). If the player leaves full screen, that choice is remembered for
// the rest of the visit, so the game doesn't keep pulling them back in.

const PREF_KEY = 'driftfall-fullscreen';

export function isFullscreen(): boolean {
  return typeof document !== 'undefined' && !!document.fullscreenElement;
}

/** Whether the game should take full screen on the next click or key press. */
export function wantsFullscreen(): boolean {
  try {
    return sessionStorage.getItem(PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setWantsFullscreen(on: boolean) {
  try {
    sessionStorage.setItem(PREF_KEY, on ? 'on' : 'off');
  } catch {
    // Storage blocked: the choice just isn't remembered.
  }
}

/** Asks for full screen. Must run inside a click, tap or key press. */
export function enterFullscreen(): Promise<boolean> {
  try {
    if (isFullscreen() || !document.documentElement.requestFullscreen) return Promise.resolve(isFullscreen());
    return document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(
      () => true,
      () => false,
    );
  } catch {
    // Not supported (e.g. iPhone Safari): the game is already full-window.
    return Promise.resolve(false);
  }
}

export function exitFullscreen() {
  try {
    if (document.fullscreenElement) void document.exitFullscreen();
  } catch {
    // Nothing to leave.
  }
}

export function toggleFullscreen() {
  if (isFullscreen()) {
    setWantsFullscreen(false);
    exitFullscreen();
  } else {
    setWantsFullscreen(true);
    void enterFullscreen();
  }
}
