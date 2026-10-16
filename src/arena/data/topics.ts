import { MODULES } from '../../data/modules';
import type { TopicId, ZoneId } from '../types';

// Every course module is a topic. They all live in the Meadow for now; the
// other zones are teasers until their own content is wired up.
export const TOPICS = Object.fromEntries(
  MODULES.map((m) => [m.id, { label: m.title, zone: 'basics' as ZoneId, moduleId: m.id }]),
) as Record<TopicId, { label: string; zone: ZoneId; moduleId: string }>;

export const ZONES: Record<ZoneId, { name: string; blurb: string; boss: string; available: boolean; moduleId: string }> = {
  basics: {
    name: 'The Basics',
    blurb: 'The Data Field. Questions come straight from the course modules.',
    boss: 'Jargon Jester',
    available: true,
    moduleId: 'fundamentals',
  },
  prompting: {
    name: 'Prompt Peaks',
    blurb: 'Where vague requests go to die.',
    boss: 'Vague Vortex',
    available: false,
    moduleId: 'tools',
  },
  hood: {
    name: 'Under the Hood',
    blurb: 'The machinery behind the models.',
    boss: 'Overfit Golem',
    available: false,
    moduleId: 'fundamentals',
  },
  safety: {
    name: 'Safety Sanctum',
    blurb: 'Truth, fairness and privacy.',
    boss: 'Hallucination Hydra',
    available: false,
    moduleId: 'ethics',
  },
};
