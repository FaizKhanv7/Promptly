// Runs Python in the browser through public/py-worker.js (Pyodide). One shared
// worker, started on the first run; the Python runtime (and numpy, when a
// snippet imports it) is downloaded once and then cached by the browser.

export type RunEvent =
  | { type: 'status'; status: 'loading' | 'running' }
  | { type: 'stdout' | 'stderr' | 'result'; text: string };

export type RunOutcome = { ok: true } | { ok: false; error: string };

// A snippet that runs longer than this is assumed to be stuck in a loop.
const RUN_LIMIT_MS = 10_000;

let worker: Worker | null = null;
let nextId = 1;
let active: { id: number; finish: (outcome: RunOutcome) => void } | null = null;

function getWorker() {
  if (!worker) worker = new Worker('/py-worker.js');
  return worker;
}

function reset(error: string) {
  worker?.terminate();
  worker = null;
  const run = active;
  active = null;
  run?.finish({ ok: false, error });
}

/** Run `code`, streaming its output to `onEvent`. Only one run at a time: starting another stops the first. */
export function runPython(code: string, onEvent: (event: RunEvent) => void): Promise<RunOutcome> {
  if (active) reset('Stopped: another snippet started running.');
  const id = nextId++;
  const w = getWorker();

  return new Promise<RunOutcome>((resolve) => {
    let timer = 0;
    const finish = (outcome: RunOutcome) => {
      window.clearTimeout(timer);
      w.removeEventListener('message', onMessage);
      w.removeEventListener('error', onError);
      if (active?.id === id) active = null;
      resolve(outcome);
    };
    const onMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg.type === 'status') {
        onEvent({ type: 'status', status: msg.status });
        // Downloading the runtime doesn't count against the time limit.
        if (msg.status === 'running') {
          timer = window.setTimeout(() => reset(`Stopped after ${RUN_LIMIT_MS / 1000} seconds. Is there an endless loop?`), RUN_LIMIT_MS);
        }
      } else if (msg.type === 'done') {
        finish(msg.ok ? { ok: true } : { ok: false, error: msg.error });
      } else {
        onEvent({ type: msg.type, text: msg.text });
      }
    };
    const onError = () => reset('The Python runtime could not load. Check your connection and try again.');

    active = { id, finish };
    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);
    w.postMessage({ id, code });
  });
}

/** Stop whatever is running. */
export function stopPython() {
  if (active) reset('Stopped.');
}
