import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { adminClient, hashArenaValue } from '../_shared/arenaAuth.ts';
import { declaredTooLarge, readJsonLimited } from '../_shared/http.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: CORS }); }
const MAX_BODY_BYTES = 4 * 1024;
// Client IP for the per-IP throttle. `cf-connecting-ip` is set by Cloudflare in front of
// Supabase Edge Functions and overwrites any client-sent value, so it cannot be spoofed
// there. x-forwarded-for is client-appendable: only its LAST entry (added by the nearest
// proxy) is used, never the first. The per-username lock below is the real defence when
// the IP is shared or unknown.
function requestKey(req: Request) {
  const cf = req.headers.get('cf-connecting-ip')?.trim();
  const forwarded = req.headers.get('x-forwarded-for')?.split(',').map((part) => part.trim()).filter(Boolean).pop();
  return `ip:${(cf || forwarded || 'unknown').slice(0, 80)}`;
}
function sameSecret(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST to sign in.' }, 405);
  if (declaredTooLarge(req, MAX_BODY_BYTES)) return json({ error: 'Request is too large.' }, 413);
  try {
    const admin = adminClient(); const expectedUsername = Deno.env.get('ARENA_DEMO_USERNAME'); const expectedPassword = Deno.env.get('ARENA_DEMO_PASSWORD');
    if (!admin || !expectedUsername || !expectedPassword) return json({ error: 'Arena login is not configured yet.' }, 503);
    const parsed = await readJsonLimited(req, MAX_BODY_BYTES);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'Request is too large.' : 'Enter a valid username and password.' }, parsed.status);
    const body = parsed.body; const username = typeof body.username === 'string' ? body.username.trim() : ''; const password = typeof body.password === 'string' ? body.password : '';
    if (!username || !password || username.length > 80 || password.length > 200) return json({ error: 'Enter a valid username and password.' }, 400);
    const success = sameSecret(username, expectedUsername) && sameSecret(password, expectedPassword);
    // Global per-username lock (rotating IPs does not help): the one real username has its own
    // counter, every other guess shares a single bucket so the table cannot be grown at will.
    // Trade-off: an attacker can lock the real username for 15 minutes with 5 bad guesses.
    const userKey = sameSecret(username.toLowerCase(), expectedUsername.toLowerCase()) ? `user:${expectedUsername.toLowerCase()}` : 'user:__unknown__';
    const [ipCheck, userCheck] = await Promise.all([
      admin.rpc('record_arena_login_attempt', { p_actor: requestKey(req), p_success: success }),
      admin.rpc('record_arena_login_attempt', { p_actor: userKey, p_success: success }),
    ]);
    const limitError = ipCheck.error ?? userCheck.error; const canContinue = ipCheck.data === true && userCheck.data === true;
    if (limitError) return json({ error: 'Login protection is unavailable. Please try again shortly.' }, 503);
    if (!canContinue) return json({ error: 'Too many failed sign-in attempts. Please wait 15 minutes before trying again.' }, 429);
    if (!success) return json({ error: 'That username or password is not correct.' }, 401);
    const token = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()].join(''); const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
    const { error } = await admin.from('arena_demo_sessions').upsert({ token_hash: await hashArenaValue(token), username, expires_at: expiresAt }, { onConflict: 'token_hash' });
    if (error) return json({ error: 'Could not create your arena session. Please try again.' }, 503);
    return json({ token, username, expiresAt });
  } catch (error) { console.error('arena-login', error); return json({ error: 'Could not sign in. Please try again.' }, 500); }
});
