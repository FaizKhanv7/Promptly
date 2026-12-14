import { Link } from 'react-router-dom';
import { Check, Crown, KeyRound, Lock, Swords } from 'lucide-react';
import { useArena } from '../../arena/ArenaContext';
import { ENEMIES } from '../../arena/data/enemies';
import { ROLE_INFO, SPECIES_BY_ID, STARTER_IDS, petDisplayName, stageOf, xpForLevel, MAX_PET_LEVEL } from '../../arena/data/pets';
import { TOPICS, ZONES } from '../../arena/data/topics';
import { canElite, unlockHint } from '../../arena/lib/unlock';
import { regionLock } from '../../arena/lib/knowledge';
import { useLearned } from '../../arena/useLearned';
import PetArt from '../../arena/art/PetArt';
import MonsterArt from '../../arena/art/MonsterArt';
import TrainerArt from '../../arena/art/TrainerArt';
import { Bar, Card, Chip, btnPrimary, btnSecondary } from '../../arena/ui';
import Overworld from '../../arena/world/Overworld';
import type { ZoneId } from '../../arena/types';

export function StarterPicker() {
  const { chooseStarter } = useArena();
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-deep">Welcome, explorer</p>
      <h2 className="mt-1 text-2xl font-bold text-ink">Choose your first partner</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#615448]">
        The Fracture shattered this dimension and corrupted everything living in it. Answer questions to charge your abilities, beat the drifters, and rescue creatures who fight beside you. You can
        collect the others later.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {STARTER_IDS.map((id) => {
          const s = SPECIES_BY_ID[id];
          return (
            <div key={id} className="flex flex-col items-center rounded-2xl border border-black/10 bg-surface-inset p-4 text-center">
              <PetArt speciesId={id} size={120} />
              <h3 className="mt-2 text-lg font-bold text-ink">{s.name}</h3>
              <div className="mt-1 flex gap-1.5">
                <Chip>{ROLE_INFO[s.role].label}</Chip>
                <Chip color="#136E37" bg="#DDFBE8">
                  {TOPICS[s.topic].label}
                </Chip>
              </div>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-[#615448]">{ROLE_INFO[s.role].assist}</p>
              <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={() => chooseStarter(id)} aria-label={`Choose ${s.name} as your partner`}>
                Choose {s.name}
              </button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/** A numbered table of contents for the List tab: every fight with its status, plus the other sections. */
function ListIndex({ basics }: { basics: typeof ENEMIES }) {
  const { save } = useArena();
  const learned = useLearned();
  const clearedCount = basics.filter((e) => save.cleared.includes(e.id)).length;
  const sections: { id: string; label: string }[] = [
    { id: 'zone-basics', label: 'Drifters' },
    { id: 'quest-log', label: 'Quest log' },
    { id: 'zones-soon', label: 'More zones' },
  ];
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="arena-index" className="text-xl font-bold text-ink">
            Index
          </h2>
          <p className="text-sm text-[#615448]">
            {clearedCount} of {basics.length} fights cleared. Pick an entry to jump to it.
          </p>
        </div>
        <nav aria-label="Jump to a section" className="flex flex-wrap gap-1.5">
          {sections.map((s) => (
            <button key={s.id} type="button" onClick={() => jumpTo(s.id)} className="rounded-full border border-black/10 bg-surface-inset px-3 py-1 text-xs font-bold text-ink hover:bg-[#DDFBE8]">
              {s.label}
            </button>
          ))}
        </nav>
      </div>
      <ol aria-labelledby="arena-index" className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {basics.map((enemy, i) => {
          const locked = unlockHint(enemy, save.cleared);
          const cleared = save.cleared.includes(enemy.id);
          return (
            <li key={enemy.id}>
              <button
                type="button"
                onClick={() => jumpTo(`enemy-${enemy.id}`)}
                className="group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-[#F6FCF8] focus-visible:bg-[#F6FCF8]"
              >
                <span className="w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-[#615448]">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink group-hover:underline">{enemy.name}</span>
                {enemy.kind === 'boss' && (
                  <Chip color="#4F443D" bg="#EDE8E4">
                    Boss
                  </Chip>
                )}
                {enemy.kind === 'miniboss' && (
                  <Chip color="#0F5230" bg="#EBDFF7">
                    Mini-boss
                  </Chip>
                )}
                {cleared ? (
                  <span className="inline-flex w-16 shrink-0 items-center justify-end gap-1 text-xs font-bold text-brand-deep">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> Cleared
                  </span>
                ) : locked ? (
                  <span className="inline-flex w-16 shrink-0 items-center justify-end gap-1 text-xs font-bold text-[#615448]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Locked
                  </span>
                ) : regionLock(enemy.id, learned) ? (
                  <span className="inline-flex w-16 shrink-0 items-center justify-end gap-1 text-xs font-bold text-[#615448]" title={regionLock(enemy.id, learned) ?? undefined}>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Book
                  </span>
                ) : (
                  <span className="w-16 shrink-0 text-right text-xs font-bold text-brand-deep">Ready</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export function ListView() {
  const { save, trainer, activePet } = useArena();
  const learned = useLearned();

  const species = activePet ? SPECIES_BY_ID[activePet.speciesId] : null;
  const basics = ENEMIES.filter((e) => e.zone === 'basics');
  const allKeys = Object.keys(ZONES).length;

  return (
    <div className="space-y-8">
      <ListIndex basics={basics} />

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="flex items-center gap-4 p-5">
          <TrainerArt equipped={save.equipped} size={92} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#615448]">Explorer</p>
            <p className="text-xl font-bold text-ink">Level {trainer.level}</p>
            <div className="mt-2">
              <Bar value={trainer.needed ? trainer.into : 1} max={trainer.needed || 1} color="#188F46" label="Explorer experience" />
            </div>
            <p className="mt-1 text-xs text-[#615448]">{trainer.needed ? `${trainer.into} / ${trainer.needed} XP to next level` : 'Max level'}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
              <KeyRound className="h-4 w-4 text-brand-deep" aria-hidden="true" />
              Power Cores {save.keys.length} / {allKeys}
            </p>
          </div>
        </Card>

        {activePet && species && (
          <Card className="flex items-center gap-4 p-5">
            <PetArt speciesId={activePet.speciesId} stage={stageOf(activePet.level)} shiny={activePet.shiny} size={110} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#615448]">Partner</p>
              <p className="text-xl font-bold text-ink">{petDisplayName(activePet)}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Chip>{ROLE_INFO[species.role].label}</Chip>
                <Chip color="#136E37" bg="#DDFBE8">
                  Lv {activePet.level}
                </Chip>
                {activePet.shiny && (
                  <Chip color="#136E37" bg="#DDFBE8">
                    Shiny
                  </Chip>
                )}
              </div>
              <div className="mt-2">
                <Bar
                  value={activePet.level >= MAX_PET_LEVEL ? 1 : activePet.xp}
                  max={activePet.level >= MAX_PET_LEVEL ? 1 : xpForLevel(activePet.level)}
                  color="#1FB85A"
                  label="Partner experience"
                />
              </div>
              <Link to="/arena/pets" className="mt-2 inline-block text-sm font-semibold text-brand-deep underline underline-offset-2">
                Change partner
              </Link>
            </div>
          </Card>
        )}
      </div>

      <section aria-labelledby="zone-basics">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="zone-basics" className="text-2xl font-bold text-ink">
              {ZONES.basics.name}
            </h2>
            <p className="text-sm text-[#615448]">{ZONES.basics.blurb}</p>
          </div>
          <Link to={`/modules/${ZONES.basics.moduleId}`} className="text-sm font-semibold text-brand-deep underline underline-offset-2">
            Study the AI Fundamentals module
          </Link>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {basics.map((enemy) => {
            const locked = unlockHint(enemy, save.cleared);
            const cleared = save.cleared.includes(enemy.id);
            const rescue = enemy.rescueSpeciesId ? SPECIES_BY_ID[enemy.rescueSpeciesId] : null;
            const rescueOwned = rescue ? save.pets.some((p) => p.speciesId === rescue.id) : false;
            const big = enemy.kind !== 'regular';
            return (
              <li key={enemy.id} id={`enemy-${enemy.id}`} className={`scroll-mt-4 outline-none ${big ? 'sm:col-span-2' : ''}`}>
                <Card className={`flex h-full items-center gap-4 p-4 ${locked ? 'opacity-70' : ''}`}>
                  <div className="shrink-0">
                    <div className={locked ? 'grayscale' : ''}>
                      <MonsterArt enemyId={enemy.id} size={big ? 120 : 96} />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-ink">{enemy.name}</h3>
                      {enemy.kind === 'boss' && (
                        <Chip color="#4F443D" bg="#EDE8E4">
                          Boss
                        </Chip>
                      )}
                      {enemy.kind === 'miniboss' && (
                        <Chip color="#0F5230" bg="#EBDFF7">
                          Mini-boss
                        </Chip>
                      )}
                      {cleared && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-deep">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" /> Cleared
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-[#615448]">{enemy.tagline}</p>
                    <p className="mt-1 text-xs text-[#615448]">
                      Weak to: <span className="font-semibold text-ink">{TOPICS[enemy.weakness].label}</span>
                      {enemy.gimmick && (
                        <>
                          {' '}
                          · <span className="font-semibold text-ink">{enemy.gimmick}</span>
                        </>
                      )}
                    </p>
                    {rescue && !rescueOwned && (
                      <p className="mt-1 text-xs font-semibold text-brand-deep">Beat it to rescue a pet.</p>
                    )}
                    {rescue && rescueOwned && <p className="mt-1 text-xs text-brand-deep">You have {rescue.name}.</p>}
                    {enemy.dropItemId && !cleared && <p className="mt-1 text-xs font-semibold text-brand-deep">First win drops a hat you can’t buy and a Power Core.</p>}

                    <div className="mt-3">
                      {locked ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#615448]">
                          <Lock className="h-4 w-4" aria-hidden="true" /> {locked}
                        </span>
                      ) : (
                        <span className="flex flex-wrap items-center gap-2">
                          <Link to={`/arena/battle/${enemy.id}`} className={cleared ? btnSecondary : btnPrimary}>
                            <Swords className="h-4 w-4" aria-hidden="true" />
                            {cleared ? 'Fight again' : 'Battle'}
                          </Link>
                          {regionLock(enemy.id, learned) && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#615448]">
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Spellbook locked: {regionLock(enemy.id, learned)}
                            </span>
                          )}
                          {canElite(enemy, save.cleared) && (
                            <Link to={`/arena/battle/${enemy.id}?elite=1`} className={btnPrimary}>
                              <Crown className="h-4 w-4" aria-hidden="true" />
                              {save.elitesCleared.includes(enemy.id) ? 'Elite again' : 'Elite'}
                            </Link>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="zones-soon">
        <h2 id="zones-soon" className="mb-3 text-lg font-bold text-ink">
          More zones on the way
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {(['prompting', 'hood', 'safety'] as ZoneId[]).map((z) => (
            <li key={z} className="rounded-2xl border-2 border-dashed border-ink/30 bg-[#FFFFFF]/60 p-4">
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#615448]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> {ZONES[z].name}
              </p>
              <p className="mt-1 text-xs text-[#615448]">{ZONES[z].blurb}</p>
              <p className="mt-2 text-xs font-semibold text-ink">Boss: {ZONES[z].boss}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function ArenaHub() {
  const { save } = useArena();
  if (save.pets.length === 0) {
    return (
      <div className="h-full overflow-y-auto bg-surface px-4 pb-16 pt-6 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <StarterPicker />
        </div>
      </div>
    );
  }
  return <Overworld />;
}
