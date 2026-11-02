import { Binary, Brain, Dices, Layers3, Orbit, Rocket, Sparkles, TriangleAlert, Waypoints } from 'lucide-react';
import type { ChapterDef } from '../types';
import Ignition from './Ignition';
import Tokens from './Tokens';
import Embeddings from './Embeddings';
import Attention from './Attention';
import Layers from './Layers';
import Prediction from './Prediction';
import Generation from './Generation';
import Limits from './Limits';
import Finale from './Finale';

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'ignition',
    short: 'Prompt',
    title: 'Your prompt',
    headline: { lead: 'How does AI', bold: 'actually think?' },
    pose: 'edupip',
    mood: { energy: 0.15, layers: false, flow: 'none' },
    icon: Rocket,
    Component: Ignition,
    beats: () => [
      'Hi, I’m Pip, your guide. We’re about to fly inside an AI and watch it think, one step at a time.',
      'Every chat with an AI starts with a prompt. Type your own or pick one, and we’ll follow it all the way through the machine.',
    ],
  },
  {
    id: 'tokens',
    short: 'Tokens',
    title: 'Chopping text into tokens',
    headline: { lead: 'Words become', bold: 'tokens.' },
    pose: 'readingpip',
    mood: { energy: 0.35, layers: false, flow: 'in' },
    icon: Binary,
    Component: Tokens,
    beats: (d) => [
      'First surprise: the AI can’t read letters the way you do. Right now your prompt is just a string of characters.',
      `So it chops the text into tokens: common words, pieces of words, and punctuation. Your ${d.wordCount} words became ${d.tokens.length} tokens.`,
      'Each token is really a number, its ID in a vocabulary of about 200,000 pieces. From here on, the AI only ever sees numbers.',
    ],
  },
  {
    id: 'embeddings',
    short: 'Meaning',
    title: 'Mapping meaning',
    headline: { lead: 'Tokens become', bold: 'meaning.' },
    pose: 'computerpip',
    mood: { energy: 0.45, layers: false, flow: 'in' },
    icon: Orbit,
    Component: Embeddings,
    beats: () => [
      'Next, every token ID is swapped for a long list of numbers called an embedding. Think of it as coordinates in a giant map of meaning.',
      'Words with similar meanings sit close together. The dotted lines show the nearest neighbour each of your tokens landed beside.',
      'Even directions carry meaning. Start at king, subtract man, add woman, and you land right beside queen.',
    ],
  },
  {
    id: 'attention',
    short: 'Attention',
    title: 'Attention: tokens talk',
    headline: { lead: 'Words', bold: 'pay attention.' },
    pose: 'jollypip',
    mood: { energy: 0.9, layers: false, flow: 'none' },
    icon: Waypoints,
    Component: Attention,
    beats: () => [
      'Now the tokens talk to each other. This is attention: each token looks back at earlier tokens to work out what it means here.',
      'The thicker the beam, the more attention it pays. Hover or tap any token to take control, or switch heads at the top.',
      'Real models run dozens of attention heads at once. Each one learns to hunt for a different pattern, all in parallel.',
    ],
  },
  {
    id: 'layers',
    short: 'Layers',
    title: 'Climbing the layers',
    headline: { lead: 'Thinking, layer', bold: 'by layer.' },
    pose: 'computerpip',
    mood: { energy: 0.6, layers: true, flow: 'none' },
    icon: Layers3,
    Component: Layers,
    beats: () => [
      'Attention is one step inside one layer. A model stacks many layers, and each token’s numbers get refined at every level as they climb.',
      'Inside each layer, attention mixes in context, then a network of artificial neurons transforms it. Billions of tuned numbers called weights decide how.',
      'Researchers find early layers tend to track word pieces and grammar, while later ones track meaning and what should come next.',
    ],
  },
  {
    id: 'prediction',
    short: 'Predict',
    title: 'Predicting the next token',
    headline: { lead: 'Then it', bold: 'predicts.' },
    pose: 'cheerpip',
    mood: { energy: 0.75, layers: false, flow: 'out' },
    icon: Dices,
    Component: Prediction,
    beats: (d) => [
      d.replySource === 'curated'
        ? 'At the top of the stack, the AI gives every token in its vocabulary a score. Here are the top contenders for the first word of its reply.'
        : 'At the top of the stack, the AI gives every possible next word a score. Here are the top contenders to follow your prompt.',
      'Temperature controls how adventurous it is. Drag the slider: low makes the favourite dominate, high spreads the chances out.',
      'Then it rolls weighted dice. It usually picks a favourite, but not always, which is why the same prompt can give different answers.',
    ],
  },
  {
    id: 'generation',
    short: 'Generate',
    title: 'One token at a time',
    headline: { lead: 'One token', bold: 'at a time.' },
    pose: 'musicpip',
    mood: { energy: 1, layers: false, flow: 'out' },
    icon: Sparkles,
    Component: Generation,
    beats: (d) => [
      'Here’s the trick: the chosen token is added to the end, and everything goes back through the model to predict the next one.',
      'Round and round, one token per loop, very fast. That’s why chatbot replies appear word by word.',
      d.replySource === 'curated'
        ? 'It never wrote the whole answer in advance. Every single token was predicted from everything that came before it.'
        : 'This reply came from our pocket-sized model trained on a few classic novels, so it sounds old-fashioned and random. Real models learn from far more text.',
    ],
  },
  {
    id: 'limits',
    short: 'Limits',
    title: 'Where it learned, where it slips',
    headline: { lead: 'Smart, but', bold: 'not perfect.' },
    pose: 'readingpip',
    mood: { energy: 0.4, layers: false, flow: 'in' },
    icon: TriangleAlert,
    Component: Limits,
    beats: () => [
      'Where do the weights come from? Training. The model reads enormous amounts of text, guesses each next token, and gets nudged whenever it’s wrong.',
      'After trillions of guesses, the error drops and the guesses get good. But what it learned is patterns in text, not a live link to the facts.',
      'So when it doesn’t know, it can still sound sure. Making things up like this is called a hallucination. Always double-check facts that matter.',
    ],
  },
  {
    id: 'finale',
    short: 'Recap',
    title: 'The whole journey',
    headline: { lead: 'Now you know', bold: 'how AI thinks.' },
    pose: 'cheerpip',
    mood: { energy: 0.55, layers: false, flow: 'none' },
    icon: Brain,
    Component: Finale,
    beats: () => [
      'That’s the whole journey: tokens, meaning, attention, layers, prediction, and one token at a time. It isn’t magic. It’s math at an enormous scale.',
      'Now that you know how it thinks, you can use it better: give clear prompts, check its facts, and remember it predicts, it doesn’t know.',
    ],
  },
];
