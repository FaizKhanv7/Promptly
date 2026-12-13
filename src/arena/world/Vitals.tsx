// Under the player plate on the map: your health (which only potions bring back), the potions in your bag, and any Trader spells still running.

import { useEffect, useState } from 'react';
import { FlaskConical, Heart } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { BUFF_BY_ID, POTION, activeBuffs, baseMaxHp } from '../data/trader';

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Health at or under this share gets a reminder to drink or buy a potion; under CRITICAL it becomes urgent. */
export const LOW_HP = 0.3;
export const CRITICAL_HP = 0.15;

export default function Vitals({ onTrader }: { onTrader: () => void }) {
  const { save, trainer, drinkPotion } = useArena();
  const [now, setNow] = useState(() => Date.now());
  const running = activeBuffs(save.buffs, now);

  // A once-a-second clock, only while a spell is running.
  useEffect(() => {
    if (running.length === 0) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running.length]);

  const max = baseMaxHp(trainer.level);
  const hp = Math.min(max, save.hp ?? max);
  const potions = save.potions ?? 0;
  const low = hp / max <= LOW_HP;
  const critical = hp / max < CRITICAL_HP;
  const full = hp >= max;

  return (
    <div className="pointer-events-auto rounded-2xl border border-black/10 bg-white p-2.5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
      <div className="flex items-center gap-2">
        <Heart className={`h-4 w-4 shrink-0 ${low ? 'text-[#C0392B]' : 'text-[#D9534F]'}`} aria-hidden="true" />
        <div className="h-3 flex-1 overflow-hidden rounded-full border border-black/10 bg-[#F1E4E1]" role="progressbar" aria-label="Health" aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}>
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(hp / max) * 100}%`, background: low ? 'linear-gradient(180deg,#E5584B,#B8352A)' : 'linear-gradient(180deg,#F2766B,#D9534F)' }} />
        </div>
        <span className="w-14 text-right text-[11px] font-bold tabular-nums text-[#615448]">
          {hp}/{max}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => drinkPotion()}
          disabled={potions < 1 || full}
          title={full ? 'Already at full health' : potions < 1 ? 'No potions. The Trader sells them' : `Drink a potion: +${POTION.heal} health`}
          className="flex items-center gap-1.5 rounded-lg border border-black/10 bg-[#F4FBF6] px-2 py-1 text-xs font-bold text-[#1B673B] hover:bg-[#DEFBE9] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Potion ×{potions}
        </button>
        {low && potions < 1 && (
          <button type="button" onClick={onTrader} className="rounded-lg border border-black/10 bg-[#FFF4DC] px-2 py-1 text-xs font-bold text-[#7A4A0E] hover:bg-[#FBE7B0]">
            Visit the Trader
          </button>
        )}
      </div>
      {low && (
        <p role={critical ? 'alert' : 'status'} className={`mt-2 rounded-lg border px-2 py-1.5 text-[11px] font-semibold leading-snug ${critical ? 'border-[#B5382E] bg-[#FBE3DF] text-[#7E231B]' : 'border-[#D9A23B] bg-[#FFF6E2] text-[#6B4410]'}`}>
          {critical ? 'Badly hurt: don’t start a fight like this. ' : 'Health low. '}
          {potions > 0
            ? `Drink a potion (+${POTION.heal}) before your next fight.`
            : `Health only comes back with potions. The Trader on Waystation Deck sells them for ${POTION.price} credits.`}
        </p>
      )}
      {running.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Spells running">
          {running.map((id) => (
            <li key={id} className="rounded-full border border-black/10 px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: BUFF_BY_ID[id].color }}>
              {BUFF_BY_ID[id].name} {clock((save.buffs?.[id] ?? 0) - now)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
