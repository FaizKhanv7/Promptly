// What a fighter can carry into battle and use from the Items tab. Every item is sold by the Trader and counted in the save
// (Health Potions in `potions`, the rest in `items`). Using one in a fight is free: it does not take the turn.
import { POTION } from './trader.ts';

export type ItemId = 'potion' | 'mega' | 'cell' | 'scroll' | 'charm';
/** Everything except the Health Potion, which has its own counter. */
export type ExtraItemId = Exclude<ItemId, 'potion'>;

export type ItemDef = { id: ItemId; name: string; price: number; blurb: string; long: string; color: string };

export const ITEMS: ItemDef[] = [
  { id: 'potion', name: 'Health Potion', price: POTION.price, blurb: `Heals you ${POTION.heal}.`, long: `Restores ${POTION.heal} of your health.`, color: '#D9534F' },
  { id: 'mega', name: 'Mega Potion', price: 90, blurb: 'Heals you 250.', long: 'A big bottle: restores 250 of your health, enough to refill most of the bar in one go.', color: '#B03A8E' },
  { id: 'cell', name: 'Charge Cell', price: 45, blurb: '+2 charge.', long: 'Gives 2 charge right away, so Arc is ready without answering two questions first.', color: '#E0A93B' },
  { id: 'scroll', name: 'Hint Scroll', price: 35, blurb: '+1 hint.', long: 'Adds one hint, which crosses out two wrong answers on a question.', color: '#42AF6C' },
  { id: 'charm', name: 'Ward Charm', price: 60, blurb: 'Blocks the next hit.', long: 'Puts up a shield that blocks the next hit on you or your pet.', color: '#4B86C9' },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<ItemId, ItemDef>;
export const HEAL_AMOUNT = { potion: POTION.heal, mega: 250 } as const;
