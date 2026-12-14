// Arena save state, kept in localStorage like the rest of the progress. It is
// separate from the course XP in ProgressContext, so replaying battles can't
// inflate it.
import { recordLearning } from '../lib/learningEvents';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PUZZLES, type PuzzleId } from './lib/puzzles';
import { ELITE, ENEMY_BY_ID } from './data/enemies';
import { QUESTS } from './data/quests';
import { POS_KEY } from './world/region';
import { ITEM_BY_ID as BAG_ITEM, ITEMS, type ExtraItemId, type ItemId } from './data/items';
import { BUFFS, BUFF_BY_ID, BUFF_MS, LOSS_FLOOR, POTION, baseMaxHp, type BuffId } from './data/trader';
import { DEFAULT_EQUIPPED, DEFAULT_OWNED, ELITE_CROWN_ID, ITEM_BY_ID } from './data/shop';
import { SPECIES_BY_ID, addPetXp, petDisplayName, trainerLevel } from './data/pets';
import type { ArenaSave, Equipped, OwnedPet, ShopItem, TopicId, TopicStat } from './types';
import type { HistoryEntry } from './lib/battle';
import { ARENA_SAVE_KEY, ARENA_UPDATED_EVENT } from './lib/saveEvents';
import { accountStorageKey } from '../lib/accountStorage';
import { normalizeLook, type WizardLook } from './wizard/look';

const STORAGE_KEY = ARENA_SAVE_KEY;

const EMPTY_SAVE: ArenaSave = {
  version: 1,
  credits: 0,
  xp: 0,
  pets: [],
  activePetUid: null,
  cleared: [],
  keys: [],
  topicStats: {},
  recentQuestionIds: [],
  owned: DEFAULT_OWNED,
  equipped: DEFAULT_EQUIPPED,
  sound: false,
  battlesWon: 0,
  battlesPlayed: 0,
  questsClaimed: [],
  chestsOpened: [],
  puzzlesDone: [],
  metGuide: false,
  pads: ['pad-plaza'],
  lastDaily: '',
  dailyStreak: 0,
  missions: {},
  music: true,
  soundtrack: true,
  elitesCleared: [],
};

function load(): ArenaSave {
  try {
    const raw = window.localStorage.getItem(accountStorageKey(STORAGE_KEY));
    if (!raw) return EMPTY_SAVE;
    const p = JSON.parse(raw);
    if (!p || p.version !== 1) return EMPTY_SAVE;
    return {
      ...EMPTY_SAVE,
      ...p,
      // Music was off by default before the game had a soundtrack, so older saves start with it on once.
      music: p.soundtrack ? p.music !== false : true,
      soundtrack: true,
      owned: Array.from(new Set([...DEFAULT_OWNED, ...(Array.isArray(p.owned) ? p.owned : [])])),
      equipped: { ...DEFAULT_EQUIPPED, ...(p.equipped ?? {}) },
      pets: Array.isArray(p.pets) ? p.pets.filter((x: OwnedPet) => SPECIES_BY_ID[x?.speciesId]) : [],
      wizard: normalizeLook(p.wizard),
      hp: typeof p.hp === 'number' && p.hp > 0 ? Math.round(p.hp) : undefined,
      potions: typeof p.potions === 'number' && p.potions > 0 ? Math.floor(p.potions) : 0,
      items: Object.fromEntries(ITEMS.filter((i) => i.id !== 'potion' && typeof p.items?.[i.id] === 'number' && p.items[i.id] > 0).map((i) => [i.id, Math.floor(p.items[i.id])])),
      buffs: p.buffs && typeof p.buffs === 'object' ? Object.fromEntries(BUFFS.filter((b) => typeof p.buffs[b.id] === 'number').map((b) => [b.id, p.buffs[b.id]])) : {},
      defeatedAt: p.defeatedAt && typeof p.defeatedAt === 'object' ? Object.fromEntries(Object.entries(p.defeatedAt).filter(([id, t]) => ENEMY_BY_ID[id] && typeof t === 'number')) : {},
      elitesCleared: Array.isArray(p.elitesCleared) ? p.elitesCleared.filter((id: unknown) => typeof id === 'string' && ENEMY_BY_ID[id]) : [],
    };
  } catch {
    return EMPTY_SAVE;
  }
}

