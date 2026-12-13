// What the Trader sells. Health no longer comes back on its own: a hurt wizard heals with Health Potions, and the spells
// are short buffs that run on the clock (so a spell you buy keeps ticking down even while you walk around or study).
// Prices are meant to be felt but not brutal: a fight pays about 25 to 35 credits, so a potion costs about a fight and a spell about eight.

export const BUFF_MS = 5 * 60 * 1000;

export type BuffId = 'surge' | 'haste' | 'vigor' | 'frost';

export const POTION = { id: 'potion', name: 'Health Potion', price: 40, heal: 100, blurb: 'Restores 100 health. It is the only way to heal.' } as const;

export const BUFFS: { id: BuffId; name: string; price: number; blurb: string; color: string }[] = [
  { id: 'surge', name: 'Power Surge', price: 250, blurb: 'Your spells hit 50% harder.', color: '#E0603B' },
  { id: 'haste', name: 'Quickstep', price: 180, blurb: 'Walk about 60% faster on the map.', color: '#E0A93B' },
  { id: 'vigor', name: 'Iron Heart', price: 220, blurb: '+40 health in every fight, on top of what you have.', color: '#42AF6C' },
  { id: 'frost', name: 'Frostbind', price: 320, blurb: 'Freezes each drifter for its first 3 turns. It cannot attack.', color: '#6CC6E8' },
];

export const BUFF_BY_ID: Record<BuffId, (typeof BUFFS)[number]> = Object.fromEntries(BUFFS.map((b) => [b.id, b])) as Record<BuffId, (typeof BUFFS)[number]>;

/** Effects, in one place so the battle and the map agree. */
export const SURGE_MULT = 1.5;
export const VIGOR_HP = 40;
export const FROST_TURNS = 3;
export const HASTE_STEP = 0.62;
/** After a loss you come to with at least this share of your health, so nobody is stranded at zero with no potion. */
export const LOSS_FLOOR = 0.25;

export const activeBuffs = (buffs: Partial<Record<BuffId, number>> | undefined, now: number): BuffId[] =>
  BUFFS.filter((b) => (buffs?.[b.id] ?? 0) > now).map((b) => b.id);

/** A player's health ceiling for their level (before any Iron Heart bonus). */
export const baseMaxHp = (trainerLevel: number) => 80 + (trainerLevel - 1) * 10;
