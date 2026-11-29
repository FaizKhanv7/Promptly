import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import type { LearnerContext } from '../lib/learningContract';

export type ReplyMeta = {
  prompt: string;
  reply: string;
  model?: string;
  mode: 'live' | 'reviewed';
  ms: number;
  historyTurns: number;
  moduleTitle?: string;
  learner?: LearnerContext;
};

// These mirror the help task in server/learning.ts; keep them in sync.
const TEMPERATURE = 0.3;
const MAX_REPLY_TOKENS = 1100;

export default function PipUnderTheHood({ meta }: { meta: ReplyMeta }) {
  const [tokens, setTokens] = useState<{ prompt: number; reply: number } | null>(null);

  // The tokenizer's vocabulary is large, so it only loads when a panel opens.
  const countTokens = async () => {
    if (tokens) return;
    const { encode } = await import('gpt-tokenizer');
    setTokens({ prompt: encode(meta.prompt).length, reply: encode(meta.reply).length });
  };

  const rows: [string, string][] = [
    ['Model', meta.mode === 'reviewed' ? 'None: a safety rule sent a reviewed reply' : meta.model ?? 'Unknown'],
    ['Response time', `${(meta.ms / 1000).toFixed(1)} s`],
    ['Tokens', tokens ? `${tokens.prompt} in your message, ${tokens.reply} in the reply` : 'Counting…'],
    ['Settings', `temperature ${TEMPERATURE}, up to ${MAX_REPLY_TOKENS} reply tokens, JSON-only output`],
  ];

  return (
    <details
      className="mt-1 max-w-[92%] text-xs text-[#5B4F45]"
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement).open) void countTokens();
      }}
    >
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-1.5 py-0.5 font-medium text-[#136E37] hover:bg-[#F0FDF5]">
        <Cpu className="h-3 w-3" aria-hidden="true" /> How Pip made this
      </summary>
      <div className="mt-1.5 rounded-2xl border border-[#E3E8E4] p-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-semibold text-[#241C18]">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {meta.mode === 'live' && (
          <>
            <p className="mt-2.5 font-semibold text-[#241C18]">What the model was sent</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>Pip’s rules: stay on AI literacy, no quiz answers, cite only lesson sources</li>
              <li>An outline of Promptly’s seven modules and main features</li>
              {meta.moduleTitle && <li>The module you’re on: {meta.moduleTitle}</li>}
              {meta.learner && <li>From your profile: {[meta.learner.name, meta.learner.grade, meta.learner.interests?.join(', '), meta.learner.goal && `goal: ${meta.learner.goal}`, meta.learner.style && `explain ${meta.learner.style}`].filter(Boolean).join(' · ')}</li>}
              {meta.historyTurns > 0 && <li>Your last {meta.historyTurns} chat {meta.historyTurns === 1 ? 'message' : 'messages'}, trimmed</li>}
              <li>Your question</li>
            </ol>
            <p className="mt-2">
              The model predicts the reply one token at a time.{' '}
              <Link to="/pro/track/how-llms-work/tokenization" className="font-medium text-[#136E37] underline">
                See how tokens work
              </Link>
            </p>
          </>
        )}
      </div>
    </details>
  );
}
