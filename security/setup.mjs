// Builds the throwaway Supabase workdir: a copy of ../supabase (the real base-table migration is included; no stub).
// The repo's own supabase/ folder is only read, never modified.
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const work = path.join(here, '.workdir');
rmSync(path.join(work, 'supabase'), { recursive: true, force: true });
cpSync(path.join(here, '..', 'supabase'), path.join(work, 'supabase'), {
  recursive: true,
  filter: (src) => !src.includes(`${path.sep}.temp`),
});
// Fake credentials only. GROQ_BASE_URL points at the fake Groq server that security/run.mjs starts on :54990.
writeFileSync(path.join(work, 'fn.env'), 'ARENA_DEMO_USERNAME=sectest-demo\nARENA_DEMO_PASSWORD=sectest-not-a-real-password\nALLOWED_ORIGINS=https://allowed.example.test\nGROQ_API_KEY=mock-key-not-a-real-secret\nGROQ_BASE_URL=http://host.docker.internal:54990/openai/v1\n');
console.log('workdir ready:', work);
