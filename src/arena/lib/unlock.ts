import { ELITE_UNLOCK_ID, ENEMIES } from '../data/enemies';
import type { Enemy } from '../types';
import { studyLock, type Learned } from './knowledge';

/** How many regular glitches must be debugged before the mini-boss gate opens. */
export const GLITCHES_FOR_DEN = 5;

export const regularsCleared = (zone: Enemy['zone'], cleared: string[]) =>
  ENEMIES.filter((e) => e.zone === zone && e.kind === 'regular' && cleared.includes(e.id)).length;

/**
 * The mini-boss needs several drifters beaten, and the boss needs the mini-boss.
 * With what the player has studied passed in, a fight also needs at least one book read:
 * drifters only ask about studied modules, so before that they have nothing to ask (see knowledge.ts).
 */
export function unlockHint(enemy: Enemy, cleared: string[], learned?: Learned): string | null {
  const order = orderHint(enemy, cleared);
  if (order) return order;
  return learned ? studyLock(learned) : null;
}

function orderHint(enemy: Enemy, cleared: string[]): string | null {
  const inZone = ENEMIES.filter((e) => e.zone === enemy.zone);
  if (enemy.kind === 'miniboss') {
    const n = regularsCleared(enemy.zone, cleared);
    const need = GLITCHES_FOR_DEN - n;
    return need > 0 ? `Defeat ${need} more drifter${need === 1 ? '' : 's'} first` : null;
  }
  if (enemy.kind === 'boss') {
    const mini = inZone.find((e) => e.kind === 'miniboss');
    return mini && !cleared.includes(mini.id) ? `Defeat ${mini.name} first` : null;
  }
  return null;
}

/** Once the Breach Warden falls, every regular drifter you've beaten can be re-fought as an Elite. */
export function canElite(enemy: Enemy, cleared: string[]): boolean {
  return enemy.kind === 'regular' && cleared.includes(ELITE_UNLOCK_ID) && cleared.includes(enemy.id);
}
