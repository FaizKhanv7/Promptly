import type { Difficulty, ModuleBankData } from './types';

type SortRow = [text: string, bucket: string, why: string, quote: string, difficulty: Difficulty];
type McRow = [promptB: string, promptC: string, correct: string, wrong1: string, wrong2: string, wrong3: string, explanation: string, quote: string, difficulty: Difficulty];
type PairRow = [term: string, definition: string, quote: string];

/** Curated at build time. No question text is generated while a student plays. */
export function makeModuleBanks(
  moduleId: string,
  objective: string,
  quotes: Record<string, string>,
  sortRows: { B: SortRow[]; C: SortRow[] },
  mcRows: McRow[],
  pairRows: { B: PairRow[]; C: PairRow[] },
): ModuleBankData {
  const origin = (key: string) => {
    const excerpt = quotes[key];
    if (!excerpt) throw new Error(`Missing source quote ${moduleId}/${key}`);
    return { kind: 'video' as const, ref: `video:${moduleId}`, excerpt };
  };
  const sort = (rows: SortRow[], bank: 'B' | 'C') => rows.map(([text, bucket, why, quote, difficulty], i) => ({
    id: `${bank.toLowerCase()}s${i + 1}`, text, bucket, why, origin: origin(quote), objective, difficulty,
  }));
  const mc = (bank: 'B' | 'C') => mcRows.map(([promptB, promptC, correct, wrong1, wrong2, wrong3, explanation, quote, difficulty], i) => {
    const correctIndex = (i + (bank === 'B' ? 0 : 2)) % 4;
    const choices = [wrong1, wrong2, wrong3];
    choices.splice(correctIndex, 0, correct);
    return { id: `${bank.toLowerCase()}q${i + 1}`, prompt: bank === 'B' ? promptB : promptC,
      choices, correctIndex, explanation, origin: origin(quote), objective, difficulty };
  });
  const pairs = (rows: PairRow[], bank: 'B' | 'C') => rows.map(([term, definition, quote], i) => ({
    id: `${bank.toLowerCase()}p${i + 1}`, term, definition, origin: origin(quote), objective,
  }));
  return { moduleId, sort: { B: sort(sortRows.B, 'B'), C: sort(sortRows.C, 'C') },
    mc: { B: mc('B'), C: mc('C') }, pairs: { B: pairs(pairRows.B, 'B'), C: pairs(pairRows.C, 'C') } };
}
