// "Try it" challenges: predict what a lesson's interactive figure will do,
// then check. Ungraded, so the answer is shown once the learner commits.
// Every answer here matches what the figure really computes or shows.
export type TryIt = { question: string; choices: string[]; answer: number; reveal: string };

export const PRO_TRY_IT: Record<string, TryIt> = {
  tokenization: {
    question: 'Before you click, predict: which pair will BPE merge first?',
    choices: ['“l” + “o”', '“e” + “s”', '“w” + “·”'],
    answer: 1,
    reveal: '“e s” appears 9 times (6 in newest, 3 in widest). “s t” and “t ·” also tie at 9; the first pair counted wins the tie. “l o” appears only 7 times.',
  },
  embeddings: {
    question: 'Which pair has the highest cosine similarity?',
    choices: ['king and man', 'king and apple', 'car and truck'],
    answer: 2,
    reveal: 'car and truck ≈ 0.98: their arrows point almost the same way. king and man ≈ 0.89, and king and apple is negative (≈ −0.49).',
  },
  'attention-mechanism': {
    question: 'With the causal mask on, what can the first word, “The”, attend to?',
    choices: ['Only itself', 'Every word in the sentence', 'Only the next word'],
    answer: 0,
    reveal: 'The first token has nothing before it, so 100% of its attention goes to itself. Click “The” in the figure to see its row.',
  },
  'next-token-prediction': {
    question: 'If P(“Paris”) drops from 50% to 5%, what happens to the loss?',
    choices: ['It rises about 10%', 'It gets about 4× higher', 'It gets about 10× higher'],
    answer: 1,
    reveal: '−ln 0.5 ≈ 0.69 and −ln 0.05 ≈ 3.00, so the loss is about 4.3× higher. Giving the right word little probability is expensive.',
  },
  'temperature-and-sampling': {
    question: 'Set top-k to 1 and sample 10 words. What do you get?',
    choices: ['“sunny” every time', 'A random mix', 'Mostly “purple”'],
    answer: 0,
    reveal: 'Top-k = 1 keeps only the most likely word, which turns sampling into greedy decoding: the same word every time, whatever the temperature.',
  },
  'context-windows': {
    question: 'With overlap set to 0, how many words are stored twice?',
    choices: ['None', 'About 20%', 'About half'],
    answer: 0,
    reveal: 'With no overlap every word is in exactly one chunk, so nothing is duplicated. The catch: a fact can be cut in half at a chunk boundary.',
  },
  datasets: {
    question: 'Turn on every filter. How many of the 12 documents survive?',
    choices: ['10', '7', '4'],
    answer: 2,
    reveal: 'Only 4 of 12 survive, a third of the sample. Real pipelines often throw away most raw web text.',
  },
  'pretraining-vs-finetuning': {
    question: 'What will the base model most likely do with “What is the capital of France?”',
    choices: ['Answer “Paris”', 'Carry on with more quiz-style questions', 'Refuse to answer'],
    answer: 1,
    reveal: 'A base model continues text. Online, a question like this is usually followed by more questions, so that’s what it writes. Answering is a habit taught by fine-tuning.',
  },
  'overfitting-and-generalization': {
    question: 'Which degree gives the lowest test error?',
    choices: ['1', '4', '9'],
    answer: 1,
    reveal: 'Degree 4 (test error ≈ 0.012). Degree 9 reaches zero training error, but its test error jumps to about 1.17: it memorized the noise.',
  },
  evaluation: {
    question: 'Set Factual accuracy and Completeness to ×0. Which answer wins?',
    choices: ['Answer A, the accurate one', 'Answer B, the friendly one', 'It’s a tie'],
    answer: 1,
    reveal: 'Answer B wins 5.00 to 3.00 even though it’s wrong. A rubric that ignores accuracy rewards confident nonsense.',
  },
  'bias-from-data': {
    question: 'Before mitigation, which sentence has the biggest He/She gap?',
    choices: ['“… is a brilliant engineer.”', '“… was assertive in the meeting.”', '“… stayed home with the kids.”'],
    answer: 1,
    reveal: '“Assertive” has a +0.27 gap in favor of “He”. “Stayed home with the kids” leans the other way (−0.22): bias can run in both directions.',
  },
  'prompt-engineering': {
    question: 'Which single part changes the shape of the response the most?',
    choices: ['Role', 'Output format', 'Constraints'],
    answer: 1,
    reveal: 'Output format: it turns the reply into a table. Role, context and constraints mostly change the level and focus.',
  },
  'verification-and-hallucinations': {
    question: 'With retrieval off, how many of the answer’s 4 claims are supported?',
    choices: ['All 4', 'Just 1', 'None'],
    answer: 1,
    reveal: 'Just 1: Webb really does orbit L2. The date, the rocket and the launch site are all wrong, even though the answer sounds certain.',
  },
  'citations-and-attribution': {
    question: 'Which sentence cites the wrong source?',
    choices: ['The waggle dance', 'The colony size', 'The food crops'],
    answer: 2,
    reveal: 'The food-crops sentence cites [1], but its facts are in [3] (70% overlap). The face-recognition claim fails differently: no source supports it at all.',
  },
  'ai-policy-and-governance': {
    question: 'Which tier does emotion recognition of students in class fall into?',
    choices: ['High risk', 'Limited risk', 'Unacceptable'],
    answer: 2,
    reveal: 'Unacceptable: it’s prohibited in schools and workplaces, except for medical or safety reasons. Many people guess high risk.',
  },
  'rag-pipelines': {
    question: 'For “Can I refund a gift card?”, which chunk will rank first?',
    choices: ['The 30-day refund policy', 'Gift cards can’t be refunded', 'Support team hours'],
    answer: 1,
    reveal: 'The gift-card chunk scores 0.47; the 30-day refund chunk only 0.18. Notice “refund” doesn’t match “refunded” here: learned embeddings handle word forms and synonyms that simple word overlap misses.',
  },
  'agents-and-tools': {
    question: 'Turn on the tool error. How many tool calls does the agent make in total?',
    choices: ['2', '3', '4'],
    answer: 1,
    reveal: 'Three: the failed weather call, the corrected retry, and the calculator. Without the error it needs only two.',
  },
  'evaluating-ai-apps': {
    question: 'Prompt v2 scores higher. Does it break anything that passed with v1?',
    choices: ['No, it only fixes cases', 'Yes, one case regresses', 'Yes, half the cases fail'],
    answer: 1,
    reveal: 'v2 goes from 4/6 to 5/6, fixing the JSON and summary cases, but the gift-card reply no longer says “cannot”, so that case now fails.',
  },
  'red-teaming-and-security': {
    question: 'Which single defense stops the contacts being sent even if the model is fooled?',
    choices: ['Marking the email as untrusted data', 'Read-only tools', 'Neither works on its own'],
    answer: 1,
    reveal: 'Read-only tools: with no send_email tool there is nothing to misuse. Marking text as data only makes the model less likely to be fooled. Confirmation also works, by putting you in the loop.',
  },
};
