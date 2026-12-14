// The partner pet as it walks around the map and the Library. A 4-direction sheet dropped into assets/pets/ (named for
// the form, e.g. blazemane.png) walks in all four directions; without one, the built-in side view is mirrored to face
// the way it last went left or right. Built-in pets now have front/back/side rows too.

import { SPECIES_BY_ID, stageOf } from '../data/pets';
import { dropin } from '../lib/dropins';
import { SPRITES_ON } from '../sprites/flag';
import { TILE } from '../sprites/scale';
import type { OwnedPet } from '../types';
import type { Dir } from '../world/map';
import PetArt from './PetArt';
import { DropWalker } from './SheetSprite';

export default function WorldPet({ pet, T, facing, side, moving }: { pet: OwnedPet; T: number; facing: Dir; side: 'left' | 'right'; moving: boolean }) {
  const species = SPECIES_BY_ID[pet.speciesId];
  const stage = stageOf(pet.level);
  const builtIn = <PetArt speciesId={pet.speciesId} stage={stage} shiny={pet.shiny} size={SPRITES_ON ? T * 1.5 : T * 1.15} variant="world" facing={facing} moving={moving} flip={side === 'left'} pixelScale={T / TILE} />;
  const drop = SPRITES_ON ? dropin('pets', species?.stages[stage] ?? '', `${pet.speciesId}-${stage}`, `${pet.speciesId}_${stage}`, species?.name ?? '', pet.speciesId) : null;
  if (!drop) return builtIn;
  return <DropWalker drop={drop} facing={facing} moving={moving} height={T * 1.1} w={T * 1.5} h={T * 1.5} fallback={builtIn} label={species?.stages[stage]} />;
}
