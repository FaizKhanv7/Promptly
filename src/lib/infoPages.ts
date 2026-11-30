import { useLearner } from './useLearner';

// Each feature's info page: what it is, with an animated preview and a button
// into the real thing. A first-time visitor (no profile yet) lands here from
// the nav and footer; once someone has set up a profile, links go straight to
// the feature.
const INFO_PAGE: Record<string, string> = {
  '/modules': '/explore/modules',
  '/blasts': '/explore/blasts',
  '/arena': '/explore/arena',
  '/tour': '/explore/tour',
  '/calendar': '/explore/calendar',
  '/challenges': '/explore/challenges',
  '/teacher/preview': '/explore/teachers',
  '/pro/modules': '/pro/explore/modules',
  '/pro/lab': '/pro/explore/lab',
};

/** Returns a function that maps a feature link to its info page for new visitors. */
export function useFeatureLink() {
  const learner = useLearner();
  return (to: string) => (learner ? to : INFO_PAGE[to] ?? to);
}
