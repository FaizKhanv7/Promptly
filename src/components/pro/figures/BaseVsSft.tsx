import { useState } from 'react';
import { Figure } from './kit';

// The same prompt sent to a base (pre-trained only) model and to the same
// model after supervised fine-tuning. Responses are illustrative of the
// typical behavior, not output from a specific model.
const PROMPTS = [
  {
    prompt: 'What is the capital of France?',
    base: 'What is the capital of Germany? What is the capital of Italy? What is the capital of Spain? These questions often appear on geography quizzes for',
    sft: 'The capital of France is Paris.',
  },
  {
    prompt: 'Write a haiku about rain.',
    base: 'Write a haiku about snow. Write a haiku about the sea. Haiku prompts for the classroom, page 3 of 12. Click next to continue',
    sft: 'Soft taps on the glass,\nthe gutter hums a low song,\nstreets shine like rivers.',
  },
  {
    prompt: 'Explain gravity to a 10-year-old.',
    base: 'Explain gravity to a 10-year-old. Explain magnetism to a 10-year-old. Explain electricity to a 10-year-old. Science worksheet answers:',
    sft: 'Gravity is an invisible pull. Everything with mass pulls on everything else, and huge things like Earth pull really hard. That’s why a dropped ball falls down instead of floating away.',
  },
];

export default function BaseVsSft() {
  const [i, setI] = useState(0);
  const [tuned, setTuned] = useState(false);
  const item = PROMPTS[i];
  const formatted = `<|user|>\n${item.prompt}\n<|assistant|>\n`;

  return (
    <Figure
      title="Base model vs. instruction-tuned"
      caption="A base model only learned to continue internet text, so a question often just reminds it of a list of questions. Fine-tuning on chat examples teaches it to answer."
      note="Responses are illustrative of typical behavior. The chat template tokens (like <|user|>) differ between models, but every assistant model is trained on a format like this."
    >
      <div className="flex flex-wrap gap-1.5">
        {PROMPTS.map((p, n) => (
          <button key={n} type="button" aria-pressed={n === i} onClick={() => setI(n)} className={`rounded-full border px-3 py-1 text-sm ${n === i ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-text)]' : 'border-[var(--pro-border)] text-[var(--pro-text-muted)]'}`}>{p.prompt}</button>
        ))}
      </div>
      <div className="mt-4 inline-flex rounded-full border border-[var(--pro-border)] p-1 text-sm" role="group" aria-label="Model">
        <button type="button" aria-pressed={!tuned} onClick={() => setTuned(false)} className={`rounded-full px-3 py-1 ${!tuned ? 'bg-[var(--pro-accent)] font-semibold text-black' : 'text-[var(--pro-text-muted)]'}`}>Base model</button>
        <button type="button" aria-pressed={tuned} onClick={() => setTuned(true)} className={`rounded-full px-3 py-1 ${tuned ? 'bg-[var(--pro-accent)] font-semibold text-black' : 'text-[var(--pro-text-muted)]'}`}>After SFT</button>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">What the model sees</p>
          <pre className="mt-1.5 whitespace-pre-wrap rounded-xl border border-[var(--pro-border)] bg-[var(--pro-code-bg)] p-3 font-mono text-xs leading-relaxed">{tuned ? formatted : item.prompt}</pre>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">What it writes next</p>
          <p key={`${i}-${tuned}`} className="qb-msg mt-1.5 whitespace-pre-line rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-3 text-sm leading-relaxed">
            {tuned ? item.sft : item.base}
            {!tuned && <span className="text-[var(--pro-text-subtle)]"> …</span>}
          </p>
        </div>
      </div>
    </Figure>
  );
}
