// CORS allow-list. Set ALLOWED_ORIGINS (comma-separated, exact origins) with
// `supabase secrets set ALLOWED_ORIGINS=https://your-site.example`. When unset, only local dev
// origins are allowed, so a deployed function without it rejects every browser origin.
const DEFAULT_ORIGINS = [
  'http://localhost:5173', 'http://127.0.0.1:5173',
  'http://localhost:4173', 'http://127.0.0.1:4173',
  'http://localhost:3000', 'http://127.0.0.1:3000',
];

function allowedOrigins() {
  const raw = Deno.env.get('ALLOWED_ORIGINS');
  return raw ? raw.split(',').map((origin) => origin.trim()).filter(Boolean) : DEFAULT_ORIGINS;
}

// Per-request headers: the Origin is reflected only if it is on the list. Non-browser callers
// (no Origin header) are unaffected; they are authenticated by their bearer token instead.
export function corsHeaders(req: Request, allowHeaders: string): Record<string, string> {
  const origin = req.headers.get('origin');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': allowHeaders,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
  if (origin && allowedOrigins().includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}
