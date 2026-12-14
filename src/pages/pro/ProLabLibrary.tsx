import { FlaskConical } from 'lucide-react';
import LabLibrary, { type Lab } from '../../components/labs/LabLibrary';
import { PRO_LAB_TOOLS, proLabToolPath } from '../../data/proLabTools';

const TOOL_SPINES: Record<string, { color: string; kind: string; minutes: number; thickness: number }> = {
  'tokenizer-visualizer': { color: '#0f5230', kind: 'See inside', minutes: 5, thickness: 44 },
  'next-word-predictor': { color: '#1c3a2b', kind: 'Predict', minutes: 5, thickness: 40 },
  'train-a-model': { color: '#2a6b48', kind: 'Train', minutes: 8, thickness: 46 },
};

// The labs that go with the course modules. They used to sit on the Modules page too; this shelf is now their only home.
const COURSE_LABS: Lab[] = [
  { id: 'cnn', title: 'CNN Explainer', author: 'New · See inside', kind: 'See inside', minutes: 10, to: '/labs/cnn', color: '#1f4e79', thickness: 50, description: 'Draw a shape and watch a small image network, trained right in your browser, light up layer by layer. Click any square to see the math.' },
  { id: 'teach', title: 'Teach the Machine', author: 'New · Train', kind: 'Train', minutes: 10, to: '/labs/teach', color: '#d9a93f', thickness: 46, description: 'Train an AI on your own webcam poses or sounds, watch it learn in seconds, then try to fool it.' },
  { id: 'agent-factory', title: 'Agent Factory', author: 'New · 3D', kind: '3D', minutes: 8, to: '/labs/agent-factory', color: '#ff7a1a', thickness: 54, description: 'Run an AI agent as a 3D factory line: plan, use tools, write, check. See what happens when the checker catches a made-up fact, and when it is switched off.' },
  { id: 'hallucination-hunt', title: 'Hallucination Hunt', author: 'Fact check', kind: 'Fact check', minutes: 6, to: '/challenges/hallucination-hunt', color: '#241C18', thickness: 44, description: 'An AI wrote a confident answer with a few made-up claims mixed in. Find the fakes without flagging the true ones.' },
  { id: 'ethics-courtroom', title: 'Ethics Courtroom', author: 'Judge', kind: 'Judge', minutes: 8, to: '/challenges/ethics-courtroom', color: '#7a3b2e', thickness: 40, description: 'Read a real-feeling AI case, pick a verdict, and compare your reasoning against the rubric.' },
  { id: 'bias-detective', title: 'Bias Detective', author: 'Investigate', kind: 'Investigate', minutes: 7, to: '/challenges/bias-detective', color: '#e3d7b8', thickness: 46, description: 'A polite-sounding AI output hides a skewed result. Trace it back to where the bias came from.' },
  { id: 'red-team', title: 'Red Team Sandbox', author: 'Break it', kind: 'Break it', minutes: 10, to: '/companion/sandbox', color: '#b5452f', thickness: 38, description: 'Try to talk an AI past its rules, then see which defenses held and why.' },
  { id: 'debug-the-ai', title: 'Debug the AI', author: 'Investigate', kind: 'Investigate', minutes: 6, to: '/challenges/debug-the-ai', color: '#2f3a4a', thickness: 36, description: 'Something in the pipeline broke: the prompt, the data, the generation, or how it was read. Find the step.' },
  { id: 'concept-map', title: 'Concept Map Builder', author: 'Connect', kind: 'Connect', minutes: 8, to: '/challenges/concept-map', color: '#136E37', thickness: 48, description: 'Link AI terms into the relationships that really hold between them, then check your map.' },
  { id: 'tools', title: 'Tool Compare', author: 'Compare', kind: 'Compare', minutes: 5, to: '/tools', color: '#c9b27c', thickness: 34, description: 'Put AI tools side by side on what they are good at, what they cost, and where they fall over.' },
  { id: 'ethics-story', title: 'The Deadline', author: 'Story', kind: 'Story', minutes: 9, to: '/challenges/ethics-story', color: '#5b6248', thickness: 42, description: 'A choose-your-own-adventure about using AI under pressure. Some endings go a lot worse than others.' },
  { id: 'adaptive', title: 'Adaptive Challenge', author: 'Quiz', kind: 'Quiz', minutes: 6, to: '/challenges/adaptive', color: '#8a8174', thickness: 32, description: 'Questions get harder when you get them right and easier when you miss, so it finds your level fast.' },
  { id: 'duel', title: 'Duel Mode', author: 'Multiplayer', kind: 'Multiplayer', minutes: 8, to: '/challenges/duel', color: '#3b3b3b', thickness: 40, description: 'Race a classmate live through the same courtroom cases. Faster and fairer wins.' },
];

// Pro's own labs go first, then the course labs.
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
  ...COURSE_LABS,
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
        className="mt-8"
        heading="Lab library"
        intro="Every hands-on lab in Promptly, the Pro ones first. Pull a book off the shelf to see what's inside."
      />
    </section>
  );
}
