// A working classroom without accounts or a server.
//
// The teacher's classes live in their browser. A class travels to students
// as an invite link: the class name, its code and its assignments, packed
// into the link itself. A student's progress travels back as a progress
// code they copy from their dashboard and send to the teacher, who pastes it
// into the class. Nothing leaves either device unless a person sends it.
//
// Kept free of React so the tests can load it.
import { canonicalQuestionId } from './gameLogic.ts';
import { accountStorageKey } from './accountStorage.ts';

export const MODULE_IDS = ['fundamentals', 'tools', 'ethics', 'real-world', 'creativity', 'future', 'sustainability'] as const;
export const LAB_IDS = ['tokenizer-visualizer', 'next-word-predictor', 'train-a-model'] as const;
const STEPS_PER_MODULE = 5;
const DAY = 86_400_000;

export type ClassAssignment = { id: string; kind: 'module' | 'lab'; ref: string; due: string | null };
export type StudentReport = {
  learnerId: string;
  name: string;
  classCode: string;
  xp: number;
  /** Steps done per module, 0 to 5. */
  steps: Record<string, number>;
  /** Latest quiz score per module, as a percentage. */
  quiz: Record<string, number>;
  /** Answers per module topic: [correct, answered]. */
  topics: Record<string, [number, number]>;
  /** All recorded question attempts, including correct-only attempts: [missed, answered]. */
  questionCounts: Record<string, [number, number]>;
  lastActive: string | null;
  sentAt: string;
};
export type TeacherClass = { id: string; name: string; code: string; createdAt: string; assignments: ClassAssignment[]; students: StudentReport[] };
export type ClassInvite = { name: string; code: string; assignments: ClassAssignment[] };
export type JoinedClass = ClassInvite & { studentName: string; joinedAt: string };
export type ModuleStatus = 'complete' | 'in-progress' | 'not-started';

export const CLASSES_UPDATED = 'promptly:classes-updated';
const TEACHER_KEY = 'promptly-teacher-classes-v1';
const JOINED_KEY = 'promptly-joined-classes-v1';
const REPORT_PREFIX = 'PR1.';
const MAX_REPORT_LENGTH = 40_000;
const MAX_QUESTIONS = 200;
const learnerIds = new Map<string, string>();
const cleanLearnerId = (id: unknown) => typeof id === 'string' && /^[\w:%.-]{1,300}$/.test(id) ? id : '';

function reportLearnerId(classCode: string): string {
  const key = accountStorageKey(`promptly-class-learner:${classCode}`);
  try {
    const saved = cleanLearnerId(localStorage.getItem(key));
    if (saved) return saved;
  } catch {
    // Keep the same ID for this session when storage is unavailable.
  }
  const id = learnerIds.get(key) ?? crypto.randomUUID();
  learnerIds.set(key, id);
  try { localStorage.setItem(key, id); } catch { /* Session-only ID. */ }
  return id;
}
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// ── Packing ────────────────────────────────────────────────────────────────

