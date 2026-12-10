// Dialogue content for NPCs, signs, chests, gates and drifter encounters.
// Built fresh on every interaction from the current save, so what an NPC
// says always reflects real progress.

import { ELITE, ENEMY_BY_ID } from '../data/enemies';
import { QUESTS } from '../data/quests';
import { SPECIES_BY_ID } from '../data/pets';
import type { ArenaSave } from '../types';
import { canElite, unlockHint } from '../lib/unlock';
import { PUZZLES, type PuzzleId } from '../lib/puzzles';
import { TIPS } from '../data/tips';
import type { WorldEntity } from './map';
import { studiedModules, type Learned } from '../lib/knowledge';

export type Portrait = 'pip' | 'vendor' | 'tipbot' | 'sign' | 'chest' | 'gate' | 'enemy' | 'pad';

export type DialogNode = {
  speaker: string;
  portrait: Portrait;
  enemyId?: string;
  text: string;
  next?: DialogNode;
  choices?: { label: string; run: () => DialogNode | null | void }[];
  onDone?: () => void;
};

type DialogCtx = {
  save: ArenaSave;
  go: (path: string) => void;
  /** Stores the player's spot and heads into a fight (an Elite rematch if asked). */
  fight: (enemyId: string, elite?: boolean) => void;
  claimQuests: (ids: string[]) => { credits: number; xp: number };
  openChest: (id: string, credits: number) => void;
  markGuideMet: () => void;
  /** Links a teleport pad; true the first time. */
  activatePad: (id: string) => boolean;
  openMap: () => void;
  startMission: (terminalId: string) => void;
  startPuzzle: (id: PuzzleId) => void;
  missionDoneToday: (terminalId: string) => boolean;
  /** What the player has studied: drifters only ask about that, and need enough INT to fight. */
  learned: Learned;
  openLibrary: () => void;
};

// Each tip bot walks through the tips in order, one per conversation.
const tipCursor: Record<number, number> = {};

