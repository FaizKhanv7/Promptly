// Fails if the database lesson catalog (lesson_modules / lesson_steps) differs from src/data/modules.ts,
// which is the source of truth. LOCAL ONLY. Run with the local stack up and migrations applied:
//   node security/catalog-drift.test.mjs
import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(path.join(root, 'src', 'data', 'modules.ts'), 'utf8');

// Module ids are the only 4-space-indented `id:` lines (lessons, questions and games are nested deeper).
const modules = [...src.matchAll(/^ {4}id: '([^']+)',/gm)].map((m) => m[1]);
const stepOrder = src.match(/STEP_ORDER: StepId\[\] = \[([^\]]+)\]/)?.[1].match(/'([^']+)'/g)?.map((x) => x.slice(1, -1));
if (!modules.length || !stepOrder?.length) throw new Error('Could not parse modules.ts');
const expected = new Set(modules.flatMap((m) => stepOrder.map((s) => `${m}-${s}`)));

const r = spawnSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', cwd: root, shell: process.platform === 'win32' });
if (r.status !== 0) throw new Error('`supabase status` failed - is the local stack running?');
const st = JSON.parse(r.stdout.slice(r.stdout.indexOf('{')));
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(st.API_URL)) throw new Error('Refusing to run against a non-local URL.');
const admin = createClient(st.API_URL, st.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const { data, error } = await admin.from('lesson_steps').select('step_id');
if (error) throw error;
const actual = new Set(data.map((row) => row.step_id));

const missing = [...expected].filter((id) => !actual.has(id));
const extra = [...actual].filter((id) => !expected.has(id));
console.log(`modules.ts: ${modules.length} modules x ${stepOrder.length} steps = ${expected.size}; database: ${actual.size}`);
if (missing.length) console.log('in modules.ts but not in the database:', missing.join(', '));
if (extra.length) console.log('in the database but not in modules.ts:', extra.join(', '));
console.log(missing.length || extra.length ? 'DRIFT' : 'OK: catalog matches');
process.exit(missing.length || extra.length ? 1 : 0);
