import { MODULES, STEP_ORDER, XP } from '../data/modules.ts';
import { PRO_TRACKS } from '../data/proTracks.ts';
import { PRO_LAB_TOOLS } from '../data/proLabTools.ts';
import { ARENA_LEVELS } from '../data/arenaLevels.ts';

const PRO_AWARDS = Object.fromEntries([
  ...PRO_TRACKS.flatMap(({ lessons }) => lessons.map(({ id, xpReward }) => [id, xpReward] as const)),
  ...PRO_LAB_TOOLS.map(({ awardId }) => [awardId, 35] as const),
  ['pro-lab-neural-spiral', 50],
]);

const OPTIONAL_AWARDS: Record<string, number> = {
  ...PRO_AWARDS,
  'ai-tour-complete': 50,
  ...Object.fromEntries(ARENA_LEVELS.map(({ id }) => [`arena-${id}`, 15])),
};

export const STANDARD_XP_MAX = MODULES.length * (STEP_ORDER.reduce((sum, step) => sum + XP[step], 0) + XP.moduleBonus);
export const OPTIONAL_XP_MAX = Object.values(OPTIONAL_AWARDS).reduce((sum, xp) => sum + xp, 0);
export const PRO_XP_MAX = Object.values(PRO_AWARDS).reduce((sum, xp) => sum + xp, 0);

export const isProAward = (id: string) => Object.hasOwn(PRO_AWARDS, id);

export function earnedOptionalXp(awards: Record<string, number>, proOnly = false) {
  const catalog = proOnly ? PRO_AWARDS : OPTIONAL_AWARDS;
  return Object.entries(catalog).reduce((sum, [id, max]) => sum + Math.min(awards[id] ?? 0, max), 0);
}

export const CORE_MODULE_IDS = ['fundamentals', 'tools', 'ethics'] as const;

const LEVELS = [
  { name: 'Novice', modules: 0 },
  { name: 'Learner', modules: 1 },
  { name: 'Practitioner', modules: 2 },
  { name: 'AI-Literate Scholar', modules: 3 },
  { name: 'Promptly Master', modules: MODULES.length },
];

export type Level = {
  name: string;
  index: number;
  modulesIntoLevel: number;
  modulesForNext: number;
};

export function getLevel(masteredModuleIds: readonly string[]): Level {
  const mastered = new Set(masteredModuleIds);
  // The first three ranks count core mastery. Advanced modules contribute
  // toward the final rank after the learner has mastered the core.
  const core = CORE_MODULE_IDS.filter((id) => mastered.has(id)).length;
  const count = core === CORE_MODULE_IDS.length
    ? MODULES.filter(({ id }) => mastered.has(id)).length
    : core;
  const index = LEVELS.findLastIndex(({ modules }) => count >= modules);
  const current = LEVELS[index];
  const next = LEVELS[index + 1];
  return {
    name: current.name,
    index,
    modulesIntoLevel: count - current.modules,
    modulesForNext: next ? next.modules - current.modules : 0,
  };
}
