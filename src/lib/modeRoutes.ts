// Standard <-> Pro switching lands you on the equivalent page in the other
// mode rather than always dumping you on its home. Pages with no counterpart
// fall back to the other mode's home.
export const isProPath = (path: string) => path === '/pro' || path.startsWith('/pro/');

export function toProPath(pathname: string): string {
  if (pathname === '/modules' || pathname.startsWith('/modules/')) return '/pro/modules';
  if (pathname === '/explore/modules') return '/pro/explore/modules';
  if (pathname.startsWith('/companion')) return '/pro/lab';
  if (pathname === '/dashboard') return '/pro/dashboard';
  return '/pro';
}

export function toStandardPath(pathname: string): string {
  if (pathname === '/pro/modules' || pathname.startsWith('/pro/track/')) return '/modules';
  if (pathname === '/pro/explore/modules') return '/explore/modules';
  if (pathname === '/pro/dashboard') return '/dashboard';
  return '/';
}
