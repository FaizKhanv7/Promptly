import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export type ArenaActor = { kind: 'user'; userId: string; rateKey: string } | { kind: 'demo'; username: string; rateKey: string };

export function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  return url && serviceKey ? createClient(url, serviceKey) : null;
}

async function hash(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function getArenaActor(req: Request): Promise<ArenaActor | null> {
  const url = Deno.env.get('SUPABASE_URL'); const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const bearer = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (url && anon && bearer) {
    const { data } = await createClient(url, anon).auth.getUser(bearer);
    if (data.user) return { kind: 'user', userId: data.user.id, rateKey: `user:${data.user.id}` };
  }
  const session = req.headers.get('x-arena-session'); const admin = adminClient();
  if (!session || !admin) return null;
  const { data } = await admin.from('arena_demo_sessions').select('username, expires_at').eq('token_hash', await hash(session)).maybeSingle();
  if (!data || new Date(data.expires_at as string).getTime() <= Date.now()) return null;
  return { kind: 'demo', username: data.username as string, rateKey: `demo:${data.username as string}` };
}

export async function takeArenaRequest(actor: ArenaActor, fallback: Map<string, number[]>) {
  const admin = adminClient();
  if (admin) {
    const rpc = actor.kind === 'user'
      ? admin.rpc('check_arena_rate_limit', { p_user_id: actor.userId })
      : admin.rpc('check_demo_arena_rate_limit', { p_actor: actor.rateKey });
    const { data, error } = await rpc;
    if (!error) return data === true;
  }
  const now = Date.now(); const recent = (fallback.get(actor.rateKey) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 20) return false;
  recent.push(now); fallback.set(actor.rateKey, recent); return true;
}

export { hash as hashArenaValue };
