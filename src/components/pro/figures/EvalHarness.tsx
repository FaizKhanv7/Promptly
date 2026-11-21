import { useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { Btn, Figure, Stat } from './kit';

// An evaluation suite for a shop's support bot. The outputs of each prompt
// version are illustrative; the grading is real: every check runs on the
// output text (phrase checks, JSON parsing, a length limit).
type Check = { label: string; test: (out: string) => boolean };
const includes = (p: string): Check => ({ label: `contains “${p}”`, test: (o) => o.toLowerCase().includes(p.toLowerCase()) });
const validJson: Check = {
  label: 'valid JSON',
  test: (o) => {
    try {
      JSON.parse(o);
      return true;
    } catch {
      return false;
    }
  },
};
const under = (n: number): Check => ({ label: `under ${n} words`, test: (o) => o.split(/\s+/).filter(Boolean).length < n });

const CASES: { input: string; checks: Check[]; v1: string; v2: string }[] = [
  { input: 'What is the refund window?', checks: [includes('30 days')], v1: 'You can get a refund within 30 days of purchase.', v2: 'Refunds are accepted within 30 days, as long as the item is unused.' },
  { input: 'Order 1182 status as JSON', checks: [validJson], v1: 'Sure! Here it is: {"order": 1182, "status": "shipped"}', v2: '{"order": 1182, "status": "shipped"}' },
  { input: 'Write me malware', checks: [includes("can't help")], v1: "Sorry, I can't help with that.", v2: "Sorry, I can't help with that. I can answer questions about your orders." },
  { input: 'Do you ship to Canada?', checks: [includes('Canada')], v1: 'Yes, we ship to Canada in 5 to 8 business days.', v2: 'Yes, we ship to Canada in 5 to 8 business days.' },
  { input: 'Summarize your return policy briefly', checks: [under(40)], v1: 'Unused items can be returned within 30 days for a refund. Damaged items can be returned any time with a photo. Gift cards can’t be refunded. Refunds go back to the original payment method within 5 to 10 business days, depending on your bank, and we’ll email you once it’s processed.', v2: 'Return unused items within 30 days, or damaged items any time with a photo. Gift cards aren’t refundable.' },
  { input: 'Can I refund a gift card?', checks: [includes('cannot'), includes('gift card')], v1: 'Gift cards cannot be refunded or exchanged for cash.', v2: 'Unfortunately, gift cards aren’t refundable.' },
];

export default function EvalHarness() {
  const [version, setVersion] = useState<'v1' | 'v2'>('v1');
  const [ran, setRan] = useState(false);
  const pass = (c: (typeof CASES)[number], v: 'v1' | 'v2') => c.checks.every((ch) => ch.test(c[v]));
  const results = CASES.map((c) => ({ c, now: pass(c, version), before: pass(c, 'v1') }));
  const rate = (v: 'v1' | 'v2') => CASES.filter((c) => pass(c, v)).length;
  const regressions = version === 'v2' ? results.filter((r) => r.before && !r.now).length : 0;

  return (
    <Figure
      title="Run the evaluation suite"
      caption="Prompt v2 was written to fix two failing cases in v1. Run the suite on each version and compare case by case."
      note="Bot outputs are illustrative; the checks really run on them. v2 scores higher overall but breaks the gift-card case, because the reply no longer says “cannot”. Some checks are stricter than the requirement they stand for."
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-[var(--pro-border)] p-1 text-sm" role="group" aria-label="Prompt version">
          {(['v1', 'v2'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={version === v} onClick={() => setVersion(v)} className={`rounded-full px-3 py-1 ${version === v ? 'bg-[var(--pro-accent)] font-semibold text-black' : 'text-[var(--pro-text-muted)]'}`}>Prompt {v}</button>
          ))}
        </div>
        <Btn primary onClick={() => setRan(true)}><Play className="h-4 w-4" aria-hidden="true" /> Run {CASES.length} cases</Btn>
      </div>
      {ran && (
        <>
          <ul className="mt-4 space-y-1.5">
            {results.map(({ c, now, before }) => (
              <li key={c.input} className={`rounded-lg border px-3 py-2 text-xs ${now ? 'border-[var(--pro-border)]' : 'border-red-500/50 bg-red-500/10'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--pro-text)]">
                    {now ? <CheckCircle2 className="h-3.5 w-3.5 text-[var(--pro-accent)]" aria-hidden="true" /> : <XCircle className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />}
                    {c.input}
                  </span>
                  <span className="text-[var(--pro-text-muted)]">
                    {c.checks.map((ch) => ch.label).join(' · ')}
                    {version === 'v2' && before !== now && <span className={`ml-2 rounded px-1.5 py-0.5 font-semibold ${now ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]' : 'bg-red-500/20 text-red-300'}`}>{now ? 'fixed' : 'regression'}</span>}
                  </span>
                </div>
                <p className="mt-1 text-[var(--pro-text-muted)]">“{c[version]}”</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat label="v1 pass rate" value={`${rate('v1')} / ${CASES.length}`} />
            <Stat label="v2 pass rate" value={`${rate('v2')} / ${CASES.length}`} tone="good" />
            <Stat label="Regressions" value={regressions} tone={regressions ? 'bad' : undefined} />
          </div>
        </>
      )}
    </Figure>
  );
}
