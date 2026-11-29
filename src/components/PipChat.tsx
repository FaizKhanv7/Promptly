import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Compass, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { learningTask } from '../lib/learningAi';
import type { HelpTurn } from '../lib/learningContract';
import { getModule } from '../data/modules';
import PipUnderTheHood, { type ReplyMeta } from './PipUnderTheHood';
import { learnerForPip } from '../lib/learner';
import { loadLearner } from '../lib/useLearner';

const SUGGESTIONS = ['Where should I start?', 'Why can AI make things up?'];

export default function PipChat({ open, onClose, onTour }: {
  open: boolean;
  onClose: () => void;
  onTour?: () => void;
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
    if (open) input.current?.focus({ preventScroll: true });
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
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  return (
    <section id="pip-chat" role="region" aria-labelledby="pip-chat-heading" hidden={!open} className={`${open ? 'flex' : 'hidden'} mb-3 w-full max-h-[min(31rem,calc(100dvh-6rem))] flex-col overflow-hidden rounded-3xl border border-[#E3E8E4] bg-white shadow-[0_14px_45px_-16px_rgba(36,28,24,0.35)]`}>
      <header className="flex shrink-0 items-center gap-2.5 border-b border-[#EEF1EF] bg-[#F6F7F6] px-4 py-3">
        <img src="/edupip.png" alt="" className="h-8 w-8 object-contain" />
        <h2 id="pip-chat-heading" className="min-w-0 flex-1 text-sm font-semibold text-[#241C18]">Ask Pip</h2>
        {onTour && (
          <button type="button" onClick={onTour} className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5DF] px-2.5 py-1.5 text-xs font-semibold text-[#136E37] hover:bg-white">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Site tour
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Close Pip" className="rounded-full p-2 text-[#4A4038] hover:bg-white"><X className="h-4 w-4" aria-hidden="true" /></button>
      </header>

      <div ref={list} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-4" role="log" aria-live="polite" aria-label="Chat with Pip">
        <p className="rounded-2xl bg-[#F0FDF5] p-3 text-sm leading-relaxed text-[#0F5230]">I can explain an AI concept, help you choose a module, or point you to a Promptly feature.</p>
        {messages.map(({ role, text }, index) => (
          <div key={index}>
            <p className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${role === 'user' ? 'keep-white ml-auto bg-[#241814] text-white' : 'bg-[#F4F5F4] text-[#241C18]'}`}>
              <span className="sr-only">{role === 'user' ? 'You: ' : 'Pip: '}</span>{text}
            </p>
            {meta[index] && <PipUnderTheHood meta={meta[index]} />}
          </div>
        ))}
        {pending && (
          <>
            <p className="keep-white ml-auto max-w-[92%] break-words rounded-2xl bg-[#241814] px-3.5 py-2.5 text-sm text-white">{pending}</p>
            <p role="status" className="text-sm text-[#5B4F45]">Pip is thinking…</p>
          </>
        )}
        {error && <p role="alert" className="rounded-xl bg-[#FFF3F2] p-3 text-sm text-[#A12721]">{error}</p>}
        {!messages.length && !pending && !error && (
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((suggestion) => <button type="button" key={suggestion} onClick={() => void ask(suggestion)} className="rounded-full border border-[#E3E8E4] px-3 py-1.5 text-xs font-medium text-[#136E37] hover:border-[#136E37]">{suggestion}</button>)}
          </div>
        )}
      </div>

      <form onSubmit={submit} className="shrink-0 border-t border-[#EEF1EF] p-3">
        <div className="flex items-center gap-2 rounded-2xl border border-[#DFE5DF] bg-white py-1.5 pl-3 pr-1.5 focus-within:border-[#136E37]">
          <label className="sr-only" htmlFor="pip-message">Message to Pip</label>
          <input id="pip-message" ref={input} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={600} autoComplete="off" placeholder="Ask a question…" className="min-w-0 flex-1 bg-transparent text-sm text-[#241C18] outline-none" />
          <button type="submit" disabled={!draft.trim() || Boolean(pending)} aria-label="Send to Pip" className="keep-white grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#241814] text-white disabled:opacity-40"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <p className="mt-2 text-xs text-[#6F635B]">Pip can make mistakes. Keep personal details out of the chat.</p>
      </form>
    </section>
  );
}
