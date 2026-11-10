// A small, transparent vocabulary bridge for common student wording. No remote call needed.
const RELATED: [RegExp, string][] = [
  [
    /mak(?:e|es|ing) (?:things|facts|stuff) up|fake (?:facts|sources)|wrong answers|invented citations/,
    "hallucination",
  ],
  [/unfair|prejudice|discriminat/, "bias"],
  [/word pieces|split(?:ting)? (?:words|text)|text into numbers/, "token"],
  [
    /teach(?:ing)? (?:a |the )?model|learn(?:ing)? from (?:data|examples)/,
    "training",
  ],
  [/remember(?:ing)? everything|too (?:much|well).*training/, "overfitting"],
  [/which words matter|words.*context|focus.*words/, "attention"],
  [/random|variety|creative answers/, "temperature"],
  [/private information|personal data|keep.*secret/, "privacy"],
  [/who owns|ownership|creative rights/, "copyright"],
  [/power usage|electricity|carbon|energy/, "energy"],
];
export function conceptMatches(text: string, query: string) {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return true;
  const extra = RELATED.filter(([pattern]) => pattern.test(normalized)).map(
    ([, term]) => term,
  );
  const words = normalized
    .split(/\W+/)
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          "the",
          "and",
          "how",
          "what",
          "does",
          "why",
          "with",
          "that",
          "about",
        ].includes(w),
    );
  const haystack = text.toLowerCase();
  return (
    extra.some((term) => haystack.includes(term)) ||
    haystack.includes(normalized) ||
    (words.length > 0 && words.every((word) => haystack.includes(word)))
  );
}
