// Migration test: a same-named constraint on an UNRELATED table must not stop 202610230001 from
// installing its foreign keys. (Constraint names are unique per table, not per schema, so the
// migration's existence checks must be scoped by conrelid.)
//
// Steps, against the LOCAL database container only:
//   1. drop the three catalog foreign keys from the real tables;
//   2. create an unrelated table holding CHECK constraints with exactly those three names;
//   3. run the migration file;
//   4. assert each foreign key now exists on its intended table (and is a foreign key, not the decoy);
//   5. drop the decoy table (always) and re-run the repo's migration so the database ends in its normal state.
//
//   node security/migration-constraint-scope.test.mjs [path/to/migration.sql]
//   exit 0 = constraints installed despite the decoys and cleanup verified, 1 = suppressed, 2 = could not run or cleanup/restoration failed
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoMigrationPath = path.join(root, 'supabase', 'migrations', '202610230001_lesson_catalog_integrity.sql');
const migrationPath = path.resolve(process.argv[2] ?? repoMigrationPath);
const migration = readFileSync(migrationPath, 'utf8');
const projectId = readFileSync(path.join(root, 'supabase', 'config.toml'), 'utf8').match(/^project_id\s*=\s*"([^"]+)"/m)[1];
const container = `supabase_db_${projectId}`;

function psql(sql, { quiet = true } = {}) {
  const r = spawnSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At', ...(quiet ? ['-q'] : [])], { input: sql, encoding: 'utf8' });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || 'psql failed').trim());
  return r.stdout.trim();
}

const REQUIRED = [
  ['step_completions_catalog_fkey', 'step_completions'],
  ['quiz_attempts_module_fkey', 'quiz_attempts'],
  ['quiz_question_attempts_module_fkey', 'quiz_question_attempts'],
];
const DECOY = 'zz_migration_scope_decoy';

let exitCode = 0;
try {
  psql('select 1');
  console.log(`container ${container}, migration ${path.basename(migrationPath)}`);

  psql(REQUIRED.map(([name, tbl]) => `alter table public.${tbl} drop constraint if exists ${name};`).join('\n'));
  psql(`drop table if exists public.${DECOY}; create table public.${DECOY} (a int);\n` +
    REQUIRED.map(([name]) => `alter table public.${DECOY} add constraint ${name} check (true);`).join('\n'));
  const decoys = psql(`select count(*) from pg_constraint where conrelid = 'public.${DECOY}'::regclass and conname = any(array[${REQUIRED.map(([n]) => `'${n}'`).join(',')}])`);
  console.log(`decoy constraints with the required names on ${DECOY}: ${decoys}`);

  psql(migration);

  for (const [name, tbl] of REQUIRED) {
    const row = psql(`select contype from pg_constraint where conname = '${name}' and conrelid = 'public.${tbl}'::regclass`);
    const ok = row === 'f';
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name} installed on ${tbl} as a foreign key${ok ? '' : ` (found: ${row || 'nothing'})`}`);
    if (!ok) exitCode = 1;
  }
} catch (e) {
  console.error('Test could not run:', e.message);
  exitCode = 2;
} finally {
  // Cleanup problems are never a pass: they leave the local database in an unknown state, so they exit 2.
  try {
    psql(`drop table if exists public.${DECOY};`);
    psql(readFileSync(repoMigrationPath, 'utf8')); // idempotent: restores any foreign key the run above did not install (always the repo's version)
    const gone = psql(`select count(*) from pg_class where oid = to_regclass('public.${DECOY}')`);
    if (gone !== '0') throw new Error(`decoy table ${DECOY} still exists`);
    for (const [name, tbl] of REQUIRED) {
      const row = psql(`select contype from pg_constraint where conname = '${name}' and conrelid = 'public.${tbl}'::regclass`);
      if (row !== 'f') throw new Error(`after cleanup ${name} is not a foreign key on ${tbl} (found: ${row || 'nothing'})`);
    }
    console.log('cleanup verified: decoy removed, all three foreign keys present on their intended tables');
  } catch (e) {
    console.error('Cleanup or restoration FAILED:', e.message);
    exitCode = 2;
  }
}
console.log(exitCode === 0 ? '\nOK: required constraints installed despite same-named constraints elsewhere.' : exitCode === 1 ? '\nFAILED: a same-named constraint on another table suppressed a required foreign key.' : '\nERROR: could not run, or cleanup/restoration failed; run `supabase db reset --local` before trusting the local database.');
process.exit(exitCode);
