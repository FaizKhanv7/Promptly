import { useLearner } from './useLearner';

// Each feature's info page: what it is, with an animated preview and a button
// into the real thing. The features themselves open only after "Make it
// yours": until someone has a profile, every feature page (and every page
// inside one) sends them to its info page instead, and the info page's button
// leads to "Make it yours" first.
const INFO_PAGE: Record<string, string> = {
  '/modules': '/explore/modules',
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

/** Returns a function for links that open a feature: straight there with a profile, through "Make it yours" without one. */
export function useOpenLink() {
  const learner = useLearner();
  return (to: string) => (learner ? to : `/welcome?next=${encodeURIComponent(to)}`);
}
