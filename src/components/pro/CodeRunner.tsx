import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Copy, Loader2, Play, RotateCcw, Square } from 'lucide-react';
import { runPython, stopPython } from '../../lib/pythonRunner';

// A lesson code snippet you can edit and run. Python runs in the browser
// (Pyodide, in a worker); JSON is checked and its structure listed.

type Line = { kind: 'out' | 'err' | 'result' | 'info'; text: string };
type Status = 'idle' | 'loading' | 'running';

const DEMO_DIVIDER = '# --- Try it: run the code above ---';

// ── a small highlighter ─────────────────────────────────────────────────────
const PY_TOKENS =
  /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rfb]?"(?:\\.|[^"\\\n])*"|[rfb]?'(?:\\.|[^'\\\n])*')|\b(def|class|return|for|in|if|elif|else|while|import|from|as|try|except|finally|with|lambda|not|and|or|is|pass|break|continue|raise|yield|global|assert|del)\b|\b(None|True|False)\b|\b(print|len|range|sum|max|min|set|dict|list|tuple|str|int|float|abs|round|sorted|enumerate|zip|any|all|isinstance|super|open|map|filter)\b|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)|(?<=\bdef\s)(\w+)/g;
const JSON_TOKENS = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g;

function highlight(code: string, language: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  const push = (text: string, cls?: string) => {
    if (!text) return;
    out.push(cls ? <span key={key++} className={cls}>{text}</span> : text);
  };
  if (language === 'json') {
    for (const m of code.matchAll(JSON_TOKENS)) {
      push(code.slice(last, m.index));
      if (m[1]) {
        push(m[1], m[2] ? 'cr-key' : 'cr-str');
        push(m[2] ?? '');
      } else push(m[0], m[3] ? 'cr-const' : 'cr-num');
      last = (m.index ?? 0) + m[0].length;
    }
  } else {
    for (const m of code.matchAll(PY_TOKENS)) {
      push(code.slice(last, m.index));
      const cls = m[1] ? 'cr-comment' : m[2] ? 'cr-str' : m[3] ? 'cr-kw' : m[4] ? 'cr-const' : m[5] ? 'cr-builtin' : m[6] ? 'cr-num' : 'cr-fn';
      push(m[0], cls);
      last = (m.index ?? 0) + m[0].length;
    }
  }
  push(code.slice(last));
  return out;
}

// ── JSON "run": parse it and list its shape ──────────────────────────────────
function describeJson(text: string): Line[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (err) {
    return [{ kind: 'err', text: `Invalid JSON: ${(err as Error).message}` }];
  }
  const lines: Line[] = [{ kind: 'info', text: 'Valid JSON. Its structure:' }];
  const typeOf = (v: unknown) =>
    Array.isArray(v) ? `array (${v.length} item${v.length === 1 ? '' : 's'})` : v === null ? 'null' : typeof v === 'object' ? 'object' : typeof v;
  const walk = (v: unknown, path: string, depth: number) => {
    lines.push({ kind: 'out', text: `${'  '.repeat(depth)}${path}: ${typeOf(v)}${typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? ` = ${JSON.stringify(v).slice(0, 60)}` : ''}` });
    if (depth >= 4) return;
    if (Array.isArray(v)) v.slice(0, 3).forEach((item, i) => walk(item, `[${i}]`, depth + 1));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, item]) => walk(item, k, depth + 1));
  };
  walk(value, '(root)', 0);
  return lines;
}

