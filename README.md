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
  temperature comparison, the AI Tour) all go through one endpoint,
  `/api/learning`. The logic is in `server/learning.ts`, the request format
  in `src/lib/learningContract.ts`, and `server/learningHttp.ts` serves it:
  from Vite's dev server locally, and from `api/learning.ts` on Vercel.
- **Multiplayer** (Live Race, Match Race and Duel) is peer to peer.
  `src/lib/roomClient.ts` runs the room (lobby, host, race, results) and
  `src/lib/p2pTransport.ts` connects browsers directly over WebRTC with
  [Trystero](https://github.com/dmotz/trystero), which finds peers through
  public Nostr relays. There is no game server and nothing to sign in to;
  anyone with the room code can join.
- **The neural network lab** (`/playground`) is a small network written by hand
  in `src/lib/tinyNet.ts`, with forward pass, backprop and gradient descent.
- **The judge guide** (`/judges`, or the card in the home page footer) walks
  TSA judges through the site, and can load sample progress that is put back
  when the guide closes.
- **The teacher workspace** (`/teacher/preview`) shows a sample class from
  `src/data/classroomDemo.ts`; there are no teacher accounts.

## Deploying on Vercel

Import the repository as a Vercel project (framework: Vite). `vercel.json`
sets the security headers and the single-page-app rewrite, and Vercel builds
`api/learning.ts` into a serverless function on its own.

In the project's environment variables, add `GROQ_API_KEY` (or
`GEMINI_API_KEY`). `GROQ_LEARNING_MODEL` and `LEARNING_DAILY_CALL_LIMIT`
(default 300) are optional. Without a key the site still works and the AI
features say they're unavailable.

The function only accepts requests from pages on the same site, caps bodies
at 8 KB, and allows 12 calls a minute per visitor. Those limits are kept in
memory, so each warm function instance counts separately: enough to stop a
runaway loop, not a strict quota.

Never put a provider key in a `VITE_` variable: Vite puts those in the
browser bundle.

## Competition documents

The Reference page lists every source, library and media credit. The team's
**Student Copyright Checklist** (one page) and **Resources and AI Reflection**
(up to four pages) PDFs live in `public/docs/`. Keep the PDFs in sync with
their readable versions in `src/data/competitionDocuments.json`. The drafts
identify items awaiting team or advisor verification.

Videos load on demand with posters and WebVTT captions. Blasts are clips of the
lesson videos; `public/videos/clip-provenance.json` records where each comes
from.
