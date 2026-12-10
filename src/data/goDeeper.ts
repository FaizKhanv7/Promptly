import { PRO_TRACKS, type ProLesson } from './proTracks.ts';

// Each Standard module points at the Pro lessons that explain the same idea
// at a technical level. `why` says what the student gets out of going deeper.
const LINKS: Record<string, { lesson: string; why: string }[]> = {
  fundamentals: [
    { lesson: 'tokenization', why: 'See how text is split into the tokens a model actually reads.' },
    { lesson: 'attention-mechanism', why: 'The math behind how a transformer decides which words matter.' },
    { lesson: 'next-token-prediction', why: 'How a model is trained to guess the next word, and the loss it minimizes.' },
  ],
  tools: [
    { lesson: 'prompt-engineering', why: 'Few-shot prompting and structure, tested side by side.' },
    { lesson: 'temperature-and-sampling', why: 'Why the same prompt gives different answers, with a live sampling demo.' },
    { lesson: 'context-windows', why: 'What a model can and can’t remember in one conversation.' },
  ],
  ethics: [
    { lesson: 'bias-from-data', why: 'How skewed training data turns into skewed answers.' },
    { lesson: 'verification-and-hallucinations', why: 'Why models make things up, and how to check them.' },
    { lesson: 'citations-and-attribution', why: 'Tracing an AI claim back to a real source.' },
  ],
  'real-world': [
    { lesson: 'rag-pipelines', why: 'How real products ground answers in documents.' },
    { lesson: 'agents-and-tools', why: 'How AI assistants call tools and take actions.' },
  ],
  creativity: [
    { lesson: 'embeddings', why: 'How models represent meaning as points in space.' },
    { lesson: 'pretraining-vs-finetuning', why: 'How a base model becomes a helpful assistant.' },
  ],
  future: [
    { lesson: 'ai-policy-and-governance', why: 'The laws and frameworks shaping where AI goes next.' },
    { lesson: 'red-teaming-and-security', why: 'How people attack AI systems, and how to defend them.' },
  ],
  sustainability: [
    { lesson: 'context-windows', why: 'Why longer prompts cost more compute: attention grows with the square of the length.' },
    { lesson: 'evaluation', why: 'How to measure whether a smaller, cheaper model is good enough.' },
  ],
};

// Hands-on labs that go with a module.
const LABS: Record<string, { to: string; title: string; why: string }[]> = {
  fundamentals: [
    { to: '/pro/lab/neural-network', title: 'Neural network lab', why: 'Train a real neural network in your browser and watch it learn, step by step.' },
  ],
};

export const labsFor = (moduleId: string) => LABS[moduleId] ?? [];

type DeeperLesson = { trackId: string; trackTitle: string; lesson: ProLesson; why: string };

export function goDeeperFor(moduleId: string): DeeperLesson[] {
  return (LINKS[moduleId] ?? []).flatMap(({ lesson: lessonId, why }) => {
    for (const track of PRO_TRACKS) {
      const lesson = track.lessons.find((l) => l.id === lessonId);
      if (lesson) return [{ trackId: track.id, trackTitle: track.title, lesson, why }];
    }
    return [];
  });
}