export default function CodeRunner({ language, code, demo }: { language: string; code: string; demo?: string }) {
  const lang = language.toLowerCase();
  const runnable = lang === 'python' || lang === 'json';
  const initial = useMemo(() => (demo ? `${code}\n\n${DEMO_DIVIDER}\n${demo}` : code), [code, demo]);
  const [source, setSource] = useState(initial);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);
  const mounted = useRef(true);
  // Escape, then Tab, leaves the editor instead of indenting.
  const escaped = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = async () => {
    if (lang === 'json') {
      setLines(describeJson(source));
      return;
    }
    setLines([]);
    setStatus('loading');
    const started = performance.now();
    const outcome = await runPython(source, (event) => {
      if (!mounted.current) return;
      if (event.type === 'status') setStatus(event.status);
      else setLines((prev) => [...(prev ?? []), { kind: event.type === 'stdout' ? 'out' : event.type === 'stderr' ? 'err' : 'result', text: event.text }]);
    });
    if (!mounted.current) return;
    setStatus('idle');
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    setLines((prev) => [
      ...(prev ?? []),
      outcome.ok
        ? { kind: 'info', text: (prev?.length ? '' : 'Ran with no output. Add a print() to see values. ') + `Finished in ${seconds}s.` }
        : { kind: 'err', text: outcome.error },
    ]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (status === 'idle') void run();
      return;
    }
    if (e.key === 'Escape') {
      escaped.current = true;
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey && !e.altKey) {
      if (escaped.current) {
        escaped.current = false;
        return;
      }
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: start, selectionEnd: end } = el;
      const next = `${source.slice(0, start)}    ${source.slice(end)}`;
      setSource(next);
      requestAnimationFrame(() => el.setSelectionRange(start + 4, start + 4));
      return;
    }
    escaped.current = false;
  };

  // Says "Copied" only when the browser allowed it; a blocked clipboard is not an error.
  const copy = () => {
    navigator.clipboard?.writeText(source).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }, () => {});
  };

  const busy = status !== 'idle';
  const edited = source !== initial;

  return (
    <div className="code-runner mt-4 overflow-hidden rounded-lg border border-[var(--pro-border)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-1.5 text-xs text-[var(--pro-text-subtle)]">
        <span>
          {lang.toUpperCase()}
          {runnable && <span className="ml-2 hidden sm:inline">· editable{lang === 'python' ? ' · Ctrl+Enter to run' : ''}</span>}
        </span>
        <div className="flex items-center gap-1">
          {edited && (
            <button type="button" onClick={() => setSource(initial)} className="flex items-center gap-1 rounded p-1 text-[var(--pro-text-muted)] transition-colors hover:text-[var(--pro-text)]">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
            </button>
          )}
          <button type="button" onClick={copy} className="flex items-center gap-1 rounded p-1 text-[var(--pro-text-muted)] transition-colors hover:text-[var(--pro-text)]">
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--pro-success)]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className={copied ? 'text-[var(--pro-success)]' : undefined}>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          {runnable &&
            (busy ? (
              <button type="button" onClick={stopPython} className="ml-1 inline-flex items-center gap-1.5 rounded-md border border-[var(--pro-border)] px-2.5 py-1 font-semibold text-[var(--pro-text)] hover:bg-[var(--pro-hover)]">
                <Square className="h-3 w-3 fill-current" aria-hidden="true" /> Stop
              </button>
            ) : (
              <button type="button" onClick={() => void run()} className="ml-1 inline-flex items-center gap-1.5 rounded-md bg-[#3EEA80] px-2.5 py-1 font-semibold text-[#04140A] transition-colors hover:bg-[#84F1AE]">
                <Play className="h-3 w-3 fill-current" aria-hidden="true" /> {lang === 'json' ? 'Check' : 'Run'}
              </button>
            ))}
        </div>
      </div>

      <div className="overflow-x-auto bg-[var(--pro-code-bg)]">
        <div className="relative min-w-full w-max">
          <pre aria-hidden="true" className="cr-text pointer-events-none m-0 whitespace-pre">
            {highlight(source, lang)}
            {'\n'}
          </pre>
          <textarea
            value={source}
            onFocus={() => {
              escaped.current = false;
            }}
            onChange={(e) => setSource(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            aria-label={`${lang === 'json' ? 'JSON' : 'Python'} code, editable. Press Escape then Tab to leave the editor.`}
            className="cr-text absolute inset-0 h-full w-full resize-none overflow-hidden whitespace-pre border-0 bg-transparent text-transparent caret-[var(--pro-text)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pro-accent)]"
          />
        </div>
      </div>

      {lines && (
        <div role="log" aria-live="polite" aria-label="Output" className="border-t border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-4 py-3 font-mono text-xs leading-relaxed sm:text-[13px]">
          <p className="mb-1.5 text-[11px] uppercase tracking-widest text-[var(--pro-text-subtle)]">Output</p>
          {status === 'loading' && (
            <p className="flex items-center gap-2 text-[var(--pro-text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Starting Python. The first run downloads it, which takes a few seconds.
            </p>
          )}
          {status === 'running' && lines.length === 0 && (
            <p className="flex items-center gap-2 text-[var(--pro-text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Running…
            </p>
          )}
          {lines.map((line, i) => (
            <pre
              key={i}
              className={`m-0 whitespace-pre-wrap break-words ${
                line.kind === 'err' ? 'text-[#ff8a7a]' : line.kind === 'info' ? 'mt-1.5 text-[var(--pro-text-subtle)]' : line.kind === 'result' ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text)]'
              }`}
            >
              {line.text || ' '}
            </pre>
          ))}
        </div>
      )}
    </div>
  );
}
