import type { Equipped, ShopItem } from '../types';

export const SHOP_ITEMS: ShopItem[] = [
  // Hats
  { id: 'hat-pointy', slot: 'hat', name: 'Explorer Goggles', price: 0, color: '#2B4B37' },
  { id: 'hat-crown', slot: 'hat', name: 'Star Crown', price: 60, color: '#C7814B' },
  { id: 'hat-beanie', slot: 'hat', name: 'Scout Beanie', price: 45, color: '#317F4F' },
  { id: 'hat-hood', slot: 'hat', name: 'Shadow Hood', price: 120, color: '#2A603F' },
  { id: 'hat-jester', slot: 'hat', name: 'Warden’s Crest', price: 0, color: '#C0504D', dropOnly: true },
  { id: 'hat-rift', slot: 'hat', name: 'Rift Crown', price: 0, color: '#8A5BB8', dropOnly: true },
  // Robes
  { id: 'robe-sage', slot: 'robe', name: 'Green Jacket', price: 0, color: '#42AF6C' },
  { id: 'robe-plum', slot: 'robe', name: 'Plum Jacket', price: 50, color: '#8A5B9E' },
  { id: 'robe-ember', slot: 'robe', name: 'Ember Jacket', price: 50, color: '#D1693B' },
  { id: 'robe-ocean', slot: 'robe', name: 'Emerald Jacket', price: 50, color: '#38AD65' },
  { id: 'robe-midnight', slot: 'robe', name: 'Night Jacket', price: 90, color: '#284D36' },
  // Wands
  { id: 'wand-amber', slot: 'wand', name: 'Amber Lamp', price: 0, color: '#E0A93B' },
  { id: 'wand-mint', slot: 'wand', name: 'Mint Lamp', price: 40, color: '#40DF7D' },
  { id: 'wand-rose', slot: 'wand', name: 'Rose Lamp', price: 40, color: '#E27A9A' },
  { id: 'wand-violet', slot: 'wand', name: 'Violet Lamp', price: 70, color: '#8A5BB8' },
];

export const ITEM_BY_ID: Record<string, ShopItem> = Object.fromEntries(SHOP_ITEMS.map((i) => [i.id, i]));

export const DEFAULT_OWNED = ['hat-pointy', 'robe-sage', 'wand-amber'];
export const DEFAULT_EQUIPPED: Equipped = { hat: 'hat-pointy', robe: 'robe-sage', wand: 'wand-amber' };

/** Earned by beating five different Elite drifters. */
export const ELITE_CROWN_ID = 'hat-rift';
