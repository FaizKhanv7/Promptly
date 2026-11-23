import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { learningDevHandler } from "../server/learningDev.ts";
import {
  validLearningRequest,
  validLearningResult,
} from "../src/lib/learningContract.ts";
import {
  learningProviders,
  runLearningTask,
  runLearningTaskWith,
} from "../server/learning.ts";
import { MODULES } from "../src/data/modules.ts";
import { buildQuestionAttempt } from "../src/lib/gameLogic.ts";
import { goDeeperFor } from "../src/data/goDeeper.ts";
import { accuracy as nnAccuracy, createNet, loss as nnLoss, makeDataset, splitData, trainStep } from "../src/lib/tinyNet.ts";
import {
  recommendConcept,
  type LearningEvent,
} from "../src/lib/learningEvents.ts";
import { conceptMatches } from "../src/lib/conceptSearch.ts";
import {
  CINEMA_DURATION,
  cinemaChapter,
  watchedWholeCinema,
} from "../src/components/tour/film/timeline.ts";
import { isProPath } from "../src/lib/modeRoutes.ts";

const output = {
  text: "A short explanation.",
  detail: "An example.",
  focus: "context",
  sourceIds: [],
};
const mock =
  (value: unknown = output) =>
  async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify(value) } }],
      }),
      { status: 200 },
    );

