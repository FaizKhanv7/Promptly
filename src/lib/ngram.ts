// Tiny count-based n-gram language model shared by the Pro Next-Word
// Predictor lab and the AI Tour. Trained in the browser on bundled
// public-domain excerpts, so it needs no fetch, account, or server.

export type Counts = Map<string, number>;
export type DistributionItem = { word: string; weight: number; probability: number };

// Short excerpts from public-domain books. Kept in the bundle so this lab has
// no fetch, account, or server dependency.
export const PUBLIC_DOMAIN_CORPUS = `
Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, and what is the use of a book, thought Alice, without pictures or conversations?

So she was considering in her own mind, as well as she could, for the hot day made her feel very sleepy and stupid, whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her. There was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, Oh dear! Oh dear! I shall be late!

The rabbit actually took a watch out of its waistcoat-pocket, and looked at it, and then hurried on. Alice started to her feet, for it flashed across her mind that she had never before seen a rabbit with either a waistcoat-pocket, or a watch to take out of it. Burning with curiosity, she ran across the field after it.

There is no charm equal to tenderness of heart, said the Tin Woodman. But I have no heart, and therefore I cannot be kind. You must be careful, my friend, said the Scarecrow, for brains do not make one happy, and happiness is the best thing in the world. The Lion thought for a moment. If I had courage, he said, I should be a king among beasts.

Dorothy lived in the midst of the great Kansas prairies, with Uncle Henry, who was a farmer, and Aunt Em, who was the farmer's wife. Their house was small, for the lumber to build it had to be carried by wagon many miles. There were four walls, a floor and a roof, which made one room; and this room contained a rusty looking cookstove, a cupboard for the dishes, a table, three or four chairs, and the beds.

It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters.

My dear Mr. Bennet, said his lady to him one day, have you heard that Netherfield Park is let at last? Mr. Bennet replied that he had not. But it is, returned she; for Mrs. Long has just been here, and she told me all about it. Mr. Bennet made no answer. Do you not want to know who has taken it? cried his wife impatiently.

The village of the Bennets was pleasant and small. Every morning the family walked among the trees, spoke of letters and visits, and looked toward the road. A visitor could change the business of an entire household, because every conversation found its way back to the same question: who had arrived, and what did they intend?

Mr. Sherlock Holmes, who was usually very late in the mornings, save upon those not infrequent occasions when he was up all night, was seated at the breakfast table. I stood upon the hearth-rug and picked up the stick which our visitor had left behind him the night before. It was a fine, thick piece of wood, bulbous-headed, of the sort which is known as a Penang lawyer.

I have heard you say that it is difficult to use a man as an object of study unless you know him very well. That is true, said Holmes. The problem lies in distinguishing which facts are accidental and which are essential. The world is full of obvious things which nobody by any chance ever observes.

In the year 1878 I took my degree of Doctor of Medicine of the University of London, and proceeded to Netley to go through the course prescribed for surgeons in the army. Having completed my studies there, I was duly attached to the Fifth Northumberland Fusiliers as Assistant Surgeon.

The creature stood on the shore, where the sea was calm and the sky was clear. A small boat moved toward the island, and every person in it watched the distant light. The captain said that a storm might come before morning, but the sailors worked quietly and the boat continued forward.

It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair.

We had everything before us, we had nothing before us, we were all going direct to Heaven, we were all going direct the other way. In short, the period was so far like the present period, that some of its noisiest authorities insisted on its being received, for good or for evil, in the superlative degree of comparison only.

Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world. It is a way I have of driving off the spleen, and regulating the circulation.

Whenever I find myself growing grim about the mouth; whenever it is a damp, drizzly November in my soul; whenever I find myself involuntarily pausing before coffin warehouses, and bringing up the rear of every funeral I meet; and especially whenever my hypos get such an upper hand of me, that it requires a strong moral principle to prevent me from deliberately stepping into the street, and methodically knocking people's hats off; then, I account it high time to get to sea as soon as I can.
`;

export function wordsFrom(text: string): string[] {
  return Array.from(text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []);
}

function increment(map: Map<string, Counts>, context: string, next: string) {
  const options = map.get(context) ?? new Map<string, number>();
  options.set(next, (options.get(next) ?? 0) + 1);
  map.set(context, options);
}

export function buildModel(corpus: string) {
  const tokens = wordsFrom(corpus);
  const bigrams = new Map<string, Counts>();
  const trigrams = new Map<string, Counts>();
  const global = new Map<string, number>();
  tokens.forEach((word, index) => {
    global.set(word, (global.get(word) ?? 0) + 1);
    if (index > 0) increment(bigrams, tokens[index - 1], word);
    if (index > 1) increment(trigrams, `${tokens[index - 2]} ${tokens[index - 1]}`, word);
  });
  return { tokens, bigrams, trigrams, global };
}

export function toDistribution(counts: Counts, temperature: number, topK: number): DistributionItem[] {
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, topK);
  const weighted = top.map(([word, count]) => ({ word, weight: Math.pow(count, 1 / Math.max(temperature, 0.05)) }));
  const total = weighted.reduce((sum, item) => sum + item.weight, 0) || 1;
  return weighted.map((item) => ({ ...item, probability: item.weight / total }));
}

export function sample(items: DistributionItem[]): string {
  let marker = Math.random();
  for (const item of items) {
    marker -= item.probability;
    if (marker <= 0) return item.word;
  }
  return items[items.length - 1]?.word ?? 'the';
}

export type NgramModel = ReturnType<typeof buildModel>;

/** Counts for whatever follows the end of `input`: trigram, then bigram, then global. */
export function countsAfter(model: NgramModel, input: string): Counts {
  const tokens = wordsFrom(input);
  const trigramKey = tokens.slice(-2).join(' ');
  return model.trigrams.get(trigramKey) ?? model.bigrams.get(tokens.at(-1) ?? '') ?? model.global;
}
