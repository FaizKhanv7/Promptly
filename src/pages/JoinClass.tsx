import { useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MODULES } from '../data/modules';
import { CLASSROOM_LABS } from '../lib/classrooms';
import { useLearner } from '../lib/useLearner';
import { joinClass, readInvite, saveJoined } from '../lib/classroomLocal';
import { ClassCard, useJoinedClasses } from '../components/learner/MyClasses';
import { uiLocale } from '../lib/locale';

const MODULE_TITLE = Object.fromEntries(MODULES.map((m) => [m.id, m.title]));
const LAB_TITLE = Object.fromEntries(CLASSROOM_LABS.map((l) => [l.id, l.label]));
const BUTTON = 'keep-white inline-flex min-h-12 items-center justify-center rounded-2xl bg-ink px-6 text-base font-semibold text-white hover:bg-[#3A302A] disabled:cursor-not-allowed disabled:opacity-40';
const OUTLINE = 'inline-flex min-h-12 items-center justify-center rounded-2xl border-[1.5px] border-ink px-6 text-base font-semibold text-ink hover:bg-[rgba(36,28,24,0.06)]';

/** Where a teacher's invite link lands: join the class on this device. */
export default function JoinClass() {
  const { hash } = useLocation();
  const invite = useMemo(() => readInvite(hash.slice(1)), [hash]);
  const learner = useLearner();
  const joined = useJoinedClasses();
  const [name, setName] = useState(learner?.name ?? '');
  const [justJoined, setJustJoined] = useState<'new' | 'again' | null>(null);
  const mine = invite ? joined.find((c) => c.code === invite.code) : undefined;

  const join = (e: FormEvent) => {
    e.preventDefault();
    if (!invite || !name.trim()) return;
    const { list, already } = joinClass(joined, invite, name);
    saveJoined(list);
    setJustJoined(already ? 'again' : 'new');
  };

  return (
    <section className="min-h-screen px-6 pb-32 pt-32 sm:px-8 md:px-12 md:pt-40">
      <div className="mx-auto max-w-2xl">
        <p className="marker text-sm font-bold text-ink">Join a class</p>
        {!invite ? (
          <>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">This invite link doesn’t work</h1>
            <p className="mt-4 text-lg leading-relaxed text-[#4E4338]">Part of it may be missing. Ask your teacher to copy the link again from their workspace, then open the whole link.</p>
            <Link to="/dashboard" className={`${OUTLINE} mt-8`}>Go to your dashboard</Link>
          </>
        ) : mine && justJoined ? (
          <>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">{justJoined === 'new' ? 'You’re in' : 'Class updated'}</h1>
            <p className="mt-4 text-lg leading-relaxed text-[#4E4338]">
              {justJoined === 'new' ? `${invite.name} is on your dashboard now.` : `You were already in ${invite.name}. Its assignments are up to date.`} When your teacher asks for an update, copy your progress code and send it to them.
            </p>
            <div className="mt-8"><ClassCard cls={mine} /></div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/dashboard" className={BUTTON}>Go to your dashboard</Link>
              <Link to="/modules" className={OUTLINE}>Start learning</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-5 break-words text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">{invite.name}</h1>
            <p className="mt-4 text-lg leading-relaxed text-[#4E4338]">
              Your teacher invited you to this class. Joining saves it in this browser. Your progress only reaches your teacher when you send them your progress code.
            </p>
            {invite.assignments.length > 0 && (
              <div className="mt-8 rounded-3xl border-2 border-ink bg-white p-6">
                <h2 className="text-lg font-bold text-ink">Assigned so far</h2>
                <ul className="mt-3 space-y-2">
                  {invite.assignments.map((a) => (
                    <li key={a.id} className="flex flex-wrap justify-between gap-x-4 text-[15px]">
                      <span className="font-semibold text-ink">{a.kind === 'module' ? MODULE_TITLE[a.ref] : LAB_TITLE[a.ref]}</span>
                      <span className="text-[#4E4338]">{a.due ? `Due ${new Date(a.due).toLocaleDateString(uiLocale(), { month: 'short', day: 'numeric' })}` : 'No due date'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <form onSubmit={join} className="mt-8">
              <label htmlFor="student-name" className="text-sm font-semibold text-ink">Your name, the way your teacher knows it</label>
              <input id="student-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" className="mt-2 min-h-12 w-full rounded-2xl border-[1.5px] border-ink/30 bg-white px-4 text-base text-ink focus:border-ink" />
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="submit" disabled={!name.trim()} className={BUTTON}>{mine ? 'Update this class' : 'Join class'}</button>
                <Link to="/" className={OUTLINE}>Not now</Link>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
