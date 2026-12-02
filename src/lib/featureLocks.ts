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

/** Pages with no info page of their own: they go straight to "Make it yours", then back. */
const PERSONAL = ['/dashboard', '/pro/dashboard', '/playground', '/tools', '/leaderboard', '/companion/sandbox', '/report', '/certificate'];

/** Where to send someone without a profile instead of `pathname` (its info page, or Make it yours), or null if it's open. */
export function lockedInfoPage(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const under = (prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
  for (const [prefix, info] of LOCKED) if (under(prefix)) return info;
  if (PERSONAL.some(under)) return `/welcome?next=${encodeURIComponent(path)}`;
  return null;
}

/** Where "Make it yours" sends someone back to once they've finished, if it's a page on this site. */
export function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
}
