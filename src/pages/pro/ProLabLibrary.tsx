import { FlaskConical } from 'lucide-react';
import LabLibrary, { STANDARD_LABS, type Lab } from '../../components/labs/LabLibrary';
import { PRO_LAB_TOOLS, proLabToolPath } from '../../data/proLabTools';

const TOOL_SPINES: Record<string, { color: string; kind: string; minutes: number; thickness: number }> = {
  'tokenizer-visualizer': { color: '#0f5230', kind: 'See inside', minutes: 5, thickness: 44 },
  'next-word-predictor': { color: '#1c3a2b', kind: 'Predict', minutes: 5, thickness: 40 },
  'train-a-model': { color: '#2a6b48', kind: 'Train', minutes: 8, thickness: 46 },
};

// Pro's own labs go first, then everything on the Standard shelf.
const PRO_LABS: Lab[] = [
  { id: 'pro-train', title: 'Train a Classifier', author: 'Pro · Train', kind: 'Train', minutes: 12, to: '/pro/lab/train', color: '#3EEA80', thickness: 54, description: 'Label real examples, measure how your model does on new ones, and inspect which words made it choose a label.' },
  { id: 'pro-neural-network', title: 'Neural Network Lab', author: 'Pro · 3D', kind: '3D', minutes: 10, to: '/pro/lab/neural-network', color: '#062c18', thickness: 50, description: 'Build and train a network in 3D, then watch the weights and activations change as the loss falls.' },
  { id: 'pro-connections', title: 'Learned Connections', author: 'Pro · Explore', kind: 'Explore', minutes: 6, to: '/pro/lab/connections', color: '#84F1AE', thickness: 42, description: 'See which words your trained model connected to each label, and how strongly.' },
  ...PRO_LAB_TOOLS.map((tool) => ({
    id: `pro-${tool.id}`,
    title: tool.label.replace(': Bias from Data', ''),
    author: `Pro · ${TOOL_SPINES[tool.id].kind}`,
    kind: TOOL_SPINES[tool.id].kind,
    minutes: TOOL_SPINES[tool.id].minutes,
    to: proLabToolPath(tool.id),
    color: TOOL_SPINES[tool.id].color,
    thickness: TOOL_SPINES[tool.id].thickness,
    description: tool.description,
  })),
  // The Standard playground is the same lab as Pro's neural network lab.
  ...STANDARD_LABS.filter((lab) => lab.id !== 'playground'),
];

export default function ProLabLibrary() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[var(--pro-accent)]">
        <FlaskConical className="h-4 w-4" aria-hidden="true" /> Professional Lab
      </p>
      <h1 className="mt-3 text-3xl font-light tracking-tight sm:text-5xl">The Lab</h1>
      <LabLibrary
        labs={PRO_LABS}
        tone="pro"
        className="mt-8"
        heading="Lab library"
        intro="Every hands-on lab in Promptly, the Pro ones first. Pull a book off the shelf to see what's inside."
      />
    </section>
  );
}