test("public task validation rejects oversized prompts, unknown tasks and unscoped lesson feedback", () => {
  assert.equal(
    validLearningRequest({ task: "tour", prompt: "a".repeat(601) }),
    false,
  );
  assert.equal(
    validLearningRequest({ task: "execute", prompt: "run this" }),
    false,
  );
  assert.equal(
    validLearningRequest({ task: "feedback", questionId: "q1" }),
    false,
  );
  assert.equal(
    validLearningRequest({ task: "tour", prompt: "你好，AI是什么？" }),
    true,
  );
  assert.equal(
    validLearningRequest({
      task: "compare",
      prompt: "A question",
      temperature: 99,
    }),
    false,
  );
});
test("invalid task inputs cannot make upstream model calls", async () => {
  let calls = 0;
  await assert.rejects(
    runLearningTask(
      { task: "tour", prompt: "" },
      {
        apiKey: "test",
        model: "test",
        fetcher: async () => {
          calls++;
          return new Response();
        },
      },
    ),
  );
  assert.equal(calls, 0);
});
test("missing configuration is explicit rather than a fabricated live answer", async () => {
  await assert.rejects(
    runLearningTask(
      { task: "tour", prompt: "Why?" },
      { apiKey: "", model: "test" },
    ),
    /not connected/,
  );
});
test("model output must pass validation and cannot introduce unknown source IDs", async () => {
  await assert.rejects(
    runLearningTask(
      { task: "tour", prompt: "Why?" },
      {
        apiKey: "test",
        model: "test",
        fetcher: mock({ ...output, sourceIds: ["invented-citation"] }),
      },
    ),
    /could not be checked/,
  );
  assert.equal(
    validLearningResult({ ...output, mode: "live", text: "" }),
    false,
  );
  assert.equal(
    validLearningResult({
      ...output,
      mode: "live",
      comparison: { low: 6, high: "text", temperature: 1 },
    }),
    false,
  );
  assert.equal(
    validLearningResult({ ...output, mode: "live", comparison: null }),
    false,
  );
});
test("local API enforces methods, origins, JSON validation, body size, and a bounded daily budget", async (t) => {
  const handle = learningDevHandler({ LEARNING_DAILY_CALL_LIMIT: "1" });
  const server = createServer(async (req, res) => {
    if (!(await handle(req, res))) {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}/api/learning`;
  assert.equal((await fetch(url)).status, 405);
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        headers: { Origin: "https://untrusted.example" },
        body: "{}",
      })
    ).status,
    403,
  );
  assert.equal(
    (await fetch(url, { method: "POST", body: "null" })).status,
    400,
  );
  assert.equal(
    (await fetch(url, { method: "POST", body: "not JSON" })).status,
    400,
  );
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        body: JSON.stringify({ task: "tour", prompt: "x".repeat(9000) }),
      })
    ).status,
    413,
  );
  // No provider key: the request fails explicitly, but still consumes the local budget.
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        body: JSON.stringify({ task: "tour", prompt: "Why?" }),
      })
    ).status,
    503,
  );
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        body: JSON.stringify({ task: "tour", prompt: "Again?" }),
      })
    ).status,
    429,
  );
});
test("temperature comparison makes two independent calls with the actual requested settings", async () => {
  const temperatures: number[] = [];
  const result = await runLearningTask(
    { task: "compare", prompt: "Explain attention.", temperature: 1.4 },
    {
      apiKey: "test",
      model: "test",
      fetcher: async (_url, options) => {
        const request = JSON.parse(options!.body as string);
        temperatures.push(request.temperature);
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    ...output,
                    text: `At ${request.temperature}`,
                  }),
                },
              },
            ],
          }),
        );
      },
    },
  );
  assert.deepEqual(temperatures.sort(), [0.2, 1.4]);
  assert.deepEqual(result.comparison, {
    low: "At 0.2",
    high: "At 1.4",
    temperature: 1.4,
  });
});
test("feedback resolves duplicate question IDs within the requested module", async () => {
  let selectedPrompt = "";
  await runLearningTask(
    { task: "feedback", moduleId: "ethics", questionId: "q1", choiceIndex: 0 },
    {
      apiKey: "test",
      model: "test",
      fetcher: async (_url, options) => {
        const request = JSON.parse(options!.body as string);
        selectedPrompt = JSON.parse(request.messages[1].content).question
          .prompt;
        return mock()();
      },
    },
  );
  assert.match(selectedPrompt, /AI assistance/);
});
test("upstream failures are handled without returning upstream secrets or messages", async () => {
  await assert.rejects(
    runLearningTask(
      { task: "tour", prompt: "Why?" },
      {
        apiKey: "test",
        model: "test",
        fetcher: async () =>
          new Response("sensitive upstream detail", { status: 500 }),
      },
    ),
    (error) => !String(error).includes("sensitive upstream detail"),
  );
});
test("prompt revisions must fit the workbench without silently cutting off the learner's intent", async () => {
  for (const detail of ["", "x".repeat(601)]) {
    await assert.rejects(
      runLearningTask(
        { task: "prompt-review", prompt: "Explain attention." },
        { apiKey: "test", model: "test", fetcher: mock({ ...output, detail }) },
      ),
      /could not be checked/,
    );
  }
});
test("cinematic tour has no assessment gate and only rewards a full playback", () => {
  assert.equal(cinemaChapter(0), 0);
  assert.equal(cinemaChapter(51), 4);
  assert.equal(cinemaChapter(CINEMA_DURATION), 8);
  assert.equal(watchedWholeCinema([8]), false);
  assert.equal(watchedWholeCinema([0, 1, 2, 3, 4, 5, 6, 7, 8]), true);
});

const geminiReply = (value: unknown, status = 200) =>
  new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }],
    }),
    { status },
  );
test("the tour can answer through Gemini without putting the key in the URL or accepting invented citations", async () => {
  let url = "";
  let request: RequestInit = {};
  const result = await runLearningTask(
    { task: "tour", prompt: "Why is the Earth round?" },
    {
      provider: "gemini",
      apiKey: "secret-key",
      model: "gemini-test",
      fetcher: async (input, init) => {
        url = String(input);
        request = init!;
        // Even if the model adds a citation it was never offered, none are allowed.
        return geminiReply({
          text: "Gravity pulls a large mass evenly toward its center.",
          detail: "The question names a shape, so the answer explains its cause.",
          focus: "round",
        });
      },
    },
  );
  assert.match(url, /models\/gemini-test:generateContent$/);
  assert.ok(!url.includes("secret-key"));
  assert.equal((request.headers as Record<string, string>)["x-goog-api-key"], "secret-key");
  const body = JSON.parse(request.body as string);
  assert.equal(JSON.parse(body.contents[0].parts[0].text).prompt, "Why is the Earth round?");
  assert.ok(!("sourceIds" in body.generationConfig.responseSchema.properties));
  assert.equal(result.text, "Gravity pulls a large mass evenly toward its center.");
  assert.deepEqual(result.sourceIds, []);
  assert.equal(result.mode, "live");
  await assert.rejects(
    runLearningTask(
      { task: "tour", prompt: "Why?" },
      {
        provider: "gemini",
        apiKey: "k",
        model: "m",
        fetcher: async () => geminiReply({ ...output, sourceIds: ["invented-citation"] }),
      },
    ),
    /could not be checked/,
  );
});
test("Gemini leads for the tour only, and a service that is down hands over to the other", async () => {
  const env = (values: Record<string, string>) => (name: string) => values[name];
  const both = env({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" });
  assert.deepEqual(learningProviders(both, "tour").map((p) => p.provider), ["gemini", "groq"]);
  assert.deepEqual(learningProviders(both, "feedback").map((p) => p.provider), ["groq", "gemini"]);
  assert.deepEqual(learningProviders(env({ GROQ_API_KEY: "q" }), "tour").map((p) => p.provider), ["groq"]);
  assert.deepEqual(learningProviders(env({}), "tour"), []);
  await assert.rejects(runLearningTaskWith({ task: "tour", prompt: "Why?" }, []), /not connected/);

  const calls: string[] = [];
  const down = async () => {
    calls.push("gemini");
    return new Response("{}", { status: 503 });
  };
  const up = async () => {
    calls.push("groq");
    return mock()();
  };
  const result = await runLearningTaskWith({ task: "tour", prompt: "Why?" }, [
    { provider: "gemini", apiKey: "g", model: "m", fetcher: down },
    { provider: "groq", apiKey: "q", model: "m", fetcher: up },
  ]);
  assert.deepEqual(calls, ["gemini", "groq"]);
  assert.equal(result.text, output.text);
  // A request the first service rejects as invalid is not retried elsewhere.
  calls.length = 0;
  await assert.rejects(
    runLearningTaskWith({ task: "tour", prompt: "" }, [
      { provider: "gemini", apiKey: "g", model: "m", fetcher: down },
      { provider: "groq", apiKey: "q", model: "m", fetcher: up },
    ]),
  );
  assert.deepEqual(calls, []);
});

const event = (
  correct: boolean,
  at = "2026-11-06T12:00:00Z",
): LearningEvent => ({
  id: crypto.randomUUID(),
  concept: "tools",
  activity: "test",
  correct,
  at,
  source: "quiz",
});
test("recommendations require evidence and explain the observed mistakes", () => {
  assert.equal(
    recommendConcept([event(false)], Date.parse("2026-11-07")),
    null,
  );
  const recommendation = recommendConcept(
    [event(false), event(true), event(false)],
    Date.parse("2026-11-07"),
  );
  assert.equal(recommendation?.concept, "tools");
  assert.match(recommendation!.reason, /2 of your last 3/);
});
test("a successful concept becomes due for review after a few days", () => {
  assert.match(
    recommendConcept([event(true), event(true)], Date.parse("2026-11-12"))!
      .reason,
    /short review/,
  );
});
test("reviewed quiz choices do not leak the correct answer by length or position", () => {
  const questions = MODULES.flatMap((m) => m.steps.quiz.questions);
  assert.equal(questions.length, 56);
  assert.ok(
    questions.every(
      (q) =>
        q.choices.length === 4 &&
        new Set(q.choices).size === 4 &&
        q.correctIndex >= 0 &&
        q.correctIndex < 4,
    ),
  );
  const longest = questions.filter(
    (q) =>
      q.choices[q.correctIndex].length ===
      Math.max(...q.choices.map((c) => c.length)),
  ).length;
  assert.ok(
    longest / questions.length < 0.5,
    `${longest} of ${questions.length} correct answers are longest`,
  );
  // Source data keeps the answer first; QuizStep shuffles every attempt.
  const shown = buildQuestionAttempt(questions, 7);
  assert.equal(new Set(shown.map((q) => q.correctIndex)).size, 4);
});
test("ordinary language search maps common misconceptions to the right concepts", () => {
  assert.equal(
    conceptMatches(
      "Hallucination: an unsupported or incorrect output.",
      "why does AI make things up",
    ),
    true,
  );
  assert.equal(
    conceptMatches("Token: a piece of text.", "splitting text"),
    true,
  );
  assert.equal(
    conceptMatches(
      "Algorithm: a sequence of instructions.",
      "unfair decisions",
    ),
    false,
  );
});
test("profile paths never select the advanced curriculum layout", () => {
  assert.equal(isProPath("/profile"), false);
  assert.equal(isProPath("/pro"), true);
  assert.equal(isProPath("/pro/track/attention"), true);
});

test("every module links to Pro lessons that exist", () => {
  for (const mod of MODULES) assert.ok(goDeeperFor(mod.id).length >= 2, mod.id);
});

test("the neural network lab's backprop matches a numerical gradient", () => {
  const points = makeDataset("circle", 40);
  const net = createNet([3], "tanh", 5);
  const before = structuredClone(net);
  trainStep(net, points, 1);
  const analytic = before.weights[0][1][0] - net.weights[0][1][0];
  const eps = 1e-5;
  const plus = structuredClone(before);
  const minus = structuredClone(before);
  plus.weights[0][1][0] += eps;
  minus.weights[0][1][0] -= eps;
  const numeric = (nnLoss(plus, points) - nnLoss(minus, points)) / (2 * eps);
  assert.ok(Math.abs(analytic - numeric) < 1e-6, `${analytic} vs ${numeric}`);
});

test("a hidden layer lets the lab solve XOR, and no hidden layer can't", () => {
  const { train, test: held } = splitData(makeDataset("xor"));
  const linear = createNet([], "tanh", 3);
  const deep = createNet([4], "tanh", 3);
  for (let i = 0; i < 1500; i++) {
    trainStep(linear, train, 0.3);
    trainStep(deep, train, 0.3);
  }
  assert.ok(nnAccuracy(linear, held) < 0.7);
  assert.ok(nnAccuracy(deep, held) > 0.9);
});

test("Pip's under-the-hood panel matches the server's help settings", async () => {
  const { readFile } = await import("node:fs/promises");
  const server = await readFile(new URL("../server/learning.ts", import.meta.url), "utf8");
  const panel = await readFile(new URL("../src/components/PipUnderTheHood.tsx", import.meta.url), "utf8");
  assert.match(server, /return call\(raw\.task === "tour" \? 0\.4 : 0\.3\);/);
  assert.match(server, /max_completion_tokens: 1100,/);
  assert.match(panel, /const TEMPERATURE = 0\.3;/);
  assert.match(panel, /const MAX_REPLY_TOKENS = 1100;/);
});
