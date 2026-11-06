export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
const USERNAME_PATTERN = /^[A-Za-z0-9_]+$/;

/** Returns a user-facing problem with `value`, or null when it is acceptable. */
export function validateUsername(value: string): string | null {
  const name = value.trim();
  if (!name) return 'Enter a username.';
  if (name.length < USERNAME_MIN) return `Usernames need at least ${USERNAME_MIN} characters.`;
  if (name.length > USERNAME_MAX) return `Usernames can be at most ${USERNAME_MAX} characters.`;
  if (!USERNAME_PATTERN.test(name)) return 'Use only letters, numbers and underscores (no spaces).';
  return null;
}

type DbError = { code?: string; message?: string; details?: string } | null | undefined;

/** Turns a Postgres/PostgREST error from claim_username into a message for the screen. */
export function usernameErrorMessage(error: DbError): string {
  switch (error?.code) {
    case '23505':
      return 'That username is already taken. Try another one.';
    case '22023':
      return 'Use 3–20 letters, numbers or underscores.';
    case 'P0001':
      return 'Your account already has a username.';
    case '42501':
      return 'Please sign in again to choose a username.';
    default:
      return 'We couldn’t save your username. Check your connection and try again.';
  }
}
