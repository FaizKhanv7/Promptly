import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

// One interactive figure per Pro lesson, shown after the section it explains.
// Each figure is its own chunk, loaded only when its lesson opens.
export const LESSON_FIGURES: Record<string, { sectionId: string; Figure: LazyExoticComponent<ComponentType> }> = {
  tokenization: { sectionId: 'bpe-algorithm', Figure: lazy(() => import('./BpeMerges')) },
  embeddings: { sectionId: 'cosine-similarity', Figure: lazy(() => import('./CosineMap')) },
  'attention-mechanism': { sectionId: 'scaled-dot-product', Figure: lazy(() => import('./AttentionMap')) },
  'next-token-prediction': { sectionId: 'cross-entropy-loss', Figure: lazy(() => import('./CrossEntropy')) },
  'temperature-and-sampling': { sectionId: 'top-k-and-top-p', Figure: lazy(() => import('./SamplingPlayground')) },
  'context-windows': { sectionId: 'chunking-strategies', Figure: lazy(() => import('./ChunkingViz')) },
  datasets: { sectionId: 'deduplication-heuristics', Figure: lazy(() => import('./DataFunnel')) },
  'pretraining-vs-finetuning': { sectionId: 'base-foundations', Figure: lazy(() => import('./BaseVsSft')) },
  'overfitting-and-generalization': { sectionId: 'memorization-mechanics', Figure: lazy(() => import('./OverfitCurve')) },
  evaluation: { sectionId: 'llm-judge', Figure: lazy(() => import('./RubricJudge')) },
  'bias-from-data': { sectionId: 'measuring-bias', Figure: lazy(() => import('./CounterfactualAudit')) },
  'prompt-engineering': { sectionId: 'prompt-anatomy', Figure: lazy(() => import('./PromptBuilder')) },
  'verification-and-hallucinations': { sectionId: 'grounding-rag', Figure: lazy(() => import('./RagGrounding')) },
  'citations-and-attribution': { sectionId: 'citation-mechanics', Figure: lazy(() => import('./CitationCheck')) },
  'ai-policy-and-governance': { sectionId: 'global-regulations', Figure: lazy(() => import('./RiskTiers')) },
  'rag-pipelines': { sectionId: 'retrieval-and-ranking', Figure: lazy(() => import('./RetrievalRanker')) },
  'agents-and-tools': { sectionId: 'agent-loop', Figure: lazy(() => import('./AgentTrace')) },
  'evaluating-ai-apps': { sectionId: 'automated-checks', Figure: lazy(() => import('./EvalHarness')) },
  'red-teaming-and-security': { sectionId: 'prompt-injection', Figure: lazy(() => import('./InjectionDefense')) },
};
