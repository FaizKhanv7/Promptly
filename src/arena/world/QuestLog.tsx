import { Check, Coins, ScrollText } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { QUESTS } from '../data/quests';
import { Card } from '../ui';

export default function QuestLog() {
  const { save } = useArena();
  const claimedCount = save.questsClaimed.length;

  return (
    <Card className="p-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-[#2e222f]">
        <ScrollText className="h-4 w-4 text-[#0b5e65]" aria-hidden="true" />
        Quest log
        <span className="ml-auto text-xs font-semibold text-[#625565]">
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
                    claimed ? 'border-[#0b5e65] bg-[#D7FBF3]' : p.done ? 'border-[#9A6A00] bg-[#FBEBC0]' : 'border-[#2e222f]/40 bg-[#FFFFFF]'
                  }`}
                  aria-hidden="true"
                >
                  {(claimed || p.done) && <Check className={`h-3 w-3 ${claimed ? 'text-[#0b5e65]' : 'text-[#9A6A00]'}`} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-bold text-[#2e222f] ${claimed ? 'line-through' : ''}`}>{q.title}</p>
                  <p className="text-xs text-[#625565]">{q.blurb}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold">
                    <span className="text-[#2e222f]">{p.label}</span>
                    <span className="inline-flex items-center gap-1 text-[#8C5A00]">
                      <Coins className="h-3 w-3" aria-hidden="true" /> {q.reward.credits}
                    </span>
                    {claimed && <span className="text-[#0b5e65]">Claimed</span>}
                    {!claimed && p.done && <span className="text-[#9A6A00]">Ready: talk to Pip!</span>}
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
