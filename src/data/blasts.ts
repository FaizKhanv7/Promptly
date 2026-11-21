// The Blasts feed: short videos, each with a quick quiz. Shared by the
// Blasts page and its public overview (pages/Explore.tsx).
export type QuickQuizQuestion = {
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};


export interface BlastVideo {
  id: number;
  src: string;
  creator: string;
  handle: string;
  title: string;
  avatarColor: string;
  quiz: QuickQuizQuestion[];
}

export const BLASTS: BlastVideo[] = [
  {
    id: 1,
    src: '/videos/short1.mp4',
    creator: 'Promptly course',
    handle: '@promptly',
    title: 'What is a neural network?',
    avatarColor: '#317F4F',
    quiz: [
      {
        prompt: 'What is a neural network designed to do?',
        choices: ['Follow one fixed rule forever', 'Learn patterns from examples', 'Store every website on the internet'],
        correctIndex: 1,
        explanation: 'Neural networks learn patterns from training examples, then use those patterns to make predictions.',
      },
      {
        prompt: 'What usually improves a neural network during training?',
        choices: ['Feedback on how close its predictions were', 'Changing the screen brightness', 'Adding more app icons'],
        correctIndex: 0,
        explanation: 'Training repeatedly compares predictions with known answers and adjusts the model based on the error.',
      },
    ],
  },
  {
    id: 2,
    src: '/videos/short2.mp4',
    creator: 'Promptly course',
    handle: '@promptly',
    title: 'How AI learns from data',
    avatarColor: '#6B5B8A',
    quiz: [
      {
        prompt: 'Training data is best described as…',
        choices: ['Examples used to help a model learn patterns', 'A list of model passwords', 'Only the final answer a model gives'],
        correctIndex: 0,
        explanation: 'Training data contains examples from which a model can learn useful statistical patterns.',
      },
      {
        prompt: 'Why does data quality matter?',
        choices: ['Poor data can lead to poor or biased outputs', 'It only changes the color of the app', 'It removes the need to test a model'],
        correctIndex: 0,
        explanation: 'A model reflects patterns in its data, including gaps, mistakes, and bias.',
      },
    ],
  },
  {
    id: 3,
    src: '/videos/short3.mp4',
    creator: 'Promptly course',
    handle: '@promptly',
    title: 'Bias in AI — a real problem',
    avatarColor: '#A0522D',
    quiz: [
      {
        prompt: 'AI bias can happen when…',
        choices: ['Training data has uneven or unfair patterns', 'A user opens a new browser tab', 'The model uses electricity'],
        correctIndex: 0,
        explanation: 'Uneven representation or historical bias in training data can produce unfair model behavior.',
      },
      {
        prompt: 'A useful way to check for AI bias is to…',
        choices: ['Test results across different groups and contexts', 'Assume every output is neutral', 'Only test the easiest cases'],
        correctIndex: 0,
        explanation: 'Testing across relevant groups helps uncover performance differences that one average score can hide.',
      },
    ],
  },
  {
    id: 4,
    src: '/videos/short5.mp4',
    creator: 'Promptly course',
    handle: '@promptly',
    title: 'Prompt engineering 101',
    avatarColor: '#278F4F',
    quiz: [
      {
        prompt: 'A strong AI prompt usually includes…',
        choices: ['A clear goal and useful context', 'Only one vague word', 'A random collection of emojis'],
        correctIndex: 0,
        explanation: 'Clear goals, context, and constraints give an AI system a better chance to provide a useful response.',
      },
      {
        prompt: 'If an AI response misses the mark, a good next step is to…',
        choices: ['Refine the prompt with clearer details', 'Treat the first answer as permanently final', 'Delete all your source material'],
        correctIndex: 0,
        explanation: 'Iterating with clearer constraints or examples is often the most effective way to improve a response.',
      },
    ],
  },
  {
    id: 5,
    src: '/videos/short4.mp4',
    creator: 'Promptly course',
    handle: '@promptly',
    title: 'AI fundamentals every student needs',
    avatarColor: '#B85C38',
    quiz: [
      {
        prompt: 'Generative AI is mainly used to…',
        choices: ['Create new content such as text or images', 'Guarantee that every claim is true', 'Replace the need for human judgment'],
        correctIndex: 0,
        explanation: 'Generative AI creates outputs based on patterns it learned, but its work still needs human review.',
      },
      {
        prompt: 'What is a responsible habit when using AI?',
        choices: ['Verify important information with reliable sources', 'Copy every answer without reading it', 'Share private information in every prompt'],
        correctIndex: 0,
        explanation: 'AI can make mistakes, so important facts and decisions should always be checked against reliable sources.',
      },
    ],
  },
];
