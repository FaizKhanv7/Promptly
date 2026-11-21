export const PRO_LAB_TOOLS = [
  {
    id: 'tokenizer-visualizer',
    label: 'Tokenizer Visualizer',
    description: 'Watch raw text split into subwords, punctuation, and token IDs.',
    lessonId: 'tokenization',
    sectionId: 'bpe-algorithm',
    awardId: 'pro-lab-tokenizer',
    awardLabel: 'Tokenizer lab complete',
  },
  {
    id: 'next-word-predictor',
    label: 'Next-Word Predictor',
    description: 'Change the context and see how it shifts the next-word candidates.',
    lessonId: 'next-token-prediction',
    sectionId: 'teacher-forcing',
    awardId: 'pro-lab-next-word',
    awardLabel: 'Next-word predictor lab complete',
  },
  {
    id: 'train-a-model',
    label: 'Train a Model: Bias from Data',
    description: 'Change the training data, then compare how the model treats different inputs.',
    lessonId: 'bias-from-data',
    sectionId: 'mitigation-strategies',
    awardId: 'pro-lab-bias-training',
    awardLabel: 'Train-a-model lab complete',
  },
] as const;

export const proLabToolPath = (id: string) => `/pro/lab/tools/${id}`;
