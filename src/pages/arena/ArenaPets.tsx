import { Check, Lock } from 'lucide-react';
import { useArena } from '../../arena/ArenaContext';
import { MAX_PET_LEVEL, RARITY_STYLE, ROLE_INFO, SPECIES, petDisplayName, stageOf, xpForLevel } from '../../arena/data/pets';
import { ELEMENT_STYLE, STAGE_LEVEL, petKit } from '../../arena/data/petMoves';
import { TOPICS, ZONES } from '../../arena/data/topics';
import PetArt from '../../arena/art/PetArt';
import { Bar, Card, Chip, btnPrimary, btnSecondary } from '../../arena/ui';

export default function ArenaPets() {
  const { save, setActivePet } = useArena();
  const discovered = SPECIES.filter((s) => save.pets.some((p) => p.speciesId === s.id)).length;

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-ink">Petdex</h2>
        <p className="mt-1 text-sm text-[#615448]">
          Rescue drifters to collect pets. Your partner fights beside you, grows with every battle, and evolves at levels 3 and 6.
        </p>
        <div className="mt-3 max-w-sm">
          <Bar value={discovered} max={SPECIES.length} color="#188F46" label="Pets discovered" />
          <p className="mt-1 text-xs font-semibold text-[#615448]">
            {discovered} of {SPECIES.length} discovered
          </p>
        </div>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPECIES.map((species) => {
          const pet = save.pets.find((p) => p.speciesId === species.id);
          const rarity = RARITY_STYLE[species.rarity];

          if (!pet) {
            return (
              <li key={species.id}>
                <Card className="flex h-full flex-col items-center p-4 text-center opacity-80">
                  <PetArt speciesId={species.id} silhouette size={104} />
                  <h3 className="mt-2 text-base font-bold text-[#615448]">???</h3>
                  <div className="mt-1">
                    <Chip color={rarity.color} bg={rarity.bg}>
                      {rarity.label}
                    </Chip>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#615448]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    {species.available ? `Rescue it in ${ZONES[species.zone].name}` : `Coming to ${ZONES[species.zone].name}`}
                  </p>
                </Card>
              </li>
            );
          }

          const isActive = save.activePetUid === pet.uid;
          const stage = stageOf(pet.level);
          return (
            <li key={species.id}>
              <Card className={`flex h-full flex-col items-center p-4 text-center ${isActive ? 'ring-4 ring-[#188F46]/50' : ''}`}>
                <PetArt speciesId={species.id} stage={stage} shiny={pet.shiny} size={116} />
                <h3 className="mt-2 text-lg font-bold text-ink">{petDisplayName(pet)}</h3>
                <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                  <Chip color={rarity.color} bg={rarity.bg}>
                    {rarity.label}
                  </Chip>
                  <Chip>{ROLE_INFO[species.role].label}</Chip>
                  <Chip color="#136E37" bg="#DDFBE8">
                    Lv {pet.level}
                  </Chip>
                  {pet.shiny && (
                    <Chip color="#136E37" bg="#DDFBE8">
                      Shiny
                    </Chip>
                  )}
                </div>

                <div className="mt-3 w-full">
                  <Bar
                    value={pet.level >= MAX_PET_LEVEL ? 1 : pet.xp}
                    max={pet.level >= MAX_PET_LEVEL ? 1 : xpForLevel(pet.level)}
                    color="#1FB85A"
                    label={`${species.name} experience`}
                  />
                  <p className="mt-1 text-xs text-[#615448]">{pet.level >= MAX_PET_LEVEL ? 'Max level' : `${pet.xp} / ${xpForLevel(pet.level)} XP`}</p>
                </div>

                <ol className="mt-3 flex flex-wrap justify-center gap-1 text-[11px] font-semibold" aria-label="Evolution stages">
                  {species.stages.map((name, i) => (
                    <li key={name} className={`rounded-full px-2 py-0.5 ${i === stage ? 'bg-[#241814] text-[#FFFFFF]' : i < stage ? 'bg-[#DDFBE8] text-brand-deep' : 'bg-surface-inset text-[#8C7C6D]'}`}>
                      {name}
                    </li>
                  ))}
                </ol>

                <p className="mt-3 text-xs leading-relaxed text-ink">{ROLE_INFO[species.role].assist}</p>
                <PetMoveList speciesId={pet.speciesId} level={pet.level} />
                <p className="mt-1 text-xs text-[#615448]">Bonus damage on: {TOPICS[species.topic].label}</p>
                <p className="mt-2 flex-1 text-xs italic leading-relaxed text-[#615448]">{species.fact}</p>

                <button
                  type="button"
                  className={`${isActive ? btnSecondary : btnPrimary} mt-4 w-full`}
                  aria-pressed={isActive}
                  disabled={isActive}
                  onClick={() => setActivePet(pet.uid)}
                >
                  {isActive ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" /> Current partner
                    </>
                  ) : (
                    `Make ${species.name} my partner`
                  )}
                </button>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The pet's moves in battle: what it knows now, and what its next forms unlock. */
function PetMoveList({ speciesId, level }: { speciesId: string; level: number }) {
  const kit = petKit(speciesId, level);
  if (!kit) return null;
  return (
    <div className="mt-2 w-full text-left text-xs">
      <p className="font-semibold text-ink">
        {kit.maxHp} health · {ELEMENT_STYLE[kit.element].label}
      </p>
      <ul className="mt-1 space-y-0.5 text-[#615448]">
        {[...kit.moves, ...kit.locked].map((m) => (
          <li key={m.id} className={m.stage > kit.stage ? 'opacity-60' : ''}>
            <span className="font-semibold text-ink">{m.name}</span>
            {m.kind === 'attack' ? ` · ${m.power} damage` : m.kind === 'heal' ? ` · heals ${m.power}` : m.kind === 'shield' ? ' · shield' : ' · hint'}
            {m.stage > kit.stage ? ` · unlocks at level ${STAGE_LEVEL[m.stage]}` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}
