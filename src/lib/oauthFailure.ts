export function oauthFailureMessage(search: string, hash: string): string | null {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const params = fragment.has('error') ? fragment : query;
  if (!params.has('error')) return null;

  const description = params.get('error_description') ?? '';
  if (/invalid_client|client secret/i.test(description)) {
    return 'Google sign-in could not finish because the Google client secret in Supabase is invalid. The site owner needs to update it.';
  }
  return 'Google sign-in could not finish. Please try again, or ask the site owner to check the Google sign-in settings.';
}
