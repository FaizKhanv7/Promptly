import { MASTERY_COLORS, MASTERY_LABELS, type MasteryLevel } from '../lib/mastery';

export default function MasteryPill({ level }: { level: MasteryLevel }) {
  const c = MASTERY_COLORS[level];
  return (
    <span
      className={`inline-flex items-center shrink-0 rounded-full border px-2.5 py-1 text-xs uppercase tracking-widest ${c.text} ${c.border} ${c.bg}`}
    >
      {MASTERY_LABELS[level]}
    </span>
  );
}
