import { MODULES } from '../../data/modules';
import type { TopicId, ZoneId } from '../types';

// Every course module is a topic. They all live in the first zone for now; the
// other zones are teasers until their own content is wired up.
export const TOPICS = Object.fromEntries(
  MODULES.map((m) => [m.id, { label: m.title, zone: 'basics' as ZoneId, moduleId: m.id }]),
) as Record<TopicId, { label: string; zone: ZoneId; moduleId: string }>;

export const ZONES: Record<ZoneId, { name: string; blurb: string; boss: string; available: boolean; moduleId: string }> = {
  basics: {
    name: 'The Shattered Reach',
    blurb: 'A broken dimension to repower. Questions come straight from the course modules.',
    boss: 'Breach Warden',
    available: true,
    moduleId: 'fundamentals',
  },
  prompting: {
    name: 'Frostspire',
    blurb: 'Ice towers floating over nothing.',
    boss: 'Frost Vortex',
    available: false,
    moduleId: 'tools',
  },
  hood: {
    name: 'The Undercity',
    blurb: 'The machinery beneath the world.',
    boss: 'Iron Golem',
    available: false,
    moduleId: 'fundamentals',
  },
  safety: {
    name: 'The Sanctum',
    blurb: 'A silent city behind a sealed gate.',
    boss: 'Mirror Hydra',
    available: false,
    moduleId: 'ethics',
  },
};