const listOf = (items: string[]) => (items.length <= 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const chain = (nodes: Omit<DialogNode, 'next'>[]): DialogNode => {
  let head: DialogNode | undefined;
  for (let i = nodes.length - 1; i >= 0; i--) head = { ...nodes[i], next: head };
  return head!;
};

export function gateDialog(which: 'M' | 'B', save: ArenaSave): DialogNode {
  const target = ENEMY_BY_ID[which === 'M' ? 'token-thief' : 'jargon-jester'];
  const hint = unlockHint(target, save.cleared);
  return {
    speaker: 'Sealed Gate',
    portrait: 'gate',
    text: hint
      ? `The gate hums and won’t budge. ${hint}.`
      : `The seal fades. Beyond lies ${target.name}.`,
  };
}

export function dialogFor(entity: WorldEntity, ctx: DialogCtx): DialogNode {
  const { save } = ctx;

  if (entity.type === 'enemy') {
    const enemy = ENEMY_BY_ID[entity.id];
    const cleared = save.cleared.includes(enemy.id);
    const rescue = enemy.rescueSpeciesId ? SPECIES_BY_ID[enemy.rescueSpeciesId] : null;
    const owned = rescue ? save.pets.some((p) => p.speciesId === rescue.id) : true;
    const extra =
      enemy.kind === 'boss'
        ? ' This one is a boss. It gets even tougher below half health.'
        : enemy.kind === 'miniboss'
          ? ` ${enemy.gimmick ?? ''}`
          : rescue && !owned
            ? ` Beat it and it runs away, and ${rescue.name} joins you.`
            : '';
    const lock = unlockHint(enemy, save.cleared, ctx.learned);
    if (lock) {
      const studyLock = lock.includes('Library');
      return {
        speaker: enemy.name,
        portrait: 'enemy',
        enemyId: enemy.id,
        text: `${enemy.tagline} It won’t fight you yet. ${lock}.`,
        choices: [
          ...(studyLock ? [{ label: 'Go to the Library', run: () => ctx.openLibrary() }] : []),
          { label: 'Not yet', run: () => null },
        ],
      };
    }
    const studied = studiedModules(ctx.learned);
    const smart =
      studied.length === 0
        ? ''
        : enemy.kind === 'regular'
          ? ` It only asks about what you’ve studied: ${listOf(studied)}.`
          : ` It asks the hardest questions from what you’ve studied: ${listOf(studied)}.`;
    const elite = canElite(enemy, save.cleared);
    const eliteNote = elite
      ? ` Since the Warden fell, it can come back as an Elite: tougher, harder questions, ×${ELITE.credits} credits.${save.elitesCleared.includes(enemy.id) ? ' (Elite beaten.)' : ''}`
      : '';
    return {
      speaker: enemy.name,
      portrait: 'enemy',
      enemyId: enemy.id,
      text: `${enemy.tagline}${extra}${smart}${cleared ? ' (You’ve beaten it before.)' : ''}${eliteNote}`,
      choices: [
        { label: cleared ? 'Fight again' : 'Battle!', run: () => ctx.fight(enemy.id) },
        ...(elite ? [{ label: 'Fight the Elite', run: () => ctx.fight(enemy.id, true) }] : []),
        { label: 'Not yet', run: () => null },
      ],
    };
  }

  if (entity.type === 'sign') {
    const done = ctx.missionDoneToday(entity.id);
    return {
      speaker: 'Study Terminal',
      portrait: 'sign',
      text: done
        ? 'Signal Mission complete for today. You can still practice for fun, or read up in the modules.'
        : 'Signal Mission: answer 3 questions straight from the course for credits. Every question comes with its explanation and source.',
      choices: [
        { label: done ? 'Practice mission' : 'Start Signal Mission', run: () => ctx.startMission(entity.id) },
        { label: 'Open the modules', run: () => ctx.go('/modules') },
        { label: 'Not now', run: () => null },
      ],
    };
  }

  if (entity.type === 'puzzle') {
    const def = PUZZLES[entity.id];
    const solved = save.puzzlesDone.includes(entity.id);
    return {
      speaker: def.name,
      portrait: 'sign',
      text: solved ? `${def.solved} You can still run it again for practice.` : def.blurb,
      choices: [
        { label: solved ? 'Practice' : 'Fix it', run: () => ctx.startPuzzle(entity.id) },
        { label: 'Not now', run: () => null },
      ],
    };
  }

  if (entity.type === 'library') {
    return {
      speaker: 'The Library',
      portrait: 'sign',
      text: 'Books on the shelves, computers on the desks, and Pip inside to help you study.',
      choices: [
        { label: 'Go in', run: () => ctx.openLibrary() },
        { label: 'Not now', run: () => null },
      ],
    };
  }

  if (entity.type === 'pad') {
    const fresh = ctx.activatePad(entity.id);
    return {
      speaker: 'Teleport Pad',
      portrait: 'pad',
      text: fresh
        ? `${entity.name} pad linked! You can now fast-travel here from the world map.`
        : `${entity.name} pad is online. Open the world map to travel to any linked pad.`,
      choices: [
        { label: 'Open the world map', run: () => ctx.openMap() },
        { label: 'Close', run: () => null },
      ],
    };
  }

  if (entity.type === 'chest') {
    if (save.chestsOpened.includes(entity.id)) {
      return { speaker: 'Supply Cache', portrait: 'chest', text: 'Empty. You already pulled everything from this cache.' };
    }
    return {
      speaker: 'Supply Cache',
      portrait: 'chest',
      text: `You unlock the supply cache and find ${entity.credits} credits!`,
      onDone: () => ctx.openChest(entity.id, entity.credits),
    };
  }

  if (entity.id === 'tipbot') {
    const slot = entity.tip ?? 0;
    const n = tipCursor[slot] ?? slot * 5;
    tipCursor[slot] = n + 1;
    return { speaker: 'Helper Bot', portrait: 'tipbot', text: TIPS[n % TIPS.length] };
  }

  if (entity.id === 'vendor') {
    return {
      speaker: 'Trader',
      portrait: 'vendor',
      text: 'Health doesn’t grow back out here, friend. Potions mend you, and my spells last five minutes apiece. None of it is cheap.',
      choices: [
        { label: 'Show me your goods', run: () => ctx.go('/arena/trader') },
        { label: 'Maybe later', run: () => null },
      ],
    };
  }

  // Pip: story, quests and hints.
  if (!save.metGuide) {
    return chain([
      { speaker: 'Pip', portrait: 'pip', text: 'You made it through! I’m Pip, your guide. This is Waystation Deck, the last safe spot in the Shattered Reach. Everything you learn in the course powers your abilities here.' },
      { speaker: 'Pip', portrait: 'pip', text: 'The Fracture tore this dimension apart and scattered the four Power Cores. Corrupted creatures, the drifters, now roam the Reach.' },
      { speaker: 'Pip', portrait: 'pip', text: 'Click a drifter to fight it. Pick an ability and answer to charge it. Right answers hit hard, and wrong ones fizzle out.' },
      { speaker: 'Pip', portrait: 'pip', text: 'Drifters are smart: they only ask about what you’ve studied. Read a module’s book in the Library, just up the path, and they can ask about it. Its computer has the video and flashcards, which bring harder questions and term rounds. Small drifters go easy on you. Bosses don’t.' },
      {
        speaker: 'Pip',
        portrait: 'pip',
        text: 'Some drifters guard a pet. Beat one and it runs away, and the pet joins you. Try the Shard Hopper out on the Lumen Flats. Three broken systems around the deck need fixing too. Good luck!',
        onDone: ctx.markGuideMet,
      },
    ]);
  }

  const claimable = QUESTS.filter((q) => !save.questsClaimed.includes(q.id) && q.progress(save).done);
  if (claimable.length > 0) {
    const credits = claimable.reduce((n, q) => n + q.reward.credits, 0);
    return {
      speaker: 'Pip',
      portrait: 'pip',
      text: `Wonderful work! You finished: ${claimable.map((q) => q.title).join(', ')}. That’s ${credits} credits waiting for you.`,
      choices: [
        {
          label: 'Claim rewards',
          run: () => {
            const r = ctx.claimQuests(claimable.map((q) => q.id));
            return {
              speaker: 'Pip',
              portrait: 'pip',
              text: `Here you go: +${r.credits} credits and +${r.xp} Driftfall XP. The Waystation thanks you!`,
            };
          },
        },
      ],
    };
  }

  const next = QUESTS.find((q) => !save.questsClaimed.includes(q.id));
  return {
    speaker: 'Pip',
    portrait: 'pip',
    text: next
      ? `Next up: “${next.title}.” ${next.blurb} Check your quest log any time.`
      : 'You’ve finished every quest in the Reach. More dimensions are on the way. Keep your Power Cores safe!',
    choices: [
      { label: 'Study with me in the Library', run: () => ctx.openLibrary() },
      { label: 'Thanks, Pip', run: () => null },
    ],
  };
}
