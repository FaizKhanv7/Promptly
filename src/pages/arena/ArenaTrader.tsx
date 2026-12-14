// The Trader's counter: Health Potions, battle items and five-minute spells, at prices that make you earn them.
// One card per item: what it does, how much it heals or boosts, what it costs, and what you can afford right now.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useArena } from '../../arena/ArenaContext';
import { ITEMS, type ExtraItemId, type ItemId } from '../../arena/data/items';
import { BUFFS, BUFF_MS, FROST_TURNS, POTION, SURGE_MULT, VIGOR_HP, activeBuffs, baseMaxHp, type BuffId } from '../../arena/data/trader';
import { Bar, btnPrimary, btnSecondary } from '../../arena/ui';

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** The one-line number each spell changes, and where it works. */
const SPELL_FACTS: Record<BuffId, { stat: string; where: string }> = {
  surge: { stat: `Spell damage ×${SURGE_MULT}`, where: 'In fights' },
  haste: { stat: 'Walk speed +60%', where: 'On the map' },
  vigor: { stat: `+${VIGOR_HP} health per fight`, where: 'In fights' },
  frost: { stat: `Drifter frozen ${FROST_TURNS} turns`, where: 'In fights' },
};

/** A small pixel bottle in the item's colour. */
function Bottle({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 16 16" className="h-14 w-14 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="1" width="4" height="2" fill="#8B6D4A" />
      <rect x="6" y="3" width="4" height="2" fill="#E9DFC9" />
      <rect x="5" y="5" width="6" height="1" fill="#241814" />
      <rect x="3" y="6" width="10" height="8" fill="#241814" />
      <rect x="4" y="7" width="8" height="6" fill="#E9DFC9" />
      <rect x="4" y="9" width="8" height="4" fill={color} />
      <rect x="5" y="10" width="1" height="2" fill="#FFFFFF" opacity="0.7" />
      <rect x="4" y="14" width="8" height="1" fill="#241814" />
    </svg>
  );
}

