import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { learningTask } from '../../lib/learningAi';

type Message = { from: 'you' | 'pip'; text: string; tip?: string };

type Props = {
  moduleId: string;
  questionId: string;
  question: { prompt: string; choices: string[] };
  /** Pop-up use (Pro checkpoints): start open, and close through `onClose`. */
  onClose?: () => void;
  /** The learner's answer as an index into `question.choices`, once they've picked one. */
  choiceIndex?: number;
};

/**
 * Pip, the quiz study buddy. Learners ask for a hint, an explanation, or why
 * their pick might be wrong. Pip explains the idea and asks guiding questions
 * but is built never to give the answer: the server-side "tutor" task is not
 * sent the correct answer or the reviewed explanation at all.
 */
export default function PipTutor({ moduleId, questionId, question, choiceIndex, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(Boolean(onClose));
  const list = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const ask = async (text: string) => {
    const prompt = text.trim().slice(0, 600);
    if (!prompt || busy) return;
    setDraft('');
    setMessages((m) => [...m, { from: 'you', text: prompt }]);
    setBusy(true);
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    try {
      const reply = await learningTask(
        { task: 'tutor', moduleId, questionId, prompt, choiceIndex, question: { prompt: question.prompt.slice(0, 400), choices: question.choices.map((c) => c.slice(0, 200)) } },
        controller.signal,
      );
      setMessages((m) => [...m, { from: 'pip', text: reply.text, tip: reply.detail }]);
    } catch (e) {
      if (controller.signal.aborted) return;
      setMessages((m) => [...m, { from: 'pip', text: e instanceof Error ? e.message : 'Pip can’t answer right now. Try again in a moment.' }]);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  const suggestions = [
    'Give me a hint',
    'Explain the idea behind this',
    ...(choiceIndex !== undefined ? ['Why might my answer be wrong?'] : ['How should I think about this?']),
  ];

  const panel = (
    <section aria-label="Ask Pip for help" className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-3xl border border-[#E3E8E4] bg-white shadow-[0_20px_50px_-30px_rgba(36,28,24,0.45)]">
      <header className="flex items-center justify-between border-b border-[#EEF1EF] px-4 py-3">
        <p className="inline-flex items-center gap-2 font-semibold text-[#241C18]">
          <img src="/jollypip.png" alt="" className="h-7 w-7 object-contain" /> Ask Pip
        </p>
        <button type="button" onClick={() => (onClose ? onClose() : setOpen(false))} className={`rounded-full p-1 text-[#6F635B] hover:bg-[#F3F4F6] ${onClose ? '' : 'lg:hidden'}`} aria-label="Close Pip">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div ref={list} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="flex flex-col items-center py-6 text-center">
            <img src="/jollypip.png" alt="" className="qb-pip-idle h-16 w-16 object-contain" />
            <p className="mt-3 font-semibold text-[#241C18]">Stuck? I can help.</p>
            <p className="mt-1 max-w-[16rem] text-sm text-[#6F635B]">I’ll give you hints and explain the idea, but I won’t give you the answer.</p>
          </div>
        )}
        {messages.map((m, i) =>
          m.from === 'you' ? (
            <p key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#DDFBE8] px-3.5 py-2.5 text-sm text-[#0F5230]">{m.text}</p>
          ) : (
            <div key={i} className="flex items-start gap-2">
              <img src="/jollypip.png" alt="" className="h-7 w-7 flex-none object-contain" />
              <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-[#F4F5F4] px-3.5 py-2.5 text-sm leading-relaxed text-[#241C18]">
                <p>{m.text}</p>
                {m.tip && <p className="mt-2 border-t border-[#E3E8E4] pt-2 text-[13px] text-[#136E37]">Think about it: {m.tip}</p>}
              </div>
            </div>
          ),
        )}
        {busy && (
          <p className="inline-flex items-center gap-2 text-sm text-[#6F635B]">
            <img src="/jollypip.png" alt="" className="h-6 w-6 object-contain" /> Pip is thinking
            <span className="qb-dots" aria-hidden="true"><i /><i /><i /></span>
          </p>
        )}
      </div>

      <div className="border-t border-[#EEF1EF] p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => void ask(s)} className="rounded-full border border-[#E3E8E4] px-3 py-1.5 text-xs font-medium text-[#241C18] hover:border-[#1FB85A] disabled:opacity-50">
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex items-center gap-2 rounded-2xl bg-[#F4F5F4] py-1.5 pl-4 pr-1.5">
          <label htmlFor={`pip-${questionId}`} className="sr-only">Ask Pip a question</label>
          <input
            id={`pip-${questionId}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={600}
            placeholder="Ask a question…"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm text-[#241C18] outline-none placeholder:text-[#8A8076]"
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="keep-white flex h-8 w-8 items-center justify-center rounded-full bg-[#241C18] text-white disabled:opacity-40">
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
        <p className="mt-2 text-[11px] text-[#8A8076]">Pip is an AI helper and can make mistakes. Leave personal details out.</p>
      </div>
    </section>
  );

  return (
    <div className="h-full">
      <div className={`${open ? (onClose ? 'block h-full' : 'mt-6 block h-[480px]') : 'hidden'} lg:mt-0 lg:block lg:h-full`}>{panel}</div>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#E3E8E4] bg-white px-4 py-2.5 text-sm font-semibold text-[#241C18] shadow-sm lg:hidden">
          <MessageCircle className="h-4 w-4 text-[#136E37]" aria-hidden="true" /> Ask Pip for help
        </button>
      )}
    </div>
  );
}
