import type { OwnedPet, PetRole, PetSpecies, Rarity } from '../types';

// Twelve species across the four planned zones. Only the Basics three are
// obtainable right now (`available`); the rest show up in the Petdex as
// silhouettes so players can see what's coming.

export const SPECIES: PetSpecies[] = [
  // Basics
  {
    id: 'bitbug',
    name: 'Bitbug',
    stages: ['Bitbug', 'Byte Beetle', 'Gigabeast'],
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
    name: 'Datapup',
    stages: ['Datapup', 'Training Hound', 'Model Mastiff'],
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
    name: 'Neuron Newt',
    stages: ['Neuron Newt', 'Synapse Salamander', 'Cortex Dragonet'],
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
  { id: 'format-ferret', name: 'Format Ferret', stages: ['Format Ferret', 'List Ferret', 'Table Ferret'], zone: 'prompting', rarity: 'common', role: 'damage', topic: 'tools', fact: 'Asking for a format gets you a tidier answer.', color: '#B88A5E', accent: '#317F4F', available: false },
  { id: 'role-chameleon', name: 'Role Chameleon', stages: ['Role Chameleon', 'Costume Chameleon', 'Costume Master'], zone: 'prompting', rarity: 'uncommon', role: 'hint', topic: 'tools', fact: 'Giving a model a role can shape its answer.', color: '#57BD7E', accent: '#8A5BB8', available: false },
  { id: 'step-snail', name: 'Step-by-Step Snail', stages: ['Step Snail', 'Numbered Snail', 'Logic Snail'], zone: 'prompting', rarity: 'rare', role: 'hint', topic: 'tools', fact: 'Asking a model to work step by step can help on multi-step problems.', color: '#C9A66B', accent: '#317F4F', available: false },
  // Under the Hood
  { id: 'embed-moth', name: 'Embed Moth', stages: ['Embed Moth', 'Cluster Moth', 'Meaning Moth'], zone: 'hood', rarity: 'uncommon', role: 'damage', topic: 'fundamentals', fact: 'Embeddings place similar meanings near each other.', color: '#9B8AC4', accent: '#E0A93B', available: false },
  { id: 'rag-raccoon', name: 'RAG Raccoon', stages: ['RAG Raccoon', 'Library Raccoon', 'Archive Raccoon'], zone: 'hood', rarity: 'rare', role: 'hint', topic: 'fundamentals', fact: 'Retrieval lets a model look things up before it answers.', color: '#8C8C94', accent: '#317F4F', available: false },
  { id: 'attention-axolotl', name: 'Attention Axolotl', stages: ['Attention Axolotl', 'Focus Axolotl', 'Transformer Axolotl'], zone: 'hood', rarity: 'epic', role: 'tank', topic: 'fundamentals', fact: 'Attention helps a model weigh which words matter most.', color: '#E6A0B8', accent: '#F2C94C', available: false },
  // Safety
  { id: 'privacy-pangolin', name: 'Privacy Pangolin', stages: ['Privacy Pangolin', 'Shield Pangolin', 'Vault Pangolin'], zone: 'safety', rarity: 'uncommon', role: 'tank', topic: 'ethics', fact: 'Think twice before sharing personal data with any tool.', color: '#A89078', accent: '#317F4F', available: false },
  { id: 'source-sloth', name: 'Source Sloth', stages: ['Source Sloth', 'Citation Sloth', 'Fact-check Sloth'], zone: 'safety', rarity: 'epic', role: 'healer', topic: 'ethics', fact: 'Always ask where a claim came from.', color: '#68C08A', accent: '#C7925B', available: false },
  { id: 'guardrail-griffin', name: 'Guardrail Griffin', stages: ['Guardrail Griffin', 'Shield Griffin', 'Aegis Griffin'], zone: 'safety', rarity: 'legendary', role: 'tank', topic: 'ethics', fact: 'Guardrails limit what an AI system will do.', color: '#D9B86A', accent: '#8A5BB8', available: false },
];

export const SPECIES_BY_ID: Record<string, PetSpecies> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export const STARTER_IDS = ['bitbug', 'datapup', 'neuron-newt'];

export const ROLE_INFO: Record<PetRole, { label: string; assist: string }> = {
  damage: { label: 'Damage', assist: 'Every 3 right answers: a free bonus attack.' },
  tank: { label: 'Tank', assist: 'Takes 25% less damage, and every 3 right answers raise a shield that blocks the next hit.' },
  healer: { label: 'Healer', assist: 'Every 3 right answers: heals you.' },
  hint: { label: 'Hint-giver', assist: 'Once per battle, cross out two wrong answers.' },
};

export const RARITY_STYLE: Record<Rarity, { label: string; color: string; bg: string }> = {
  common: { label: 'Common', color: '#6B5F54', bg: '#F3F4F6' },
  uncommon: { label: 'Uncommon', color: '#237A44', bg: '#CDF7DD' },
  rare: { label: 'Rare', color: '#299151', bg: '#DCF8E7' },
  epic: { label: 'Epic', color: '#6B3FA0', bg: '#EBDFF7' },
  legendary: { label: 'Legendary', color: '#9A6A00', bg: '#FBEBC0' },
};

export const MAX_PET_LEVEL = 10;
export const xpForLevel = (level: number) => 20 + level * 10;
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
