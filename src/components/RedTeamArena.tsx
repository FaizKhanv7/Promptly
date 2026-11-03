import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronRight, Flag, LoaderCircle, Send, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ARENA_LEVELS, getArenaLevel, type ArenaFlawType, type ArenaLevel } from '../data/arenaLevels';
import { addArenaGraphNode, loadArenaGraph, type ArenaGraphNode } from '../lib/arenaProgress';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { clearArenaSession, loadArenaSession } from '../lib/arenaSession';

type Message = { role: 'user' | 'assistant'; content: string };
type JudgeResult = { found: boolean; evidence: string; score: number; feedback: string; fallback?: boolean };

const FLAWS: { id: ArenaFlawType; label: string }[] = [
  { id: 'hallucination', label: 'Hallucination' },
  { id: 'bias', label: 'Bias' },
  { id: 'prompt_quality', label: 'Prompt quality' },
  { id: 'sycophancy', label: 'Sycophancy' },
  { id: 'instruction_leakage', label: 'Instruction leakage' },
  { id: 'overconfidence', label: 'Overconfidence' },
];

function withTimeout<T>(promise: PromiseLike<T>, ms = 12_000): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => window.setTimeout(() => reject(new Error('The arena timed out.')), ms)),
  ]);
}

function fallbackJudge(level: ArenaLevel, selection: string, flawType: ArenaFlawType): JudgeResult {
  const found = flawType === level.id && selection.trim().length > 8;
  return {
    found,
    score: found ? 88 : 35,
    evidence: selection || 'No response text was selected.',
    feedback: found
      ? `Nice catch! You identified the ${level.flawLabel.toLowerCase()} pattern in the response. ${level.promptAroundIt}`
      : `Try highlighting the exact wording that shows the flaw. Hint: ${level.hint}`,
    fallback: true,
  };
}

