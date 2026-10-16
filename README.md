# Neuron

## Red Team Arena setup

The app runs in safe scripted tutorial mode until Supabase is connected. To
enable authenticated live rounds:

1. Create/link a Supabase project, then apply the migration:
   `supabase db push`
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` locally from
   [`.env.example`](.env.example). Enable an auth provider (email OTP works
   with the existing sign-in widget).
3. Set the server-only secrets and deploy both functions:
   ```sh
   supabase secrets set GROQ_API_KEY=... GROQ_ARENA_MODEL=llama-3.1-8b-instant
   supabase functions deploy arena-chat
   supabase functions deploy arena-judge
   ```

`GROQ_ARENA_MODEL` is intentionally configurable. Groq currently documents
`llama-3.1-8b-instant` as a fast Llama chat model; choose a supported model in
your account if availability changes. The API key is never exposed to Vite.

Both Edge Functions authenticate the caller, cap message sizes and output
tokens, apply a 20-request/minute per-user limit (Postgres with in-memory
fallback), and redirect unsafe requests to the educational scenarios. Attempts
are written through the server to `arena_attempts`; its RLS policy lets users
read only their own attempts.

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
