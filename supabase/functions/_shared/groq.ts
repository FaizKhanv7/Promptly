// Chat-completions endpoint. GROQ_BASE_URL is for tests only (the security suite points it at a local
// fake server); it is set by whoever operates the function, never by callers, and the API key is sent to it.
export function groqChatUrl() {
  const base = (Deno.env.get('GROQ_BASE_URL') || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
  return `${base}/chat/completions`;
}
