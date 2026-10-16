import { MASTERY_TIER_LABELS, MASTERY_TIER_ORDER, type CompanionMasteryTier } from '../lib/companion';

const TIER_COLORS: Record<CompanionMasteryTier, string> = {
  untrained: 'bg-[#454744]',
  learning: 'bg-[#4FB174]',
  competent: 'bg-[#62D990]',
  mastered: 'bg-[#8DF2B4]',
};

/** A deliberately minimal mastery signal for the private training workspace. */
export default function CompanionMasteryMeter({ tier }: { tier: CompanionMasteryTier }) {
  const tierIndex = MASTERY_TIER_ORDER.indexOf(tier);

  return (
    <div className="flex w-28 gap-1.5 sm:w-36" aria-label={`Companion mastery: ${MASTERY_TIER_LABELS[tier]}`} title={`Companion mastery: ${MASTERY_TIER_LABELS[tier]}`}>
      {MASTERY_TIER_ORDER.map((masteryTier, index) => (
        <span
          key={masteryTier}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${index <= tierIndex ? TIER_COLORS[masteryTier] : 'bg-[#30312F]'}`}
        />
      ))}
    </div>
  );
}
