import { useState } from 'react';
import { Bot, ChevronRight, RotateCcw, Wrench, Eye, Flag } from 'lucide-react';
import { Btn, Figure, Toggle } from './kit';

// A ReAct-style agent trace, one step at a time. With "tool error" on, the
// first weather call fails and the agent has to recover. The conversion
// (18 °C = 64.4 °F) is real arithmetic; the weather value is illustrative.
type Step = { kind: 'think' | 'call' | 'observe' | 'answer'; text: string };
const GOAL = 'What’s the temperature in Paris right now, in Fahrenheit?';
const NORMAL: Step[] = [
  { kind: 'think', text: 'I need the current temperature in Paris. The weather tool can give it to me.' },
  { kind: 'call', text: 'get_weather({ "city": "Paris", "units": "celsius" })' },
  { kind: 'observe', text: '{ "city": "Paris", "temp": 18, "units": "celsius", "sky": "cloudy" }' },
  { kind: 'think', text: 'The user wants Fahrenheit. °F = °C × 9/5 + 32, so I’ll use the calculator.' },
  { kind: 'call', text: 'calculate({ "expression": "18 * 9 / 5 + 32" })' },
  { kind: 'observe', text: '64.4' },
  { kind: 'answer', text: 'It’s about 64 °F (18 °C) and cloudy in Paris right now.' },
];
const WITH_ERROR: Step[] = [
  NORMAL[0],
  { kind: 'call', text: 'get_weather({ "town": "Paris" })' },
  { kind: 'observe', text: 'Error: missing required parameter "city".' },
  { kind: 'think', text: 'I used the wrong parameter name. The schema says “city”, so I’ll retry.' },
  ...NORMAL.slice(1),
];
const ICONS = { think: Bot, call: Wrench, observe: Eye, answer: Flag };
const LABELS = { think: 'Reason', call: 'Act: tool call', observe: 'Observe', answer: 'Final answer' };

export default function AgentTrace() {
  const [error, setError] = useState(false);
  const [shown, setShown] = useState(1);
  const steps = error ? WITH_ERROR : NORMAL;
  const done = shown >= steps.length;
  const calls = steps.slice(0, shown).filter((s) => s.kind === 'call').length;

  return (
    <Figure
      title="Step through an agent loop"
      caption="The agent reasons, calls a tool, reads the result, and repeats until it can answer. Step through it, then turn on a tool error to see it recover."
      note="The application runs each tool call and feeds the result back as the next observation. Every step adds to the context, which is how the agent notices and fixes its own mistake."
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Goal: {GOAL}</p>
        <Toggle label="Tool error on first call" on={error} onChange={(v) => { setError(v); setShown(1); }} />
      </div>
      <ol className="mt-4 space-y-2">
        {steps.slice(0, shown).map((s, i) => {
          const Icon = ICONS[s.kind];
          const isError = s.kind === 'observe' && s.text.startsWith('Error');
          return (
            <li key={`${error}-${i}`} className={`qb-msg flex items-start gap-3 rounded-xl border px-3 py-2.5 ${s.kind === 'answer' ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)]' : isError ? 'border-red-500/50 bg-red-500/10' : 'border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]'}`}>
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${isError ? 'text-red-400' : 'text-[var(--pro-accent)]'}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">Step {i + 1} · {LABELS[s.kind]}</p>
                <p className={`mt-0.5 text-sm leading-relaxed ${s.kind === 'call' || s.kind === 'observe' ? 'break-words font-mono text-xs' : ''}`}>{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Btn primary onClick={() => setShown((n) => Math.min(steps.length, n + 1))} disabled={done}>Next step <ChevronRight className="h-4 w-4" aria-hidden="true" /></Btn>
        <Btn onClick={() => setShown(1)} disabled={shown === 1}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Restart</Btn>
        <span className="text-xs text-[var(--pro-text-muted)]">{calls} tool call{calls === 1 ? '' : 's'} · step {shown} of {steps.length}</span>
      </div>
    </Figure>
  );
}
