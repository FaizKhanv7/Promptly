import { MODULES, STEP_ORDER, XP } from '../data/modules';
import { PRO_LAB_TOOLS, proLabToolPath } from '../data/proLabTools';
import { supabase } from './supabase';

export type Classroom = {
  id: string;
  teacher_id: string;
  name: string;
  join_code: string;
  join_code_expires_at?: string;
  created_at: string;
};

export type ClassroomAssignment = {
  id: string;
  classroom_id: string;
  title: string;
  module_id: string | null;
  lab_id: string | null;
  due_date: string | null;
  created_at: string;
};

export type ClassroomStudent = {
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

export function classroomJoinPath(code: string) {
  return `/explore/teachers?${new URLSearchParams({ join: code })}#classroom`;
}

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured for this deployment.');
  return supabase;
}

function calculateProgress(rows: { module_id: string; step_id: string; completed_at?: string | null }[]) {
  const completed = new Set(rows.map((row) => row.step_id));
  const moduleStatus: ClassroomStudent['moduleStatus'] = {};
  let xp = 0;
  let completedCount = 0;
  let lastActive: string | null = null;

  for (const module of MODULES) {
    const count = STEP_ORDER.filter((step) => completed.has(`${module.id}-${step}`)).length;
    moduleStatus[module.id] = count === STEP_ORDER.length ? 'complete' : count > 0 ? 'in-progress' : 'not-started';
    completedCount += count;
    for (const step of STEP_ORDER) {
      if (completed.has(`${module.id}-${step}`)) xp += XP[step];
    }
    if (count === STEP_ORDER.length) xp += XP.moduleBonus;
  }

  for (const row of rows) {
    if (row.completed_at && (!lastActive || row.completed_at > lastActive)) lastActive = row.completed_at;
  }

  return {
    xp,
    completion: Math.round((completedCount / (MODULES.length * STEP_ORDER.length)) * 100),
    moduleStatus,
    lastActive,
  };
}

export async function getStudentClassrooms(userId: string) {
  const client = requireClient();
  const { data: memberships, error } = await client
    .from('classroom_members')
    .select('classroom_id, joined_at, classrooms ( id, teacher_id, name, join_code, created_at )')
    .eq('student_id', userId)
    .order('joined_at', { ascending: false });
  if (error) throw error;
  const classrooms = (memberships ?? [])
    .map((membership) => membership.classrooms as unknown as Classroom | null)
    .filter((classroom): classroom is Classroom => classroom !== null);
  const classroomIds = classrooms.map((classroom) => classroom.id);
  if (classroomIds.length === 0) return { classrooms, assignments: [] as ClassroomAssignment[] };
  const { data: assignments, error: assignmentError } = await client
    .from('assignments')
    .select('*')
    .in('classroom_id', classroomIds)
    .order('due_date', { ascending: true, nullsFirst: false });
  if (assignmentError) throw assignmentError;
  return { classrooms, assignments: (assignments ?? []) as ClassroomAssignment[] };
}

export async function joinClassroom(joinCode: string) {
  const client = requireClient();
  const { data, error } = await client.rpc('join_classroom', { p_join_code: joinCode.trim().toUpperCase() });
  if (error) throw new Error(error.message);
  // The database returns null for any unknown or expired code (deliberately uniform).
  if (!data) throw new Error('That join code did not work. Check it, or ask your teacher for a new one.');
  return data as string;
}

export async function regenerateJoinCode(classroomId: string) {
  const client = requireClient();
  const { data, error } = await client.rpc('regenerate_join_code', { p_classroom_id: classroomId });
  if (error) throw error;
  return data as string;
}

export async function getClassroomLeaderboard(classroomId: string): Promise<ClassroomStudent[]> {
  const client = requireClient();
  const { data, error } = await client.rpc('classroom_leaderboard', { p_classroom_id: classroomId });
  if (error) throw error;
  return ((data ?? []) as { student_id: string; display_name: string; xp: number; completion_percent: number }[]).map((row) => ({
    id: row.student_id,
    displayName: row.display_name,
    xp: Number(row.xp),
    completion: Number(row.completion_percent),
    lastActive: null,
    moduleStatus: {},
  }));
}

export async function getTeacherClassrooms(userId: string) {
  const client = requireClient();
  const { data, error } = await client.from('classrooms').select('*').eq('teacher_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Classroom[];
}

export async function createClassroom(userId: string, name: string) {
  const client = requireClient();
  const { data, error } = await client
    .from('classrooms')
    .insert({ teacher_id: userId, name: name.trim() })
    .select()
    .single();
  if (error) throw error;
  return data as Classroom;
}

export async function createAssignment(input: Omit<ClassroomAssignment, 'id' | 'created_at'>) {
  const client = requireClient();
  const { data, error } = await client.from('assignments').insert(input).select().single();
  if (error) throw error;
  return data as ClassroomAssignment;
}

export async function getTeacherClassroomSnapshot(classroomId: string): Promise<ClassroomSnapshot> {
  const client = requireClient();
  const [{ data: memberships, error: membershipError }, { data: assignments, error: assignmentError }] = await Promise.all([
    client.from('classroom_members').select('student_id').eq('classroom_id', classroomId),
    client.from('assignments').select('*').eq('classroom_id', classroomId).order('due_date', { ascending: true, nullsFirst: false }),
  ]);
  if (membershipError) throw membershipError;
  if (assignmentError) throw assignmentError;
  const studentIds = (memberships ?? []).map((member) => member.student_id as string);
  if (studentIds.length === 0) {
    return { students: [], assignments: (assignments ?? []) as ClassroomAssignment[], questionAttempts: [], arenaAttempts: [] };
  }

  const [{ data: profiles, error: profileError }, { data: progressRows, error: progressError }, { data: questions, error: questionError }, { data: arena, error: arenaError }] = await Promise.all([
    client.from('profiles').select('id, display_name, last_active_at').in('id', studentIds),
    client.from('step_completions').select('user_id, module_id, step_id, completed_at').in('user_id', studentIds),
    client.from('quiz_question_attempts').select('user_id, module_id, question_id, is_correct').in('user_id', studentIds),
    client.from('arena_attempts').select('user_id, level_id, found').in('user_id', studentIds),
  ]);
  if (profileError) throw profileError;
  if (progressError) throw progressError;
  if (questionError) throw questionError;
  if (arenaError) throw arenaError;

  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const students = studentIds.map((studentId) => {
    const profile = profilesById.get(studentId);
    const rows = (progressRows ?? []).filter((row) => row.user_id === studentId);
    const progress = calculateProgress(rows);
    return {
      id: studentId,
      displayName: profile?.display_name ?? 'Unnamed student',
      xp: progress.xp,
      completion: progress.completion,
      lastActive: profile?.last_active_at ?? progress.lastActive,
      moduleStatus: progress.moduleStatus,
    };
  }).sort((a, b) => b.xp - a.xp);

  return {
    students,
    assignments: (assignments ?? []) as ClassroomAssignment[],
    questionAttempts: (questions ?? []) as ClassroomSnapshot['questionAttempts'],
    arenaAttempts: (arena ?? []) as ClassroomSnapshot['arenaAttempts'],
  };
}
