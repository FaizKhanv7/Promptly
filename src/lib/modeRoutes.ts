// Leaving Pro lands you on the equivalent Standard page rather than always
// dumping you on its home; pages with no counterpart fall back to home.
export const isProPath = (path: string) => path === '/pro' || path.startsWith('/pro/');

export function toStandardPath(pathname: string): string {
  if (pathname === '/pro/modules' || pathname.startsWith('/pro/track/')) return '/modules';
  if (pathname === '/pro/explore/modules') return '/explore/modules';
  if (pathname === '/pro/dashboard') return '/dashboard';
  return '/';
}
