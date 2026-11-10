import type { IncomingMessage, ServerResponse } from "node:http";
import { LearningError, learningProviders, runLearningTaskWith } from "./learning.ts";
import { validLearningRequest } from "../src/lib/learningContract.ts";

/** Local-only adapter. Secrets are loaded by Vite's server, never injected into its client. */
export function learningDevHandler(env: Record<string, string>) {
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
    if (
      req.headers.origin &&
      req.headers.origin !== `http://${req.headers.host}`
    ) {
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
      const identity = req.socket.remoteAddress ?? "local";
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
      reply(
        200,
        await runLearningTaskWith(
          body,
          learningProviders((name) => env[name], body.task),
        ),
      );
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
