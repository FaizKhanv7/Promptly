import { useState } from 'react';
import { Btn, Figure, Stat } from './kit';

// Anchor matching: does each cited sentence actually overlap with the source
// it cites? Overlap is computed for real (shared content words / words in
// the sentence), the same basic check citation verifiers start from.
const SOURCES = [
  'Honeybees communicate the location of food through a waggle dance, in which the angle of the dance shows the direction of the flowers relative to the sun.',
  'A single honeybee colony can contain 20,000 to 80,000 bees, most of them female worker bees.',
  'Bees are important pollinators; roughly a third of the food crops humans eat depend at least partly on animal pollination.',
];
const ANSWER: { text: string; cites: number }[] = [
  { text: 'Honeybees use a waggle dance to show other bees the direction of flowers relative to the sun.', cites: 0 },
  { text: 'A colony can hold between 20,000 and 80,000 bees, mostly female workers.', cites: 1 },
  { text: 'Honeybees can recognize individual human faces after a single viewing.', cites: 2 },
  { text: 'About a third of the food crops people eat rely partly on animal pollination.', cites: 0 },
];
const STOP = new Set('a an the of to in on and or is are be can by for with that this as at from their them most it its other use show'.split(' '));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9, ]/g, ' ').replace(/,/g, '').split(/\s+/).filter((w) => w && !STOP.has(w));
const overlap = (sentence: string, source: string) => {
  const src = new Set(words(source));
  const ws = words(sentence);
  return ws.filter((w) => src.has(w)).length / Math.max(1, ws.length);
};
const THRESHOLD = 0.45;

export default function CitationCheck() {
  const [checked, setChecked] = useState(false);
  const results = ANSWER.map((a) => {
    const own = overlap(a.text, SOURCES[a.cites]);
    const best = SOURCES.map((s, i) => ({ i, o: overlap(a.text, s) })).sort((x, y) => y.o - x.o)[0];
    return { ...a, own, best };
  });
  const bad = results.filter((r) => r.own < THRESHOLD).length;

  return (
    <Figure
      title="Do the citations actually match?"
      caption="An AI answer cites a source after every sentence. Run the anchor check to compare each sentence with the source it points to."
      note={`A sentence passes if at least ${Math.round(THRESHOLD * 100)}% of its content words appear in the cited source. Word overlap is a first filter, not proof: a real verifier also checks the meaning.`}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">Answer</p>
          {results.map((r, i) => (
            <div key={i} className={`rounded-lg border px-3 py-2 text-sm leading-relaxed ${checked ? (r.own >= THRESHOLD ? 'border-[var(--pro-accent)]' : 'border-red-500/60 bg-red-500/10') : 'border-[var(--pro-border)]'}`}>
              {r.text} <sup className="text-[var(--pro-accent)]">[{r.cites + 1}]</sup>
              {checked && (
                <p className="qb-msg mt-1 text-xs text-[var(--pro-text-muted)]">
                  Overlap with [{r.cites + 1}]: <span className="tabular-nums">{Math.round(r.own * 100)}%</span>
                  {r.own < THRESHOLD && (r.best.o >= THRESHOLD && r.best.i !== r.cites ? ` · wrong source, best match is [${r.best.i + 1}] (${Math.round(r.best.o * 100)}%)` : ' · no source supports this')}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">Sources</p>
          {SOURCES.map((s, i) => <p key={i} className="rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-2 text-xs leading-relaxed"><span className="font-semibold">[{i + 1}]</span> {s}</p>)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Btn primary onClick={() => setChecked((c) => !c)}>{checked ? 'Hide check' : 'Run anchor check'}</Btn>
        {checked && <div className="grid flex-1 grid-cols-2 gap-2"><Stat label="Citations that hold up" value={`${ANSWER.length - bad} / ${ANSWER.length}`} tone="good" /><Stat label="Flagged" value={bad} tone={bad ? 'bad' : undefined} /></div>}
      </div>
    </Figure>
  );
}
