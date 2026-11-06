// Question-bank types for the lesson mini-games.
//
// Every module has THREE banks per game family. Bank "A" is always the
// module's existing, already-verified content in src/data/modules.ts (sort
// cards, quiz questions, flashcards). Banks "B" and "C" live in one file per
// module in this folder and are curated ahead of time from that module's
// video narration script + article. Nothing is generated at play time.
//
// Each new item carries `origin`: which source it was written from and a short
// verbatim excerpt. scripts/validate-game-banks.mjs checks that every excerpt
// really appears in the named source, so every item can be traced back to what
// students were actually taught.

export type Difficulty = 'easy' | 'medium' | 'hard';

export type BankOrigin = {
  /** 'video' = the module video's narration script; 'article' = the module article / flashcards. */
  kind: 'video' | 'article';
  /** video: the script's module key (e.g. "video:fundamentals"); article: "article:<sectionId>" or "flashcards". */
  ref: string;
  /** 6–30 words copied verbatim from the source text (case/whitespace/quote style are ignored when checked). */
  excerpt: string;
};

export type BankSortCard = {
  id: string;
  text: string;
  /** Must be one of the module's existing sort buckets. */
  bucket: string;
  /** Why this card belongs in that bucket (shown as feedback). */
  why: string;
  sourceId?: string;
  origin: BankOrigin;
  objective: string;
  difficulty: Difficulty;
};

export type BankQuestion = {
  id: string;
  prompt: string;
  /** Exactly four choices. */
  choices: string[];
  correctIndex: number;
  explanation: string;
  sourceId?: string;
  origin: BankOrigin;
  objective: string;
  difficulty: Difficulty;
};

export type BankPair = {
  id: string;
  term: string;
  definition: string;
  origin: BankOrigin;
  objective: string;
};

export type BankId = 'A' | 'B' | 'C';

/** What a per-module file in this folder exports (banks B and C only; A is the existing module content). */
export type ModuleBankData = {
  moduleId: string;
  sort: { B: BankSortCard[]; C: BankSortCard[] };
  mc: { B: BankQuestion[]; C: BankQuestion[] };
  pairs: { B: BankPair[]; C: BankPair[] };
};
