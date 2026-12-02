import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, HardDrive, Trash2, Upload } from 'lucide-react';
import { cleanLearner, emptyLearner, type Learner } from '../lib/learner';
import { loadLearner, saveLearner } from '../lib/useLearner';
import { downloadBackup, eraseDeviceData, restoreBackup } from '../lib/deviceData';
import { Avatar, ExperienceField, GoalField, GradeField, GradesTaughtField, InterestsField, NameField, RoleField, StyleField, SubjectField, TeacherGoalField, WeeklyGoalField } from '../components/learner/LearnerFields';

const OUTLINE = 'inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]';

/** The learner's profile and saved data. Everything here is on this device only. */
export default function MyProfile() {
  const [draft, setDraft] = useState<Learner>(() => loadLearner() ?? emptyLearner());
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const change = (patch: Partial<Learner>) => { setDraft((d) => ({ ...d, ...patch })); setSaved(false); };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    saveLearner(cleanLearner(draft));
    setSaved(true);
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const error = await restoreBackup(file);
    if (error) setMessage({ tone: 'error', text: error });
    else window.location.reload();
  };

  const erase = () => {
    if (!window.confirm('Erase your profile and all progress saved in this browser? Download a backup first if you want to keep it.')) return;
    eraseDeviceData();
    window.location.assign('/');
  };

  return (
    <section className="min-h-screen px-6 pb-24 pt-28 sm:px-8 md:pt-36">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-4">
          <Avatar learner={draft} size="lg" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#136E37]">Your profile</p>
            <h1 className="mt-1 text-3xl font-light tracking-tight text-[#241C18] sm:text-4xl">{draft.name.trim() || 'Make Promptly yours'}</h1>
          </div>
        </div>
        <p className="mt-4 max-w-xl text-[#5B4F45]">
          These answers set your module order, your weekly goal, your dashboard and how Pip explains things. There’s no account: everything is saved in this browser, and these answers are sent to the AI only when you ask Pip something or use a lesson’s explain buttons.
        </p>

        <form onSubmit={save} className="mt-10 space-y-9 rounded-3xl border border-[#E3E8E4] p-6 sm:p-8">
          <RoleField learner={draft} onChange={change} />
          <NameField learner={draft} onChange={change} />
          {draft.role === 'teacher' ? (
            <>
              <SubjectField learner={draft} onChange={change} />
              <GradesTaughtField learner={draft} onChange={change} />
              <TeacherGoalField learner={draft} onChange={change} />
              <ExperienceField learner={draft} onChange={change} />
              <StyleField learner={draft} onChange={change} />
            </>
          ) : (
            <>
              <GradeField learner={draft} onChange={change} />
              <InterestsField learner={draft} onChange={change} />
              <GoalField learner={draft} onChange={change} />
              <ExperienceField learner={draft} onChange={change} />
              <StyleField learner={draft} onChange={change} />
              <WeeklyGoalField learner={draft} onChange={change} />
            </>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#EEF1EF] pt-6">
            <button type="submit" disabled={!draft.name.trim()} className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24] disabled:opacity-40">
              Save changes
            </button>
            {saved && <span role="status" className="inline-flex items-center gap-1.5 text-sm text-[#136E37]"><Check className="h-4 w-4" aria-hidden="true" /> Saved. <Link to="/modules" className="underline underline-offset-2">See your path</Link></span>}
          </div>
        </form>

        <section aria-labelledby="your-data" className="mt-10 rounded-3xl border border-[#E3E8E4] bg-[#F6F8F6] p-6 sm:p-8">
          <h2 id="your-data" className="flex items-center gap-2 font-semibold text-[#241C18]">
            <HardDrive className="h-5 w-5 text-[#136E37]" aria-hidden="true" /> Your saved progress
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5B4F45]">
            XP, badges, quiz scores and your study plan live in this browser. To move them to another computer, download a backup file here and load it there.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button type="button" onClick={downloadBackup} className={OUTLINE}><Download className="h-4 w-4" aria-hidden="true" /> Download backup</button>
            <button type="button" onClick={() => fileInput.current?.click()} className={OUTLINE}><Upload className="h-4 w-4" aria-hidden="true" /> Load a backup</button>
            <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void restore(e.target.files?.[0])} />
            <button type="button" onClick={erase} className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" aria-hidden="true" /> Erase everything</button>
          </div>
          {message && <p role={message.tone === 'error' ? 'alert' : 'status'} className={`mt-4 text-sm ${message.tone === 'error' ? 'text-red-700' : 'text-[#136E37]'}`}>{message.text}</p>}
        </section>
      </div>
    </section>
  );
}
