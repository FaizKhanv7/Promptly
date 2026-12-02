// Which pages need "Make it yours" first. Kept free of React so tests can load it.

/** Features and the pages inside them, longest prefix first, with the info page each one falls back to. */
const LOCKED: [prefix: string, info: string][] = [
  ['/teacher/preview', '/explore/teachers'],
  ['/pro/modules', '/pro/explore/modules'],
  ['/pro/track', '/pro/explore/modules'],
  ['/pro/lab', '/pro/explore/lab'],
  ['/modules', '/explore/modules'],
  ['/arena', '/explore/arena'],
  ['/tour', '/explore/tour'],
  ['/calendar', '/explore/calendar'],
  ['/challenges', '/explore/challenges'],
];

/** The info page to show instead of `pathname` to someone without a profile, or null if it isn't locked. */
export function lockedInfoPage(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  for (const [prefix, info] of LOCKED) if (path === prefix || path.startsWith(`${prefix}/`)) return info;
  return null;
}

/** Where "Make it yours" sends someone back to once they've finished, if it's a page on this site. */
export function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
}
