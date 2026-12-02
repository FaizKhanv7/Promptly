import { Bot, Brain, Check, Code, FlaskConical, Gamepad2, Music, Palette, Rocket, Sparkles, type LucideIcon } from 'lucide-react';
import {
  EXPERIENCE,
  GOALS,
  GRADES,
  INTERESTS,
  LEARNER_COLORS,
  LEARNER_ICONS,
  MAX_INTERESTS,
  STYLES,
  MAX_NAME,
  ROLES,
  SUBJECTS,
  TEACHER_GOALS,
  type Learner,
} from '../../lib/learner';

// The questions behind a learner profile, shared by /welcome (one at a time)
// and /profile (all together).

type FieldProps = { learner: Learner; onChange: (patch: Partial<Learner>) => void };

const chip = (on: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
    on ? 'border-[#1FB85A] bg-[#F0FDF5] text-[#0F5230]' : 'border-[#E3E8E4] bg-white text-[#3A302A] hover:border-[#1FB85A]/60'
  }`;

const card = (on: boolean) =>
  `flex w-full flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
    on ? 'border-[#1FB85A] bg-[#F0FDF5]' : 'border-[#E3E8E4] bg-white hover:border-[#1FB85A]/60'
  }`;

const ICONS: Record<Exclude<Learner['icon'], 'letter'>, LucideIcon> = {
  bot: Bot, rocket: Rocket, brain: Brain, sparkles: Sparkles, music: Music, gamepad: Gamepad2, palette: Palette, flask: FlaskConical, code: Code,
};

export function Avatar({ learner, size = 'md' }: { learner: Pick<Learner, 'name' | 'color'> & { icon?: Learner['icon'] }; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-16 w-16 text-2xl' : 'h-10 w-10 text-base';
  const glyph = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';
  const Icon = learner.icon && learner.icon !== 'letter' ? ICONS[learner.icon] : null;
  return (
    <span aria-hidden="true" className={`keep-white flex flex-none items-center justify-center rounded-full font-semibold text-white ${box}`} style={{ backgroundColor: learner.color }}>
      {Icon ? <Icon className={glyph} strokeWidth={2} /> : learner.name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

export function NameField({ learner, onChange, autoFocus }: FieldProps & { autoFocus?: boolean }) {
  return (
    <div>
      <label htmlFor="learner-name" className="text-sm font-semibold text-[#241C18]">Your name or a nickname</label>
      <div className="mt-2 flex items-center gap-3">
        <Avatar learner={learner} />
        <input
          id="learner-name"
          value={learner.name}
          maxLength={MAX_NAME}
          autoComplete="nickname"
          autoFocus={autoFocus}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder={learner.role === 'teacher' ? 'e.g. Ms. Rivera' : 'e.g. Sam'}
          className="w-full max-w-xs rounded-xl border border-[#E3E8E4] bg-white px-4 py-2.5 text-base text-[#241C18] outline-none focus:border-[#1FB85A] focus:ring-2 focus:ring-[#1FB85A]/20"
        />
      </div>
      <p className="mt-2 text-xs text-[#6F635B]">{learner.role === 'teacher' ? 'The name your students know you by is plenty.' : 'A first name or nickname is plenty.'}</p>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-[#241C18]">Avatar color</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LEARNER_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChange({ color })}
              aria-label={`Color ${color}`}
              aria-pressed={learner.color === color}
              className={`flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 transition ${learner.color === color ? 'ring-2 ring-[#241C18]' : 'hover:scale-110'}`}
              style={{ backgroundColor: color }}
            >
              {learner.color === color && <Check className="h-4 w-4 text-white" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-[#241C18]">Avatar icon</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LEARNER_ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              onClick={() => onChange({ icon })}
              aria-label={icon === 'letter' ? 'Use my first initial' : `Icon: ${icon}`}
              aria-pressed={learner.icon === icon}
              className={`rounded-full ring-offset-2 transition ${learner.icon === icon ? 'ring-2 ring-[#241C18]' : 'hover:scale-110'}`}
            >
              <Avatar learner={{ ...learner, icon }} size="sm" />
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function GradeField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">Grade</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {GRADES.map((grade) => (
          <button key={grade} type="button" aria-pressed={learner.grade === grade} onClick={() => onChange({ grade })} className={chip(learner.grade === grade)}>
            {grade === 'Other' ? 'Something else' : `Grade ${grade}`}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function InterestsField({ learner, onChange }: FieldProps) {
  const toggle = (id: Learner['interests'][number]) => {
    const has = learner.interests.includes(id);
    if (!has && learner.interests.length >= MAX_INTERESTS) return;
    onChange({ interests: has ? learner.interests.filter((i) => i !== id) : [...learner.interests, id] });
  };
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">Interests</legend>
      <p className="mt-1 text-xs text-[#6F635B]">Pick up to {MAX_INTERESTS}. Pip uses them for its examples.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {INTERESTS.map(({ id, label }) => {
          const on = learner.interests.includes(id);
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)} disabled={!on && learner.interests.length >= MAX_INTERESTS} className={`${chip(on)} disabled:opacity-40`}>
              {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />} {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function GoalField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">Goal</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {GOALS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={learner.goal === id} onClick={() => onChange({ goal: id })} className={card(learner.goal === id)}>
            <span className="text-sm font-semibold text-[#241C18]">{label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ExperienceField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">How much you’ve used AI</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {EXPERIENCE.map(({ id, label, detail }) => (
          <button key={id} type="button" aria-pressed={learner.experience === id} onClick={() => onChange({ experience: id })} className={card(learner.experience === id)}>
            <span className="text-sm font-semibold text-[#241C18]">{label}</span>
            <span className="mt-0.5 text-xs text-[#5B4F45]">{detail}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function StyleField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">How Pip should explain things</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {STYLES.map(({ id, label, detail }) => (
          <button key={id} type="button" aria-pressed={learner.style === id} onClick={() => onChange({ style: id })} className={card(learner.style === id)}>
            <span className="text-sm font-semibold text-[#241C18]">{label}</span>
            <span className="mt-0.5 text-xs text-[#5B4F45]">{detail}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function WeeklyGoalField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">Weekly goal</legend>
      <p className="mt-1 text-xs text-[#6F635B]">How many days a week you want to study. Any lesson, quiz or game counts.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5, 6, 7].map((days) => (
          <button key={days} type="button" aria-pressed={learner.weeklyGoal === days} onClick={() => onChange({ weeklyGoal: days })} className={chip(learner.weeklyGoal === days)}>
            {days} {days === 1 ? 'day' : 'days'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function RoleField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">You are</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {ROLES.map(({ id, label, detail }) => (
          <button key={id} type="button" aria-pressed={learner.role === id} onClick={() => onChange({ role: id })} className={card(learner.role === id)}>
            <span className="text-sm font-semibold text-[#241C18]">{label}</span>
            <span className="mt-0.5 text-xs text-[#5B4F45]">{detail}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SubjectField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">Subject you teach</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {SUBJECTS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={learner.subject === id} onClick={() => onChange({ subject: id })} className={chip(learner.subject === id)}>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function GradesTaughtField({ learner, onChange }: FieldProps) {
  const toggle = (grade: Learner['gradesTaught'][number]) => {
    const has = learner.gradesTaught.includes(grade);
    const next = has ? learner.gradesTaught.filter((g) => g !== grade) : [...learner.gradesTaught, grade];
    onChange({ gradesTaught: GRADES.filter((g) => next.includes(g)) });
  };
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">Grades you teach</legend>
      <p className="mt-1 text-xs text-[#6F635B]">Pick all that apply.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {GRADES.map((grade) => {
          const on = learner.gradesTaught.includes(grade);
          return (
            <button key={grade} type="button" aria-pressed={on} onClick={() => toggle(grade)} className={chip(on)}>
              {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />} {grade === 'Other' ? 'Something else' : `Grade ${grade}`}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function TeacherGoalField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-[#241C18]">What you want from Promptly</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {TEACHER_GOALS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={learner.teacherGoal === id} onClick={() => onChange({ teacherGoal: id })} className={card(learner.teacherGoal === id)}>
            <span className="text-sm font-semibold text-[#241C18]">{label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
