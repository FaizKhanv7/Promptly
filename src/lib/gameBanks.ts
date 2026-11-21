// Assembles the mini-game question banks for a module.
//
// Bank "A" is always the module's existing, verified content in
// src/data/modules.ts. Banks "B" and "C" are curated files in
// src/data/gameBanks/<moduleId>.ts (auto-discovered, so a new file or a new
// bank is picked up without touching any game). A module with only some banks
// simply offers fewer; the games work with 1, 2 or 3.
import { MODULES, type Module, type GameCard, type QuizQuestion, type Flashcard } from '../data/modules';
import type { BankQuestion, ModuleBankData } from '../data/gameBanks/types';
import { accountStorageKey } from './accountStorage';
import { EMPTY_ROTATION, nextBank, newSeed, mulberry32, type BankId, type BankRotation } from './gameLogic';

const files = import.meta.glob<{ banks?: ModuleBankData }>('../data/gameBanks/*.ts', { eager: true });
const BANK_DATA: Record<string, ModuleBankData> = {};
for (const [path, mod] of Object.entries(files)) {
  if (mod.banks?.moduleId && !path.endsWith('/types.ts')) BANK_DATA[mod.banks.moduleId] = mod.banks;
}

export type Family = 'sort' | 'mc' | 'pairs';
export type Pair = { id: string; term: string; definition: string };

/** Sort buckets that form an ordered scale and must not be shuffled on screen. */
const ORDERED_BUCKETS = new Set(['real-world']);
export const keepBucketOrder = (moduleId: string) => ORDERED_BUCKETS.has(moduleId);

export function availableBanks(moduleId: string, family: Family): BankId[] {
  const d = BANK_DATA[moduleId]?.[family];
  const out: BankId[] = ['A'];
  if (d?.B?.length) out.push('B');
  if (d?.C?.length) out.push('C');
  return out;
}

export function getSortCards(mod: Module, bank: BankId): GameCard[] {
  if (bank === 'A') return mod.steps.game.cards;
  return (BANK_DATA[mod.id]?.sort[bank] ?? []).map((c) => ({ id: `${bank}:${c.id}`, text: c.text, bucket: c.bucket, why: c.why, sourceId: c.sourceId }));
}

export function getQuestions(mod: Module, bank: BankId): QuizQuestion[] {
  if (bank === 'A') return mod.steps.quiz.questions;
  return (BANK_DATA[mod.id]?.mc[bank] ?? []).map((q) => ({ id: `${bank}:${q.id}`, prompt: q.prompt, choices: q.choices, correctIndex: q.correctIndex, explanation: q.explanation, sourceId: q.sourceId }));
}

/** Additional reviewed questions suitable for ungraded practice. */
export function getPracticeQuestions(moduleId: string): BankQuestion[] {
  return (['B', 'C'] as const).flatMap((bank) =>
    (BANK_DATA[moduleId]?.mc[bank] ?? []).map((question) => ({ ...question, id: `${bank}:${question.id}` })),
  );
}

export function getPairs(mod: Module, bank: BankId): Pair[] {
  if (bank === 'A') return mod.steps.flashcards.cards.map((c: Flashcard, i: number) => ({ id: `A:${i}`, term: c.term, definition: c.definition }));
  return (BANK_DATA[mod.id]?.pairs[bank] ?? []).map((p) => ({ id: `${bank}:${p.id}`, term: p.term, definition: p.definition }));
}

export function getModuleById(id: string): Module | undefined {
  return MODULES.find((m) => m.id === id);
}

// ── rotation memory (persists across sessions so a student gets every bank before a repeat) ──
const rotationKey = (moduleId: string, family: Family) => accountStorageKey(`promptly-bank-rotation-v1:${moduleId}:${family}`);

function readRotation(moduleId: string, family: Family): BankRotation {
  try {
    const raw = window.localStorage.getItem(rotationKey(moduleId, family));
    if (!raw) return EMPTY_ROTATION;
    const parsed = JSON.parse(raw) as BankRotation;
    return Array.isArray(parsed.cycle) ? parsed : EMPTY_ROTATION;
  } catch {
    return EMPTY_ROTATION;
  }
}

/**
 * Chooses the bank for a brand-new attempt. Pure with respect to storage (safe
 * under React StrictMode's double-invoked initializers); the caller stores the
 * returned rotation inside its attempt and calls commitRotation() from an effect.
 */
export function pickBankForNewAttempt(moduleId: string, family: Family): { bank: BankId; seed: number; rotation: BankRotation } {
  const seed = newSeed();
  const { bank, state } = nextBank(readRotation(moduleId, family), availableBanks(moduleId, family), mulberry32(seed));
  return { bank, seed, rotation: state };
}

export function commitRotation(moduleId: string, family: Family, rotation: BankRotation): void {
  try {
    window.localStorage.setItem(rotationKey(moduleId, family), JSON.stringify(rotation));
  } catch {
    // Storage unavailable: still randomizes, just without the no-repeat memory.
  }
}
