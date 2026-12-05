import { Check, Coins, ScrollText } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { QUESTS } from '../data/quests';
import { Card } from '../ui';

export default function QuestLog() {
  const { save } = useArena();
  const claimedCount = save.questsClaimed.length;

  return (
    <Card className="p-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-ink">
        <ScrollText className="h-4 w-4 text-brand-deep" aria-hidden="true" />
        Quest log
        <span className="ml-auto text-xs font-semibold text-[#615448]">
          {claimedCount} / {QUESTS.length} done
        </span>
      </h2>
      <ul className="mt-3 space-y-3">
        {QUESTS.map((q) => {
          const p = q.progress(save);
          const claimed = save.questsClaimed.includes(q.id);
          return (
            <li key={q.id} className={claimed ? 'opacity-60' : ''}>
              <div className="flex items-start gap-2">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    claimed ? 'border-brand-deep bg-[#DDFBE8]' : p.done ? 'border-brand-deep bg-[#DDFBE8]' : 'border-ink/40 bg-surface'
                  }`}
                  aria-hidden="true"
                >
                  {(claimed || p.done) && <Check className={`h-3 w-3 ${claimed ? 'text-brand-deep' : 'text-brand-deep'}`} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-bold text-ink ${claimed ? 'line-through' : ''}`}>{q.title}</p>
                  <p className="text-xs text-[#615448]">{q.blurb}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold">
                    <span className="text-ink">{p.label}</span>
                    <span className="inline-flex items-center gap-1 text-brand-deep">
                      <Coins className="h-3 w-3" aria-hidden="true" /> {q.reward.credits}
                    </span>
                    {claimed && <span className="text-brand-deep">Claimed</span>}
                    {!claimed && p.done && <span className="text-brand-deep">Ready: talk to Pip!</span>}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
