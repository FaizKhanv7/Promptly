// TSA rules say judges can't be asked for login credentials, so judge view is
// one click: it opens every page without an account. Progress stays on the
// device, the same as a guest's.
const KEY = 'promptly-judge-view';

export function isJudgeMode() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setJudgeMode(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked (private mode); judge view just won't stick.
  }
}
