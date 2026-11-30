import { MODULES, STEP_ORDER, XP, type StepId } from './modules';

type ClassroomMemberStatus = 'not-started' | 'in-progress' | 'complete';

type DemoClassroom = {
  id: string;
  teacher_id: string;
  name: string;
  join_code: string;
  created_at: string;
};

type DemoStudent = {
  id: string;
  displayName: string;
  xp: number;
  completion: number;
  lastActive: string;
  moduleStatus: Record<string, ClassroomMemberStatus>;
};

type DemoAssignment = {
  id: string;
  classroom_id: string;
  title: string;
  module_id: string | null;
  lab_id: string | null;
  due_date: string | null;
  created_at: string;
};

export const DEMO_CLASSROOM: DemoClassroom = {
  id: 'demo-classroom-period-3',
  teacher_id: 'demo-teacher',
  name: 'AI Foundations — Period 3',
  join_code: 'DEMO42',
  created_at: '2026-09-03T14:00:00.000Z',
};

const names = [
  'Avery Chen', 'Maya Patel', 'Jordan Williams', 'Noah Garcia', 'Sofia Kim',
  'Ethan Brooks', 'Layla Nguyen', 'Mateo Rivera', 'Priya Shah', 'Owen Foster',
  'Zoe Martin', 'Isaac Reed', 'Amara Okafor', 'Leo Bennett', 'Nina Park',
  'Caleb Turner', 'Iris Flores', 'Miles Cooper', 'Elena Rossi', 'Theo Adams',
  'Samira Ali', 'Julian Wright', 'Keira Johnson', 'Rafael Ortiz', 'Harper Lee',
];

function expectedXp(completedModules: number, partialSteps: number) {
  const moduleXp = STEP_ORDER.reduce((sum, step) => sum + XP[step], 0) + XP.moduleBonus;
  const partial = (['article', 'flashcards', 'video', 'game', 'quiz'] as StepId[])
    .slice(0, partialSteps)
    .reduce((sum, step) => sum + XP[step], 0);
  return completedModules * moduleXp + partial;
}

function statusFor(studentIndex: number): Record<string, ClassroomMemberStatus> {
  return Object.fromEntries(
    MODULES.map((module, moduleIndex) => {
      const momentum = (studentIndex * 3 + moduleIndex * 2) % 10;
      return [module.id, momentum < 3 ? 'complete' : momentum < 7 ? 'in-progress' : 'not-started'];
    }),
  );
}

// Dates are relative to today so the sample class always looks current.
function daysFromNow(days: number, hour = 23) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, hour === 23 ? 59 : 0, 0, 0);
  return d.toISOString();
}

export const DEMO_STUDENTS: DemoStudent[] = names.map((displayName, index) => {
  const moduleStatus = statusFor(index);
  const completedModules = Object.values(moduleStatus).filter((status) => status === 'complete').length;
  const inProgress = Object.values(moduleStatus).filter((status) => status === 'in-progress').length;
  const partialSteps = Math.min(4, Math.max(0, inProgress));
  const completion = Math.round(((completedModules * 5 + partialSteps) / (MODULES.length * 5)) * 100);
  const daysAgo = (index * 3) % 9;
  return {
    id: `demo-student-${String(index + 1).padStart(2, '0')}`,
    displayName,
    xp: expectedXp(completedModules, partialSteps),
    completion,
    lastActive: daysFromNow(-daysAgo, 14 + (index % 6)),
    moduleStatus,
  };
});

export const DEMO_ASSIGNMENTS: DemoAssignment[] = [
  {
    id: 'demo-assignment-1',
    classroom_id: DEMO_CLASSROOM.id,
    title: 'Finish AI Fundamentals',
    module_id: 'fundamentals',
    lab_id: null,
    due_date: daysFromNow(-2),
    created_at: daysFromNow(-12, 14),
  },
  {
    id: 'demo-assignment-2',
    classroom_id: DEMO_CLASSROOM.id,
    title: 'Tokenizer visualizer lab',
    module_id: null,
    lab_id: 'tokenizer-visualizer',
    due_date: daysFromNow(3),
    created_at: daysFromNow(-6, 14),
  },
  {
    id: 'demo-assignment-3',
    classroom_id: DEMO_CLASSROOM.id,
    title: 'Bias from data lab reflection',
    module_id: null,
    lab_id: 'train-a-model',
    due_date: daysFromNow(8),
    created_at: daysFromNow(-2, 14),
  },
];

export const DEMO_MISCONCEPTIONS = [
  { label: 'A confident answer is always accurate', value: 62, detail: 'Missed the hallucinations question' },
  { label: 'More training data automatically removes bias', value: 54, detail: 'Missed the biased-data question' },
  { label: 'A system prompt can safely store secrets', value: 47, detail: 'Stalled in the arena prompt-security round' },
];

export const DEMO_HARDEST_QUESTIONS = [
  { label: 'How should a hallucination be handled?', value: 62, attempts: 25 },
  { label: 'Which dataset choice introduces bias?', value: 54, attempts: 24 },
  { label: 'Why do token boundaries look surprising?', value: 49, attempts: 22 },
  { label: 'What is a responsible use of generated media?', value: 43, attempts: 23 },
  { label: 'What does temperature control?', value: 39, attempts: 21 },
];

export const DEMO_MODULE_STALLS = [
  { label: 'Ethics & Bias', value: 44 },
  { label: 'AI Tools', value: 36 },
  { label: 'Real-World AI', value: 31 },
  { label: 'AI Fundamentals', value: 24 },
  { label: 'Creativity', value: 18 },
];
