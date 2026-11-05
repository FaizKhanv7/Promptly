import { useState } from 'react';
import { Check, Coins } from 'lucide-react';
import { useArena } from '../../arena/ArenaContext';
import { SHOP_ITEMS } from '../../arena/data/shop';
import TrainerArt from '../../arena/art/TrainerArt';
import { SPRITES_ON } from '../../arena/sprites/flag';
import { Card, btnPrimary, btnSecondary } from '../../arena/ui';
import type { Equipped, ShopSlot } from '../../arena/types';

const SLOTS: { slot: ShopSlot; title: string }[] = [
  { slot: 'hat', title: 'Headgear' },
  { slot: 'robe', title: 'Jackets' },
  { slot: 'wand', title: 'Cursor glows' },
];

export default function ArenaShop() {
  const { save, buy, equip } = useArena();
  const [preview, setPreview] = useState<Partial<Equipped>>({});
  const [message, setMessage] = useState('');

  const shown: Equipped = { ...save.equipped, ...preview };

  // The sprite explorer has no layered outfits yet, so nothing here would show
  // in game. Items people already own stay in their save for when it does.
  if (SPRITES_ON) {
    return (
      <Card className="mx-auto flex max-w-md flex-col items-center p-6 text-center">
        <TrainerArt equipped={shown} size={150} />
        <h2 className="mt-3 text-xl font-extrabold text-[#2e222f]">The trader’s stock is on its way</h2>
        <p className="mt-2 text-sm text-[#2e222f]">New outfits are still crossing the rifts. Your credits and everything you own are safe until they arrive.</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FBEBC0] px-3 py-1 text-sm font-bold text-[#6B4B00]">
          <Coins className="h-4 w-4" aria-hidden="true" /> {save.credits} credits
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <Card className="flex h-fit flex-col items-center p-5 lg:sticky lg:top-28">
        <TrainerArt equipped={shown} size={150} />
        <p className="mt-2 text-sm font-semibold text-[#2e222f]">{Object.keys(preview).length > 0 ? 'Previewing' : 'Your look'}</p>
        <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#FBEBC0] px-3 py-1 text-sm font-bold text-[#6B4B00]">
          <Coins className="h-4 w-4" aria-hidden="true" /> {save.credits} credits
        </p>
        {Object.keys(preview).length > 0 && (
          <button type="button" className={`${btnSecondary} mt-3 w-full`} onClick={() => setPreview({})}>
            Reset preview
          </button>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {message}
        </p>
      </Card>

      <div className="space-y-8">
        <p className="text-sm text-[#625565]">
          Everything here is cosmetic. Earn credits from battles and chests. There are no purchases with real money, ever.
        </p>
        {SLOTS.map(({ slot, title }) => (
          <section key={slot} aria-labelledby={`shop-${slot}`}>
            <h2 id={`shop-${slot}`} className="mb-3 text-xl font-bold text-[#2e222f]">
              {title}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {SHOP_ITEMS.filter((i) => i.slot === slot).map((item) => {
                const owned = save.owned.includes(item.id);
                const equipped = save.equipped[slot] === item.id;
                const affordable = save.credits >= item.price;
                return (
                  <li key={item.id}>
                    <Card className="flex h-full flex-col p-4">
                      <div className="flex items-center gap-3">
                        <span className="h-9 w-9 shrink-0 rounded-full border-2 border-[#2e222f]" style={{ background: item.color }} aria-hidden="true" />
                        <div>
                          <h3 className="text-base font-bold text-[#2e222f]">{item.name}</h3>
                          <p className="text-xs font-semibold text-[#625565]">
                            {item.dropOnly ? 'Boss reward' : item.price === 0 ? 'Free' : `${item.price} credits`}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {owned ? (
                          <button
                            type="button"
                            className={equipped ? btnSecondary : btnPrimary}
                            disabled={equipped && !preview[slot]}
                            aria-pressed={equipped}
                            onClick={() => {
                              equip(item.id);
                              setPreview((p) => {
                                const next = { ...p };
                                delete next[slot];
                                return next;
                              });
                              setMessage(`${item.name} equipped.`);
                            }}
                          >
                            {equipped ? (
                              <>
                                <Check className="h-4 w-4" aria-hidden="true" /> Equipped
                              </>
                            ) : (
                              'Equip'
                            )}
                          </button>
                        ) : item.dropOnly ? (
                          <span className="text-xs font-semibold text-[#9A6A00]">Defeat the Breach Warden to unlock.</span>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={btnPrimary}
                              disabled={!affordable}
                              onClick={() => {
                                if (buy(item.id)) setMessage(`Bought ${item.name}.`);
                              }}
                            >
                              Buy
                            </button>
                            <button type="button" className={btnSecondary} onClick={() => setPreview((p) => ({ ...p, [slot]: item.id }))}>
                              Try on
                            </button>
                            {!affordable && <span className="self-center text-xs font-semibold text-[#8C2F2C]">Need {item.price - save.credits} more</span>}
                          </>
                        )}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
