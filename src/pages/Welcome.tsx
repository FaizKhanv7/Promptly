import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { safeNext } from '../lib/featureLocks';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import { cleanLearner, emptyLearner, type Learner } from '../lib/learner';
import { loadLearner, saveLearner } from '../lib/useLearner';
import { ExperienceField, GoalField, GradeField, GradesTaughtField, InterestsField, NameField, RoleField, StyleField, SubjectField, TeacherGoalField, WeeklyGoalField } from '../components/learner/LearnerFields';
import PathCard from '../components/learner/PathCard';

type Field = (props: { learner: Learner; onChange: (patch: Partial<Learner>) => void }) => React.ReactElement;

type Step = { title: string; Field: Field; /** Whether Next can be pressed yet. */ ready?: (learner: Learner, picked: boolean) => boolean };

/** First: student or teacher. Everything after depends on the answer. */
const ROLE_STEP: Step = { title: 'First, are you a student or a teacher?', Field: RoleField, ready: (_, picked) => picked };
const named = (learner: Learner) => Boolean(learner.name.trim());

const STUDENT_STEPS: Step[] = [
  ROLE_STEP,
  { title: 'What should we call you?', Field: (props) => <NameField {...props} autoFocus />, ready: named },
  { title: 'Which grade are you in?', Field: GradeField },
  { title: 'Pick what you’re into', Field: InterestsField },
  { title: 'What’s your goal?', Field: GoalField },
  { title: 'How do you learn best?', Field: (props) => <div className="space-y-8"><ExperienceField {...props} /><StyleField {...props} /></div> },
  { title: 'Last one: set a weekly goal', Field: WeeklyGoalField },
];

const TEACHER_STEPS: Step[] = [
  ROLE_STEP,
  { title: 'What should we call you?', Field: (props) => <NameField {...props} autoFocus />, ready: named },
  { title: 'What do you teach?', Field: SubjectField },
  { title: 'Which grades do you teach?', Field: GradesTaughtField },
  { title: 'What do you want from Promptly?', Field: TeacherGoalField },
  { title: 'Last one: how much have you used AI?', Field: (props) => <div className="space-y-8"><ExperienceField {...props} /><StyleField {...props} /></div> },
];

/** A few quick questions that personalize Promptly, for students and for teachers. No account involved. */
export default function Welcome() {
  const navigate = useNavigate();
  // The feature they were trying to open: the finish screen sends them on to it.
  const [params] = useSearchParams();
  const next_ = safeNext(params.get('next'));
  const reduceMotion = useReducedMotion();
  const [draft, setDraft] = useState<Learner>(() => loadLearner() ?? emptyLearner());
  // Someone editing an existing profile has already answered student or teacher.
  const [picked, setPicked] = useState(() => loadLearner() !== null);
  const [step, setStep] = useState(0);
  const teacher = draft.role === 'teacher';
  const STEPS = teacher ? TEACHER_STEPS : STUDENT_STEPS;
  const done = step === STEPS.length;
  const change = (patch: Partial<Learner>) => {
    if (patch.role) setPicked(true);
    setDraft((d) => ({ ...d, ...patch }));
  };
  const goTo = next_ ?? (teacher ? '/teacher/preview' : '/modules');

  const next = () => {
    if (step === STEPS.length - 1) saveLearner(cleanLearner(draft));
    setStep(step + 1);
  };

  const current = STEPS[step];
  return (
    <section className="min-h-screen px-6 pb-24 pt-28 sm:px-8 md:pt-36">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-14 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="max-w-2xl">
        <p className="marker text-sm font-bold text-[#241C18]">Make Promptly yours</p>
        <div className="mt-3 flex gap-1.5" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < step || done ? 'bg-[#1FB85A]' : i === step ? 'bg-[#1FB85A]/50' : 'bg-[#E5E7EB]'}`} />
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="mt-8"
          >
            {done ? (
              <>
                <h1 className="text-3xl font-light tracking-tight text-[#241C18] sm:text-4xl">You’re all set, {draft.name.trim()}.</h1>
                {teacher ? (
                  <p className="mt-3 text-[#5B4F45]">Every part of Promptly is open to you now. Your sample class is ready to explore: assign lessons, follow progress and run the teaching labs, and Pip will help you plan how to teach each idea. Change any answer from your profile.</p>
                ) : (
                  <>
                    <p className="mt-3 text-[#5B4F45]">Every part of Promptly is open to you now, and your dashboard, your module order and Pip’s examples fit you. Change any answer from your profile.</p>
                    <div className="mt-8"><PathCard /></div>
                  </>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" onClick={() => navigate(goTo)} className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]">
                    {next_ ? 'Continue' : teacher ? 'Open my sample class' : 'See all modules'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {teacher ? (
                    <Link to="/modules" className="inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] px-5 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]">See the modules</Link>
                  ) : (
                    <Link to="/dashboard" className="inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] px-5 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]">Open my dashboard</Link>
                  )}
                </div>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-light tracking-tight text-[#241C18] sm:text-4xl">{current.title}</h1>
                <div className="mt-8">
                  <current.Field learner={draft} onChange={change} />
                </div>
                <div className="mt-10 flex flex-wrap items-center gap-3">
                  {step > 0 && (
                    <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE5DF] px-4 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]">
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
                    </button>
                  )}
                  <button type="button" onClick={next} disabled={!(current.ready?.(draft, picked) ?? true)} className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24] disabled:opacity-40">
                    {step === STEPS.length - 1 ? (teacher ? 'Finish' : 'Build my path') : 'Next'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {step > 1 && step < STEPS.length - 1 && (
                    <button type="button" onClick={next} className="text-sm font-medium text-[#5B4F45] underline underline-offset-2 hover:text-[#241C18]">Skip this one</button>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <p className="mt-16 flex items-center gap-2 text-xs text-[#6F635B]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          No account and no password. Your answers are saved in this browser. When you ask Pip something or use a lesson’s “Explain simply”, “Show an example” or “Go deeper”, your nickname, grade (or, for teachers, the grades and subject you teach), interests, goal and preferred style go with it so the answer fits you.
        </p>
      </div>
        <figure className="relative hidden lg:block">
          <img src="/images/study-floor.jpg" alt="A student working on a laptop in the sun" className="h-[560px] w-full rounded-[32px] border-2 border-[#241C18] object-cover object-[50%_25%]" />
          <img src="/jollypip.png" alt="" className="absolute -bottom-6 -left-6 h-24 w-24 rounded-full border-2 border-[#241C18] bg-[#F2EE9C] object-contain p-3" />
        </figure>
      </div>
    </section>
  );
}