export type BattleReward = {
  won: boolean;
  firstClear: boolean;
  credits: number;
  chest: number;
  xp: number;
  petXp: number;
  petName: string | null;
  petLeveledUp: boolean;
  petEvolvedTo: string | null;
  newPet: OwnedPet | null;
  dropItem: ShopItem | null;
  keyEarned: boolean;
  trainerLevelUp: number | null;
  /** An Elite win, and how many different Elites are beaten now. */
  elite: boolean;
  eliteCount: number;
};

type FinishArgs = { enemyId: string; won: boolean; rescued: boolean; history: HistoryEntry[]; askedIds: string[]; elite?: boolean; /** Health left when the fight ended. */ hp?: number };

type ArenaContextValue = {
  save: ArenaSave;
  trainer: { level: number; into: number; needed: number };
  activePet: OwnedPet | null;
  chooseStarter: (speciesId: string) => void;
  setActivePet: (uid: string) => void;
  buy: (itemId: string) => boolean;
  /** Buys from the Trader: a Health Potion or a timed spell. */
  buyGood: (id: ItemId | BuffId) => boolean;
  /** Drinks a Health Potion on the map. */
  drinkPotion: () => boolean;
  /** Uses up one battle item during a fight (the fight applies the effect). */
  spendItem: (id: ItemId) => void;
  /** Retreating from a fight: keep the health it left you with (it only goes down; potions bring it back). */
  keepHp: (hp: number) => void;
  equip: (itemId: string) => void;
  /** Save the wizard the player designed. */
  setWizard: (look: WizardLook) => void;
  toggleSound: () => void;
  finishBattle: (args: FinishArgs) => BattleReward;
  claimQuests: (ids: string[]) => { credits: number; xp: number };
  openChest: (id: string, credits: number) => void;
  markGuideMet: () => void;
  activatePad: (id: string) => boolean;
  /** Pays today's daily cache if it hasn't been claimed yet. */
  claimDaily: () => { credits: number; streak: number } | null;
  dailyReady: boolean;
  finishMission: (args: { terminalId: string; history: HistoryEntry[]; askedIds: string[] }) => { credits: number; xp: number; paid: boolean };
  finishPuzzle: (args: { id: PuzzleId; history: HistoryEntry[]; askedIds: string[] }) => { credits: number; xp: number; paid: boolean };
  missionDoneToday: (terminalId: string) => boolean;
  toggleMusic: () => void;
  resetArena: () => void;
};

const today = () => new Date().toLocaleDateString('en-CA');
const yesterday = () => new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA');

const ArenaContext = createContext<ArenaContextValue | null>(null);

