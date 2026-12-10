import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Play, RotateCcw, ShieldCheck, ShieldOff, UserCheck } from 'lucide-react';
import AgentFactory3D from '../../components/labs/agentFactory/AgentFactory3D';
import { STATIONS, type FactoryApi, type StationId } from '../../components/labs/agentFactory/scene';
import { AGENT_TASKS, type AgentTask } from '../../components/labs/agentFactory/tasks';

type LogEntry = { id: number; station: StationId; text: string; tone?: 'good' | 'bad' };
type Phase = 'idle' | 'running' | 'approval' | 'done';
type Result = { task: AgentTask; checked: boolean };

const STATION_NUMBER = Object.fromEntries(STATIONS.map((s, i) => [s.id, i + 1])) as Record<StationId, number>;
const STATION_NAME = Object.fromEntries(STATIONS.map((s) => [s.id, s.name])) as Record<StationId, string>;

export default function AgentFactory() {
  const apiRef = useRef<FactoryApi | null>(null);
  const runRef = useRef(0);
  const approveRef = useRef<(() => void) | null>(null);
  const logId = useRef(0);
  const [taskId, setTaskId] = useState(AGENT_TASKS[0].id);
  const [checkerOn, setCheckerOn] = useState(true);
  const [humanApproval, setHumanApproval] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [log, setLog] = useState<LogEntry[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [focused, setFocused] = useState<StationId | null>(null);
  const logEnd = useRef<HTMLLIElement>(null);

  const task = AGENT_TASKS.find((t) => t.id === taskId) ?? AGENT_TASKS[0];

  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: 'nearest' });
  }, [log]);

  // Leaving the page stops the run.
  useEffect(() => () => {
    runRef.current++;
  }, []);

  const handleApi = useCallback((api: FactoryApi | null) => {
    apiRef.current = api;
  }, []);

  const add = (station: StationId, text: string, tone?: LogEntry['tone']) =>
    setLog((l) => [...l, { id: ++logId.current, station, text, tone }]);

  const reset = () => {
    runRef.current++;
    approveRef.current = null;
    const api = apiRef.current;
    api?.cancel();
    api?.resetScreens();
    api?.setCamera('overview');
    setPhase('idle');
    setLog([]);
    setResult(null);
  };

  const run = async () => {
    const api = apiRef.current;
    if (!api) return;
    const id = ++runRef.current;
    const alive = () => runRef.current === id && apiRef.current === api;
    const t = task;
    const withChecker = checkerOn;
    const withApproval = humanApproval;
    api.cancel();
    api.resetScreens();
    setLog([]);
    setResult(null);
    setPhase('running');
    api.setCamera('follow');
    if (!withChecker) {
      api.setStationState('checker', 'off');
      api.setScreen('checker', { title: 'FACT CHECK', lines: [{ text: 'Checker turned off.', tone: 'muted' }, { text: 'Drafts pass straight through.', tone: 'muted' }], status: 'OFF', statusTone: 'muted' });
    }

    // 01 Goal
    api.setStationState('goal', 'active');
    api.setScreen('goal', { title: 'GOAL', lines: [{ text: t.request }], status: 'NEW' });
    api.setPacketLook({ label: 'REQUEST', sub: t.short, tone: 'normal' });
    add('goal', `New request: “${t.request}”`);
    await api.dropPacket('goal');
    if (!alive()) return;
    await api.wait(1.2);
    if (!alive()) return;
    api.setStationState('goal', 'idle');
    api.setScreen('goal', { title: 'GOAL', lines: [{ text: t.request }], status: 'SENT', statusTone: 'good' });

    // 02 Planner
    await api.movePacket('planner');
    if (!alive()) return;
    api.setStationState('planner', 'active');
    add('planner', 'Breaking the goal into steps…');
    for (let i = 1; i <= t.plan.length; i++) {
      api.setScreen('planner', { title: 'PLAN', lines: t.plan.slice(0, i).map((p, j) => ({ text: `${j + 1}. ${p}` })), status: 'PLANNING' });
      await api.wait(0.55);
      if (!alive()) return;
    }
    api.setScreen('planner', { title: 'PLAN', lines: t.plan.map((p, j) => ({ text: `${j + 1}. ${p}` })), status: `${t.plan.length} STEPS`, statusTone: 'good' });
    add('planner', `Plan: ${t.plan.join(' → ')}`);
    api.setPacketLook({ label: 'PLAN', sub: `${t.plan.length} steps`, tone: 'normal' });
    api.setStationState('planner', 'idle');

    // 03 Tools
    await api.movePacket('tools');
    if (!alive()) return;
    api.setStationState('tools', 'active');
    const toolLines: { text: string; tone?: 'muted' | 'good' | 'accent' }[] = [];
    for (const call of t.tools) {
      toolLines.push({ text: `› ${call.call}`, tone: 'accent' });
      api.setScreen('tools', { title: 'TOOL CALLS', lines: toolLines, status: 'RUNNING' });
      add('tools', `Calling ${call.call}`);
      await api.wait(0.8);
      if (!alive()) return;
      toolLines.push({ text: `  ${call.result}`, tone: 'good' });
      api.setScreen('tools', { title: 'TOOL CALLS', lines: toolLines, status: 'RUNNING' });
      add('tools', `Result: ${call.result}`);
      await api.wait(0.5);
      if (!alive()) return;
    }
    api.setScreen('tools', { title: 'TOOL CALLS', lines: toolLines, status: 'DONE', statusTone: 'good' });
    api.setPacketLook({ label: 'TOOL RESULTS', sub: `${t.tools.length} results`, tone: 'normal' });
    api.setStationState('tools', 'idle');

    // 04 Writer
    await api.movePacket('writer');
    if (!alive()) return;
    api.setStationState('writer', 'active');
    add('writer', 'Writing a draft from the tool results…');
    api.setScreen('writer', { title: 'DRAFT', lines: [{ text: t.draft.before }], status: 'WRITING' });
    await api.wait(1);
    if (!alive()) return;
    api.setScreen('writer', { title: 'DRAFT', lines: [{ text: t.draft.before + t.draft.claim + t.draft.after }], status: 'DONE' });
    api.setPacketLook({ label: 'DRAFT', sub: 'Ready to check', tone: 'normal' });
    add('writer', 'Draft finished. It sounds confident.');
    await api.wait(0.6);
    if (!alive()) return;
    api.setStationState('writer', 'idle');

    // 05 Checker
    await api.movePacket('checker');
    if (!alive()) return;
    if (withChecker) {
      api.setStationState('checker', 'active');
      add('checker', 'Checking every claim against the tool results…');
      const lines: { text: string; tone?: 'good' | 'bad' | 'muted' }[] = [];
      for (const c of t.checks) {
        lines.push({ text: `✓ ${c}`, tone: 'good' });
        api.setScreen('checker', { title: 'FACT CHECK', lines, status: 'CHECKING' });
        await api.wait(0.6);
        if (!alive()) return;
      }
      lines.push({ text: `✗ “${t.draft.claim}”`, tone: 'bad' }, { text: t.why, tone: 'muted' });
      api.setScreen('checker', { title: 'FACT CHECK', lines, status: 'PROBLEM', statusTone: 'bad' });
      api.setStationState('checker', 'bad');
      api.setPacketLook({ label: 'SEND BACK', sub: 'Made-up claim found', tone: 'bad' });
      add('checker', `Caught a made-up claim: “${t.draft.claim}”`, 'bad');
      add('checker', t.why, 'bad');
      await api.wait(1.8);
      if (!alive()) return;

      // Back down the belt to the Writer for a fix.
      await api.movePacket('writer', { backward: true });
      if (!alive()) return;
      api.setStationState('checker', 'idle');
      api.setStationState('writer', 'active');
      add('writer', 'Rewriting the part that failed the check…');
      api.setScreen('writer', { title: 'DRAFT v2', lines: [{ text: t.draft.before }, { text: t.fixed, tone: 'good' }, { text: t.draft.after }], status: 'FIXED', statusTone: 'good' });
      api.setPacketLook({ label: 'DRAFT v2', sub: 'Claim fixed', tone: 'normal' });
      await api.wait(1.2);
      if (!alive()) return;
      api.setStationState('writer', 'idle');

      await api.movePacket('checker');
      if (!alive()) return;
      api.setStationState('checker', 'active');
      await api.wait(0.9);
      if (!alive()) return;
      api.setStationState('checker', 'good');
      api.setScreen('checker', { title: 'FACT CHECK', lines: [...t.checks.map((c) => ({ text: `✓ ${c}`, tone: 'good' as const })), { text: '✓ Fixed claim is supported', tone: 'good' }], status: 'PASSED', statusTone: 'good' });
      api.setPacketLook({ label: 'VERIFIED', sub: 'Every claim checked', tone: 'good' });
      add('checker', 'Every claim now matches a source. Passed.', 'good');
    } else {
      add('checker', 'Checker is off, so the draft goes straight out.', 'bad');
      api.setPacketLook({ label: 'UNCHECKED', sub: 'Nobody verified this', tone: 'normal' });
    }

    if (withApproval) {
      setPhase('approval');
      add('checker', 'Waiting for a human to approve before it ships.');
      await new Promise<void>((resolve) => {
        approveRef.current = resolve;
      });
      approveRef.current = null;
      if (!alive()) return;
      add('checker', 'A human approved it.', 'good');
      setPhase('running');
    }

    await api.shipPacket();
    if (!alive()) return;
    api.setCamera('overview');
    setResult({ task: t, checked: withChecker });
    setPhase('done');
  };

  const running = phase === 'running' || phase === 'approval';

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-28 text-[#241C18]">
      <Link to="/modules#labs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#615448] hover:text-[#241C18]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lab library
      </Link>
      <p className="mt-6 text-sm font-semibold text-[#1FB85A]">Lab · Agents</p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight">Agent Factory</h1>
      <p className="mt-3 max-w-2xl text-[#615448]">
        An AI agent doesn't just answer. It works in a loop: understand the goal, make a plan, use tools, write, then check. Give this one a job and watch the work ride the belt from station to station.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <AgentFactory3D onApi={handleApi} onStation={setFocused} className="h-[70vh] min-h-[460px]" />

        <aside className="flex flex-col gap-4">
          <fieldset disabled={running} className="rounded-3xl border-2 border-[#241C18] bg-white p-5">
            <legend className="px-1 text-sm font-semibold">1. Pick a job</legend>
            <div className="mt-1 space-y-2">
              {AGENT_TASKS.map((t) => (
                <label
                  key={t.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-3 py-2.5 text-sm transition-colors ${taskId === t.id ? 'border-[#1FB85A] bg-[#F0FDF5]' : 'border-[#E5E7EB] hover:border-[#BBF7D2]'}`}
                >
                  <input type="radio" name="task" className="mt-0.5 accent-[#1FB85A]" checked={taskId === t.id} onChange={() => setTaskId(t.id)} />
                  {t.label}
                </label>
              ))}
            </div>

            <p className="mt-5 px-1 text-sm font-semibold">2. Set up the line</p>
            <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-1 py-1.5 text-sm">
              <span className="flex items-center gap-2">
                {checkerOn ? <ShieldCheck className="h-4 w-4 text-[#1FB85A]" /> : <ShieldOff className="h-4 w-4 text-[#b5452f]" />}
                Checker station
              </span>
              <Toggle on={checkerOn} onChange={setCheckerOn} label="Checker station" />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-1 py-1.5 text-sm">
              <span className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#615448]" />
                Human approval before shipping
              </span>
              <Toggle on={humanApproval} onChange={setHumanApproval} label="Human approval before shipping" />
            </label>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => void run()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#241C18] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#3A302A] disabled:opacity-50"
              >
                <Play className="keep-white h-4 w-4" aria-hidden="true" />
                <span className="keep-white">{phase === 'done' ? 'Run again' : 'Run agent'}</span>
              </button>
              {phase !== 'idle' && (
                <button
                  type="button"
                  onClick={reset}
                  aria-label="Reset the factory"
                  className="rounded-full border-2 border-[#241C18] px-4 text-[#241C18] hover:bg-[#F0FDF5]"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>
          </fieldset>
          {running && (
            <button type="button" onClick={reset} className="-mt-2 self-end text-sm font-semibold text-[#615448] underline underline-offset-4 hover:text-[#241C18]">
              Stop the run
            </button>
          )}

          {phase === 'approval' && (
            <div className="rounded-3xl border-2 border-[#d9a93f] bg-[#FFF8E6] p-5" role="status">
              <p className="font-semibold">Your call</p>
              <p className="mt-1 text-sm text-[#615448]">
                The agent is done and waiting for you. {checkerOn ? 'The Checker passed it.' : 'Nobody has checked it.'} Ship it?
              </p>
              <button
                type="button"
                onClick={() => approveRef.current?.()}
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#1FB85A] px-5 py-2.5 text-sm font-semibold text-[#04140A] hover:bg-[#3EEA80]"
              >
                <CheckCircle2 className="h-4 w-4" /> Approve and ship
              </button>
            </div>
          )}

          <section aria-label="Step log" className="flex min-h-[200px] flex-1 flex-col rounded-3xl border-2 border-[#241C18] bg-white p-5">
            <h2 className="text-sm font-semibold">What the agent is doing</h2>
            {log.length === 0 ? (
              <p className="mt-3 text-sm text-[#7A6D61]">Press Run agent to start. Each station will report here.</p>
            ) : (
              <ol aria-live="polite" className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1 text-sm">
                {log.map((entry) => (
                  <li key={entry.id} className="flex gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${entry.tone === 'bad' ? 'bg-[#FDE2DD] text-[#b5452f]' : entry.tone === 'good' ? 'bg-[#DDFBE8] text-[#136E37]' : 'bg-[#F3F4F6] text-[#4B5563]'}`}
                      title={STATION_NAME[entry.station]}
                    >
                      {STATION_NUMBER[entry.station]}
                    </span>
                    <span className={entry.tone === 'bad' ? 'text-[#9a3a28]' : entry.tone === 'good' ? 'text-[#136E37]' : 'text-[#3A302A]'}>
                      <strong className="font-semibold">{STATION_NAME[entry.station]}:</strong> {entry.text}
                    </span>
                  </li>
                ))}
                <li ref={logEnd} aria-hidden="true" />
              </ol>
            )}
          </section>
        </aside>
      </div>

      {result && <ResultCard result={result} />}

      <section className="mt-12" aria-labelledby="stations-title">
        <h2 id="stations-title" className="text-2xl font-bold tracking-tight">The five stations</h2>
        <p className="mt-1 text-[#615448]">Click one to fly the camera there. Real agents (like coding assistants or research tools) run this same loop, often many times per task.</p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STATIONS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setFocused(s.id);
                  apiRef.current?.focusStation(s.id);
                }}
                className={`h-full w-full rounded-2xl border-2 p-4 text-left transition-colors ${focused === s.id ? 'border-[#1FB85A] bg-[#F0FDF5]' : 'border-[#241C18] bg-white hover:bg-[#F0FDF5]'}`}
              >
                <span className="text-xs font-bold text-[#ff7a1a]">{String(i + 1).padStart(2, '0')}</span>
                <span className="mt-1 block font-semibold">{s.name}</span>
                <span className="mt-1 block text-sm text-[#615448]">{s.desc}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-[#1FB85A]' : 'bg-[#D1D5DB]'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

function ResultCard({ result }: { result: Result }) {
  const { task, checked } = result;
  return (
    <section aria-live="polite" className={`mt-8 rounded-3xl border-2 p-6 sm:p-8 ${checked ? 'border-[#1FB85A] bg-white' : 'border-[#b5452f] bg-white'}`}>
      <p className={`flex items-center gap-2 text-sm font-semibold ${checked ? 'text-[#136E37]' : 'text-[#b5452f]'}`}>
        {checked ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
        {checked ? 'Shipped after a fact check' : 'Shipped without a fact check'}
      </p>
      <h2 className="mt-2 text-xl font-bold">The agent's answer</h2>
      <p className="mt-1 text-sm text-[#7A6D61]">“{task.request}”</p>
      <p className="mt-4 text-lg leading-relaxed">
        {task.draft.before}
        {checked ? (
          <mark className="rounded bg-[#DDFBE8] px-1 text-[#0F5230]">{task.fixed}</mark>
        ) : (
          <mark className="rounded bg-[#FDE2DD] px-1 text-[#9a3a28] underline decoration-[#b5452f] decoration-wavy underline-offset-4">{task.draft.claim}</mark>
        )}
        {task.draft.after}
      </p>
      <div className={`mt-5 rounded-2xl p-4 text-sm ${checked ? 'bg-[#F0FDF5] text-[#136E37]' : 'bg-[#FFF1EE] text-[#7a2e20]'}`}>
        {checked ? (
          <>
            <strong>What the Checker caught:</strong> the first draft said “{task.draft.claim}” {task.why} The Writer fixed it before anyone saw it.
          </>
        ) : (
          <>
            <strong>The red part is made up.</strong> {task.why} It reads just as confidently as the true parts, which is exactly why it's dangerous. Without a checking step, or a person reviewing the work, an agent ships mistakes like this. Turn the Checker back on and run it again.
          </>
        )}
      </div>
    </section>
  );
}
