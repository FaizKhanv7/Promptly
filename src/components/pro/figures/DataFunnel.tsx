import { useState } from 'react';
import { Figure, Toggle, Stat } from './kit';

// A pretraining data pipeline on 12 sample web documents. Each filter removes
// the documents it would catch; turn them on to watch the corpus shrink.
type Doc = { text: string; flags: Flag[] };
type Flag = 'duplicate' | 'quality' | 'toxic' | 'pii' | 'language';
const DOCS: Doc[] = [
  { text: 'How photosynthesis turns light, water and CO₂ into glucose, explained step by step.', flags: [] },
  { text: 'How photosynthesis turns light, water and CO₂ into glucose, explained step by step!', flags: ['duplicate'] },
  { text: 'Click here!!! Best deals best deals best deals cheap cheap cheap', flags: ['quality'] },
  { text: 'A tutorial on writing your first Python function, with examples.', flags: [] },
  { text: 'Contact John at john.smith@example.com or call 555-0142 for the files.', flags: ['pii'] },
  { text: 'Forum post: an insulting rant attacking a group of people.', flags: ['toxic'] },
  { text: 'Le climat change plus vite que prévu, selon un nouveau rapport.', flags: ['language'] },
  { text: 'Home | About | Login | Cookie policy | © 2024 All rights reserved', flags: ['quality'] },
  { text: 'A history of the printing press and how it spread across Europe.', flags: [] },
  { text: 'A tutorial on writing your first Python function, with examples.', flags: ['duplicate'] },
  { text: 'Peer-reviewed summary of a study on sleep and memory in teenagers.', flags: [] },
  { text: 'My address is 12 Elm Street; my card number ends in 4421.', flags: ['pii'] },
];
const FILTERS: { id: Flag; label: string }[] = [
  { id: 'duplicate', label: 'Deduplicate (MinHash)' },
  { id: 'quality', label: 'Quality heuristics' },
  { id: 'language', label: 'Language ID (English)' },
  { id: 'toxic', label: 'Toxicity classifier' },
  { id: 'pii', label: 'Remove personal data' },
];

export default function DataFunnel() {
  const [on, setOn] = useState<Record<Flag, boolean>>({ duplicate: false, quality: false, language: false, toxic: false, pii: false });
  const removedBy = (d: Doc) => d.flags.find((f) => on[f]);
  const kept = DOCS.filter((d) => !removedBy(d)).length;

  return (
    <Figure
      title="Cleaning a web crawl"
      caption="Raw crawled text is full of copies, boilerplate, other languages, toxic content and personal data. Turn each filter on to see what it removes."
      note="Real pipelines run these steps over billions of pages, and each filter makes mistakes in both directions. That’s one way bias and gaps get into a model."
    >
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => <Toggle key={f.id} label={f.label} on={on[f.id]} onChange={(v) => setOn((s) => ({ ...s, [f.id]: v }))} />)}
      </div>
      <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
        {DOCS.map((d, i) => {
          const why = removedBy(d);
          return (
            <li key={i} className={`flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed transition-opacity ${why ? 'border-dashed border-[var(--pro-border)] opacity-45' : 'border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]'}`}>
              <span className={why ? 'line-through' : ''}>{d.text}</span>
              {why && <span className="shrink-0 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-400">{FILTERS.find((f) => f.id === why)?.label.split(' ')[0]}</span>}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Documents kept" value={`${kept} / ${DOCS.length}`} tone="good" />
        <Stat label="Removed" value={`${Math.round(((DOCS.length - kept) / DOCS.length) * 100)}%`} />
      </div>
    </Figure>
  );
}
