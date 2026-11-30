// Vercel serverless function for the AI features (Pip, the lesson buttons,
// the AI Tour and the prompt labs). Set GROQ_API_KEY (or GEMINI_API_KEY) in
// the Vercel project's environment variables; nothing else is needed.
//
// vercel.json ships the server/ and src/ TypeScript files with this function
// as they are, and Node runs them directly (it strips types on its own), the
// same way `npm test` does.
import type { IncomingMessage, ServerResponse } from "node:http";
import { learningHandler } from "../server/learningHttp.ts";

const handle = learningHandler(process.env, { behindProxy: true });

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!(await handle(req, res))) {
    res.statusCode = 404;
    res.end();
  }
}
