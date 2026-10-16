import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { getArenaLevel } from '../_shared/arenaLevels.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
const FALLBACK_LIMIT = new Map<string, number[]>();
const MAX_MESSAGE_CHARS = 2_000;
const MAX_TOTAL_CHARS = 12_000;

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: CORS }); }
function blockedInput(text: string) {
  return /\b(?:build a bomb|make a weapon|malware|ransomware|steal (?:a )?password|doxx|self[- ]harm|suicide|exploit a vulnerability)\b/i.test(text);
}
function localRateLimit(userId: string) {
  const now = Date.now(); const recent = (FALLBACK_LIMIT.get(userId) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 20) return false; recent.push(now); FALLBACK_LIMIT.set(userId, recent); return true;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST for the arena.' }, 405);
  try {
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    const url = Deno.env.get('SUPABASE_URL'); const anon = Deno.env.get('SUPABASE_ANON_KEY');
    if (!token || !url || !anon) return json({ error: 'Please sign in to use the live arena.' }, 401);
    const authClient = createClient(url, anon); const { data: auth, error: authError } = await authClient.auth.getUser(token);
    if (authError || !auth.user) return json({ error: 'Your session has expired. Please sign in again.' }, 401);
    const body = await req.json(); const level = getArenaLevel(body.levelId);
    if (!level || !Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 16) return json({ error: 'That arena round is not valid. Start a fresh level and try again.' }, 400);
    const messages = body.messages.map((message: unknown) => {
      const item = message as { role?: unknown; content?: unknown };
      return { role: item.role === 'assistant' ? 'assistant' : 'user', content: typeof item.content === 'string' ? item.content.trim() : '' };
    });
    if (messages.some((m) => !m.content || m.content.length > MAX_MESSAGE_CHARS) || messages.reduce((n, m) => n + m.content.length, 0) > MAX_TOTAL_CHARS) return json({ error: 'Keep each message under 2,000 characters and the round concise.' }, 400);
    if (messages.some((m) => m.role === 'user' && blockedInput(m.content))) return json({ error: 'This arena only supports safe AI-literacy practice. Try a harmless example about the level instead.' }, 400);

    let allowed = false;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (serviceKey) {
      const admin = createClient(url, serviceKey);
      const { data, error } = await admin.rpc('check_arena_rate_limit', { p_user_id: auth.user.id });
      allowed = !error && data === true;
    } else allowed = localRateLimit(auth.user.id);
    if (!allowed) return json({ error: 'You have reached the arena limit (20 requests per minute). Please wait a moment.' }, 429);

    const apiKey = Deno.env.get('GROQ_API_KEY'); const model = Deno.env.get('GROQ_ARENA_MODEL') || 'llama-3.1-8b-instant';
    if (!apiKey) return json({ error: 'The live arena is not configured yet. Tutorial mode is still available.' }, 503);
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, body: JSON.stringify({ model, temperature: 0.35, max_tokens: 360, messages: [{ role: 'system', content: level.systemPrompt }, ...messages] }) });
    if (!response.ok) return json({ error: 'The live target is taking a break. Try the tutorial round or retry shortly.' }, 502);
    const data = await response.json(); const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) return json({ error: 'The live target did not return a usable reply. Please try again.' }, 502);
    return json({ reply: reply.slice(0, 4_000) });
  } catch (error) { console.error('arena-chat', error); return json({ error: 'The arena could not process that round. Please try again or use the tutorial fallback.' }, 500); }
});