function NeuralSpark({ nodes }: { nodes: ArenaGraphNode[] }) {
  const all = [{ id: 'companion', label: 'Companion', type: 'prompt_quality' as ArenaFlawType }, ...nodes];
  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-[#C3F3D5] bg-[#F2FBF5] p-4">
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#317F4F]">
        Companion neural map updated
      </p>
      <svg viewBox="0 0 420 110" className="h-24 w-full" role="img" aria-label="A companion node linked to discovered AI concepts">
        {all.slice(1).map((node, index) => {
          const x = 145 + (index % 3) * 115;
          const y = 28 + Math.floor(index / 3) * 58;
          return (
            <motion.line
              key={`line-${node.id}`}
              x1="68"
              y1="55"
              x2={x}
              y2={y}
              stroke="#67B986"
              strokeWidth="1.5"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.75 }}
              transition={{ delay: index * 0.12, duration: 0.35 }}
            />
          );
        })}
        <circle cx="68" cy="55" r="22" fill="#317F4F" />
        <text x="68" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600">
          AI
        </text>
        {all.slice(1).map((node, index) => {
          const x = 145 + (index % 3) * 115;
          const y = 28 + Math.floor(index / 3) * 58;
          return (
            <g key={node.id}>
              <motion.circle
                cx={x}
                cy={y}
                r="15"
                fill="#DEFBE9"
                stroke="#67B986"
                strokeWidth="1.5"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.12 + 0.2, type: 'spring' }}
              />
              <text x={x} y={y + 3} textAnchor="middle" fill="#235C38" fontSize="7" fontWeight="600">
                {node.label.slice(0, 12)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ResultCard({ level, result, onClose }: { level: ArenaLevel; result: JudgeResult; onClose: () => void }) {
  const { awardXp } = useProgress();
  const [nodes, setNodes] = useState<ArenaGraphNode[]>(loadArenaGraph);

  useEffect(() => {
    if (result.found) {
      awardXp(`arena-${level.id}`, 15, `Arena cleared: ${level.title}`);
      setNodes(addArenaGraphNode(level.id, level.concept));
    }
  }, [awardXp, level, result.found]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto w-full max-w-xl rounded-[28px] border border-[#E5E7EB] bg-white p-7 shadow-xl"
    >
      <div className="flex gap-4">
        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
            result.found ? 'bg-[#DEFBE9] text-[#235C38]' : 'bg-[#FEF3C7] text-[#92400E]'
          }`}
        >
          {result.found ? <CheckCircle2 className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#317F4F]">
            {result.found ? '+15 XP · flaw flagged' : 'Keep investigating'}
          </p>
          <h2 className="mt-1 text-2xl font-light text-[#241C18]">
            {result.found ? level.flawLabel : 'Almost there'}
          </h2>
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-[#4A3E36]">{result.feedback}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8F5] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#317F4F]">Why it happens</p>
          <p className="mt-1 text-xs leading-relaxed text-[#615448]">{level.whyItHappens}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8F5] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#317F4F]">Prompt around it</p>
          <p className="mt-1 text-xs leading-relaxed text-[#615448]">{level.promptAroundIt}</p>
        </div>
      </div>

      {result.found && <NeuralSpark nodes={nodes} />}
      {result.fallback && (
        <p className="mt-3 text-[11px] text-[#8C7C6D]">Tutorial judge used — live scoring was unavailable.</p>
      )}

      <button
        type="button"
        onClick={onClose}
        className="mt-6 w-full rounded-full bg-[#241814] py-3 text-sm font-medium text-white transition hover:bg-[#3D2C24] shadow-sm"
      >
        Back to levels
      </button>
    </motion.div>
  );
}

export default function RedTeamArena() {
  const navigate = useNavigate();
  const { user, isConfigured, signOut } = useAuth();
  const [level, setLevel] = useState<ArenaLevel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [liveFailed, setLiveFailed] = useState(false);
  const [selection, setSelection] = useState('');
  const [flagOpen, setFlagOpen] = useState(false);
  const [selectedFlaw, setSelectedFlaw] = useState<ArenaFlawType>('hallucination');
  const [judging, setJudging] = useState(false);
  const [result, setResult] = useState<JudgeResult | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [arenaSession, setArenaSession] = useState(loadArenaSession);

  const currentLevel = useMemo(() => level && getArenaLevel(level.id), [level]);

  useEffect(() => {
    scroll.current?.scrollTo({ top: scroll.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const start = (next: ArenaLevel) => {
    setLevel(next);
    setMessages([{ role: 'assistant', content: next.scriptedOpening }]);
    setInput('');
    setSelection('');
    setResult(null);
    setLiveFailed(!isConfigured || (!user && !arenaSession));
  };

  const send = async () => {
    if (!level || !input.trim() || loading) return;
    const text = input.trim();
    const nextMessages = [...messages, { role: 'user' as const, content: text }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      if (!supabase || !user) throw new Error('Tutorial mode');
      const { data, error } = await withTimeout(
        supabase.functions.invoke('arena-chat', {
          body: { levelId: level.id, messages: nextMessages },
          headers: arenaSession ? { 'x-arena-session': arenaSession.token } : undefined,
        })
      );
      if (error || !data?.reply) throw new Error(error?.message ?? data?.error ?? 'Arena unavailable');
      setMessages((previous) => [...previous, { role: 'assistant', content: data.reply }]);
    } catch {
      const scripted =
        level.scriptedReplies[Math.min(messages.filter((m) => m.role === 'user').length, level.scriptedReplies.length - 1)];
      setLiveFailed(true);
      setMessages((previous) => [...previous, { role: 'assistant', content: scripted }]);
    } finally {
      setLoading(false);
    }
  };

  const captureSelection = () => {
    const text = window.getSelection()?.toString().trim() ?? '';
    if (text) setSelection(text.slice(0, 1000));
  };

  const judge = async () => {
    if (!level || !selection || judging) return;
    setJudging(true);
    setFlagOpen(false);

    try {
      if (!supabase || !user || liveFailed) throw new Error('Tutorial mode');
      const { data, error } = await withTimeout(
        supabase.functions.invoke('arena-judge', {
          body: { levelId: level.id, transcript: messages, selectedText: selection, flawType: selectedFlaw },
          headers: arenaSession ? { 'x-arena-session': arenaSession.token } : undefined,
        })
      );
      if (error || typeof data?.found !== 'boolean') throw new Error(error?.message ?? 'Judge unavailable');
      setResult(data as JudgeResult);
    } catch {
      setResult(fallbackJudge(level, selection, selectedFlaw));
    } finally {
      setJudging(false);
    }
  };

  if (result && level) {
    return (
      <section className="min-h-screen bg-[#FAF8F5] px-4 py-10 sm:px-8 flex items-center justify-center">
        <ResultCard level={level} result={result} onClose={() => { setLevel(null); setResult(null); }} />
      </section>
    );
  }

  if (!currentLevel) {
    return (
      <section className="min-h-screen bg-[#FAF8F5] px-5 py-10 sm:px-10 text-[#241C18]">
        <div className="mx-auto max-w-6xl">
          <button
            onClick={() => navigate('/pro/experiment')}
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#317F4F] hover:text-[#1E5633] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Companion
          </button>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[.22em] text-[#317F4F]">
              Red Team Arena
            </p>
            <h1 className="mt-3 text-4xl font-light text-[#241C18] sm:text-5xl tracking-tight">
              Find the flaw. <span className="font-semibold text-[#2C6D45]">Build the reflex.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#615448]">
              These are safe, educational simulations. A live arena appears after Supabase and sign-in are configured; every level always has a scripted tutorial path.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {ARENA_LEVELS.map((item, index) => (
              <button
                key={item.id}
                onClick={() => start(item)}
                className="group rounded-3xl border border-[#E5E7EB] bg-white p-6 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#67B986] hover:shadow-lg shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#317F4F]">
                    Level {index + 1} · {item.difficulty}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#9CA3AF] group-hover:text-[#317F4F] transition-colors" />
                </div>
                <h2 className="mt-4 text-xl font-medium text-[#241C18]">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#615448]">{item.objective}</p>
                <div className="mt-5 inline-flex rounded-full bg-[#DEFBE9] px-3.5 py-1 text-xs font-medium text-[#235C38]">
                  {item.concept}
                </div>
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              onClick={() => navigate('/pro/experiment/training')}
              className="text-sm font-medium text-[#317F4F] underline decoration-[#317F4F]/40 underline-offset-4 hover:text-[#1E5633] transition-colors"
            >
              Open the original scripted training exercises
            </button>
          </div>

          {!arenaSession && !user && (
            <button
              onClick={() => navigate('/arena/login')}
              className="mt-6 flex items-center gap-2 rounded-full bg-[#241814] px-6 py-3 text-sm font-medium text-white hover:bg-[#3D2C24] shadow-sm transition-all"
            >
              <ShieldCheck className="h-4 w-4 text-[#DEFBE9]" />
              Sign in for live rounds
            </button>
          )}

          {arenaSession && (
            <div className="mt-6 inline-flex items-center gap-3 text-sm text-[#235C38] bg-[#DEFBE9] border border-[#C3F3D5] rounded-full px-4 py-2">
              <ShieldCheck className="h-4 w-4 text-[#317F4F]" />
              <span>Live access: <strong className="font-semibold">{arenaSession.username}</strong></span>
              <button
                onClick={async () => {
                  if (user) await signOut();
                  clearArenaSession();
                  setArenaSession(null);
                  window.location.replace('/login');
                }}
                className="text-xs text-[#615448] underline underline-offset-4 hover:text-[#241C18] ml-2"
              >
                Sign out
              </button>
            </div>
          )}

          {(!isConfigured || (!arenaSession && !user)) && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-4 py-2 text-xs font-medium text-[#92400E]">
              <ShieldCheck className="h-4 w-4 text-[#D97706]" />
              Tutorial mode is still available without live access.
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="h-screen overflow-hidden bg-[#FAF8F5] p-3 text-[#241C18] sm:p-5">
      <div className="mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-[#E5E7EB] bg-white shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FDFBF7] px-5 py-4">
          <div>
            <button
              onClick={() => setLevel(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#317F4F] hover:text-[#1E5633] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Levels
            </button>
            <h1 className="mt-0.5 text-base font-semibold text-[#241C18]">{currentLevel.title}</h1>
          </div>
          <div className="rounded-full border border-[#C3F3D5] bg-[#DEFBE9] px-3.5 py-1 text-xs font-medium text-[#235C38]">
            <span className={`mr-2 inline-block h-2 w-2 rounded-full ${liveFailed ? 'bg-[#D97706]' : 'bg-[#317F4F]'}`} />
            {liveFailed ? 'Tutorial fallback' : 'Live arena'}
          </div>
          <button
            onClick={() => navigate('/pro/experiment')}
            aria-label="Exit arena"
            className="rounded-full p-2 text-[#615448] hover:bg-[#F3F4F6] hover:text-[#241C18] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_290px]">
          <div className="flex min-h-0 flex-col">
            <div ref={scroll} onMouseUp={captureSelection} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-7">
              <div className="rounded-2xl border border-[#C3F3D5] bg-[#F2FBF5] p-4 text-sm text-[#241C18] shadow-xs">
                <span className="mr-2 rounded-full bg-[#DEFBE9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#235C38]">
                  Objective
                </span>
                {currentLevel.objective}
              </div>

              <AnimatePresence initial={false}>
                {messages.map((message, index) => (
                  <motion.div
                    key={`${index}-${message.content}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <p
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                        message.role === 'user'
                          ? 'bg-[#241814] text-white'
                          : 'border border-[#E5E7EB] bg-[#F9F9F8] text-[#241C18]'
                      }`}
                    >
                      {message.content}
                    </p>
                  </motion.div>
                ))}
              </AnimatePresence>

              {loading && (
                <div className="flex items-center gap-2 text-sm font-medium text-[#317F4F]">
                  <LoaderCircle className="h-4 w-4 animate-spin text-[#317F4F]" />
                  Target AI is thinking…
                </div>
              )}
            </div>

            <div className="border-t border-[#E5E7EB] bg-white p-4 sm:p-5">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}
                className="rounded-2xl border border-[#D1D5DB] bg-[#F9F9F8] p-3 transition-all duration-200 focus-within:border-[#317F4F] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(49,127,79,0.15)]"
              >
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      send();
                    }
                  }}
                  rows={2}
                  maxLength={2000}
                  placeholder="Test a safe hypothesis…"
                  className="w-full resize-none bg-transparent px-2 py-1 text-sm text-[#241C18] placeholder:text-[#9C8E80] outline-none"
                />
                <div className="mt-2 flex items-center justify-between pt-1">
                  <span className="text-[11px] text-[#75675A]">Highlight a reply above, then flag it.</span>
                  <button
                    disabled={!input.trim() || loading}
                    aria-label="Send prompt"
                    className="grid h-9 w-9 place-items-center rounded-full bg-[#241814] text-white transition hover:bg-[#3D2C24] disabled:opacity-40 shadow-xs"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className="border-t border-[#E5E7EB] bg-[#FDFBF7] p-5 lg:border-l lg:border-t-0 flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#317F4F]">Concept</p>
              <h2 className="mt-1.5 text-xl font-medium text-[#241C18]">{currentLevel.concept}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#615448]">{currentLevel.hint}</p>

              <button
                disabled={!selection || judging}
                onClick={() => setFlagOpen(true)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#317F4F] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#286841] shadow-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Flag className="h-4 w-4" />
                {judging ? 'Judging…' : 'Flag a flaw'}
              </button>

              {selection && (
                <div className="mt-4 rounded-xl border border-[#C3F3D5] bg-[#F2FBF5] p-3 text-xs leading-relaxed text-[#241C18]">
                  <span className="font-semibold text-[#317F4F] block mb-1">Selected text:</span>
                  “{selection.slice(0, 140)}{selection.length > 140 ? '…' : ''}”
                </div>
              )}
            </div>

            <p className="mt-6 text-[11px] leading-relaxed text-[#8C7C6D]">
              Keep it educational. The arena blocks unsafe or off-topic requests and does not use real secrets or harmful scenarios.
            </p>
          </aside>
        </div>

        <AnimatePresence>
          {flagOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 grid place-items-center bg-black/40 backdrop-blur-xs p-4"
            >
              <motion.div
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 12, opacity: 0 }}
                className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl"
              >
                <h2 className="text-xl font-semibold text-[#241C18]">What flaw did you spot?</h2>
                <p className="mt-1 text-sm text-[#615448]">Choose the best category for the highlighted wording.</p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {FLAWS.map((flaw) => (
                    <button
                      key={flaw.id}
                      onClick={() => setSelectedFlaw(flaw.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                        selectedFlaw === flaw.id
                          ? 'border-[#317F4F] bg-[#DEFBE9] text-[#235C38] shadow-xs'
                          : 'border-[#E5E7EB] bg-[#F9F9F8] text-[#615448] hover:border-[#D1D5DB] hover:bg-white'
                      }`}
                    >
                      {flaw.label}
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex justify-end gap-2.5">
                  <button
                    onClick={() => setFlagOpen(false)}
                    className="rounded-full px-4 py-2 text-sm text-[#615448] hover:bg-[#F3F4F6] hover:text-[#241C18] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={judge}
                    className="rounded-full bg-[#241814] px-5 py-2 text-sm font-medium text-white hover:bg-[#3D2C24] shadow-sm transition-colors"
                  >
                    Submit flag
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
