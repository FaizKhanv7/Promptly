// The Trader's counter: Health Potions (the only way to heal) and five-minute spells, at prices that make you earn them.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Coins, FlaskConical, Heart } from 'lucide-react';
import { useArena } from '../../arena/ArenaContext';
import { BUFFS, BUFF_MS, POTION, activeBuffs, baseMaxHp, type BuffId } from '../../arena/data/trader';
import { Card, btnPrimary } from '../../arena/ui';

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function ArenaTrader() {
  const { save, trainer, buyGood, drinkPotion } = useArena();
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const max = baseMaxHp(trainer.level);
  const hp = Math.min(max, save.hp ?? max);
  const running = activeBuffs(save.buffs, now);

  const buy = (id: 'potion' | BuffId, name: string) => {
    setMessage(buyGood(id) ? `Bought ${name}.` : `Not enough credits for ${name}.`);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/arena" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F8549] hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the map
        </Link>
        <p className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#DDFBE8] px-3 py-1 text-sm font-bold text-[#0F5230]">
          <Coins className="h-4 w-4" aria-hidden="true" /> {save.credits} credits
        </p>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-ink">The Trader</h1>
        <p className="mt-1 text-sm text-[#615448]">
          Health doesn’t grow back by itself out here. Potions mend you, and every spell lasts {BUFF_MS / 60000} minutes from the moment you buy it. Buy one while it’s still running and the time stacks.
        </p>
      </div>

      <Card className="flex flex-wrap items-center gap-4 p-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4FBF6] text-[#1B673B]">
          <FlaskConical className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-ink">{POTION.name}</h2>
          <p className="text-xs text-[#615448]">{POTION.blurb}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#615448]">
            <Heart className="h-3.5 w-3.5 text-[#D9534F]" aria-hidden="true" /> You: {hp}/{max} health · {save.potions ?? 0} in your bag
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={btnPrimary} onClick={() => buy('potion', POTION.name)}>
            Buy · {POTION.price}
          </button>
          <button
            type="button"
            className="rounded-xl border border-black/10 px-3 py-2 text-sm font-semibold text-ink hover:bg-black/5 disabled:opacity-45"
            disabled={(save.potions ?? 0) < 1 || hp >= max}
            onClick={() => setMessage(drinkPotion() ? `You feel better: +${POTION.heal} health.` : 'Nothing to heal.')}
          >
            Drink one
          </button>
        </div>
      </Card>

      <section aria-labelledby="trader-spells">
        <h2 id="trader-spells" className="mb-3 text-xl font-bold text-ink">
          Spells
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {BUFFS.map((b) => {
            const left = (save.buffs?.[b.id] ?? 0) - now;
            return (
              <li key={b.id}>
                <Card className="flex h-full flex-col p-4">
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 shrink-0 rounded-full border border-black/10" style={{ background: b.color }} aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-ink">{b.name}</h3>
                      <p className="text-xs text-[#615448]">{b.blurb}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <button type="button" className={btnPrimary} onClick={() => buy(b.id, b.name)}>
                      {left > 0 ? 'Add 5 min' : 'Buy 5 min'} · {b.price}
                    </button>
                    {left > 0 && <span className="text-xs font-bold tabular-nums text-[#1F8549]">Running {clock(left)}</span>}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      {running.length === 0 && <p className="text-xs text-[#8A7660]">No spells running right now.</p>}
      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>
      {message && <p className="text-sm font-semibold text-ink">{message}</p>}
    </div>
  );
}
