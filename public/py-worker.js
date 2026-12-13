/* Runs lesson code snippets with Pyodide (CPython compiled to WebAssembly),
   off the main thread so a long or endless loop can be stopped by terminating
   the worker. Loaded by src/lib/pythonRunner.ts. */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.8/full/';
importScripts(PYODIDE_URL + 'pyodide.js');

let pyodideReady = null;

function getPyodide() {
  if (!pyodideReady) {
    pyodideReady = loadPyodide({ indexURL: PYODIDE_URL }).then((py) => {
      py.setStdout({ batched: (text) => postMessage({ type: 'stdout', text }) });
      py.setStderr({ batched: (text) => postMessage({ type: 'stderr', text }) });
      return py;
    });
  }
  return pyodideReady;
}

// Keep the traceback from the user's own code onward, not Pyodide's internals.
function cleanError(message) {
  const lines = String(message).split('\n');
  const start = lines.findIndex((line) => line.includes('File "<exec>"'));
  return start === -1 ? message : ['Traceback (most recent call last):', ...lines.slice(start)].join('\n');
}

self.onmessage = async (event) => {
  const { id, code } = event.data;
  try {
    postMessage({ type: 'status', id, status: 'loading' });
    const py = await getPyodide();
    await py.loadPackagesFromImports(code, { messageCallback: () => {}, errorCallback: () => {} });
    postMessage({ type: 'status', id, status: 'running' });
    // A fresh namespace each run, so one run's variables don't leak into the next.
    const globals = py.globals.get('dict')();
    try {
      const result = await py.runPythonAsync(code, { globals });
      if (result !== undefined && result !== null) {
        const text = typeof result === 'object' && 'toString' in result ? result.toString() : String(result);
        postMessage({ type: 'result', text });
        if (result && typeof result.destroy === 'function') result.destroy();
      }
    } finally {
      globals.destroy();
    }
    postMessage({ type: 'done', id, ok: true });
  } catch (err) {
    postMessage({ type: 'done', id, ok: false, error: cleanError(err && err.message ? err.message : err) });
  }
};
