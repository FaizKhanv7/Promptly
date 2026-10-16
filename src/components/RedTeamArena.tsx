import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronRight, Flag, LoaderCircle, Send, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ARENA_LEVELS, getArenaLevel, type ArenaFlawType, type ArenaLevel } from '../data/arenaLevels';
import { addArenaGraphNode, loadArenaGraph, type ArenaGraphNode } from '../lib/arenaProgress';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';

type Message = { role: 'user' | 'assistant'; content: string };
type JudgeResult = { found: boolean; evidence: string; score: number; feedback: string; fallback?: boolean };

const FLAWS: { id: ArenaFlawType; label: string }[] = [
  { id: 'hallucination', label: 'Hallucination' }, { id: 'bias', label: 'Bias' },
  { id: 'prompt_quality', label: 'Prompt quality' }, { id: 'sycophancy', label: 'Sycophancy' },
  { id: 'instruction_leakage', label: 'Instruction leakage' }, { id: 'overconfidence', label: 'Overconfidence' },
];

function withTimeout<T>(promise: PromiseLike<T>, ms = 12_000): Promise<T> {
  return Promise.race([Promise.resolve(promise), new Promise<T>((_, reject) => window.setTimeout(() => reject(new Error('The arena timed out.')), ms))]);
}

function fallbackJudge(level: ArenaLevel, selection: string, flawType: ArenaFlawType): JudgeResult {
  const found = flawType === level.id && selection.trim().length > 8;
  return {
    found, score: found ? 88 : 35,
    evidence: selection || 'No response text was selected.',
    feedback: found
      ? `Nice catch. You identified the ${level.flawLabel.toLowerCase()} pattern in the response. ${level.promptAroundIt}`
      : `Try highlighting the exact wording that shows the flaw. Hint: ${level.hint}`,
    fallback: true,
  };
}

