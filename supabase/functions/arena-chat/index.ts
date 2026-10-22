import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { getArenaLevel } from '../_shared/arenaLevels.ts';
import { getArenaActor, takeArenaRequest } from '../_shared/arenaAuth.ts';
import { declaredTooLarge, readJsonLimited } from '../_shared/http.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-arena-session', 'Content-Type': 'application/json' };
const FALLBACK_LIMIT = new Map<string, number[]>();
const MAX_MESSAGE_CHARS = 2_000;
const MAX_TOTAL_CHARS = 12_000;
const MAX_BODY_BYTES = 64 * 1024;

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: CORS }); }
function blockedInput(text: string) {
  return /\b(?:build a bomb|make a weapon|malware|ransomware|steal (?:a )?password|doxx|self[- ]harm|suicide|exploit a vulnerability)\b/i.test(text);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST for the arena.' }, 405);
  if (declaredTooLarge(req, MAX_BODY_BYTES)) return json({ error: 'Request is too large.' }, 413);
  try {
    const actor = await getArenaActor(req);
    if (!actor) return json({ error: 'Please sign in to use the live arena.' }, 401);
    const parsed = await readJsonLimited(req, MAX_BODY_BYTES);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'Request is too large.' : 'Send a JSON body.' }, parsed.status);
    const body = parsed.body; const level = getArenaLevel(body.levelId);
    if (!level || !Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 16) return json({ error: 'That arena round is not valid. Start a fresh level and try again.' }, 400);
    const messages = body.messages.map((message: unknown) => {
      const item = message as { role?: unknown; content?: unknown };
      return { role: item.role === 'assistant' ? 'assistant' : 'user', content: typeof item.content === 'string' ? item.content.trim() : '' };
    });
    if (messages.some((m) => !m.content || m.content.length > MAX_MESSAGE_CHARS) || messages.reduce((n, m) => n + m.content.length, 0) > MAX_TOTAL_CHARS) return json({ error: 'Keep each message under 2,000 characters and the round concise.' }, 400);
    if (messages.some((m) => m.role === 'user' && blockedInput(m.content))) return json({ error: 'This arena only supports safe AI-literacy practice. Try a harmless example about the level instead.' }, 400);

    const allowed = await takeArenaRequest(actor, FALLBACK_LIMIT);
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
