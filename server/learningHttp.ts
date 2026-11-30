import type { IncomingMessage, ServerResponse } from "node:http";
import { LearningError, learningProviders, runLearningTaskWith } from "./learning.ts";
import { validLearningRequest } from "../src/lib/learningContract.ts";

/**
 * The /api/learning endpoint as a plain Node handler, used by Vite's dev
 * server and by the Vercel function in api/learning.ts. Provider keys come
 * from server-side environment variables and never reach the browser.
 *
 * Rate limits live in memory: per server process locally, per warm function
 * instance on Vercel. That is enough to stop a runaway loop, not a hard quota.
 */
export function learningHandler(
  env: Record<string, string | undefined>,
  { behindProxy = false }: { behindProxy?: boolean } = {},
) {
  const requests = new Map<string, number[]>();
  let day = new Date().toISOString().slice(0, 10);
  let spent = 0;
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.url?.split("?")[0] !== "/api/learning") return false;
    const reply = (status: number, value: unknown) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(value));
    };
    if (req.method !== "POST") {
      reply(405, { error: "Use POST." });
      return true;
    }
    // Only pages served from this same site may call it.
    const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "");
    let sameSite = true;
    if (req.headers.origin) {
      try {
        sameSite = new URL(req.headers.origin).host === host;
      } catch {
        sameSite = false;
      }
    }
    if (!sameSite) {
      reply(403, { error: "This origin is not allowed." });
      return true;
    }
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 8192) throw new LearningError("Request is too large.", 413);
        chunks.push(chunk);
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString());
      } catch {
        throw new LearningError("Send a valid JSON request.", 400);
      }
      if (!validLearningRequest(body))
        throw new LearningError("Check the learning activity inputs.", 400);
      const dailyLimit = Number(env.LEARNING_DAILY_CALL_LIMIT || 300);
      if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 10000)
        throw new LearningError(
          "The live learning budget is not configured correctly.",
          503,
        );
      const now = Date.now();
      // On Vercel the platform sets x-forwarded-for; locally there is no proxy to trust.
      const forwarded = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
      const identity = (behindProxy && forwarded) || req.socket.remoteAddress || "local";
      const recent = (requests.get(identity) ?? []).filter(
        (t) => now - t < 60000,
      );
      if (recent.length >= 12)
        throw new LearningError(
          "Please wait a minute before running another experiment.",
          429,
        );
      const today = new Date().toISOString().slice(0, 10);
      if (today !== day) {
        day = today;
        spent = 0;
      }
      const units = body.task === "compare" ? 2 : 1;
      if (spent + units > dailyLimit)
        throw new LearningError(
          "Today’s live experiment limit has been reached.",
          429,
        );
      recent.push(now);
      requests.set(identity, recent);
      spent += units;
      const providers = learningProviders((name) => env[name], body.task);
      if (!providers.length)
        throw new LearningError(
          "The live AI isn’t set up on this site yet.",
          503,
        );
      reply(200, await runLearningTaskWith(body, providers));
    } catch (error) {
      reply(error instanceof LearningError ? error.status : 500, {
        error:
          error instanceof LearningError
            ? error.message
            : "The experiment could not be completed.",
      });
    }
    return true;
  };
}
