// Assembles the mini-game question banks for a module.
//
// Bank "A" is always the module's existing, verified content in
// src/data/modules.ts. Banks "B" and "C" are curated files in
// src/data/gameBanks/<moduleId>.ts. A module with only some banks
// simply offers fewer; the games work with 1, 2 or 3.
import type { Module, GameCard, QuizQuestion, Flashcard } from '../data/modules.ts';
import type { ModuleBankData } from '../data/gameBanks/types.ts';
import { accountStorageKey } from './accountStorage.ts';
import { canonicalQuestionId, EMPTY_ROTATION, nextBank, newSeed, mulberry32, type BankId, type BankRotation } from './gameLogic.ts';
import { banks as fundamentals } from '../data/gameBanks/fundamentals.ts';
import { banks as tools } from '../data/gameBanks/tools.ts';
import { banks as ethics } from '../data/gameBanks/ethics.ts';
import { banks as realWorld } from '../data/gameBanks/real-world.ts';
import { banks as creativity } from '../data/gameBanks/creativity.ts';
import { banks as future } from '../data/gameBanks/future.ts';
import { banks as sustainability } from '../data/gameBanks/sustainability.ts';

// Share the curated banks between Vite and the server's native TypeScript runtime.
const BANK_DATA: Record<string, ModuleBankData> = Object.fromEntries(
  [fundamentals, tools, ethics, realWorld, creativity, future, sustainability].map((bank) => [bank.moduleId, bank]),
);

export type Family = 'sort' | 'mc' | 'pairs';
export type Pair = { id: string; term: string; definition: string };

/** Sort buckets that form an ordered scale and must not be shuffled on screen. */
const ORDERED_BUCKETS = new Set(['real-world']);
export const keepBucketOrder = (moduleId: string) => ORDERED_BUCKETS.has(moduleId);

function availableBanks(moduleId: string, family: Family): BankId[] {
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

export function getQuestions(mod: Module, bank: BankId): (QuizQuestion & { canonicalId: string })[] {
  const questions = bank === 'A'
    ? mod.steps.quiz.questions
    : (BANK_DATA[mod.id]?.mc[bank] ?? []).map((q) => ({ ...q, id: `${bank}:${q.id}` }));
  return questions.map((q) => ({ ...q, canonicalId: canonicalQuestionId(mod.id, q.id) }));
}

export function getModuleQuestions(mod: Module) {
  const checkpoints = mod.steps.article.sections.flatMap(({ checkpoint }) => checkpoint
    ? [{ ...checkpoint, canonicalId: canonicalQuestionId(mod.id, checkpoint.id) }]
    : []);
  const banks: BankId[] = ['A', 'B', 'C'];
  return [...checkpoints, ...banks.flatMap((bank) => getQuestions(mod, bank))];
}

export function getPairs(mod: Module, bank: BankId): Pair[] {
  if (bank === 'A') return mod.steps.flashcards.cards.map((c: Flashcard, i: number) => ({ id: `A:${i}`, term: c.term, definition: c.definition }));
  return (BANK_DATA[mod.id]?.pairs[bank] ?? []).map((p) => ({ id: `${bank}:${p.id}`, term: p.term, definition: p.definition }));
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
