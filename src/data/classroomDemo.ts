import { MODULES, STEP_ORDER, XP, type StepId } from './modules';
import { canonicalQuestionId } from '../lib/gameLogic';
import type { StudentReport, TeacherClass } from '../lib/classroomLocal';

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

// How well the sample class answers each topic: ethics is the hard one.
const TOPIC_ACCURACY: Record<string, number> = {
  fundamentals: 0.78, tools: 0.72, ethics: 0.54, 'real-world': 0.7, creativity: 0.81, future: 0.74, sustainability: 0.67,
};

function sampleReport(student: DemoStudent, i: number): StudentReport {
  const steps: Record<string, number> = {};
  const quiz: Record<string, number> = {};
  const topics: Record<string, [number, number]> = {};
  const questionCounts: Record<string, [number, number]> = {};
  MODULES.forEach((module, m) => {
    const status = student.moduleStatus[module.id];
    const n = status === 'complete' ? 5 : status === 'in-progress' ? 1 + ((i + m) % 4) : 0;
    if (!n) return;
    steps[module.id] = n;
    if (n === 5) quiz[module.id] = 80 + ((i * 7 + m * 3) % 21);
    const answered = 4 + ((i + m) % 5);
    const rate = Math.min(0.95, Math.max(0.3, TOPIC_ACCURACY[module.id] + (((i * 5 + m) % 7) - 3) / 20));
    topics[module.id] = [Math.round(answered * rate), answered];
    module.steps.quiz.questions.slice(0, 3).forEach((q, k) => {
      const missed = (i + k * 3 + m) % 5 < (TOPIC_ACCURACY[module.id] < 0.6 ? 3 : 1);
      questionCounts[canonicalQuestionId(module.id, q.id)] = [missed ? (k === 0 ? 2 : 1) : 0, 2];
    });
  });
  return { learnerId: `demo-${i}`, name: student.displayName, classCode: DEMO_CLASSROOM.join_code, xp: student.xp, steps, quiz, topics, questionCounts, lastActive: student.lastActive, sentAt: student.lastActive };
}

/** The sample class, in the same shape as a teacher's own classes, so it uses the same workspace. */
export function sampleClass(): TeacherClass {
  return {
    id: 'sample',
    name: DEMO_CLASSROOM.name,
    code: DEMO_CLASSROOM.join_code,
    createdAt: DEMO_CLASSROOM.created_at,
    assignments: [
      { id: 'sample-1', kind: 'module', ref: 'fundamentals', due: daysFromNow(-2) },
      { id: 'sample-2', kind: 'lab', ref: 'tokenizer-visualizer', due: daysFromNow(3) },
      { id: 'sample-3', kind: 'module', ref: 'ethics', due: daysFromNow(8) },
      { id: 'sample-4', kind: 'lab', ref: 'train-a-model', due: daysFromNow(10) },
    ],
    students: DEMO_STUDENTS.map(sampleReport),
  };
}
