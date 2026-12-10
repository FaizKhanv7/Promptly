// The player's wizard: which hair, colours and outfit they chose. Saved with the arena save and drawn the same way in the battle
// screen, the overworld and the customiser.

export type Gender = 'boy' | 'girl';

export const HAIR_STYLES = [
  { id: 'messy', name: 'Messy' },
  { id: 'parted', name: 'Parted' },
  { id: 'spiky', name: 'Spiky' },
  { id: 'bob', name: 'Bob' },
  { id: 'ponytail', name: 'Ponytail' },
  { id: 'braids', name: 'Braids' },
] as const;

export const HAIR_COLORS = [
  { id: 'brown', name: 'Brown', hex: '#7A4A2A' },
  { id: 'blonde', name: 'Blonde', hex: '#E8C65A' },
  { id: 'black', name: 'Black', hex: '#34303E' },
  { id: 'crimson', name: 'Crimson', hex: '#B02A40' },
  { id: 'navy', name: 'Navy', hex: '#2F46A0' },
  { id: 'violet', name: 'Violet', hex: '#8450C8' },
] as const;

export const SKIN_TONES = [
  { id: 'porcelain', name: 'Porcelain', hex: '#F7DCC8' },
  { id: 'fair', name: 'Fair', hex: '#EBBF98' },
  { id: 'tan', name: 'Tan', hex: '#D49C6C' },
  { id: 'bronze', name: 'Bronze', hex: '#B27848' },
  { id: 'umber', name: 'Umber', hex: '#8A5834' },
  { id: 'deep', name: 'Deep', hex: '#5E3C26' },
] as const;

export const OUTFITS = [
  { id: 'wayfarer', name: 'Wayfarer', blurb: 'Lantern and green cloak' },
  { id: 'shardweaver', name: 'Shardweaver', blurb: 'Amethyst shards and a crystal staff' },
  { id: 'solar', name: 'Solar Scout', blurb: 'Sun staff and a satchel' },
  { id: 'frostcloak', name: 'Frostcloak', blurb: 'Fur collar and an ice staff' },
] as const;

export type HairStyleId = (typeof HAIR_STYLES)[number]['id'];
export type HairColorId = (typeof HAIR_COLORS)[number]['id'];
export type SkinToneId = (typeof SKIN_TONES)[number]['id'];
export type OutfitId = (typeof OUTFITS)[number]['id'];

export type WizardLook = {
  gender: Gender;
  hairStyle: HairStyleId;
  hairColor: HairColorId;
  skinTone: SkinToneId;
  outfit: OutfitId;
  name: string;
};

export const DEFAULT_LOOK: WizardLook = { gender: 'boy', hairStyle: 'messy', hairColor: 'brown', skinTone: 'fair', outfit: 'wayfarer', name: '' };

export const NAME_MAX = 16;

const ids = <T extends readonly { id: string }[]>(list: T) => list.map((x) => x.id) as T[number]['id'][];

/** Anything read back from storage is checked: a missing or unknown value falls back to the default. */
export function normalizeLook(raw: unknown): WizardLook | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<Record<keyof WizardLook, unknown>>;
  const pick = <T extends string>(v: unknown, allowed: T[], fallback: T): T => (typeof v === 'string' && (allowed as string[]).includes(v) ? (v as T) : fallback);
  return {
    gender: pick(r.gender, ['boy', 'girl'], DEFAULT_LOOK.gender),
    hairStyle: pick(r.hairStyle, ids(HAIR_STYLES), DEFAULT_LOOK.hairStyle),
    hairColor: pick(r.hairColor, ids(HAIR_COLORS), DEFAULT_LOOK.hairColor),
    skinTone: pick(r.skinTone, ids(SKIN_TONES), DEFAULT_LOOK.skinTone),
    outfit: pick(r.outfit, ids(OUTFITS), DEFAULT_LOOK.outfit),
    name: typeof r.name === 'string' ? r.name.trim().slice(0, NAME_MAX) : '',
  };
}

export function randomLook(keepName = ''): WizardLook {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
  return {
    gender: DEFAULT_LOOK.gender,
    hairStyle: pick(ids(HAIR_STYLES)),
    hairColor: pick(ids(HAIR_COLORS)),
    skinTone: pick(ids(SKIN_TONES)),
    outfit: pick(ids(OUTFITS)),
    name: keepName,
  };
}

export const hairStyleIndex = (id: HairStyleId) => HAIR_STYLES.findIndex((h) => h.id === id);
export const outfitIndex = (id: OutfitId) => OUTFITS.findIndex((o) => o.id === id);
export const hairHex = (id: HairColorId) => HAIR_COLORS.find((c) => c.id === id)?.hex ?? '#7A4A2A';
export const skinHex = (id: SkinToneId) => SKIN_TONES.find((c) => c.id === id)?.hex ?? '#EBBF98';

/** A short random name for the Randomize button. */
const NAMES = ['Ari', 'Bram', 'Cato', 'Dara', 'Elio', 'Fenn', 'Gwen', 'Hale', 'Iris', 'Jory', 'Kit', 'Lyra', 'Mira', 'Nox', 'Orla', 'Pip', 'Quill', 'Rowan', 'Sage', 'Tove', 'Wren'];
export const randomName = () => NAMES[Math.floor(Math.random() * NAMES.length)];
