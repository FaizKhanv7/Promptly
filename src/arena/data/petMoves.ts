import { SPECIES_BY_ID, stageOf } from './pets.ts';
import type { PetRole } from '../types';

// What a pet can do in a fight. A pet fights beside the wizard with its own health and three moves, unlocked as it evolves:
//   first form (levels 1-2)   a basic elemental attack, and not much health;
//   second form (levels 3-5)  adds its role skill (a quick follow-up, a shield, a heal or a hint);
//   final form (level 6+)     adds a heavy signature attack and a lot more health.
// The player gives the pet an order each turn, and the pet carries it out when the player answers right.

export type Element = 'light' | 'fire' | 'storm' | 'crystal' | 'shade' | 'star';
export type PetMoveId = 'basic' | 'skill' | 'signature';
export type PetMoveKind = 'attack' | 'shield' | 'heal' | 'insight';

export type PetMove = {
  id: PetMoveId;
  name: string;
  kind: PetMoveKind;
  /** Damage for an attack, health for a heal; 0 otherwise. */
  power: number;
  /** Turns the move rests after it is used. */
  cooldown: number;
  /** The evolution stage (0-2) that unlocks it. */
  stage: 0 | 1 | 2;
  blurb: string;
};

export type PetKit = {
  speciesId: string;
  /** The name of its current form. */
  name: string;
  element: Element;
  role: PetRole;
  stage: 0 | 1 | 2;
  maxHp: number;
  /** Moves it can use now. */
  moves: PetMove[];
  /** Moves a later form unlocks, shown greyed out. */
  locked: PetMove[];
};

/** Projectile colours: core, glow and a hot white-ish centre. */
export const ELEMENT_STYLE: Record<Element, { label: string; core: string; glow: string; hot: string }> = {
  light: { label: 'Light', core: '#F7E27A', glow: '#9CF08A', hot: '#FFFBE0' },
  fire: { label: 'Fire', core: '#FF7A2E', glow: '#FFC247', hot: '#FFF1C9' },
  storm: { label: 'Storm', core: '#7FD8FF', glow: '#F5E35C', hot: '#FFFFFF' },
  crystal: { label: 'Crystal', core: '#F08AE6', glow: '#8FE3FF', hot: '#FFFFFF' },
  shade: { label: 'Shade', core: '#9B7BFF', glow: '#5FE0B0', hot: '#E9E2FF' },
  star: { label: 'Star', core: '#FFD76A', glow: '#C9A8FF', hot: '#FFFFFF' },
};

type Names = { element: Element; basic: string; skill: string; signature: string };
const NAMES: Record<string, Names> = {
  bitbug: { element: 'light', basic: 'Glimmer Dart', skill: 'Flicker Flurry', signature: 'Lumen Beam' },
  datapup: { element: 'fire', basic: 'Ember Snap', skill: 'Hearth Guard', signature: 'Flamethrower' },
  'neuron-newt': { element: 'storm', basic: 'Static Nip', skill: 'Spark Chain', signature: 'Thunderfall' },
  'format-ferret': { element: 'crystal', basic: 'Shard Toss', skill: 'Prism Split', signature: 'Geode Lance' },
  'role-chameleon': { element: 'shade', basic: 'Tongue Lash', skill: 'Insight', signature: 'Mirage Strike' },
  'step-snail': { element: 'star', basic: 'Orb Roll', skill: 'Step Sense', signature: 'Starfall' },
};
const FALLBACK: Names = { element: 'light', basic: 'Pounce', skill: 'Flurry', signature: 'Big Pounce' };

/** Health by stage, before the role and level adjust it. */
const STAGE_HP = [34, 60, 96] as const;
const ROLE_HP: Record<PetRole, number> = { tank: 1.35, damage: 1, healer: 1, hint: 0.85 };
const BASIC_POWER = [8, 12, 16] as const;

const SKILL: Record<PetRole, (stage: 0 | 1 | 2, level: number) => Pick<PetMove, 'kind' | 'power' | 'cooldown' | 'blurb'>> = {
  damage: (stage, level) => ({ kind: 'attack', power: (stage === 2 ? 26 : 20) + level, cooldown: 2, blurb: 'A quick follow-up attack.' }),
  tank: () => ({ kind: 'shield', power: 0, cooldown: 3, blurb: 'Raises a shield that blocks the next hit on you or your pet.' }),
  healer: (stage, level) => ({ kind: 'heal', power: (stage === 2 ? 24 : 18) + level, cooldown: 3, blurb: 'Mends some of your health.' }),
  hint: () => ({ kind: 'insight', power: 0, cooldown: 3, blurb: 'Crosses out two wrong answers on your next question.' }),
};

export function petKit(speciesId: string, level: number): PetKit | null {
  const species = SPECIES_BY_ID[speciesId];
  if (!species) return null;
  const names = NAMES[speciesId] ?? FALLBACK;
  const stage = stageOf(level);
  const all: PetMove[] = [
    { id: 'basic', name: names.basic, kind: 'attack', power: BASIC_POWER[stage] + level, cooldown: 0, stage: 0, blurb: `A ${ELEMENT_STYLE[names.element].label.toLowerCase()} attack it can use every turn.` },
    { id: 'skill', name: names.skill, stage: 1, ...SKILL[species.role](stage, level) },
    { id: 'signature', name: names.signature, kind: 'attack', power: 44 + level, cooldown: 3, stage: 2, blurb: 'Its heavy signature attack.' },
  ];
  return {
    speciesId,
    name: species.stages[stage],
    element: names.element,
    role: species.role,
    stage,
    maxHp: Math.round(STAGE_HP[stage] * ROLE_HP[species.role]) + level * 3,
    moves: all.filter((m) => m.stage <= stage),
    locked: all.filter((m) => m.stage > stage),
  };
}

/** The level a stage starts at, for "Unlocks at level N". */
export const STAGE_LEVEL = [1, 3, 6] as const;
