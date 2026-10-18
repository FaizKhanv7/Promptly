import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { adminClient, hashArenaValue } from '../_shared/arenaAuth.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: CORS }); }
function requestKey(req: Request) { return `ip:${(req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim().slice(0, 80)}`; }

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST to sign in.' }, 405);
  try {
    const admin = adminClient(); const expectedUsername = Deno.env.get('ARENA_DEMO_USERNAME'); const expectedPassword = Deno.env.get('ARENA_DEMO_PASSWORD');
    if (!admin || !expectedUsername || !expectedPassword) return json({ error: 'Arena login is not configured yet.' }, 503);
    const body = await req.json(); const username = typeof body.username === 'string' ? body.username.trim() : ''; const password = typeof body.password === 'string' ? body.password : '';
    if (!username || !password || username.length > 80 || password.length > 200) return json({ error: 'Enter a valid username and password.' }, 400);
    const success = username === expectedUsername && password === expectedPassword;
    const { data: canContinue, error: limitError } = await admin.rpc('record_arena_login_attempt', { p_actor: requestKey(req), p_success: success });
    if (limitError) return json({ error: 'Login protection is unavailable. Please try again shortly.' }, 503);
    if (!canContinue) return json({ error: 'Too many failed sign-in attempts. Please wait 15 minutes before trying again.' }, 429);
    if (!success) return json({ error: 'That username or password is not correct.' }, 401);
    const token = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()].join(''); const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
    const { error } = await admin.from('arena_demo_sessions').upsert({ token_hash: await hashArenaValue(token), username, expires_at: expiresAt }, { onConflict: 'token_hash' });
    if (error) return json({ error: 'Could not create your arena session. Please try again.' }, 503);
    return json({ token, username, expiresAt });
  } catch (error) { console.error('arena-login', error); return json({ error: 'Could not sign in. Please try again.' }, 500); }
});
