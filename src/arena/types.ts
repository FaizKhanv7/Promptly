// Shared types for Driftfall, the arena game. Zones, enemies, pets,
// questions and shop items are all plain data (see ./data) so adding a zone
// later is a data change, not an engine change.

export type ZoneId = 'basics' | 'prompting' | 'hood' | 'safety';

/** A topic is a course module: Arena questions come straight from the module quizzes, checkpoints and flashcards. */
export type TopicId = 'fundamentals' | 'tools' | 'ethics' | 'real-world' | 'creativity' | 'future' | 'sustainability';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type ArenaQuestion = {
  id: string;
  zone: ZoneId;
  topic: TopicId;
  difficulty: Difficulty;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  /** Resolves against src/data/sources.ts, same as the course content. */
  sourceId?: string;
};

export type SpellId = 'spark' | 'bolt' | 'nova';

export type Spell = {
  id: SpellId;
  name: string;
  /** Charge it spends. Every right answer earns one, so a cost of 2 is two answers' worth. */
  cost: number;
  /** Right answers in a row it needs, used up by casting it (Nova). */
  streak?: number;
  damage: number;
  difficulty: Difficulty;
  blurb: string;
  color: string;
};

export type PetRole = 'damage' | 'tank' | 'healer' | 'hint';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type PetSpecies = {
  id: string;
  name: string;
  /** Names of the three evolution stages. */
  stages: [string, string, string];
  zone: ZoneId;
  rarity: Rarity;
  role: PetRole;
  /** A question on this topic gets an affinity damage bonus when this pet is active. */
  topic: TopicId;
  fact: string;
  color: string;
  accent: string;
  /** False until the zone that hands this pet out exists in the game. */
  available: boolean;
};

export type OwnedPet = {
  uid: string;
  speciesId: string;
  level: number;
  xp: number;
  shiny: boolean;
};

type EnemyKind = 'regular' | 'miniboss' | 'boss';

/**
 * What an enemy does on a turn, shown to the player before they choose:
 *   strike  hits back if you answer wrong.
 *   heavy   winds up: a wrong answer hits twice as hard, a right one staggers it.
 *   guard   braces: Pulse and Arc do half damage, Nova breaks the guard; a miss only grazes you.
 *   drain   a wrong answer also steals a charge and heals it.
 */
export type EnemyMove = 'strike' | 'heavy' | 'guard' | 'drain';

export type Enemy = {
  id: string;
  zone: ZoneId;
  kind: EnemyKind;
  name: string;
  tagline: string;
  hp: number;
  attack: number;
  /** Question topics this enemy draws from. */
  topics: TopicId[];
  /** Answers on this topic deal bonus damage. */
  weakness: TopicId;
  credits: number;
  xp: number;
  /** Species handed out when the player aligns (rescues) this enemy. */
  rescueSpeciesId?: string;
  /** Cosmetic item id guaranteed on the first clear. */
  dropItemId?: string;
  gimmick?: string;
  /** A regular enemy's signature move, used every other turn. Without one it only strikes. */
  signature?: EnemyMove;
  /** Bosses and mini-bosses: a fixed cycle of moves the player can learn. */
  pattern?: EnemyMove[];
};

export type ShopSlot = 'hat' | 'robe' | 'wand';

export type ShopItem = {
  id: string;
  slot: ShopSlot;
  name: string;
  price: number;
  color: string;
  /** Not sold in the shop; earned by beating the named enemy. */
  dropOnly?: boolean;
};

export type TopicStat = { right: number; total: number };
export type Equipped = { hat: string; robe: string; wand: string };

import type { WizardLook } from './wizard/look';

export type ArenaSave = {
  version: 1;
  credits: number;
  xp: number;
  pets: OwnedPet[];
  activePetUid: string | null;
  cleared: string[];
  /** When each drifter was last beaten (ms), so regulars can respawn. */
  defeatedAt?: Record<string, number>;
  /** Current health, kept between fights. Missing means full. It comes back only with Health Potions. */
  hp?: number;
  /** Health Potions in the bag. */
  potions?: number;
  /** Battle items in the bag (Mega Potion, Pet Treat, Charge Cell, Hint Scroll, Ward Charm). */
  items?: Partial<Record<'mega' | 'cell' | 'scroll' | 'charm', number>>;
  /** Trader spells running, by the time (ms) each runs out. */
  buffs?: Partial<Record<'surge' | 'haste' | 'vigor' | 'frost', number>>;
  keys: ZoneId[];
  topicStats: Partial<Record<TopicId, TopicStat>>;
  recentQuestionIds: string[];
  owned: string[];
  equipped: Equipped;
  sound: boolean;
  battlesWon: number;
  battlesPlayed: number;
  questsClaimed: string[];
  chestsOpened: string[];
  /** Puzzle rooms solved at least once. */
  puzzlesDone: string[];
  metGuide: boolean;
  /** Teleport pads the player has activated. */
  pads: string[];
  /** Last day (YYYY-MM-DD) the daily cache was claimed, and the current streak. */
  lastDaily: string;
  dailyStreak: number;
  /** Terminal id -> day its Signal Mission reward was last paid. */
  missions: Record<string, string>;
  music: boolean;
  /** Set once a save has met the soundtrack, so its Music choice is the player's own. */
  soundtrack: boolean;
  /** Regular drifters beaten as Elites (after the Breach Warden falls). */
  elitesCleared: string[];
  /** The wizard the player designed (hair, colours, outfit, name); undefined until they have made one. */
  wizard?: WizardLook;
};