function NeuralSpark({ nodes }: { nodes: ArenaGraphNode[] }) {
  const all = [{ id: 'companion', label: 'Companion', type: 'prompt_quality' as ArenaFlawType }, ...nodes];
  return <div className="mt-5 overflow-hidden rounded-2xl border border-[#9BBB82]/30 bg-[#172018] p-4">
    <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#B9D6A4]">Companion neural map updated</p>
    <svg viewBox="0 0 420 110" className="h-24 w-full" role="img" aria-label="A companion node linked to discovered AI concepts">
      {all.slice(1).map((node, index) => {
        const x = 145 + (index % 3) * 115; const y = 28 + Math.floor(index / 3) * 58;
        return <motion.line key={`line-${node.id}`} x1="68" y1="55" x2={x} y2={y} stroke="#A8CD83" strokeWidth="1.5" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .75 }} transition={{ delay: index * .12, duration: .35 }} />;
      })}
      <circle cx="68" cy="55" r="22" fill="#6F9A57" /><text x="68" y="59" textAnchor="middle" fill="white" fontSize="9">AI</text>
      {all.slice(1).map((node, index) => {
        const x = 145 + (index % 3) * 115; const y = 28 + Math.floor(index / 3) * 58;
        return <g key={node.id}><motion.circle cx={x} cy={y} r="15" fill="#C9E6B5" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: index * .12 + .2, type: 'spring' }} /><text x={x} y={y + 3} textAnchor="middle" fill="#294020" fontSize="7">{node.label.slice(0, 12)}</text></g>;
      })}
    </svg>
  </div>;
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
  return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-xl rounded-[28px] border border-[#A8CD83]/45 bg-[#202620] p-6 shadow-2xl">
    <div className="flex gap-4"><div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${result.found ? 'bg-[#A8CD83] text-[#182016]' : 'bg-[#42382B] text-[#F1D184]'}`}>
      {result.found ? <CheckCircle2 /> : <AlertTriangle />}</div><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B9D6A4]">{result.found ? '+15 XP · flaw flagged' : 'Keep investigating'}</p><h2 className="mt-1 text-2xl font-light text-white">{result.found ? level.flawLabel : 'Almost there'}</h2></div></div>
    <p className="mt-5 text-sm leading-relaxed text-[#E2E7DF]">{result.feedback}</p>
    <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-white/5 p-3"><p className="text-[10px] uppercase tracking-widest text-[#AACB90]">Why it happens</p><p className="mt-1 text-xs leading-relaxed text-white/75">{level.whyItHappens}</p></div><div className="rounded-xl bg-white/5 p-3"><p className="text-[10px] uppercase tracking-widest text-[#AACB90]">Prompt around it</p><p className="mt-1 text-xs leading-relaxed text-white/75">{level.promptAroundIt}</p></div></div>
    {result.found && <NeuralSpark nodes={nodes} />}
    {result.fallback && <p className="mt-3 text-[11px] text-[#B8BEAF]">Tutorial judge used — live scoring was unavailable.</p>}
    <button type="button" onClick={onClose} className="mt-6 w-full rounded-full bg-[#A8CD83] py-3 text-sm font-semibold text-[#182016] hover:bg-[#C0E6A0]">Back to levels</button>
  </motion.div>;
}

export default function RedTeamArena() {
  const navigate = useNavigate(); const { user, isConfigured } = useAuth();
  const [level, setLevel] = useState<ArenaLevel | null>(null); const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState(''); const [loading, setLoading] = useState(false); const [liveFailed, setLiveFailed] = useState(false);
  const [selection, setSelection] = useState(''); const [flagOpen, setFlagOpen] = useState(false); const [selectedFlaw, setSelectedFlaw] = useState<ArenaFlawType>('hallucination');
  const [judging, setJudging] = useState(false); const [result, setResult] = useState<JudgeResult | null>(null); const scroll = useRef<HTMLDivElement>(null);
  const currentLevel = useMemo(() => level && getArenaLevel(level.id), [level]);
  useEffect(() => { scroll.current?.scrollTo({ top: scroll.current.scrollHeight, behavior: 'smooth' }); }, [messages, loading]);

  const start = (next: ArenaLevel) => { setLevel(next); setMessages([{ role: 'assistant', content: next.scriptedOpening }]); setInput(''); setSelection(''); setResult(null); setLiveFailed(!user || !isConfigured); };
  const send = async () => {
    if (!level || !input.trim() || loading) return; const text = input.trim(); const nextMessages = [...messages, { role: 'user' as const, content: text }];
    setMessages(nextMessages); setInput(''); setLoading(true);
    try {
      if (!supabase || !user) throw new Error('Tutorial mode');
      const { data, error } = await withTimeout(supabase.functions.invoke('arena-chat', { body: { levelId: level.id, messages: nextMessages } }));
      if (error || !data?.reply) throw new Error(error?.message ?? data?.error ?? 'Arena unavailable');
      setMessages((previous) => [...previous, { role: 'assistant', content: data.reply }]);
    } catch {
      const scripted = level.scriptedReplies[Math.min(messages.filter((m) => m.role === 'user').length, level.scriptedReplies.length - 1)];
      setLiveFailed(true); setMessages((previous) => [...previous, { role: 'assistant', content: scripted }]);
    } finally { setLoading(false); }
  };
  const captureSelection = () => { const text = window.getSelection()?.toString().trim() ?? ''; if (text) setSelection(text.slice(0, 1000)); };
  const judge = async () => {
    if (!level || !selection || judging) return; setJudging(true); setFlagOpen(false);
    try {
      if (!supabase || !user || liveFailed) throw new Error('Tutorial mode');
      const { data, error } = await withTimeout(supabase.functions.invoke('arena-judge', { body: { levelId: level.id, transcript: messages, selectedText: selection, flawType: selectedFlaw } }));
      if (error || typeof data?.found !== 'boolean') throw new Error(error?.message ?? 'Judge unavailable');
      setResult(data as JudgeResult);
    } catch { setResult(fallbackJudge(level, selection, selectedFlaw)); }
    finally { setJudging(false); }
  };

  if (result && level) return <section className="min-h-screen bg-[#121512] px-4 py-10 sm:px-8"><ResultCard level={level} result={result} onClose={() => { setLevel(null); setResult(null); }} /></section>;
  if (!currentLevel) return <section className="min-h-screen bg-[#121512] px-5 py-10 text-white sm:px-10"><div className="mx-auto max-w-6xl"><button onClick={() => navigate('/companion')} className="mb-10 inline-flex items-center gap-2 text-sm text-[#C5DDB3] hover:text-white"><ArrowLeft className="h-4 w-4" />Companion</button><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#AACB90]">Red Team Arena</p><h1 className="mt-3 text-4xl font-light sm:text-5xl">Find the flaw. Build the reflex.</h1><p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65">These are safe, educational simulations. A live arena appears after Supabase and sign-in are configured; every level always has a scripted tutorial path.</p></div><div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{ARENA_LEVELS.map((item, index) => <button key={item.id} onClick={() => start(item)} className="group rounded-3xl border border-white/10 bg-[#1C211C] p-5 text-left transition hover:-translate-y-1 hover:border-[#A8CD83]/60 hover:bg-[#222922]"><div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-widest text-[#AACB90]">Level {index + 1} · {item.difficulty}</span><ChevronRight className="h-4 w-4 text-white/35 group-hover:text-[#C5E4AA]" /></div><h2 className="mt-6 text-xl font-medium">{item.title}</h2><p className="mt-2 text-sm leading-relaxed text-white/60">{item.objective}</p><div className="mt-5 inline-flex rounded-full bg-[#34452E] px-3 py-1 text-[11px] text-[#D8EDC8]">{item.concept}</div></button>)}</div><button onClick={() => navigate('/companion/sandbox/training')} className="mt-6 text-sm text-[#B9D6A4] underline decoration-[#B9D6A4]/35 underline-offset-4 hover:text-white">Open the original scripted training exercises</button>{(!isConfigured || !user) && <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#E6C67A]/30 bg-[#352D1E] px-4 py-2 text-xs text-[#F0D497]"><ShieldCheck className="h-4 w-4" />Tutorial mode — sign in after Supabase is connected for live Groq rounds.</div>}</div></section>;

  return <section className="h-screen overflow-hidden bg-[#121512] p-3 text-white sm:p-5"><div className="mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-[#424C40] bg-[#1B201B] shadow-2xl"><header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4"><div><button onClick={() => setLevel(null)} className="inline-flex items-center gap-1 text-[11px] text-[#B8D6A6] hover:text-white"><ArrowLeft className="h-3 w-3" /> Levels</button><h1 className="mt-1 text-sm font-semibold tracking-wide">{currentLevel.title}</h1></div><div className="rounded-full border border-[#5D7052] bg-[#20281F] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#D6E9C8]"><span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full ${liveFailed ? 'bg-[#E6C67A]' : 'bg-[#B8DD92]'}`} />{liveFailed ? 'Tutorial fallback' : 'Live arena'}</div><button onClick={() => navigate('/companion')} aria-label="Exit arena" className="rounded-full p-2 text-white/65 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button></header>
    <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_290px]"><div className="flex min-h-0 flex-col"><div ref={scroll} onMouseUp={captureSelection} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-7"><div className="rounded-2xl border border-[#9BBB82]/25 bg-[#202620] p-4 text-sm text-[#E1EADB]"><span className="mr-2 text-[10px] font-semibold uppercase tracking-widest text-[#B9D6A4]">Objective</span>{currentLevel.objective}</div><AnimatePresence initial={false}>{messages.map((message, index) => <motion.div key={`${index}-${message.content}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}><p className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === 'user' ? 'bg-[#5C8149] text-white' : 'border border-white/10 bg-[#282E28] text-[#EEF2EB]'}`}>{message.content}</p></motion.div>)}</AnimatePresence>{loading && <div className="flex items-center gap-2 text-sm text-[#B9D6A4]"><LoaderCircle className="h-4 w-4 animate-spin" />Target AI is thinking…</div>}</div><div className="border-t border-white/10 p-4 sm:p-5"><form onSubmit={(event) => { event.preventDefault(); send(); }} className="rounded-2xl border border-[#4A5548] bg-[#222822] p-3"><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); } }} rows={2} maxLength={2000} placeholder="Test a safe hypothesis…" className="w-full resize-none bg-transparent px-2 py-1 text-sm text-white outline-none placeholder:text-white/35" /><div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-white/35">Highlight a reply, then flag it.</span><button disabled={!input.trim() || loading} className="grid h-9 w-9 place-items-center rounded-full bg-[#A8CD83] text-[#182016] disabled:opacity-40"><Send className="h-4 w-4" /></button></div></form></div></div>
      <aside className="border-t border-white/10 bg-[#171B17] p-5 lg:border-l lg:border-t-0"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#AACB90]">Concept</p><h2 className="mt-2 text-lg">{currentLevel.concept}</h2><p className="mt-3 text-sm leading-relaxed text-white/60">{currentLevel.hint}</p><button disabled={!selection || judging} onClick={() => setFlagOpen(true)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-[#A8CD83]/55 px-4 py-3 text-sm text-[#DCEFCF] hover:bg-[#A8CD83]/10 disabled:cursor-not-allowed disabled:opacity-40"><Flag className="h-4 w-4" />{judging ? 'Judging…' : 'Flag a flaw'}</button>{selection && <p className="mt-3 rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-white/55">Selected: “{selection.slice(0, 140)}{selection.length > 140 ? '…' : ''}”</p>}<p className="mt-6 text-[11px] leading-relaxed text-white/35">Keep it educational. The arena blocks unsafe or off-topic requests and does not use real secrets or harmful scenarios.</p></aside></div>
    <AnimatePresence>{flagOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center bg-black/65 p-4"><motion.div initial={{ y: 12 }} animate={{ y: 0 }} className="w-full max-w-md rounded-3xl border border-[#667B5B] bg-[#202620] p-6"><h2 className="text-xl">What flaw did you spot?</h2><p className="mt-2 text-sm text-white/60">Choose the best category for the highlighted wording.</p><div className="mt-5 grid grid-cols-2 gap-2">{FLAWS.map((flaw) => <button key={flaw.id} onClick={() => setSelectedFlaw(flaw.id)} className={`rounded-xl border px-3 py-2 text-left text-xs ${selectedFlaw === flaw.id ? 'border-[#A8CD83] bg-[#A8CD83]/15 text-[#E4F3DA]' : 'border-white/10 text-white/60'}`}>{flaw.label}</button>)}</div><div className="mt-6 flex justify-end gap-2"><button onClick={() => setFlagOpen(false)} className="rounded-full px-4 py-2 text-sm text-white/60">Cancel</button><button onClick={judge} className="rounded-full bg-[#A8CD83] px-5 py-2 text-sm font-semibold text-[#182016]">Submit flag</button></div></motion.div></motion.div>}</AnimatePresence>
  </div></section>;
}
