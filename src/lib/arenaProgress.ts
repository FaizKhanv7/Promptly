import type { ArenaFlawType } from '../data/arenaLevels';
import { accountStorageKey } from './accountStorage';

export type ArenaGraphNode = { id: string; label: string; type: ArenaFlawType; createdAt: string };
const KEY = 'neuron-arena-graph-v1';
export const ARENA_GRAPH_UPDATED_EVENT = 'neuron-arena-graph-updated';

export function loadArenaGraph(): ArenaGraphNode[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(accountStorageKey(KEY)) ?? '[]');
    return Array.isArray(value) ? value.filter((node): node is ArenaGraphNode =>
      node && typeof node.id === 'string' && typeof node.label === 'string' && typeof node.type === 'string') : [];
  } catch { return []; }
}

export function addArenaGraphNode(type: ArenaFlawType, label: string) {
  const existing = loadArenaGraph();
  if (existing.some((node) => node.type === type)) return existing;
  const next = [...existing, { id: `${type}-${Date.now()}`, label, type, createdAt: new Date().toISOString() }];
  window.localStorage.setItem(accountStorageKey(KEY), JSON.stringify(next));
  window.dispatchEvent(new Event(ARENA_GRAPH_UPDATED_EVENT));
  return next;
}
