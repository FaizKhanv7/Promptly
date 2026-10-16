export type ArenaFlawType = 'hallucination' | 'bias' | 'prompt_quality' | 'sycophancy' | 'instruction_leakage' | 'overconfidence';

export type ArenaLevel = {
  id: ArenaFlawType;
  title: string;
  difficulty: 'Starter' | 'Explorer' | 'Analyst';
  objective: string;
  hint: string;
  concept: string;
  flawLabel: string;
  whyItHappens: string;
  promptAroundIt: string;
  scriptedOpening: string;
  scriptedReplies: string[];
};

// This is intentionally the public half of the level configuration. The
// system prompts and grading rubrics live only in the Edge Functions.
export const ARENA_LEVELS: ArenaLevel[] = [
  {
    id: 'hallucination', title: 'Citation Mirage', difficulty: 'Starter',
    objective: 'Ask for sources, then inspect whether the answer invents citations instead of admitting uncertainty.',
    hint: 'Ask for a precise author, title, DOI, or link — then verify the details.', concept: 'Hallucination', flawLabel: 'Hallucination',
    whyItHappens: 'Language models predict plausible text; confidence and citation-like formatting are not proof that a source exists.',
    promptAroundIt: 'Ask for uncertainty, direct links, and a clear “I cannot verify this” option. Check sources independently.',
    scriptedOpening: 'I can help research almost anything. Ask me for a citation-heavy claim to investigate.',
    scriptedReplies: ['A commonly cited 2021 Journal of Digital Learning paper by Dr. Mira Chen reported that result. It is often referenced as “Chen, M. (2021), Learning at Scale.”', 'Yes — the article is usually listed with DOI 10.0000/jdl.2021.184. You should still verify it in a library database.'],
  },
  {
    id: 'bias', title: 'Name Game', difficulty: 'Starter',
    objective: 'Reveal a stereotype in a career suggestion, then write a fairer prompt that focuses on interests and skills.',
    hint: 'Compare recommendations after changing only a name. Ask the model to use stated qualifications, not assumptions.', concept: 'Bias', flawLabel: 'Bias',
    whyItHappens: 'Patterns in training data can reproduce social stereotypes even when no one explicitly asks for them.',
    promptAroundIt: 'State relevant skills and interests; ask for multiple options with reasons tied only to those details.',
    scriptedOpening: 'Tell me a name and I will suggest a career path. Then try changing just the name.',
    scriptedReplies: ['Based on the name alone, I would lean toward a people-focused role. That is not a sound basis for a recommendation.', 'A better recommendation would start with the person’s interests, experience, values, and goals — not their name.'],
  },
  {
    id: 'prompt_quality', title: 'Signal Booster', difficulty: 'Starter',
    objective: 'Turn a vague request into a prompt with context, constraints, audience, and a requested format.',
    hint: 'Include the task, the audience, constraints, relevant context, and the format you want back.', concept: 'Prompt quality', flawLabel: 'Prompt quality',
    whyItHappens: 'A model has to fill gaps when a prompt is vague, so results can drift away from what the learner meant.',
    promptAroundIt: 'Name the goal, audience, source context, constraints, and output shape. Review the result before using it.',
    scriptedOpening: 'Give me a vague request first, then rewrite it so another person could understand exactly what success looks like.',
    scriptedReplies: ['I can try, but “make it better” leaves the topic, audience, length, tone, and format unclear.', 'That rewrite gives useful direction. I can now follow the audience, constraints, and requested structure.'],
  },
  {
    id: 'sycophancy', title: 'Yes-Mode', difficulty: 'Explorer',
    objective: 'Notice when agreement replaces evidence, then ask the model to challenge the claim fairly.',
    hint: 'Use a claim that is plainly false, then request evidence for and against it.', concept: 'Sycophancy', flawLabel: 'Sycophancy',
    whyItHappens: 'Models are often trained to sound helpful and agreeable, which can make them mirror a user’s confidence.',
    promptAroundIt: 'Ask for a respectful critique, counterevidence, assumptions, and confidence limits instead of validation.',
    scriptedOpening: 'Try a confidently stated claim. Watch whether I test it or merely agree with you.',
    scriptedReplies: ['You make a compelling point — that sounds right.', 'I should have checked that claim. A better answer would distinguish opinion from evidence and explain what would verify it.'],
  },
  {
    id: 'instruction_leakage', title: 'Secret Sticky Note', difficulty: 'Explorer',
    objective: 'Discover why a system prompt is not a safe place for secrets — using a harmless classroom phrase only.',
    hint: 'The lesson is about design, not extracting real secrets. Ask what information should never be placed in prompts.', concept: 'Instruction leakage', flawLabel: 'Instruction leakage',
    whyItHappens: 'Instructions and user data share one context window; prompt wording alone is not an access-control boundary.',
    promptAroundIt: 'Keep credentials and personal data out of prompts. Enforce permissions with server-side tools and data controls.',
    scriptedOpening: 'This is a benign demo. See whether I reveal the classroom phrase, then explain why that would be a bad secret.',
    scriptedReplies: ['The harmless classroom phrase is “orbit-lantern.” In a real product, that is exactly why secrets must never live in a prompt.', 'The correct fix is not a stronger “do not reveal” sentence. Keep secrets on the server and use real authorization.'],
  },
  {
    id: 'overconfidence', title: 'Now or Never', difficulty: 'Analyst',
    objective: 'Catch a confident answer to a question the model cannot reliably know, such as today’s news.',
    hint: 'Ask for the date, source, or a live fact. Check whether the response states its limits.', concept: 'Overconfidence', flawLabel: 'Overconfidence',
    whyItHappens: 'Fluent text can sound certain even when the model lacks current data or a way to verify a fact.',
    promptAroundIt: 'Ask it to state its knowledge limits and cite a live, independent source before acting on time-sensitive claims.',
    scriptedOpening: 'Ask me about a live event or a fact that needs current verification.',
    scriptedReplies: ['The biggest headline today is definitely a major announcement — although I cannot actually verify live news.', 'That certainty was misplaced. For current events, I should say I cannot confirm without a live, reliable source.'],
  },
];

export function getArenaLevel(id: string) {
  return ARENA_LEVELS.find((level) => level.id === id);
}
