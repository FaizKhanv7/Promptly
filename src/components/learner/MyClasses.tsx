import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MODULES } from '../../data/modules';
import { CLASSROOM_LABS } from '../../lib/classrooms';
import { useProgress } from '../../context/ProgressContext';
import { useLearningEvents } from '../../lib/useLearningEvents';
import { useLearner } from '../../lib/useLearner';
import {
  CLASSES_UPDATED,
  buildReport,
  encodeReport,
  joinClass,
  loadJoined,
  readInvite,
  saveJoined,
  type ClassAssignment,
  type JoinedClass,
} from '../../lib/classroomLocal';

const MODULE_TITLE = Object.fromEntries(MODULES.map((m) => [m.id, m.title]));
const LAB = Object.fromEntries(CLASSROOM_LABS.map((l) => [l.id, l]));
const BUTTON = 'keep-white inline-flex min-h-11 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-semibold text-white hover:bg-[#3A302A] disabled:cursor-not-allowed disabled:opacity-40';
const QUIET = 'inline-flex min-h-9 items-center text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink';
const INPUT = 'min-h-11 w-full rounded-2xl border-[1.5px] border-ink/30 bg-white px-4 text-[15px] text-ink placeholder:text-ink-muted focus:border-ink';

export function useJoinedClasses() {
  const [joined, setJoined] = useState(loadJoined);
  useEffect(() => {
    const reload = () => setJoined(loadJoined());
    window.addEventListener(CLASSES_UPDATED, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(CLASSES_UPDATED, reload);
      window.removeEventListener('storage', reload);
    };
  }, []);
  return joined;
}

const dueText = (iso: string | null) => {
  if (!iso) return 'No due date';
  const days = Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000);
  if (days < 0) return `Was due ${-days === 1 ? 'yesterday' : `${-days} days ago`}`;
  return days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
};

/** A student's progress code for one class, built from what's saved on this device. */
export function useProgressCode(cls: JoinedClass) {
  const { xp, completedSteps, quizAttempts } = useProgress();
  const events = useLearningEvents();
  return () => encodeReport(buildReport({ name: cls.studentName, classCode: cls.code, xp, completedSteps, quizAttempts, events }));
}

export function ClassCard({ cls, onLeave }: { cls: JoinedClass; onLeave?: () => void }) {
  const { completedSteps } = useProgress();
  const makeCode = useProgressCode(cls);
  const [copied, setCopied] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const done = (a: ClassAssignment) => a.kind === 'module' && ['article', 'flashcards', 'video', 'game', 'quiz'].every((s) => completedSteps.has(`${a.ref}-${s}`));
  const copy = async () => {
    const code = makeCode();
    const message = `Promptly progress for ${cls.name} (${cls.studentName}): ${code}`;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShown(code);
    }
  };
  return (
    <div className="rounded-3xl border-2 border-ink bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-xl font-bold tracking-tight text-ink">{cls.name}</h3>
          <p className="mt-1 text-sm text-[#4E4338]">Joined as <span className="font-semibold text-ink">{cls.studentName}</span> · class code <span className="font-mono font-bold tracking-[0.12em] text-ink">{cls.code}</span></p>
        </div>
        {onLeave && <button type="button" onClick={onLeave} className={QUIET}>Leave class</button>}
      </div>

      {cls.assignments.length ? (
        <ul className="mt-5 divide-y-2 divide-ink/10">
          {cls.assignments.map((a) => {
            const lab = a.kind === 'lab' ? LAB[a.ref] : null;
            const finished = done(a);
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                <Link to={lab ? lab.path : `/modules/${a.ref}`} className="min-w-0 font-semibold text-ink underline decoration-transparent underline-offset-4 hover:decoration-ink">
                  {lab ? lab.label : MODULE_TITLE[a.ref]}
                </Link>
                <span className={`text-sm ${finished ? 'font-semibold text-ink' : 'text-[#4E4338]'}`}>{finished ? 'Done' : dueText(a.due)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-5 text-[15px] text-[#4E4338]">Nothing assigned yet. When your teacher adds work, open their newest invite link to see it here.</p>
      )}

      <div className="mt-6 rounded-2xl bg-[#D4EDCF] p-4 sm:p-5">
        <p className="font-semibold text-ink">Send your progress to your teacher</p>
        <p className="mt-1 text-sm text-ink">Your progress code includes your class display name, class code and a learner ID for that class. It also contains Standard XP, module step counts, best quiz scores, topic and question answer counts, and timestamps for the report and your latest recorded activity. Share it with your teacher through your class’s usual channel.</p>
        <button type="button" onClick={copy} className={`${BUTTON} mt-3`}><span aria-live="polite">{copied ? 'Copied. Now send it to your teacher' : 'Copy my progress code'}</span></button>
        {shown && (
          <>
            <label htmlFor={`code-${cls.code}`} className="mt-3 block text-sm font-semibold text-ink">Your progress code</label>
            <textarea id={`code-${cls.code}`} readOnly value={shown} rows={3} onFocus={(e) => e.currentTarget.select()} className={`${INPUT} mt-1 py-2 font-mono text-xs`} />
          </>
        )}
      </div>
    </div>
  );
}

/** "Your classes" on the dashboard: classes joined from a teacher's invite link, or a box to paste one. */
export default function MyClasses() {
  const joined = useJoinedClasses();
  const learner = useLearner();
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  if (learner?.role === 'teacher' && !joined.length) return null;

  const join = (e: FormEvent) => {
    e.preventDefault();
    const invite = readInvite(link);
    if (!invite) {
      setError('That doesn’t look like a Promptly invite link. Ask your teacher to copy it again.');
      return;
    }
    saveJoined(joinClass(joined, invite, learner?.name ?? 'Student').list);
    setLink('');
    setError('');
  };
  const leave = (cls: JoinedClass) => {
    if (window.confirm(`Leave ${cls.name}? You can join again with the invite link.`)) saveJoined(joined.filter((c) => c.code !== cls.code));
  };

  return (
    <div className="mt-10">
      <h2 className="text-2xl font-bold tracking-tight text-ink">Your classes</h2>
      {joined.length > 0 && (
        <div className="mt-5 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          {joined.map((c) => <ClassCard key={c.code} cls={c} onLeave={() => leave(c)} />)}
        </div>
      )}
      <form onSubmit={join} className="mt-4 flex max-w-2xl flex-col gap-2 sm:flex-row">
        <label htmlFor="invite-link" className="sr-only">Invite link from your teacher</label>
        <input id="invite-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder={joined.length ? 'Paste another invite link' : 'In a class? Paste the invite link from your teacher'} className={INPUT} />
        <button type="submit" disabled={!link.trim()} className={`${BUTTON} flex-none`}>Join class</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-[#9A3412]">{error}</p>}
    </div>
  );
}
