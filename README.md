# Promptly

An AI literacy course for high school students: seven modules (each with an
article, flashcards, a video, a mini-game and a quiz), challenges, an arena
game, a study planner, a Pro track with technical lessons, and Pip, an AI study
helper.

There are no accounts. Everything a learner does is saved in their browser's
localStorage, and the profile page can download a backup file to move it to
another device.

## Running it

```sh
cp .env.example .env.local   # then fill it in (see below)
npm install
npm run dev
```

Checks: `npm test`, `npm run build` and `npm run lint`.

`.env.local` takes `GROQ_API_KEY` (or `GEMINI_API_KEY`) **without** a `VITE_`
prefix. Vite's dev server answers `/api/learning` with it, so the key never
reaches the browser. `GROQ_LEARNING_MODEL` defaults to `openai/gpt-oss-120b`;
any Groq model with strict JSON-schema output works. Without a key, the AI
features say they're unavailable and fall back to reviewed text where there is
some.

## How it fits together

- **Progress** lives in `src/context/ProgressContext.tsx`, saved under keys
  from `accountStorageKey()` (the `:user:guest` suffix keeps saves from older
  versions loading).
- **The learner profile** (nickname, avatar, grade, interests, goal, learning
  style, weekly goal) is in `src/lib/learner.ts` and `src/lib/useLearner.ts`.
  It orders the modules, picks challenges and Blasts, and is sent with Pip's
  questions and the lesson "Explain simply / Show an example / Go deeper"
  buttons so the answers fit the learner.
- **The AI tasks** (Pip, lesson explanations, quiz hints, prompt review,
  temperature comparison, the AI Tour) all go through one service:
  `server/learning.ts`, with the request format in
  `src/lib/learningContract.ts`.
- **The neural network lab** (`/playground`) is a small network written by hand
  in `src/lib/tinyNet.ts`, with forward pass, backprop and gradient descent.
- **The judge guide** (`/judges`, or the card in the home page footer) walks
  TSA judges through the site, and can load sample progress that is put back
  when the guide closes.

## Deploying the learning service

In production, `/api/learning` is the Supabase `learning` Edge Function. From
a linked Supabase CLI session:

1. Apply migrations with `supabase db push`. `202611070001_learning_experiments.sql`
   adds the model-call budget the function uses.
2. Put `GROQ_API_KEY`, `GROQ_LEARNING_MODEL`, `LEARNING_RATE_SALT` (a long
   random string), `LEARNING_DAILY_CALL_LIMIT=300` and `ALLOWED_ORIGINS`
   (comma-separated production origins) in a secrets file outside the repo, and
   load it with `supabase secrets set --env-file /path/to/secrets.env`.
3. Deploy with `supabase functions deploy learning`. It runs with
   `verify_jwt=false` because the tasks are public. Requests must come from an
   allowed origin, bodies are capped at 8 KB, and the database limits each IP
   to 12 calls a minute and everyone to 300 a day by default.
4. Build the site with the production `VITE_SUPABASE_URL` and public anon key.

The function refuses to run if its secrets or the budget migration are missing.
Redeploy it whenever `server/learning.ts` or `src/lib/learningContract.ts`
changes, or the live site won't pick up the change.

Never put a provider key or the service-role key in a `VITE_` variable: Vite
puts those in the browser bundle.

### Left over from accounts

The site used to have Supabase sign-in, teacher classrooms and live Red Team
Arena rounds. The app no longer calls any of that: Teachers shows a sample class
(`src/data/classroomDemo.ts`) and the Red Team Arena plays scripted rounds. The
old migrations and the `assistant`, `arena-chat`, `arena-judge` and
`arena-login` functions are still in `supabase/` if accounts ever come back.

## Competition documents

The Reference page lists every source, library and media credit. The team's
**Student Copyright Checklist** (one page) and **Resources and AI Reflection**
(up to four pages) PDFs go in `public/docs/`, with their links set in
`DOCUMENTS` in `src/pages/Reference.tsx`. Don't fill those in with invented
signatures or claims.

Videos load on demand with posters and WebVTT captions. Blasts are clips of the
lesson videos; `public/videos/clip-provenance.json` records where each comes
from.
