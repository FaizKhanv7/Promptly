// Extra teaching material for each Pro lesson, shown around the lesson text:
// a real-world hook before it, key terms beside it, and takeaways after it.
export type ProLessonExtras = {
  /** One or two sentences on why this matters in practice. */
  hook: string;
  terms: { term: string; definition: string }[];
  takeaways: [string, string, string];
};

export const PRO_LESSON_EXTRAS: Record<string, ProLessonExtras> = {
  tokenization: {
    hook: 'Ask a chatbot how many r’s are in “strawberry” and it may get it wrong. It never sees letters, only tokens like “straw” and “berry”, so spelling questions are surprisingly hard for it.',
    terms: [
      { term: 'Token', definition: 'A chunk of text the model treats as one unit: a word, part of a word, or punctuation.' },
      { term: 'BPE', definition: 'Byte Pair Encoding: builds a vocabulary by repeatedly merging the most frequent adjacent pair of symbols.' },
      { term: 'Vocabulary', definition: 'The fixed list of every token a model knows, typically 32,000 to 200,000 entries.' },
    ],
    takeaways: [
      'Models read integer token IDs, not characters or whole words.',
      'BPE merges frequent pairs, so common words become one token and rare words split into pieces.',
      'Vocabulary size trades off sequence length against the size of the embedding table.',
    ],
  },
  embeddings: {
    hook: 'When a search engine finds “cheap flights” for the query “budget airfare”, it’s comparing meanings, not matching words. That works because both phrases land close together in an embedding space.',
    terms: [
      { term: 'Embedding', definition: 'A list of numbers (a vector) that represents a token or text so that similar meanings get similar vectors.' },
      { term: 'Cosine similarity', definition: 'How closely two vectors point in the same direction, from −1 to 1, ignoring their length.' },
      { term: 'Positional encoding', definition: 'Extra information added to each token so the model knows word order.' },
    ],
    takeaways: [
      'Embeddings place words and texts as points in a space with hundreds or thousands of dimensions.',
      'Direction carries meaning, so cosine similarity is the usual way to compare embeddings.',
      'Attention has no built-in sense of order, so positional encodings have to add it.',
    ],
  },
  'attention-mechanism': {
    hook: 'In “The animal didn’t cross the street because it was too tired”, you know “it” means the animal. Attention is the mechanism that lets a model make the same connection across a sentence.',
    terms: [
      { term: 'Query, key, value', definition: 'Each token asks a question (query), advertises what it contains (key) and passes on information (value).' },
      { term: 'Attention head', definition: 'One independent set of query, key and value projections; models run many heads in parallel.' },
      { term: 'Causal mask', definition: 'Blocks each token from attending to tokens after it, so generation can’t peek at the future.' },
    ],
    takeaways: [
      'Attention weights come from query·key scores, scaled and passed through a softmax.',
      'Multiple heads let the model track different relationships at the same time.',
      'Causal masking is what makes left-to-right text generation possible.',
    ],
  },
  'next-token-prediction': {
    hook: 'Every chatbot answer is built one token at a time, each chosen from a probability distribution. The whole model was trained on a single objective: predict the next token well.',
    terms: [
      { term: 'Self-supervised learning', definition: 'Learning from raw text where the “label” is just the next token, so no human labeling is needed.' },
      { term: 'Cross-entropy loss', definition: '−ln of the probability the model gave the correct next token, averaged over the data.' },
      { term: 'Perplexity', definition: 'e raised to the loss: roughly how many tokens the model is choosing between.' },
    ],
    takeaways: [
      'Next-token prediction turns any text into training data for free.',
      'Cross-entropy punishes confident wrong guesses far more than unsure ones.',
      'Teacher forcing trains on the true previous tokens; generation has to live with its own.',
    ],
  },
  'temperature-and-sampling': {
    hook: 'Ask the same question twice and you can get two different answers. That’s sampling: the model picks from a distribution, and settings like temperature decide how adventurous it is.',
    terms: [
      { term: 'Logits', definition: 'The raw scores a model gives every token in its vocabulary before softmax.' },
      { term: 'Temperature', definition: 'Divides the logits before softmax: below 1 sharpens the distribution, above 1 flattens it.' },
      { term: 'Top-p (nucleus)', definition: 'Keeps the smallest set of tokens whose probabilities add up to p, then samples from those.' },
    ],
    takeaways: [
      'Temperature changes how spread out the probabilities are, not what the model knows.',
      'Top-k and top-p cut off the unlikely tail before sampling.',
      'Use low temperature for factual or code tasks and higher for brainstorming.',
    ],
  },
  'context-windows': {
    hook: 'Paste a 300-page report into a chatbot and it may miss a detail buried in the middle. Context windows are limited and costly, and models don’t use every part of them equally well.',
    terms: [
      { term: 'Context window', definition: 'The maximum number of tokens a model can read and attend to at once.' },
      { term: 'Chunking', definition: 'Splitting long documents into smaller pieces, often with overlap, before indexing them.' },
      { term: 'Lost in the middle', definition: 'Models recall information at the start and end of a long context better than in the middle.' },
    ],
    takeaways: [
      'Standard attention cost grows with the square of the context length.',
      'Chunk size and overlap trade retrieval precision against duplication.',
      'Put the most important information at the start or end of a long prompt.',
    ],
  },
  datasets: {
    hook: 'Most of the web is duplicates, spam, menus and cookie banners. What gets filtered out, and what gets left in, shapes everything a model later says.',
    terms: [
      { term: 'Common Crawl', definition: 'A huge public archive of web pages, used as raw material for many training sets.' },
      { term: 'MinHash', definition: 'A fast way to estimate how similar two documents are, used to find near-duplicates at scale.' },
      { term: 'Synthetic data', definition: 'Training examples generated by another model instead of written by people.' },
    ],
    takeaways: [
      'Raw web data needs heavy filtering before it’s useful for training.',
      'Deduplication reduces memorization and wasted compute.',
      'Every filter makes mistakes, which can quietly remove whole groups or styles of writing.',
    ],
  },
  'pretraining-vs-finetuning': {
    hook: 'A freshly pre-trained model answers “What is the capital of France?” with more quiz questions. Turning that text predictor into a helpful assistant is the job of fine-tuning.',
    terms: [
      { term: 'Base model', definition: 'A model after pre-training only: a powerful text continuer, not yet an assistant.' },
      { term: 'SFT', definition: 'Supervised fine-tuning: further training on example conversations showing the desired behavior.' },
      { term: 'LoRA', definition: 'Low-Rank Adaptation: fine-tunes by training small added matrices while the original weights stay frozen.' },
    ],
    takeaways: [
      'Pre-training gives knowledge and fluency; fine-tuning gives behavior and format.',
      'Chat templates mark who is speaking so the model learns turn-taking.',
      'LoRA makes fine-tuning cheap enough to keep many specialized versions.',
    ],
  },
  'overfitting-and-generalization': {
    hook: 'A model that aces a benchmark may simply have seen the test questions during training. Telling real skill from memorization is one of the hardest problems in evaluating AI.',
    terms: [
      { term: 'Overfitting', definition: 'Fitting the training data so closely, noise included, that performance on new data gets worse.' },
      { term: 'Generalization', definition: 'Performing well on examples the model never saw in training.' },
      { term: 'Contamination', definition: 'When test or benchmark data leaks into the training data.' },
    ],
    takeaways: [
      'Low training error alone tells you nothing; always measure on held-out data.',
      'More capacity can mean memorizing noise instead of learning the pattern.',
      'Contaminated benchmarks overstate what a model can really do.',
    ],
  },
  evaluation: {
    hook: 'Leaderboards decide which models get used, but a score is only as good as the test behind it. Even AI judges grading AI answers have biases of their own.',
    terms: [
      { term: 'Benchmark', definition: 'A fixed set of tasks with known answers, used to compare models.' },
      { term: 'LLM-as-a-judge', definition: 'Using one language model to grade another model’s answers against a rubric.' },
      { term: 'Position bias', definition: 'A judge’s tendency to prefer whichever answer it reads first.' },
    ],
    takeaways: [
      'No single benchmark captures “intelligence”; look at several and at what each measures.',
      'Rubrics should weight what matters most for the task, usually accuracy.',
      'Swap answer order and average to cancel out a judge’s position bias.',
    ],
  },
  'bias-from-data': {
    hook: 'A hiring model trained on past decisions can learn to prefer the kinds of people who were hired before. Bias in the data becomes bias in the predictions, often invisibly.',
    terms: [
      { term: 'Representation bias', definition: 'When some groups are under- or over-represented, or stereotyped, in the training data.' },
      { term: 'Counterfactual pair', definition: 'Two inputs identical except for one attribute, like “he” vs “she”, used to test for bias.' },
      { term: 'Data augmentation', definition: 'Adding modified copies of examples, such as swapped pronouns, to balance the data.' },
    ],
    takeaways: [
      'Models absorb associations from text, including stereotypes.',
      'Counterfactual pairs isolate the effect of one attribute on the output.',
      'Mitigation reduces bias but rarely removes it, so audits must be repeated.',
    ],
  },
  'prompt-engineering': {
    hook: 'The difference between a vague answer and exactly what you needed is usually in the prompt. Professional prompts read less like questions and more like a clear brief.',
    terms: [
      { term: 'System prompt', definition: 'Standing instructions that set the model’s role and rules for a whole conversation.' },
      { term: 'Few-shot prompting', definition: 'Including a few worked examples in the prompt to show the pattern you want.' },
      { term: 'Chain of thought', definition: 'Asking the model to work through intermediate steps before giving an answer.' },
    ],
    takeaways: [
      'State the role, context, constraints and output format instead of leaving them to chance.',
      'Examples steer format and style without any retraining.',
      'Step-by-step reasoning helps on multi-step problems, but the steps still need checking.',
    ],
  },
  'verification-and-hallucinations': {
    hook: 'Lawyers have been sanctioned for filing briefs with court cases a chatbot invented. Fluent, confident text is not the same as true text.',
    terms: [
      { term: 'Hallucination', definition: 'Fluent output that is false or unsupported, produced as if it were fact.' },
      { term: 'RAG', definition: 'Retrieval-augmented generation: fetching relevant documents and giving them to the model as context.' },
      { term: 'Self-consistency', definition: 'Sampling several answers and checking whether they agree.' },
    ],
    takeaways: [
      'Models generate what’s plausible, which is not always what’s true.',
      'Retrieval gives every claim a source that can be checked.',
      'Verify specific facts, such as names, dates, numbers and quotes, against primary sources.',
    ],
  },
  'citations-and-attribution': {
    hook: 'An answer with citations looks trustworthy, but a citation can point to a source that says something else entirely. Checking the link between claim and source is part of using AI well.',
    terms: [
      { term: 'Provenance', definition: 'Where a piece of content came from and how it was made.' },
      { term: 'Anchor matching', definition: 'Checking that each cited sentence is actually supported by the passage it points to.' },
      { term: 'Disclosure', definition: 'Stating openly when and how AI was used to produce work.' },
    ],
    takeaways: [
      'A citation is a claim too, and it can be wrong.',
      'Check that the cited passage supports the sentence, not just the topic.',
      'Follow your school’s or employer’s rules for disclosing AI use.',
    ],
  },
  'ai-policy-and-governance': {
    hook: 'Whether an AI tool can be used to screen job applicants, grade exams or recognize faces increasingly depends on the law. Rules like the EU AI Act now shape what companies can build.',
    terms: [
      { term: 'EU AI Act', definition: 'The European Union’s law regulating AI by risk level, from banned uses to minimal risk.' },
      { term: 'Red-teaming', definition: 'Deliberately trying to make a system fail or misbehave, to find problems before release.' },
      { term: 'High-risk system', definition: 'Under the EU AI Act, an AI use in areas like hiring, credit or education that faces strict requirements.' },
    ],
    takeaways: [
      'Regulation increasingly classifies AI by how much harm a use could cause.',
      'Organizations govern AI with audits, red-teaming and clear accountability.',
      'Copyright and training-data rights are still being settled in courts and laws.',
    ],
  },
  'rag-pipelines': {
    hook: 'Company help bots answer questions about this week’s policies, which no model was trained on. They do it by looking the answer up first, then writing a reply from what they found.',
    terms: [
      { term: 'Vector index', definition: 'A database of embedding vectors that can quickly find the ones most similar to a query.' },
      { term: 'Re-ranker', definition: 'A second, more precise model that reorders the top search results by reading each one with the question.' },
      { term: 'Grounding', definition: 'Tying an answer to specific source text that can be checked.' },
    ],
    takeaways: [
      'RAG fetches relevant text at question time, so answers can use information the model never trained on.',
      'Retrieval quality sets the ceiling: if the right chunk isn’t found, the answer can’t use it.',
      'Tell the model to answer only from the sources, cite them, and admit when they don’t cover the question.',
    ],
  },
  'agents-and-tools': {
    hook: 'An assistant that can book a meeting, check a calendar and send the invite isn’t just writing text. It’s choosing actions, and each one is a chance to get something wrong.',
    terms: [
      { term: 'Function calling', definition: 'A model outputting a structured request for the application to run a specific tool with specific arguments.' },
      { term: 'Agent', definition: 'A model in a loop that plans, calls tools, reads the results and repeats until the goal is met.' },
      { term: 'ReAct', definition: 'A pattern where the model alternates between reasoning about the task and acting with tools.' },
    ],
    takeaways: [
      'The model only requests tool calls; the application decides whether to run them.',
      'Agents loop until done, so cap their steps and cost.',
      'Validate arguments, return clear errors, and require confirmation for actions that can’t be undone.',
    ],
  },
  'evaluating-ai-apps': {
    hook: 'Fixing one bad answer by tweaking a prompt can quietly break three others. Teams that ship AI features reliably test every change against a fixed suite first.',
    terms: [
      { term: 'Evaluation set', definition: 'A fixed collection of test inputs, each with a way to judge the output.' },
      { term: 'Programmatic grader', definition: 'A check written in code, such as “contains this phrase” or “is valid JSON”.' },
      { term: 'Regression', definition: 'A test case that used to pass and now fails after a change.' },
    ],
    takeaways: [
      'Run the same evaluation set before and after every change.',
      'Use exact, programmatic checks wherever a requirement can be stated precisely.',
      'Compare case by case: a better average can hide regressions.',
    ],
  },
  'red-teaming-and-security': {
    hook: 'Researchers have shown that a web page can contain hidden text telling an AI assistant to leak the user’s data. The more an assistant can read and do, the more an attacker can try to make it do.',
    terms: [
      { term: 'Prompt injection', definition: 'Text crafted to make a model follow the attacker’s instructions instead of the developer’s.' },
      { term: 'Indirect injection', definition: 'An injection hidden in content the model reads, such as a web page, file or email.' },
      { term: 'Least privilege', definition: 'Giving a system only the access and tools its task actually needs.' },
    ],
    takeaways: [
      'Anything the model reads can carry instructions, so treat it as untrusted data.',
      'Limit the damage with least-privilege tools and human confirmation for sensitive actions.',
      'Red-team every new feature, because no single defense stops every injection.',
    ],
  },
};