export default function ArenaTrader() {
  const { save, trainer, buyGood, drinkPotion } = useArena();
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    const prev = document.title;
    document.title = 'The Trader';
    return () => {
      document.title = prev;
    };
  }, []);

  const max = baseMaxHp(trainer.level);
  const hp = Math.min(max, save.hp ?? max);
  const potions = save.potions ?? 0;
  const credits = save.credits;
  const running = activeBuffs(save.buffs, now);
  const low = hp / max <= 0.3;

  const buy = (id: ItemId | BuffId, name: string) => {
    setMessage(buyGood(id) ? `Bought ${name}.` : `Not enough credits for ${name}.`);
  };
  const drink = () => setMessage(drinkPotion() ? `You feel better: +${Math.min(POTION.heal, max - hp)} health.` : 'Nothing to heal.');

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/arena" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F8549] hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the map
      </Link>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="flex items-end gap-4">
          <img src="/assets/arena/trader.png" alt="The Trader, a bearded merchant in a wide-brimmed hat" draggable={false} className="h-36 w-auto shrink-0 [image-rendering:pixelated]" />
          <div>
          <h1 className="text-2xl font-bold text-ink">The Trader</h1>
          <p className="mt-1 max-w-xl text-sm text-[#615448]">
            Health doesn’t grow back by itself out here. Potions mend you, and every spell lasts {BUFF_MS / 60000} minutes from the moment you buy it. Buy one while it’s still running and the time stacks.
          </p>
          </div>
        </div>
        {/* The wallet: what you can spend and what you're carrying. */}
        <dl className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-2xl border-2 border-[#241814] bg-[#241814] sm:w-[360px]">
          <div className="bg-surface px-3 py-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#615448]">Credits</dt>
            <dd className="text-xl font-bold tabular-nums text-ink" data-trader-credits="">{credits}</dd>
          </div>
          <div className="bg-surface px-3 py-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#615448]">Health</dt>
            <dd className={`text-xl font-bold tabular-nums ${low ? 'text-[#9B2A20]' : 'text-ink'}`}>
              {hp}
              <span className="text-xs text-[#615448]">/{max}</span>
            </dd>
          </div>
          <div className="bg-surface px-3 py-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#615448]">Potions</dt>
            <dd className="text-xl font-bold tabular-nums text-ink">{potions}</dd>
          </div>
        </dl>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>
      {message && <p className="rounded-xl border border-black/10 bg-surface-inset px-3 py-2 text-sm font-semibold text-ink">{message}</p>}

      <section aria-labelledby="trader-heal">
        <h2 id="trader-heal" className="mb-3 text-xl font-bold text-ink">
          Healing
        </h2>
        <article className="rounded-2xl border-2 border-[#241814] bg-surface p-4 shadow-[0_4px_0_rgba(36,24,20,0.25)]" aria-label={POTION.name}>
          <div className="flex flex-wrap items-start gap-4">
            <Bottle color="#D9534F" />
            <div className="min-w-[14rem] flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-ink">{POTION.name}</h3>
                <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-[11px] font-bold text-[#8C2F2C]">+{POTION.heal} health</span>
              </div>
              <p className="mt-1 text-sm text-[#615448]">{POTION.blurb} Drink it here or on the map, or use it from your Items backpack in a fight.</p>
              <div className="mt-3 max-w-sm">
                <Bar value={hp} max={max} color={low ? '#B5382E' : '#D9534F'} label="Your health" height="h-2.5" />
                <p className="mt-1 text-xs font-semibold text-[#615448]">
                  {hp >= max ? 'You’re at full health.' : `One potion takes you from ${hp} to ${Math.min(max, hp + POTION.heal)} health.`} You carry {potions}.
                </p>
              </div>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
              <p className="text-lg font-bold tabular-nums text-ink">{POTION.price} credits</p>
              <div className="flex gap-2">
                <button type="button" className={btnPrimary} disabled={credits < POTION.price} onClick={() => buy('potion', POTION.name)}>
                  Buy
                </button>
                <button type="button" className={btnSecondary} disabled={potions < 1 || hp >= max} onClick={drink}>
                  Drink one
                </button>
              </div>
              {credits < POTION.price && <p className="text-xs font-semibold text-[#8C2F2C]">Need {POTION.price - credits} more credits</p>}
            </div>
          </div>
        </article>
      </section>

      <section aria-labelledby="trader-items">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="trader-items" className="text-xl font-bold text-ink">
            Battle items
          </h2>
          <p className="text-xs font-semibold text-[#615448]">Use them from the backpack in a fight · free, no turn used</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ITEMS.filter((i) => i.id !== 'potion').map((it) => {
            const have = save.items?.[it.id as ExtraItemId] ?? 0;
            const short = credits < it.price;
            return (
              <li key={it.id}>
                <article className="flex h-full flex-col rounded-2xl border-2 border-[#241814] bg-surface p-4 shadow-[0_4px_0_rgba(36,24,20,0.25)]" aria-label={it.name}>
                  <div className="flex items-start gap-3">
                    <Bottle color={it.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-ink">{it.name}</h3>
                        <span className="rounded-full bg-surface-inset px-2 py-0.5 text-[11px] font-bold text-[#615448]">You carry {have}</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-ink">{it.blurb}</p>
                      <p className="text-xs text-[#615448]">{it.long}</p>
                    </div>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <p className="text-base font-bold tabular-nums text-ink">{it.price} credits</p>
                    <div className="flex flex-col items-end gap-1">
                      <button type="button" className={btnPrimary} disabled={short} onClick={() => buy(it.id, it.name)}>
                        Buy
                      </button>
                      {short && <span className="text-xs font-semibold text-[#8C2F2C]">Need {it.price - credits} more</span>}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="trader-spells">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="trader-spells" className="text-xl font-bold text-ink">
            Spells
          </h2>
          <p className="text-xs font-semibold text-[#615448]">
            {BUFF_MS / 60000} minutes each · {running.length === 0 ? 'none running' : `${running.length} running`}
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {BUFFS.map((b) => {
            const left = (save.buffs?.[b.id] ?? 0) - now;
            const short = credits < b.price;
            const facts = SPELL_FACTS[b.id];
            return (
              <li key={b.id}>
                <article className="flex h-full flex-col rounded-2xl border-2 border-[#241814] bg-surface p-4 shadow-[0_4px_0_rgba(36,24,20,0.25)]" aria-label={b.name}>
                  <div className="flex items-start gap-3">
                    <Bottle color={b.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-ink">{b.name}</h3>
                        <span className="rounded-full bg-surface-inset px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#615448]">{facts.where}</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-ink">{facts.stat}</p>
                      <p className="text-xs text-[#615448]">{b.blurb}</p>
                    </div>
                  </div>
                  {left > 0 && (
                    <div className="mt-3">
                      <Bar value={left} max={Math.max(left, BUFF_MS)} color={b.color} label={`${b.name} time left`} height="h-2" />
                      <p className="mt-1 text-xs font-bold tabular-nums text-[#1F8549]">Running · {clock(left)} left</p>
                    </div>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <p className="text-base font-bold tabular-nums text-ink">{b.price} credits</p>
                    <div className="flex flex-col items-end gap-1">
                      <button type="button" className={btnPrimary} disabled={short} onClick={() => buy(b.id, b.name)}>
                        {left > 0 ? `Add ${BUFF_MS / 60000} min` : 'Buy'}
                      </button>
                      {short && <span className="text-xs font-semibold text-[#8C2F2C]">Need {b.price - credits} more</span>}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