function toBase64Url(text: string) {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(value: string) {
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(b64 + '==='.slice((b64.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}
function unpack(value: string): unknown {
  try {
    return JSON.parse(fromBase64Url(value));
  } catch {
    return null;
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const clamp = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : null);
const cleanDate = (v: unknown) => (typeof v === 'string' && v.length < 40 && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null);
const cleanCode = (v: unknown) => (typeof v === 'string' && /^[A-Z0-9]{4,8}$/.test(v) ? v : '');

function cleanAssignment(v: unknown): ClassAssignment | null {
  if (!Array.isArray(v)) return null;
  const [kind, ref, due, id] = v;
  if (kind === 'm' && (MODULE_IDS as readonly string[]).includes(ref)) return { id: cleanText(id, 24) || `m-${ref}`, kind: 'module', ref, due: cleanDate(due) };
  if (kind === 'l' && (LAB_IDS as readonly string[]).includes(ref)) return { id: cleanText(id, 24) || `l-${ref}`, kind: 'lab', ref, due: cleanDate(due) };
  return null;
}
const packAssignment = (a: ClassAssignment) => [a.kind === 'module' ? 'm' : 'l', a.ref, a.due ?? 0, a.id];

// ── Invite links ───────────────────────────────────────────────────────────

export function encodeInvite(cls: Pick<TeacherClass, 'name' | 'code' | 'assignments'>) {
  return toBase64Url(JSON.stringify({ v: 1, n: cls.name, c: cls.code, a: cls.assignments.map(packAssignment) }));
}

export function inviteLink(cls: Pick<TeacherClass, 'name' | 'code' | 'assignments'>, origin: string) {
  return `${origin}/join#${encodeInvite(cls)}`;
}

/** Reads an invite from a full link, the part after #, or the packed text alone. */
export function readInvite(text: string): ClassInvite | null {
  const packed = text.trim().split('#').pop()?.trim() ?? '';
  if (!/^[A-Za-z0-9_-]{8,4000}$/.test(packed)) return null;
  const raw = unpack(packed);
  if (!isRecord(raw) || raw.v !== 1) return null;
  const name = cleanText(raw.n, 60);
  const code = cleanCode(raw.c);
  if (!name || !code) return null;
  const assignments = Array.isArray(raw.a) ? raw.a.slice(0, 30).map(cleanAssignment).filter((a): a is ClassAssignment => a !== null) : [];
  return { name, code, assignments };
}

// ── Progress codes ─────────────────────────────────────────────────────────

export function encodeReport(r: StudentReport) {
  return REPORT_PREFIX + toBase64Url(JSON.stringify({ v: r.learnerId ? 2 : 1, id: r.learnerId, c: r.classCode, n: r.name, x: r.xp, s: r.steps, q: r.quiz, t: r.topics, m: r.questionCounts, l: r.lastActive ?? 0, at: r.sentAt }));
}

function cleanPairs(v: unknown, keyOk: (k: string) => boolean, limit: number) {
  const out: Record<string, [number, number]> = {};
  if (!isRecord(v)) return out;
  for (const [k, pair] of Object.entries(v).slice(0, limit)) {
    if (!keyOk(k) || !Array.isArray(pair)) continue;
    const total = clamp(pair[1], 0, 10_000);
    const part = clamp(pair[0], 0, total ?? 0);
    if (total && part !== null) out[k] = [part, total];
  }
  return out;
}
const isModule = (k: string) => (MODULE_IDS as readonly string[]).includes(k);

/** Finds a progress code anywhere in pasted text (students may paste the whole message). */
export function readReports(text: string): StudentReport[] {
  const found = text.match(/PR1\.[A-Za-z0-9_-]{8,}/g) ?? [];
  return found.map((code) => readReport(code)).filter((r): r is StudentReport => r !== null);
}

export function readReport(code: string): StudentReport | null {
  const trimmed = code.trim();
  if (!trimmed.startsWith(REPORT_PREFIX) || trimmed.length > MAX_REPORT_LENGTH) return null;
  const raw = unpack(trimmed.slice(REPORT_PREFIX.length));
  if (!isRecord(raw) || (raw.v !== 1 && raw.v !== 2)) return null;
  const name = cleanText(raw.n, 40);
  const classCode = cleanCode(raw.c);
  const sentAt = cleanDate(raw.at);
  // Old reports had no learner ID. Keep their exact-name snapshots separate from new learner IDs.
  const learnerId = raw.v === 2 ? cleanLearnerId(raw.id) : `legacy:${toBase64Url(name)}`;
  if (!name || !classCode || !sentAt || !learnerId) return null;
  const steps: Record<string, number> = {};
  const quiz: Record<string, number> = {};
  for (const id of MODULE_IDS) {
    const s = isRecord(raw.s) ? clamp(raw.s[id], 0, STEPS_PER_MODULE) : null;
    if (s) steps[id] = s;
    const q = isRecord(raw.q) ? clamp(raw.q[id], 0, 100) : null;
    if (q !== null) quiz[id] = q;
  }
  return {
    learnerId,
    name,
    classCode,
    xp: clamp(raw.x, 0, 100_000) ?? 0,
    steps,
    quiz,
    // Legacy analytics mixed ambiguous question IDs and potentially corrupt checkpoint scores.
    topics: raw.v === 2 ? cleanPairs(raw.t, isModule, 10) : {},
    questionCounts: raw.v === 2 ? cleanPairs(raw.m, (k) => /^[\w:.-]{1,120}$/.test(k), MAX_QUESTIONS) : {},
    lastActive: cleanDate(raw.l),
    sentAt,
  };
}

type ProgressInput = {
  learnerId?: string;
  name: string;
  classCode: string;
  xp: number;
  completedSteps: Iterable<string>;
  quizAttempts: Record<string, { score: number; total: number }>;
  events: { concept: string; activity: string; correct: boolean | null; at: string }[];
  now?: Date;
};

/** Builds a student's progress report for one class from what's saved on their device. */
export function buildReport({ name, classCode, xp, completedSteps, quizAttempts, events, learnerId = reportLearnerId(classCode), now = new Date() }: ProgressInput): StudentReport {
  const done = new Set(completedSteps);
  const steps: Record<string, number> = {};
  const quiz: Record<string, number> = {};
  for (const id of MODULE_IDS) {
    const n = ['article', 'flashcards', 'video', 'game', 'quiz'].filter((step) => done.has(`${id}-${step}`)).length;
    if (n) steps[id] = n;
    const attempt = quizAttempts[id];
    if (attempt && attempt.total > 0) quiz[id] = Math.round((attempt.score / attempt.total) * 100);
  }
  const topics: Record<string, [number, number]> = {};
  const byQuestion = new Map<string, [number, number]>();
  for (const e of events.slice(-MAX_QUESTIONS)) {
    if (e.correct === null || !isModule(e.concept)) continue;
    const t = (topics[e.concept] ??= [0, 0]);
    t[1] += 1;
    if (e.correct) t[0] += 1;
    const id = e.activity.startsWith(`${e.concept}:`)
      ? e.activity
      : canonicalQuestionId(e.concept, e.activity);
    if (!/^[\w:.-]{1,120}$/.test(id)) continue;
    const q = byQuestion.get(id) ?? [0, 0];
    q[1] += 1;
    if (!e.correct) q[0] += 1;
    byQuestion.set(id, q);
  }
  const questionCounts = Object.fromEntries(byQuestion);
  const last = events.reduce<string | null>((latest, e) => (!latest || e.at > latest ? e.at : latest), null);
  return { learnerId, name: cleanText(name, 40) || 'Student', classCode, xp: Math.max(0, Math.round(xp)), steps, quiz, topics, questionCounts, lastActive: cleanDate(last), sentAt: now.toISOString() };
}

// ── Teacher's classes ──────────────────────────────────────────────────────

export function makeCode(random = Math.random) {
  return Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(random() * CODE_CHARS.length)]).join('');
}

export function createClass(name: string, existing: TeacherClass[] = [], now = new Date()): TeacherClass {
  let code = makeCode();
  while (existing.some((c) => c.code === code)) code = makeCode();
  return { id: `class-${now.getTime().toString(36)}-${code.toLowerCase()}`, name: cleanText(name, 60) || 'My class', code, createdAt: now.toISOString(), assignments: [], students: [] };
}

export type AddResult = { name: string; outcome: 'added' | 'updated' | 'older' | 'other-class' };

/** Adds pasted reports to a class. A newer report from the same student replaces the older one. */
export function addReports(cls: TeacherClass, reports: StudentReport[]): { cls: TeacherClass; results: AddResult[] } {
  const students = [...cls.students];
  const results: AddResult[] = [];
  for (const report of reports) {
    if (report.classCode !== cls.code) {
      results.push({ name: report.name, outcome: 'other-class' });
      continue;
    }
    const at = students.findIndex((s) => s.learnerId === report.learnerId);
    if (at === -1) {
      students.push(report);
      results.push({ name: report.name, outcome: 'added' });
    } else if (report.sentAt >= students[at].sentAt) {
      students[at] = report;
      results.push({ name: report.name, outcome: 'updated' });
    } else {
      results.push({ name: report.name, outcome: 'older' });
    }
  }
  students.sort((a, b) => a.name.localeCompare(b.name));
  return { cls: { ...cls, students }, results };
}

function readList<T>(key: string, clean: (v: unknown) => T | null): T[] {
  try {
    const raw = JSON.parse(localStorage.getItem(accountStorageKey(key)) || '[]');
    return Array.isArray(raw) ? raw.map(clean).filter((v): v is T => v !== null) : [];
  } catch {
    return [];
  }
}
function writeList(key: string, list: unknown[]) {
  try {
    localStorage.setItem(accountStorageKey(key), JSON.stringify(list));
  } catch {
    /* Storage full or blocked: the change lasts until the page closes. */
  }
  window.dispatchEvent(new CustomEvent(CLASSES_UPDATED));
}

function cleanSavedAssignment(v: unknown): ClassAssignment | null {
  if (!isRecord(v)) return null;
  return cleanAssignment([v.kind === 'module' ? 'm' : v.kind === 'lab' ? 'l' : '', v.ref, v.due, v.id]);
}
function cleanSavedReport(v: unknown): StudentReport | null {
  if (!isRecord(v)) return null;
  // Saved reports are stored in the same shape they arrive in, so run them through the same check.
  return readReport(encodeReport(v as StudentReport));
}
function cleanClass(v: unknown): TeacherClass | null {
  if (!isRecord(v)) return null;
  const name = cleanText(v.name, 60);
  const code = cleanCode(v.code);
  const createdAt = cleanDate(v.createdAt);
  if (!name || !code || !createdAt || typeof v.id !== 'string') return null;
  return {
    id: v.id.slice(0, 60),
    name,
    code,
    createdAt,
    assignments: Array.isArray(v.assignments) ? v.assignments.map(cleanSavedAssignment).filter((a): a is ClassAssignment => a !== null) : [],
    students: Array.isArray(v.students) ? v.students.map(cleanSavedReport).filter((s): s is StudentReport => s !== null) : [],
  };
}

export const loadClasses = () => readList(TEACHER_KEY, cleanClass);
export const saveClasses = (classes: TeacherClass[]) => writeList(TEACHER_KEY, classes);

// ── Student's joined classes ───────────────────────────────────────────────

function cleanJoined(v: unknown): JoinedClass | null {
  if (!isRecord(v)) return null;
  const invite = readInvite(encodeInvite({ name: cleanText(v.name, 60), code: cleanCode(v.code), assignments: Array.isArray(v.assignments) ? v.assignments.map(cleanSavedAssignment).filter((a): a is ClassAssignment => a !== null) : [] }));
  const joinedAt = cleanDate(v.joinedAt);
  const studentName = cleanText(v.studentName, 40);
  return invite && joinedAt && studentName ? { ...invite, studentName, joinedAt } : null;
}

export const loadJoined = () => readList(JOINED_KEY, cleanJoined);
export const saveJoined = (list: JoinedClass[]) => writeList(JOINED_KEY, list);

/** Joins a class, or refreshes its assignments if the student is already in it. */
export function joinClass(list: JoinedClass[], invite: ClassInvite, studentName: string, now = new Date()): { list: JoinedClass[]; already: boolean } {
  const name = cleanText(studentName, 40);
  const at = list.findIndex((c) => c.code === invite.code);
  if (at === -1) return { list: [...list, { ...invite, studentName: name, joinedAt: now.toISOString() }], already: false };
  const next = [...list];
  next[at] = { ...next[at], ...invite, studentName: name || next[at].studentName };
  return { list: next, already: true };
}

// ── What the teacher sees ──────────────────────────────────────────────────

export function statusOf(report: StudentReport, moduleId: string): ModuleStatus {
  const n = report.steps[moduleId] ?? 0;
  return n >= STEPS_PER_MODULE ? 'complete' : n > 0 ? 'in-progress' : 'not-started';
}

export function completionOf(report: StudentReport) {
  const done = MODULE_IDS.reduce((sum, id) => sum + (report.steps[id] ?? 0), 0);
  return Math.round((done / (MODULE_IDS.length * STEPS_PER_MODULE)) * 100);
}

export const daysSince = (iso: string | null, now = Date.now()) => (iso ? Math.max(0, Math.floor((now - Date.parse(iso)) / DAY)) : null);

export function summarize(students: StudentReport[], now = Date.now()) {
  const count = students.length;
  const byModule = MODULE_IDS.map((id) => {
    const tally = { complete: 0, 'in-progress': 0, 'not-started': 0 } as Record<ModuleStatus, number>;
    for (const s of students) tally[statusOf(s, id)] += 1;
    return { id, ...tally };
  });
  const topics = MODULE_IDS.map((id) => {
    let right = 0;
    let answered = 0;
    for (const s of students) {
      const t = s.topics[id];
      if (t) {
        right += t[0];
        answered += t[1];
      }
    }
    return { id, answered, accuracy: answered ? Math.round((right / answered) * 100) : null };
  });
  const questions = new Map<string, { missed: number; answered: number; students: number }>();
  for (const s of students) {
    for (const [id, [missed, answered]] of Object.entries(s.questionCounts)) {
      const q = questions.get(id) ?? { missed: 0, answered: 0, students: 0 };
      q.missed += missed;
      q.answered += answered;
      if (missed > 0) q.students += 1;
      questions.set(id, q);
    }
  }
  const hardest = [...questions.entries()]
    .filter(([, q]) => q.missed > 0 && q.answered > 0)
    .map(([id, q]) => ({ id, ...q, share: Math.round((q.missed / q.answered) * 100) }))
    .sort((a, b) => b.students - a.students || b.share - a.share)
    .slice(0, 5);
  const weakest = topics.filter((t) => t.accuracy !== null && t.answered >= 5).sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));
  const stalls = byModule.filter((m) => m['in-progress'] > 0).sort((a, b) => b['in-progress'] - a['in-progress']);
  const checkIns = students
    .map((s) => ({ s, idle: daysSince(s.lastActive, now), completion: completionOf(s) }))
    .filter(({ idle, completion }) => idle === null || idle >= 5 || completion < 15)
    .sort((a, b) => a.completion - b.completion || (b.idle ?? 99) - (a.idle ?? 99))
    .slice(0, 5);
  const focus = weakest[0] && (weakest[0].accuracy ?? 100) < 75
    ? { moduleId: weakest[0].id, reason: 'accuracy' as const, value: weakest[0].accuracy ?? 0 }
    : stalls[0] && count
      ? { moduleId: stalls[0].id, reason: 'stalled' as const, value: stalls[0]['in-progress'] }
      : null;
  return {
    count,
    avgCompletion: count ? Math.round(students.reduce((sum, s) => sum + completionOf(s), 0) / count) : 0,
    activeThisWeek: students.filter((s) => (daysSince(s.lastActive, now) ?? 99) < 7).length,
    mastered: byModule.reduce((sum, m) => sum + m.complete, 0),
    byModule,
    topics,
    hardest,
    weakest,
    stalls,
    checkIns,
    focus,
  };
}
