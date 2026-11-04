// Auth-state identity guard.
//
// Supabase re-emits SIGNED_IN / TOKEN_REFRESHED on every tab refocus and silent
// token refresh, each time with a new session object. React treats that as a
// brand-new `user`, which re-ran the profile fetch and unmounted guarded pages
// (the cause of "switch tabs and come back to the article"). This keeps the
// existing session object while it is still the same account at the same
// revision, so nothing downstream re-renders or reloads.
type WithUser = { user: { id: string; updated_at?: string } };

export function keepIfSameUser<S extends WithUser>(prev: S | null, next: S | null): S | null {
  if (prev && next && prev.user.id === next.user.id && prev.user.updated_at === next.user.updated_at) return prev;
  return next;
}
