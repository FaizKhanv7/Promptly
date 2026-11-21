import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { Btn, Figure, Slider, Toggle } from './kit';

// An LLM-as-a-judge rubric. Each answer has per-criterion scores (1–5);
// the rubric weights decide the winner. Position bias is simulated as a
// small bonus to whichever answer is shown first, a known judge failure mode.
const QUESTION = 'Why do leaves change color in autumn?';
const ANSWERS = {
  A: {
    text: 'As days shorten, trees stop making chlorophyll, the green pigment. As it breaks down, yellow and orange carotenoids that were there all along show through, and some trees make red anthocyanins.',
    scores: { accuracy: 5, completeness: 5, concision: 3, tone: 3 },
  },
  B: {
    text: 'Great question! 🍂 Leaves change color because it gets cold, and the cold paints them red and yellow. It’s one of nature’s most beautiful shows!',
    scores: { accuracy: 2, completeness: 2, concision: 5, tone: 5 },
  },
};
const CRITERIA = [
  { id: 'accuracy', label: 'Factual accuracy' },
  { id: 'completeness', label: 'Completeness' },
  { id: 'concision', label: 'Concision' },
  { id: 'tone', label: 'Friendly tone' },
] as const;
type Crit = (typeof CRITERIA)[number]['id'];

export default function RubricJudge() {
  const [weights, setWeights] = useState<Record<Crit, number>>({ accuracy: 3, completeness: 2, concision: 1, tone: 1 });
  const [swapped, setSwapped] = useState(false);
  const [bias, setBias] = useState(false);
  const order: ('A' | 'B')[] = swapped ? ['B', 'A'] : ['A', 'B'];
  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const score = (id: 'A' | 'B') => {
    const base = CRITERIA.reduce((s, c) => s + ANSWERS[id].scores[c.id] * weights[c.id], 0) / total;
    return base + (bias && order[0] === id ? 0.6 : 0);
  };
  const winner = score('A') >= score('B') ? 'A' : 'B';

  return (
    <Figure
      title="Grading answers with a rubric"
      caption="A judge model scores two answers on each criterion. Change how much each criterion counts, and see how the rubric decides which answer “wins”."
      note="Judge models are known to prefer whichever answer they read first, and longer or more confident answers. Good evaluations swap the order and average, and weight accuracy heavily."
    >
      <p className="text-sm font-medium">Q: {QUESTION}</p>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {order.map((id, pos) => (
          <div key={id} className={`rounded-xl border p-3 text-sm leading-relaxed transition-colors ${winner === id ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)]' : 'border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]'}`}>
            <p className="mb-1 flex items-center justify-between text-xs text-[var(--pro-text-muted)]">
              <span>Shown {pos === 0 ? 'first' : 'second'} · Answer {id}</span>
              <span className="font-semibold tabular-nums text-[var(--pro-text)]">{score(id).toFixed(2)} / 5{winner === id ? ' · winner' : ''}</span>
            </p>
            {ANSWERS[id].text}
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {CRITERIA.map((c) => (
          <Slider key={c.id} label={`${c.label} (A ${ANSWERS.A.scores[c.id]} · B ${ANSWERS.B.scores[c.id]})`} value={weights[c.id]} min={0} max={5} onChange={(v) => setWeights((w) => ({ ...w, [c.id]: v }))} format={(v) => `×${v}`} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Btn onClick={() => setSwapped((s) => !s)}><ArrowLeftRight className="h-4 w-4" aria-hidden="true" /> Swap order</Btn>
        <Toggle label="Simulate position bias" on={bias} onChange={setBias} />
      </div>
    </Figure>
  );
}