const uid = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function ArenaProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<ArenaSave>(load);

  useEffect(() => {
    try {
      window.localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(save));
      window.dispatchEvent(new Event(ARENA_UPDATED_EVENT));
    } catch {
      // Storage unavailable (private mode): progress just won't persist.
    }
  }, [save]);

  const trainer = useMemo(() => trainerLevel(save.xp), [save.xp]);
  const activePet = useMemo(() => save.pets.find((p) => p.uid === save.activePetUid) ?? null, [save.pets, save.activePetUid]);

  const chooseStarter = useCallback((speciesId: string) => {
    setSave((s) => {
      if (s.pets.length > 0 || !SPECIES_BY_ID[speciesId]) return s;
      const pet: OwnedPet = { uid: uid(), speciesId, level: 1, xp: 0, shiny: false };
      return { ...s, pets: [pet], activePetUid: pet.uid };
    });
  }, []);

  const setActivePet = useCallback((id: string) => {
    setSave((s) => (s.pets.some((p) => p.uid === id) ? { ...s, activePetUid: id } : s));
  }, []);

  const buy = useCallback(
    (itemId: string) => {
      const item = ITEM_BY_ID[itemId];
      if (!item || item.dropOnly || save.owned.includes(itemId) || save.credits < item.price) return false;
      setSave((s) => ({ ...s, credits: s.credits - item.price, owned: [...s.owned, itemId] }));
      return true;
    },
    [save.owned, save.credits],
  );

  const buyGood = useCallback(
    (id: ItemId | BuffId) => {
      const price = id in BAG_ITEM ? BAG_ITEM[id as ItemId].price : BUFF_BY_ID[id as BuffId]?.price;
      if (price === undefined || save.credits < price) return false;
      setSave((s) => {
        const now = Date.now();
        if (id === 'potion') return { ...s, credits: s.credits - price, potions: (s.potions ?? 0) + 1 };
        if (id in BAG_ITEM) return { ...s, credits: s.credits - price, items: { ...s.items, [id]: (s.items?.[id as ExtraItemId] ?? 0) + 1 } };
        // A spell you already have running gets another five minutes on the end.
        const buff = id as BuffId;
        const from = Math.max(now, s.buffs?.[buff] ?? 0);
        return { ...s, credits: s.credits - price, buffs: { ...s.buffs, [buff]: from + BUFF_MS } };
      });
      return true;
    },
    [save.credits],
  );

  const drinkPotion = useCallback(() => {
    const max = baseMaxHp(trainer.level);
    if ((save.potions ?? 0) < 1 || (save.hp ?? max) >= max) return false;
    setSave((s) => ({ ...s, potions: Math.max(0, (s.potions ?? 0) - 1), hp: Math.min(max, (s.hp ?? max) + POTION.heal) }));
    return true;
  }, [save.potions, save.hp, trainer.level]);

  const spendItem = useCallback(
    (id: ItemId) =>
      setSave((s) => {
        if (id === 'potion') return (s.potions ?? 0) > 0 ? { ...s, potions: (s.potions ?? 0) - 1 } : s;
        const n = s.items?.[id as ExtraItemId] ?? 0;
        return n > 0 ? { ...s, items: { ...s.items, [id]: n - 1 } } : s;
      }),
    [],
  );

  const keepHp = useCallback(
    (hp: number) => {
      const max = baseMaxHp(trainer.level);
      setSave((s) => ({ ...s, hp: Math.max(1, Math.min(s.hp ?? max, Math.round(hp))) }));
    },
    [trainer.level],
  );

  const equip = useCallback((itemId: string) => {
    setSave((s) => {
      const item = ITEM_BY_ID[itemId];
      if (!item || !s.owned.includes(itemId)) return s;
      return { ...s, equipped: { ...s.equipped, [item.slot]: itemId } as Equipped };
    });
  }, []);

  const setWizard = useCallback((look: WizardLook) => {
    const clean = normalizeLook(look);
    if (clean) setSave((s) => ({ ...s, wizard: clean }));
  }, []);

  const toggleSound = useCallback(() => setSave((s) => ({ ...s, sound: !s.sound })), []);

  const finishBattle = useCallback(
    ({ enemyId, won, rescued, history, askedIds, elite = false, hp }: FinishArgs): BattleReward => {
      history.forEach(h => recordLearning({ source: 'arena', concept: h.topic, activity: h.qid, correct: h.correct }));
      const enemy = ENEMY_BY_ID[enemyId];
      const firstClear = won && !elite && !save.cleared.includes(enemyId);
      // Elites always pay in full and then some; ordinary replays pay half.
      const scale = elite ? ELITE.credits : firstClear ? 1 : 0.5;
      const credits = won ? Math.round(enemy.credits * scale) : 5;
      const chest = won ? (elite ? 15 : 5) + Math.floor(Math.random() * 16) : 0;
      const xp = won ? Math.round(enemy.xp * (elite ? ELITE.xp : scale)) : Math.round(enemy.xp * 0.25);
      const elites = elite && won && !save.elitesCleared.includes(enemyId) ? [...save.elitesCleared, enemyId] : save.elitesCleared;
      const crown = elite && won && elites.length >= ELITE.crownAt && !save.owned.includes(ELITE_CROWN_ID) ? ITEM_BY_ID[ELITE_CROWN_ID] : null;
      // Pets earn from the drifter itself, so a replay (which pays you half) still pays your pet in full.
      const petXp = Math.max(4, Math.round((won ? enemy.xp * (elite ? ELITE.xp : 1) : xp) * 0.8));
      // Health carries out of the fight and stays: only potions bring it back. A loss leaves you on your feet, not at zero.
      const baseMax = baseMaxHp(trainerLevel(save.xp).level);
      const hpLeft = Math.max(won ? 1 : Math.ceil(baseMax * LOSS_FLOOR), Math.min(baseMax, Math.round(hp ?? baseMax)));

      let newPet: OwnedPet | null = null;
      if (won && rescued && enemy.rescueSpeciesId && !save.pets.some((p) => p.speciesId === enemy.rescueSpeciesId)) {
        newPet = { uid: uid(), speciesId: enemy.rescueSpeciesId, level: 1, xp: 0, shiny: Math.random() < 0.05 };
      }
      const dropItem = crown ?? (firstClear && enemy.dropItemId && !save.owned.includes(enemy.dropItemId) ? ITEM_BY_ID[enemy.dropItemId] : null);
      const keyEarned = firstClear && enemy.kind === 'boss' && !save.keys.includes(enemy.zone);

      // Worked out up front (not inside the state updater) so the values can
      // be returned to the caller for the victory screen.
      const active = save.pets.find((p) => p.uid === save.activePetUid) ?? null;
      const petResult = active ? addPetXp(active, petXp) : null;
      const petName = petResult ? petDisplayName(petResult.pet) : null;
      const petLeveledUp = petResult?.leveledUp ?? false;
      const petEvolvedTo = petResult?.evolved ? petName : null;
      const trainerBefore = trainerLevel(save.xp).level;
      const trainerAfter = trainerLevel(save.xp + xp).level;

      setSave((s) => {
        const stats: Partial<Record<TopicId, TopicStat>> = { ...s.topicStats };
        for (const h of history) {
          const prev = stats[h.topic] ?? { right: 0, total: 0 };
          stats[h.topic] = { right: prev.right + (h.correct ? 1 : 0), total: prev.total + 1 };
        }
        let pets = s.pets;
        if (petResult) pets = pets.map((p) => (p.uid === petResult.pet.uid ? petResult.pet : p));
        if (newPet) pets = [...pets, newPet];
        return {
          ...s,
          credits: s.credits + credits + chest,
          xp: s.xp + xp,
          pets,
          cleared: won && !s.cleared.includes(enemyId) ? [...s.cleared, enemyId] : s.cleared,
          hp: hpLeft,
          defeatedAt: won ? { ...s.defeatedAt, [enemyId]: Date.now() } : s.defeatedAt,
          keys: keyEarned ? [...s.keys, enemy.zone] : s.keys,
          owned: dropItem ? [...s.owned, dropItem.id] : s.owned,
          topicStats: stats,
          recentQuestionIds: [...s.recentQuestionIds, ...askedIds].slice(-24),
          battlesWon: s.battlesWon + (won ? 1 : 0),
          battlesPlayed: s.battlesPlayed + 1,
          elitesCleared: elites,
        };
      });

      return {
        won,
        firstClear,
        credits,
        chest,
        xp,
        petXp,
        petName,
        petLeveledUp,
        petEvolvedTo,
        newPet,
        dropItem,
        keyEarned,
        trainerLevelUp: trainerAfter > trainerBefore ? trainerAfter : null,
        elite: elite && won,
        eliteCount: elites.length,
      };
    },
    [save.cleared, save.owned, save.pets, save.keys, save.xp, save.activePetUid, save.elitesCleared],
  );

  const claimQuests = useCallback(
    (ids: string[]) => {
      const fresh = QUESTS.filter((q) => ids.includes(q.id) && !save.questsClaimed.includes(q.id) && q.progress(save).done);
      const credits = fresh.reduce((n, q) => n + q.reward.credits, 0);
      const xp = fresh.reduce((n, q) => n + q.reward.xp, 0);
      if (fresh.length > 0) {
        setSave((s) => ({
          ...s,
          credits: s.credits + credits,
          xp: s.xp + xp,
          questsClaimed: [...s.questsClaimed, ...fresh.map((q) => q.id)],
        }));
      }
      return { credits, xp };
    },
    [save],
  );

  const openChest = useCallback((id: string, credits: number) => {
    setSave((s) => (s.chestsOpened.includes(id) ? s : { ...s, credits: s.credits + credits, chestsOpened: [...s.chestsOpened, id] }));
  }, []);

  const markGuideMet = useCallback(() => setSave((s) => (s.metGuide ? s : { ...s, metGuide: true })), []);

  const activatePad = useCallback(
    (id: string) => {
      if (save.pads.includes(id)) return false;
      setSave((s) => (s.pads.includes(id) ? s : { ...s, pads: [...s.pads, id] }));
      return true;
    },
    [save.pads],
  );

  const dailyReady = save.lastDaily !== today();
  const claimDaily = useCallback(() => {
    if (save.lastDaily === today()) return null;
    const streak = save.lastDaily === yesterday() ? save.dailyStreak + 1 : 1;
    const credits = 20 + 10 * Math.min(streak - 1, 6);
    setSave((s) => ({ ...s, credits: s.credits + credits, lastDaily: today(), dailyStreak: streak }));
    return { credits, streak };
  }, [save.lastDaily, save.dailyStreak]);

  const missionDoneToday = useCallback((terminalId: string) => save.missions[terminalId] === today(), [save.missions]);
  const finishMission = useCallback(
    ({ terminalId, history, askedIds }: { terminalId: string; history: HistoryEntry[]; askedIds: string[] }) => {
      history.forEach(h => recordLearning({ source: 'arena', concept: h.topic, activity: h.qid, correct: h.correct }));
      const right = history.filter((h) => h.correct).length;
      const paid = save.missions[terminalId] !== today();
      const credits = paid ? right * 8 + (right === history.length && history.length > 0 ? 10 : 0) : 0;
      const xp = paid ? right * 3 : 0;
      setSave((s) => {
        const stats: Partial<Record<TopicId, TopicStat>> = { ...s.topicStats };
        for (const h of history) {
          const prev = stats[h.topic] ?? { right: 0, total: 0 };
          stats[h.topic] = { right: prev.right + (h.correct ? 1 : 0), total: prev.total + 1 };
        }
        return {
          ...s,
          credits: s.credits + credits,
          xp: s.xp + xp,
          topicStats: stats,
          recentQuestionIds: [...s.recentQuestionIds, ...askedIds].slice(-24),
          missions: paid ? { ...s.missions, [terminalId]: today() } : s.missions,
        };
      });
      return { credits, xp, paid };
    },
    [save.missions],
  );

  const finishPuzzle = useCallback(
    ({ id, history, askedIds }: { id: PuzzleId; history: HistoryEntry[]; askedIds: string[] }) => {
      history.forEach(h => recordLearning({ source: 'arena', concept: h.topic, activity: h.qid, correct: h.correct }));
      const paid = !save.puzzlesDone.includes(id);
      const credits = paid ? PUZZLES[id].credits : 0;
      const xp = paid ? PUZZLES[id].xp : 0;
      setSave((s) => {
        const stats: Partial<Record<TopicId, TopicStat>> = { ...s.topicStats };
        for (const h of history) {
          const prev = stats[h.topic] ?? { right: 0, total: 0 };
          stats[h.topic] = { right: prev.right + (h.correct ? 1 : 0), total: prev.total + 1 };
        }
        return {
          ...s,
          credits: s.credits + credits,
          xp: s.xp + xp,
          topicStats: stats,
          recentQuestionIds: [...s.recentQuestionIds, ...askedIds].slice(-24),
          puzzlesDone: paid ? [...s.puzzlesDone, id] : s.puzzlesDone,
        };
      });
      return { credits, xp, paid };
    },
    [save.puzzlesDone],
  );

  const toggleMusic = useCallback(() => setSave((s) => ({ ...s, music: !s.music })), []);

  const resetArena = useCallback(() => {
    // A fresh start: forget where the player last stood (so the map begins at the Waystation again), their last level, the
    // Library visit and tutorial, and how far the guide got.
    try {
      for (const key of [POS_KEY, 'promptly-arena-pos-v1', 'promptly-arena-lastlevel-v1', 'promptly-library-visited-v1', 'promptly-library-tutorial-v1', 'arena-playthrough-step-v1', 'arena-field-guide-seen-v1']) {
        window.localStorage.removeItem(accountStorageKey(key));
      }
    } catch {
      // ignore
    }
    setSave(EMPTY_SAVE);
  }, []);

  const value: ArenaContextValue = {
    save,
    trainer,
    activePet,
    chooseStarter,
    setActivePet,
    buy,
    buyGood,
    drinkPotion,
    spendItem,
    keepHp,
    equip,
    setWizard,
    toggleSound,
    finishBattle,
    claimQuests,
    openChest,
    markGuideMet,
    activatePad,
    claimDaily,
    dailyReady,
    finishMission,
    finishPuzzle,
    missionDoneToday,
    toggleMusic,
    resetArena,
  };

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>;
}

export function useArena() {
  const ctx = useContext(ArenaContext);
  if (!ctx) throw new Error('useArena must be used within ArenaProvider');
  return ctx;
}
