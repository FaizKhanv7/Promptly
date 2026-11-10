// Public, bounded educational tasks. This does not change the authenticated assistant or teacher APIs.
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import {
  LearningError,
  learningProviders,
  runLearningTaskWith,
} from "../../../server/learning.ts";
import { validLearningRequest } from "../../../src/lib/learningContract.ts";
import { adminClient } from "../_shared/arenaAuth.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { readJsonLimited } from "../_shared/http.ts";

serve(async (req: Request) => {
  const headers: Record<string, string> = {
    ...corsHeaders(req, "content-type"),
    "Cache-Control": "no-store",
  };
  const reply = (status: number, value: unknown) =>
    new Response(JSON.stringify(value), { status, headers });
  const origin = req.headers.get("origin");
  if (!origin || headers["Access-Control-Allow-Origin"] !== origin)
    return reply(403, { error: "This origin is not allowed." });
  if (req.method === "OPTIONS") return reply(200, {});
  if (req.method !== "POST") return reply(405, { error: "Use POST." });
  const parsed = await readJsonLimited(req, 8192);
  if (!parsed.ok)
    return reply(parsed.status, { error: "Send a small JSON request." });
  if (!validLearningRequest(parsed.body))
    return reply(400, { error: "Check the experiment inputs." });
  const admin = adminClient();
  const pepper = Deno.env.get("LEARNING_RATE_SALT");
  const providers = learningProviders(
    (name) => Deno.env.get(name),
    parsed.body.task,
  );
  const dailyLimit = Number(Deno.env.get("LEARNING_DAILY_CALL_LIMIT") || 300);
  if (
    !admin ||
    !pepper ||
    !providers.length ||
    !Number.isInteger(dailyLimit) ||
    dailyLimit < 1 ||
    dailyLimit > 10000
  )
    return reply(503, {
      error:
        "Live experiments are not connected yet. The reviewed example is available.",
    });
  // The edge platform supplies the peer address; client-provided session IDs cannot reset the budget.
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${pepper}:${ip}`),
  );
  const actor = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const { data, error } = await admin.rpc("reserve_learning_calls", {
    p_actor: actor,
    p_units: parsed.body.task === "compare" ? 2 : 1,
    p_daily_limit: dailyLimit,
  });
  if (error)
    return reply(503, {
      error:
        "Live experiments are temporarily unavailable. Use the reviewed example.",
    });
  if (!data)
    return reply(429, {
      error: "The live experiment limit has been reached. Please try later.",
    });
  try {
    return reply(
      200,
      await runLearningTaskWith(parsed.body, providers),
    );
  } catch (error) {
    return reply(error instanceof LearningError ? error.status : 500, {
      error:
        error instanceof LearningError
          ? error.message
          : "This experiment could not finish.",
    });
  }
});
