import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Btn, Figure, Stat } from './kit';

// Sort AI uses into the EU AI Act's four risk tiers.
type Tier = 'unacceptable' | 'high' | 'limited' | 'minimal';
const TIERS: { id: Tier; label: string; rule: string }[] = [
  { id: 'unacceptable', label: 'Unacceptable', rule: 'Banned' },
  { id: 'high', label: 'High risk', rule: 'Strict obligations' },
  { id: 'limited', label: 'Limited risk', rule: 'Must be transparent' },
  { id: 'minimal', label: 'Minimal risk', rule: 'No new rules' },
];
const CASES: { text: string; tier: Tier; why: string }[] = [
  { text: 'A spam filter for email', tier: 'minimal', why: 'Low stakes for people’s rights, so no new obligations.' },
  { text: 'A customer-service chatbot', tier: 'limited', why: 'People must be told they’re talking to an AI.' },
  { text: 'Software that ranks job applicants’ CVs', tier: 'high', why: 'Employment decisions are listed as high-risk: it needs risk management, data governance, human oversight and logging.' },
  { text: 'Social scoring of people that limits their access to services', tier: 'unacceptable', why: 'Social scoring is one of the practices the Act prohibits outright.' },
  { text: 'An AI-generated “deepfake” video in an ad', tier: 'limited', why: 'Deepfakes must be clearly labeled as AI-generated.' },
  { text: 'Emotion recognition to monitor students in class', tier: 'unacceptable', why: 'Emotion recognition in schools and workplaces is prohibited, except for medical or safety reasons.' },
  { text: 'Credit scoring for loan decisions', tier: 'high', why: 'Access to essential services like credit is a high-risk area.' },
  { text: 'Enemy characters in a video game', tier: 'minimal', why: 'Entertainment with no effect on people’s rights.' },
];

export default function RiskTiers() {
  const [answers, setAnswers] = useState<Record<number, Tier>>({});
  const done = Object.keys(answers).length;
  const right = CASES.filter((c, i) => answers[i] === c.tier).length;

  return (
    <Figure
      title="Sort it: the EU AI Act’s risk tiers"
      caption="The EU AI Act regulates uses of AI by how much harm they could do. Choose a tier for each use, then read why."
      note="Simplified for learning. The Act has detailed definitions and exceptions, and general-purpose AI models have separate obligations of their own."
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TIERS.map((t) => (
          <div key={t.id} className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-2">
            <p className="text-sm font-semibold">{t.label}</p>
            <p className="text-xs text-[var(--pro-text-muted)]">{t.rule}</p>
          </div>
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {CASES.map((c, i) => {
          const pick = answers[i];
          const correct = pick === c.tier;
          return (
            <li key={c.text} className={`rounded-xl border p-3 ${pick ? (correct ? 'border-[var(--pro-accent)]' : 'border-red-500/60') : 'border-[var(--pro-border)]'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{c.text}</p>
                <div className="flex flex-wrap gap-1">
                  {TIERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      disabled={Boolean(pick)}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: t.id }))}
                      className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                        pick && t.id === c.tier ? 'border-[var(--pro-accent)] bg-[var(--pro-accent)] font-semibold text-black' : pick === t.id ? 'border-red-500/60 bg-red-500/15 text-red-300' : 'border-[var(--pro-border)] text-[var(--pro-text-muted)] enabled:hover:text-[var(--pro-text)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              {pick && <p className="qb-msg mt-2 text-xs leading-relaxed text-[var(--pro-text-muted)]"><span className={correct ? 'font-semibold text-[var(--pro-accent)]' : 'font-semibold text-red-400'}>{correct ? 'Right. ' : `It’s ${TIERS.find((t) => t.id === c.tier)?.label.toLowerCase()}. `}</span>{c.why}</p>}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="grid flex-1 grid-cols-2 gap-2">
          <Stat label="Sorted" value={`${done} / ${CASES.length}`} />
          <Stat label="Correct" value={right} tone={done ? 'good' : undefined} />
        </div>
        <Btn onClick={() => setAnswers({})} disabled={!done}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Start over</Btn>
      </div>
    </Figure>
  );
}
