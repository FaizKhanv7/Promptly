# Neuron

## Account sign-in

Promptly uses Supabase Auth for email/password accounts. New users choose a
display name during sign-up, confirm their email, and then finish profile setup.
Existing users who previously signed in with an email link can use **Forgot
password?** to set a password. Learning pages require a signed-in account and
profile; teacher classroom access additionally requires administrator
verification.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (a browser-safe
publishable key) in the app environment. In Supabase Authentication → URL
Configuration, set the production Site URL and allow the production and local
`/portal` and `/reset-password` URLs. For local Vite development, these are
`http://localhost:5173/portal` and
`http://localhost:5173/reset-password`.

Google sign-in appears automatically when the Google provider is enabled in
Supabase Authentication → Providers. It requires a Google OAuth client ID and
secret, with the Supabase callback URL registered in Google Cloud. The app
uses `/portal` after the provider returns.

Supabase's built-in email sender is for testing with project team addresses
and has a project-wide limit of two messages per hour. Configure a custom SMTP
sender in Supabase Authentication before inviting students or teachers.

## Red Team Arena setup

The app runs in safe scripted tutorial mode until Supabase is connected. To
enable authenticated live rounds:

1. Create/link a Supabase project, then apply the migration:
   `supabase db push`
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` locally from
   [`.env.example`](.env.example). Enable email/password Auth.
3. Set the server-only secrets and deploy the login plus both arena functions:
   ```sh
   supabase secrets set GROQ_API_KEY=... GROQ_ARENA_MODEL=llama-3.1-8b-instant ARENA_DEMO_USERNAME=classroom ARENA_DEMO_PASSWORD=choose-a-long-password
   supabase functions deploy arena-login
   supabase functions deploy arena-chat
   supabase functions deploy arena-judge
   ```

The classroom login values must be Supabase Edge Function secrets. Do not use
`VITE_ARENA_DEMO_PASSWORD`: Vite embeds every `VITE_` variable in browser code.
You may keep matching non-`VITE_` values in `.env.local` as a private reminder,
but copy them into Supabase secrets before deploying. Local Edge Function
development reads `supabase/functions/.env` instead.

`GROQ_ARENA_MODEL` is intentionally configurable. Groq currently documents
`llama-3.1-8b-instant` as a fast Llama chat model; choose a supported model in
your account if availability changes. The API key is never exposed to Vite.

Both Edge Functions authenticate the caller, cap message sizes and output
tokens, apply a 20-request/minute per-user limit (Postgres with in-memory
fallback), and redirect unsafe requests to the educational scenarios. The demo
login locks after five bad passwords for 15 minutes, and an arena level pauses
for 15 minutes after three missed flags. Attempts
are written through the server to `arena_attempts`; its RLS policy lets users
read only their own attempts.

## Teacher classrooms

Apply `supabase/migrations/202610170001_teacher_classrooms.sql` with the
normal `supabase db push` flow. It adds student/teacher roles, classroom join
codes, assignments, per-question quiz telemetry, and RLS rules that scope a
teacher to students enrolled in that teacher’s classrooms.

The separate username/password form at `/arena/login` is an Arena access gate,
not a Supabase account. Verified teachers can use `/teacher?demo=1` for a
presentation with a local class of 25 sample learners.
For database-backed demo records, run:

```sh
supabase db execute --file supabase/seed_demo_classroom.sql
```

Those seed accounts deliberately have unusable placeholder passwords. Configure
Supabase email/password Auth (or another provider), then use **Profile settings**
to create a saved profile and request teacher access for real classroom data.

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
