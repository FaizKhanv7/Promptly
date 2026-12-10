import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { learningTask } from '../lib/learningAi';
import type { HelpTurn } from '../lib/learningContract';
import { getModule } from '../data/modules';
import PipUnderTheHood, { type ReplyMeta } from './PipUnderTheHood';
import { learnerForPip } from '../lib/learner';
import { loadLearner } from '../lib/useLearner';

const SUGGESTIONS = ['Where should I start?', 'Why can AI make things up?', 'What is a token?'];

/**
 * Ask Pip, as a spotlight bar in the middle of the screen. Pip floats beside
 * the bar while it's empty and folds into the send button once there's
 * something to send. Replies stack up underneath.
 */
export default function PipChat({ open, onClose, onJudge, judgeActive = false }: {
  open: boolean;
  onClose: () => void;
  /** Starts the judge tour, or brings it back if it is already running. */
  onJudge?: () => void;
  judgeActive?: boolean;
}) {
  const { pathname } = useLocation();
  const moduleId = pathname.match(/^\/modules\/([^/]+)$/)?.[1];
  const [messages, setMessages] = useState<HelpTurn[]>([]);
  // Details for the "How Pip made this" panel, keyed by the reply's index.
  const [meta, setMeta] = useState<Record<number, ReplyMeta>>({});
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);
  useEffect(() => {
    if (open) requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }, [open]);
  useEffect(() => {
    if (open && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [open, messages, pending, error]);

  const ask = async (value: string) => {
    const prompt = value.trim();
    if (!prompt || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setDraft('');
    setPending(prompt);
    setError('');
    try {
      const history = messages.slice(-4).map((turn) => ({ ...turn, text: turn.text.slice(0, 350) }));
      const started = performance.now();
      const learner = learnerForPip(loadLearner());
      const result = await learningTask({ task: 'help', prompt, moduleId, history, ...(learner ? { learner } : {}) }, controller.signal);
      const ms = performance.now() - started;
      setMeta((previous) => ({
        ...previous,
        [messages.length + 1]: {
          prompt,
          reply: result.text,
          model: result.model,
          mode: result.mode,
          ms,
          historyTurns: history.length,
          moduleTitle: moduleId ? getModule(moduleId)?.title : undefined,
          learner,
        },
      }));
      setMessages((previous) => [...previous, { role: 'user', text: prompt }, { role: 'pip', text: result.text }]);
    } catch (reason) {
      if (controller.signal.aborted) return;
      setDraft((previous) => previous || prompt);
      setError(reason instanceof Error ? reason.message : 'Pip couldn’t reply. Try again.');
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null;
      if (!controller.signal.aborted) setPending('');
      input.current?.focus({ preventScroll: true });
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  if (!open) return null;

  const state = pending ? 'thinking' : draft.trim() ? 'send' : 'pip';
  const hasThread = messages.length > 0 || Boolean(pending) || Boolean(error);

  return (
    <div
      className="pip-spot fixed inset-0 z-[90] flex justify-center px-4 pt-[max(5rem,16vh)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div aria-hidden="true" className="pip-spot__backdrop pointer-events-none absolute inset-0 bg-ink/25 backdrop-blur-[3px]" />

      <div id="pip-chat" role="dialog" aria-modal="true" aria-labelledby="pip-chat-heading" className="pip-spot__panel relative h-fit w-full max-w-[620px]">
        <h2 id="pip-chat-heading" className="sr-only">Ask Pip</h2>

        <form onSubmit={submit} className="relative">
          <div className="flex h-16 items-center gap-3 rounded-2xl border border-ink/15 bg-white pl-5 pr-16 shadow-[0_30px_70px_-28px_rgba(36,28,24,0.55),0_2px_0_rgba(36,28,24,0.04)]">
            <Search className="h-5 w-5 flex-none text-ink-muted" aria-hidden="true" />
            <label className="sr-only" htmlFor="pip-message">Ask Pip a question</label>
            <input
              id="pip-message"
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={600}
              autoComplete="off"
              placeholder="Ask Pip about AI, or where to go next…"
              className="min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-ink-muted"
            />
            <kbd className="hidden flex-none rounded-md border border-[#E3DDD3] px-1.5 py-0.5 text-xs font-medium text-ink-muted sm:block">esc</kbd>
          </div>

          {/* Pip, floating beside the bar, becomes the send button. */}
          <button
            type="submit"
            data-state={state}
            disabled={state !== 'send'}
            aria-label={state === 'thinking' ? 'Pip is thinking' : 'Send to Pip'}
            className="pip-send keep-white absolute right-2 top-1/2"
          >
            <span className="pip-send__mascot" aria-hidden="true">
              <img src="/computerpip.png" alt="" />
            </span>
            <span className="pip-send__arrow" aria-hidden="true">
              {state === 'thinking' ? <span className="qd-dots"><i /><i /><i /></span> : <ArrowUp className="h-5 w-5" strokeWidth={2.4} />}
            </span>
          </button>
        </form>

        <div className="pip-spot__results mt-3 overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-[0_24px_60px_-30px_rgba(36,28,24,0.45)]">
          {hasThread ? (
            <div ref={list} className="max-h-[min(26rem,calc(100dvh-16rem))] space-y-2.5 overflow-y-auto overscroll-contain p-4" role="log" aria-live="polite" aria-label="Chat with Pip">
              {messages.map(({ role, text }, index) => (
                <div key={index} className="pip-msg">
                  <p className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed ${role === 'user' ? 'keep-white ml-auto bg-[#241814] text-white' : 'bg-[#F4F2EC] text-ink'}`}>
                    <span className="sr-only">{role === 'user' ? 'You: ' : 'Pip: '}</span>{text}
                  </p>
                  {meta[index] && <PipUnderTheHood meta={meta[index]} />}
                </div>
              ))}
              {pending && (
                <>
                  <p className="pip-msg keep-white ml-auto max-w-[88%] break-words rounded-2xl bg-[#241814] px-3.5 py-2.5 text-[15px] text-white">{pending}</p>
                  <p role="status" className="text-sm text-ink-body">Pip is thinking…</p>
                </>
              )}
              {error && <p role="alert" className="rounded-xl bg-[#FFF3F2] p-3 text-sm text-[#A12721]">{error}</p>}
            </div>
          ) : (
            <div className="p-2">
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-ink-muted">Try asking</p>
              {SUGGESTIONS.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  onClick={() => void ask(suggestion)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-ink hover:bg-[#F4F2EC] focus-visible:bg-[#F4F2EC] focus-visible:outline-none"
                >
                  <Search className="h-4 w-4 flex-none text-ink-muted" aria-hidden="true" />
                  {suggestion}
                </button>
              ))}
            </div>
          )}
          {onJudge && (
            <div className="border-t border-border px-4 py-3">
              <button type="button" onClick={onJudge} className="min-h-10 w-full rounded-2xl border-[1.5px] border-ink px-4 text-sm font-semibold text-ink hover:bg-[rgba(36,28,24,0.06)]">
                {judgeActive ? 'Back to the judge tour' : 'Take the judge tour'}
              </button>
            </div>
          )}
          <p className="border-t border-border px-4 py-2.5 text-xs text-ink-muted">Pip can make mistakes. Keep personal details out of the chat.</p>
        </div>
      </div>
    </div>
  );
}
