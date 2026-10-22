import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { adminClient } from './arenaAuth.ts';

// Request bodies are capped per function. Content-Length is checked first (cheap),
// then the stream is counted so a chunked/lying client is cut off too.
export function declaredTooLarge(req: Request, maxBytes: number) {
  const length = Number(req.headers.get('content-length'));
  return Number.isFinite(length) && length > maxBytes;
}

export async function readJsonLimited(req: Request, maxBytes: number): Promise<{ ok: true; body: any } | { ok: false; status: 400 | 413 }> {
  if (declaredTooLarge(req, maxBytes)) return { ok: false, status: 413 };
  if (!req.body) return { ok: false, status: 400 };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { await reader.cancel(); return { ok: false, status: 413 }; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return { ok: true, body: JSON.parse(new TextDecoder().decode(bytes)) }; } catch { return { ok: false, status: 400 }; }
}

// A real signed-in user only. The public anon key is a valid JWT for the gateway
// but has no user, so getUser() rejects it.
export async function getSignedInUser(req: Request): Promise<{ id: string } | null> {
  const url = Deno.env.get('SUPABASE_URL'); const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const bearer = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!url || !anon || !bearer) return null;
  const { data, error } = await createClient(url, anon).auth.getUser(bearer);
  if (error || !data.user || data.user.is_anonymous) return null;
  return { id: data.user.id };
}

// Postgres-backed fixed window (check_function_rate_limit, service role only); falls back
// to a per-instance in-memory window if the database call fails.
export async function takeRateLimit(actor: string, bucket: string, limit: number, windowSeconds: number, fallback: Map<string, number[]>) {
  const admin = adminClient();
  if (admin) {
    const { data, error } = await admin.rpc('check_function_rate_limit', { p_actor: actor, p_bucket: bucket, p_limit: limit, p_window_seconds: windowSeconds });
    if (!error) return data === true;
  }
  const now = Date.now(); const key = `${bucket}:${actor}`;
  const recent = (fallback.get(key) ?? []).filter((time) => now - time < windowSeconds * 1000);
  if (recent.length >= limit) return false;
  recent.push(now); fallback.set(key, recent); return true;
}
