// The shapes the teacher workspace works with. Promptly has no accounts, so
// the workspace only ever shows the sample class in data/classroomDemo.ts.
import { PRO_LAB_TOOLS, proLabToolPath } from '../data/proLabTools';

export type Classroom = {
  id: string;
  teacher_id: string;
  name: string;
  join_code: string;
  join_code_expires_at?: string;
  created_at: string;
};

type ClassroomAssignment = {
  id: string;
  classroom_id: string;
  title: string;
  module_id: string | null;
  lab_id: string | null;
  due_date: string | null;
  created_at: string;
};

type ClassroomStudent = {
  id: string;
  displayName: string;
  xp: number;
  completion: number;
  lastActive: string | null;
  moduleStatus: Record<string, 'not-started' | 'in-progress' | 'complete'>;
};

export type ClassroomSnapshot = {
  students: ClassroomStudent[];
  assignments: ClassroomAssignment[];
  questionAttempts: { user_id: string; module_id: string; question_id: string; is_correct: boolean }[];
  arenaAttempts: { user_id: string; level_id: string; found: boolean }[];
};

export const CLASSROOM_LABS = PRO_LAB_TOOLS.map((tool) => ({ ...tool, path: proLabToolPath(tool.id) }));
