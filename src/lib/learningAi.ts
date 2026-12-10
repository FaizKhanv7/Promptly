import {
  REPLY_LANGUAGES,
  validLearningResult,
  type ReplyLanguage,
  type LearningRequest,
  type LearningResult,
} from "./learningContract";
export type { LearningResult } from "./learningContract";

const cache = new Map<string, LearningResult>();
export async function learningTask(
  request: LearningRequest,
  signal?: AbortSignal,
): Promise<LearningResult> {
  // Replies come back in the language the site is set to.
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang;
  if (!request.language && Object.hasOwn(REPLY_LANGUAGES, lang)) request = { ...request, language: lang as ReplyLanguage };
  const key = JSON.stringify(request);
  const isPip = request.task === 'help' || request.task === 'tutor';
  const saved = isPip ? undefined : cache.get(key);
  if (saved) return saved;
  // Served by Vite in development and by api/learning.ts on Vercel.
  const url = "/api/learning";
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(40000)])
        : AbortSignal.timeout(40000),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(isPip ? "Pip couldn’t connect. Try sending your question again." : "The live experiment could not connect. You can continue with the reviewed example.");
  }
  let value;
  try {
    value = await response.json();
  } catch {
    throw new Error(isPip ? "Pip’s live service is unavailable right now." : "The live AI isn’t reachable right now.");
  }
  if (!response.ok && isPip) {
    if (response.status === 429) throw new Error("Pip is busy. Try again in a moment.");
    if (response.status === 400 && request.task === 'tutor') throw new Error("Pip couldn’t read this question. Try another question.");
    throw new Error("Pip’s live service is unavailable right now. Try again shortly.");
  }
  if (!response.ok)
    throw new Error(
      value.error || "The live experiment is unavailable. Try again shortly.",
    );
  if (!validLearningResult(value))
    throw new Error("This result could not be checked. Try again.");
  if (!isPip) {
    if (cache.size >= 40) cache.delete(cache.keys().next().value!);
    cache.set(key, value);
  }
  return value;
}
