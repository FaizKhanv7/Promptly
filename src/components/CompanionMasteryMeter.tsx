import { MASTERY_TIER_LABELS, MASTERY_TIER_ORDER, type CompanionMasteryTier } from '../lib/companion';

const TIER_COLORS: Record<CompanionMasteryTier, string> = {
  untrained: 'bg-[var(--pro-text-subtle)]',
  learning: 'bg-[var(--pro-accent-muted)]',
  competent: 'bg-[var(--pro-accent)]',
  mastered: 'bg-[var(--pro-success)]',
};

/** A deliberately minimal mastery signal for the private training workspace. */
export default function CompanionMasteryMeter({ tier }: { tier: CompanionMasteryTier }) {
  const tierIndex = MASTERY_TIER_ORDER.indexOf(tier);

  return (
    <div role="img" className="flex w-28 gap-1.5 sm:w-36" aria-label={`Companion mastery: ${MASTERY_TIER_LABELS[tier]}`} title={`Companion mastery: ${MASTERY_TIER_LABELS[tier]}`}>
      {MASTERY_TIER_ORDER.map((masteryTier, index) => (
        <span
          key={masteryTier}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${index <= tierIndex ? TIER_COLORS[masteryTier] : 'bg-[var(--pro-border)]'}`}
        />
      ))}
    </div>
  );
}
