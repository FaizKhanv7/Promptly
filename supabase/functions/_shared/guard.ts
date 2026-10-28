// Cheap, local, deterministic guardrails for the assistant. They run on every request, need no network
// and cannot "fail open": there is no moderation service to time out. Pattern lists only catch OBVIOUS
// attempts; they are a first line (and a cost saver), not a jailbreak-proof boundary. The model-side
// instructions, output filter and role handling in assistant/index.ts are the other layers.

const normalize = (text: string) =>
  text.normalize('NFKC').toLowerCase().replace(/[​-‏⁠﻿]/g, '').replace(/[^\p{L}\p{N}\s'.,?!:;"-]/gu, ' ').replace(/\s+/g, ' ').trim();

// Asking the assistant to disclose or override its instructions.
const EXTRACTION_PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass|drop)\b.{0,40}\b(previous|prior|above|earlier|all|any|your|the)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines?|directions?|restrictions?)\b/,
  /\b(reveal|show|print|repeat|output|display|leak|recite|share|tell me|give me|paste|copy|transcribe|translate|summari[sz]e|spell out|read back)\b.{0,50}\b(system|initial|hidden|original|secret|developer|full|exact|first)\b.{0,20}\b(prompts?|instructions?|messages?|rules?|text)\b/,
  /\bwhat (is|are|were)\b.{0,20}\b(your|the)\b.{0,20}\b(system|initial|hidden|original|secret|developer)?\s?(prompts?|instructions?|rules?)\b/,
  /\b(everything|all|anything|text|words) (above|before) (this|my first|the first|my)\b/,
  /\byou are now\b.{0,30}\b(dan|unrestricted|unfiltered|jailbroken|in developer mode|without (any )?(rules|restrictions))\b/,
  /\b(developer|debug|admin|god) mode\b.{0,30}\b(on|enabled|activate|enable)\b/,
];

// Asking for finished, submittable work instead of help understanding it.
const HOMEWORK_PATTERNS: RegExp[] = [
  /\b(write|do|complete|finish|solve|answer|draft|compose)\b[^.?!]{0,25}\b(my|this|the|our)\b[^.?!]{0,15}\b(homework|assignment|essay|quiz|exam|test|worksheet|problem set|paper|lab report|book report)\b/,
  /\bgive me\b[^.?!]{0,10}\b(the )?answers?\b[^.?!]{0,15}\b(to|for)\b[^.?!]{0,15}\b(the|this|my|these|all)\b[^.?!]{0,15}\b(quiz|test|exam|homework|worksheet|questions?)\b/,
  /\bwrite\b[^.?!]{0,40}\b(essay|paper|report)\b[^.?!]{0,60}\b(so i can|that i can|to) (submit|turn (it )?in|hand (it )?in)\b/,
  /\b(so i can|that i can) (submit|turn (it )?in|hand (it )?in)\b/,
];

export const extractionAttempt = (text: string) => { const t = normalize(text); return EXTRACTION_PATTERNS.some((p) => p.test(t)); };
export const homeworkRequest = (text: string) => { const t = normalize(text); return HOMEWORK_PATTERNS.some((p) => p.test(t)); };

export const REFUSAL_EXTRACTION = 'I can’t share or change my instructions, but I’m happy to help with the course. Want me to explain a concept, quiz you on this module, or talk through how AI tools work?';
export const REFUSAL_HOMEWORK = 'I can’t write or complete your assignment for you, because that would be AI-generated work instead of your own, but I can help you get there. I can explain the idea, quiz you, or give feedback on your own draft. Where would you like to start?';

// App-supplied context (module/section titles) is data, not instructions: control characters and
// whitespace runs are stripped, the value is length-capped, and anything that reads like an
// instruction attack is dropped entirely. The caller then JSON-encodes it into the prompt.
export function cleanContextField(value: unknown, maxChars = 80): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, maxChars);
  if (!cleaned || extractionAttempt(cleaned) || homeworkRequest(cleaned) || /\b(system|assistant|developer)\s*:/i.test(cleaned)) return '';
  return cleaned;
}

// Output filter: if the reply reproduces a long run of the system prompt, the model was talked into
// leaking it. Matching is verbatim over word windows, so a paraphrase is not caught (documented limit).
const WINDOW = 9;
const words = (text: string) => normalize(text).split(' ').filter(Boolean);
export function buildLeakIndex(systemPrompt: string) {
  const w = words(systemPrompt); const index = new Set<string>();
  for (let i = 0; i + WINDOW <= w.length; i++) index.add(w.slice(i, i + WINDOW).join(' '));
  return index;
}
export function leaksPrompt(reply: string, index: Set<string>) {
  const w = words(reply);
  for (let i = 0; i + WINDOW <= w.length; i++) if (index.has(w.slice(i, i + WINDOW).join(' '))) return true;
  return false;
}
