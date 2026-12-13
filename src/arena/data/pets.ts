import type { OwnedPet, PetRole, PetSpecies, Rarity } from '../types';

// Six pets, each with three evolution stages (the art lives in art-src/pets and is cut by scripts/pets/build_pets.py). A pet is its first form
// at levels 1-2, its second at 3-5 and its final form from level 6. Ids stay stable because saves store them.

export const SPECIES: PetSpecies[] = [
  // Basics
  {
    id: 'bitbug',
    name: 'Glimbug',
    stages: ['Glimbug', 'Glowbeetle', 'Lumenback'],
    zone: 'basics',
    rarity: 'common',
    role: 'damage',
    topic: 'fundamentals',
    fact: 'Computers store everything as bits: tiny on/off switches written as 1s and 0s.',
    color: '#42AF6C',
    accent: '#E0A93B',
    available: true,
  },
  {
    id: 'datapup',
    name: 'Cinderpup',
    stages: ['Cinderpup', 'Emberhound', 'Blazemane'],
    zone: 'basics',
    rarity: 'common',
    role: 'tank',
    topic: 'ethics',
    fact: 'A model learns from training data, the examples it is shown.',
    color: '#C7925B',
    accent: '#317F4F',
    available: true,
  },
  {
    id: 'neuron-newt',
    name: 'Voltnewt',
    stages: ['Voltnewt', 'Arcmander', 'Stormdrake'],
    zone: 'basics',
    rarity: 'uncommon',
    role: 'damage',
    topic: 'tools',
    fact: 'Neural networks are loosely inspired by brain neurons, and today’s language models are built from them.',
    color: '#5BA6A0',
    accent: '#F2C94C',
    available: true,
  },
  // Prompting
  { id: 'format-ferret', name: 'Prismferret', stages: ['Prismferret', 'Shardferret', 'Geodeferret'], zone: 'basics', rarity: 'common', role: 'damage', topic: 'tools', fact: 'Asking for a format gets you a tidier answer.', color: '#B88A5E', accent: '#317F4F', available: true },
  { id: 'role-chameleon', name: 'Shiftling', stages: ['Shiftling', 'Phasecrawler', 'Mirageclaw'], zone: 'basics', rarity: 'uncommon', role: 'hint', topic: 'tools', fact: 'Giving a model a role can shape its answer.', color: '#57BD7E', accent: '#8A5BB8', available: true },
  { id: 'step-snail', name: 'Orbsnail', stages: ['Orbsnail', 'Moonsnail', 'Starshell'], zone: 'basics', rarity: 'rare', role: 'hint', topic: 'tools', fact: 'Asking a model to work step by step can help on multi-step problems.', color: '#C9A66B', accent: '#317F4F', available: true },
];

export const SPECIES_BY_ID: Record<string, PetSpecies> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export const STARTER_IDS = ['bitbug', 'datapup', 'neuron-newt'];

export const ROLE_INFO: Record<PetRole, { label: string; assist: string }> = {
  damage: { label: 'Damage', assist: 'Fights beside you. Evolves into a quick follow-up attack, then a heavy signature attack.' },
  tank: { label: 'Tank', assist: 'The toughest partner: draws every other hit away from you, and evolves a shield that blocks the next one.' },
  healer: { label: 'Healer', assist: 'Fights beside you, and evolves a move that mends your health.' },
  hint: { label: 'Hint-giver', assist: 'Fights beside you, and evolves a move that crosses out two wrong answers on your next question.' },
};

export const RARITY_STYLE: Record<Rarity, { label: string; color: string; bg: string }> = {
  common: { label: 'Common', color: '#6B5F54', bg: '#F3F4F6' },
  uncommon: { label: 'Uncommon', color: '#237A44', bg: '#CDF7DD' },
  rare: { label: 'Rare', color: '#299151', bg: '#DCF8E7' },
  epic: { label: 'Epic', color: '#6B3FA0', bg: '#EBDFF7' },
  legendary: { label: 'Legendary', color: '#9A6A00', bg: '#FBEBC0' },
};

export const MAX_PET_LEVEL = 10;
export const xpForLevel = (level: number) => 20 + level * 5;
export const stageOf = (level: number): 0 | 1 | 2 => (level >= 6 ? 2 : level >= 3 ? 1 : 0);

export function petDisplayName(pet: OwnedPet): string {
  const species = SPECIES_BY_ID[pet.speciesId];
  return species ? species.stages[stageOf(pet.level)] : 'Unknown';
}

/** Adds XP to a pet and handles level-ups. Returns the updated pet and whether it evolved. */
export function addPetXp(pet: OwnedPet, amount: number): { pet: OwnedPet; leveledUp: boolean; evolved: boolean } {
  let { level, xp } = pet;
  const before = stageOf(level);
  const startLevel = level;
  xp += amount;
  while (level < MAX_PET_LEVEL && xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
  }
  if (level >= MAX_PET_LEVEL) xp = 0;
  return {
    pet: { ...pet, level, xp },
    leveledUp: level > startLevel,
    evolved: stageOf(level) > before,
  };
}

export function trainerLevel(xp: number): { level: number; into: number; needed: number } {
  const thresholds = [0, 40, 100, 190, 310, 470, 680, 950];
  let level = 1;
  for (let i = 0; i < thresholds.length; i++) if (xp >= thresholds[i]) level = i + 1;
  const base = thresholds[level - 1];
  const next = thresholds[level];
  return { level, into: xp - base, needed: next ? next - base : 0 };
}
