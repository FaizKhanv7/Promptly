// Dialogue content for NPCs, signs, chests, gates and glitch encounters.
// Built fresh on every interaction from the current save, so what an NPC
// says always reflects real progress.

import { ENEMY_BY_ID } from '../data/enemies';
import { QUESTS } from '../data/quests';
import { SPECIES_BY_ID } from '../data/pets';
import type { ArenaSave } from '../types';
import { unlockHint } from '../lib/unlock';
import { TIPS } from '../data/tips';
import type { WorldEntity } from './map';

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

export type DialogCtx = {
  save: ArenaSave;
  go: (path: string) => void;
  /** Stores the player's spot and heads into a fight. */
  fight: (enemyId: string) => void;
  claimQuests: (ids: string[]) => { credits: number; xp: number };
  openChest: (id: string, credits: number) => void;
  markGuideMet: () => void;
  /** Links a teleport pad; true the first time. */
  activatePad: (id: string) => boolean;
  openMap: () => void;
  startMission: (terminalId: string) => void;
  missionDoneToday: (terminalId: string) => boolean;
};

// Each tip bot walks through the tips in order, one per conversation.
const tipCursor: Record<number, number> = {};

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
        ? ' This one is a boss. It gets tougher below half health.'
        : enemy.kind === 'miniboss'
          ? ` ${enemy.gimmick ?? ''}`
          : rescue && !owned
            ? ` Weaken it, then Align it to rescue ${rescue.name}.`
            : '';
    return {
      speaker: enemy.name,
      portrait: 'enemy',
      enemyId: enemy.id,
      text: `${enemy.tagline}${extra}${cleared ? ' (You’ve beaten it before.)' : ''}`,
      choices: [
        { label: cleared ? 'Fight again' : 'Battle!', run: () => ctx.fight(enemy.id) },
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
        ? 'Data Mission complete for today. You can still practice for fun, or read up in the modules.'
        : 'Data Mission: answer 3 questions straight from the course for credits. Every question comes with its explanation and source.',
      choices: [
        { label: done ? 'Practice mission' : 'Start Data Mission', run: () => ctx.startMission(entity.id) },
        { label: 'Open the modules', run: () => ctx.go('/modules') },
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
      return { speaker: 'Data Cache', portrait: 'chest', text: 'Empty. You already pulled everything from this cache.' };
    }
    return {
      speaker: 'Data Cache',
      portrait: 'chest',
      text: `You unlock the data cache and find ${entity.credits} credits!`,
      onDone: () => ctx.openChest(entity.id, entity.credits),
    };
  }

  if (entity.id === 'tipbot') {
    const slot = entity.tip ?? 0;
    const n = tipCursor[slot] ?? slot * 5;
    tipCursor[slot] = n + 1;
    return { speaker: 'Tip Bot', portrait: 'tipbot', text: TIPS[n % TIPS.length] };
  }

  if (entity.id === 'vendor') {
    return {
      speaker: 'Vendor Bot',
      portrait: 'vendor',
      text: 'Headgear, jackets and cursor glows, all earned and never sold for real money. Want to browse?',
      choices: [
        { label: 'Browse the shop', run: () => ctx.go('/arena/shop') },
        { label: 'Maybe later', run: () => null },
      ],
    };
  }

  // Pip: story, quests and hints.
  if (!save.metGuide) {
    return chain([
      { speaker: 'Pip', portrait: 'pip', text: 'Welcome to the AI Lab, engineer! I’m Pip, your guide. Everything you learn in the course powers your programs here.' },
      { speaker: 'Pip', portrait: 'pip', text: 'The Overfitter corrupted our systems and scattered the four Alignment Keys. Glitches now roam the data field.' },
      { speaker: 'Pip', portrait: 'pip', text: 'Click a glitch to fight it. Pick a program and answer to run it. Right answers hit hard, and wrong ones crash it.' },
      {
        speaker: 'Pip',
        portrait: 'pip',
        text: 'Weaken a glitch, then Align it, and it can become your pet. Try the Buzzword Blob to the south-east. Good luck!',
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
              text: `Here you go: +${r.credits} credits and +${r.xp} Arena XP. The Academy thanks you!`,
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
      : 'You’ve finished every quest in the data field. More zones are on the way. Keep your keys safe!',
  };
}
