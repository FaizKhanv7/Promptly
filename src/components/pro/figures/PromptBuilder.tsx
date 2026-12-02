import { useState } from 'react';
import { Check } from 'lucide-react';
import { Figure, Toggle } from './kit';

// Assemble a prompt from its parts and watch the (illustrative) response
// change from generic to exactly what was asked for.
const PARTS = [
  { id: 'role', label: 'Role', text: 'You are a biology tutor for 9th graders.' },
  { id: 'context', label: 'Context', text: 'The student has a quiz tomorrow and keeps mixing up mitosis and meiosis.' },
  { id: 'constraints', label: 'Constraints', text: 'Use plain language, no more than 120 words, and no jargon without a definition.' },
  { id: 'format', label: 'Output format', text: 'Answer as a table with columns: Feature, Mitosis, Meiosis. Then one memory tip.' },
  { id: 'example', label: 'Example', text: 'Example memory tip: “MeiOSIS makes sex cells: it halves the chromosomes.”' },
] as const;
type Part = (typeof PARTS)[number]['id'];
const TASK = 'Explain the difference between mitosis and meiosis.';

function response(on: Record<Part, boolean>) {
  const count = Object.values(on).filter(Boolean).length;
  if (on.format) {
    return `| Feature | Mitosis | Meiosis |\n|---|---|---|\n| Purpose | Growth and repair | Makes sex cells |\n| Divisions | 1 | 2 |\n| Cells made | 2 identical | 4 different |\n| Chromosomes | Same as parent | Half of parent |\n\nMemory tip: ${on.example ? 'MeiOSIS makes the cells for sexual reproduction, and halves the chromosomes.' : 'meiosis has an extra division.'}`;
  }
  if (count >= 2) return `Mitosis is how a cell copies itself for growth and repair: one division makes two identical cells. Meiosis makes sex cells: two divisions make four cells, each with half the chromosomes. ${on.context ? 'For your quiz, remember: mitosis = copies, meiosis = halves.' : ''}`;
  if (count === 1) return 'Mitosis and meiosis are both kinds of cell division. Mitosis produces two identical diploid daughter cells, while meiosis involves two rounds of division producing four genetically distinct haploid gametes, with crossing over occurring during prophase I.';
  return 'Mitosis and meiosis are types of cell division. They are important processes in biology. There are several differences between them, including the number of cells produced and their genetic makeup. Both play key roles in living organisms.';
}

export default function PromptBuilder() {
  const [on, setOn] = useState<Record<Part, boolean>>({ role: false, context: false, constraints: false, format: false, example: false });
  const count = Object.values(on).filter(Boolean).length;

  return (
    <Figure
      title="Build a prompt, one part at a time"
      caption="Start with only the task, then add parts one at a time. Each part removes a guess the model would otherwise have to make."
      note="Responses are illustrative. The more of the reader, goal, limits and format you state, the less the model fills in with generic defaults."
    >
      <div className="flex flex-wrap gap-2">
        {PARTS.map((p) => <Toggle key={p.id} label={p.label} on={on[p.id]} onChange={(v) => setOn((s) => ({ ...s, [p.id]: v }))} />)}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">Prompt</p>
          <div className="mt-1.5 space-y-1.5 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-code-bg)] p-3 font-mono text-xs leading-relaxed">
            {PARTS.filter((p) => on[p.id] && p.id !== 'format' && p.id !== 'example').map((p) => <p key={p.id} className="qb-msg"><span className="text-[var(--pro-accent)]">[{p.label}]</span> {p.text}</p>)}
            <p><span className="text-[var(--pro-accent)]">[Task]</span> {TASK}</p>
            {PARTS.filter((p) => on[p.id] && (p.id === 'format' || p.id === 'example')).map((p) => <p key={p.id} className="qb-msg"><span className="text-[var(--pro-accent)]">[{p.label}]</span> {p.text}</p>)}
          </div>
          <ul className="mt-3 space-y-1 text-xs">
            {['Who is the answer for?', 'Why is it needed?', 'How long, how simple?', 'What shape should it take?'].map((q, i) => {
              const done = [on.role, on.context, on.constraints, on.format][i];
              return <li key={q} className={`flex items-center gap-1.5 ${done ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)]'}`}><Check className={`h-3.5 w-3.5 ${done ? '' : 'opacity-25'}`} aria-hidden="true" />{q}</li>;
            })}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">Response · {count} of {PARTS.length} parts</p>
          <pre key={JSON.stringify(on)} className="qb-msg mt-1.5 whitespace-pre-wrap rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-3 font-sans text-sm leading-relaxed">{response(on)}</pre>
        </div>
      </div>
    </Figure>
  );
}
