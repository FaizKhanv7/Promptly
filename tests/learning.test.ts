import { getQuestions } from "../src/lib/gameBanks.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { learningHandler } from "../server/learningHttp.ts";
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
import { cleanLearner, learnerForPip, planFor } from "../src/lib/learner.ts";
import { JUDGE_STOPS } from "../src/lib/judgeGuide.ts";
import { pickChallenges, weakSpot } from "../src/lib/recommend.ts";
import { weekDays } from "../src/lib/studyDays.ts";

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
test("the API enforces methods, origins, JSON validation, body size, and a bounded daily budget", async (t) => {
  const handle = learningHandler({ LEARNING_DAILY_CALL_LIMIT: "1" });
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
  // Same site over HTTPS, as on Vercel: allowed through to validation.
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        headers: { Origin: "https://promptly.example", "X-Forwarded-Host": "promptly.example" },
        body: "null",
      })
    ).status,
    400,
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

test("a learner's goal orders the modules, and finished ones are skipped", () => {
  const career = cleanLearner({ name: "Sam", goal: "career", interests: ["music"], experience: "lots" });
  assert.ok(career);
  const fresh = planFor(career, () => false);
  assert.deepEqual(fresh.order.slice(0, 2), ["fundamentals", "real-world"]);
  assert.equal(fresh.next, "fundamentals");
  assert.deepEqual(fresh.spotlight, { interest: "music", moduleId: "creativity" });
  assert.equal(fresh.stretch, true);
  assert.equal(planFor(career, (id) => id === "fundamentals").next, "real-world");
  assert.equal(planFor(career, () => true).next, null);
  // Every goal covers all seven modules exactly once, fundamentals first.
  for (const goal of ["curious", "school", "career", "create"]) {
    const order = planFor(cleanLearner({ name: "x", goal }), () => false).order;
    assert.deepEqual([...order].sort(), MODULES.map((m) => m.id).sort());
    assert.equal(order[0], "fundamentals");
  }
});

test("stored learner profiles are cleaned before use", () => {
  assert.equal(cleanLearner({ name: "   " }), null);
  assert.equal(cleanLearner("Sam"), null);
  const odd = cleanLearner({ name: "A".repeat(40), color: "red", grade: "13", interests: ["music", "music", "art", "coding", "sports", "hacking"], goal: "money" });
  assert.equal(odd?.name.length, 24);
  assert.equal(odd?.grade, null);
  assert.equal(odd?.goal, null);
  assert.deepEqual(odd?.interests, ["music", "art", "coding"]);
  assert.notEqual(odd?.color, "red");
});

test("Pip gets only the profile fields the learner filled in", () => {
  assert.equal(learnerForPip(null), undefined);
  const sent = learnerForPip(cleanLearner({ name: "Ana", grade: "Other", interests: ["gaming"] }));
  assert.deepEqual(sent, { name: "Ana", interests: ["Gaming"] });
  const full = learnerForPip(cleanLearner({ name: "Ana", grade: "10", interests: ["art"], goal: "school" }));
  assert.ok(validLearningRequest({ task: "help", prompt: "What is a token?", learner: full }));
});

test("a teacher's profile tells Pip they teach, and passes the server's check", () => {
  const teacher = cleanLearner({ role: "teacher", name: "Ms. Rivera", subject: "science", gradesTaught: ["11", "9", "10"], teacherGoal: "rules", grade: "10", interests: ["music"] });
  assert.equal(teacher?.role, "teacher");
  assert.deepEqual(teacher?.gradesTaught, ["9", "10", "11"]);
  const sent = learnerForPip(teacher);
  assert.deepEqual(sent, { name: "Ms. Rivera", role: "teacher", grade: "Grades 9–11", subject: "Science", goal: "set fair rules for AI in class" });
  assert.ok(validLearningRequest({ task: "help", prompt: "How do I teach tokens?", learner: sent }));
  assert.equal(cleanLearner({ name: "Old profile" })?.role, "student", "profiles from before teachers count as students");
});

test("the learner field is only accepted, bounded, on help requests", () => {
  const learner = { name: "Ana", interests: ["Music"] };
  assert.equal(validLearningRequest({ task: "help", prompt: "hi", learner }), true);
  assert.equal(validLearningRequest({ task: "tour", prompt: "hi", learner }), false);
  assert.equal(validLearningRequest({ task: "help", prompt: "hi", learner: { name: "x".repeat(25) } }), false);
  assert.equal(validLearningRequest({ task: "help", prompt: "hi", learner: { name: "Ana", role: "admin" } }), false);
  assert.equal(validLearningRequest({ task: "help", prompt: "hi", learner: { interests: ["a", "b", "c", "d"] } }), false);
  assert.equal(validLearningRequest({ task: "help", prompt: "hi", learner: [] }), false);
});

test("every judge guide stop opens a real page", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  const routes = new Set([...app.matchAll(/path="([^"]+)"/g)].map((m) => m[1]));
  for (const stop of JUDGE_STOPS) {
    // Pro pages are nested under <Route path="/pro">, so their paths are written without the prefix.
    const nestedPro = stop.path.startsWith("/pro/") && routes.has(stop.path.slice("/pro/".length));
    const known = routes.has(stop.path) || nestedPro || /^\/modules\/[a-z-]+$/.test(stop.path) && MODULES.some((m) => stop.path === `/modules/${m.id}`);
    assert.ok(known, `${stop.path} is not a route`);
  }
});

test("profile extras are bounded: style, icon and a 1 to 7 day weekly goal", () => {
  const ok = cleanLearner({ name: "Ana", style: "steps", icon: "pip-music", weeklyGoal: 3 });
  assert.equal(ok?.style, "steps");
  assert.equal(ok?.icon, "pip-music");
  // A profile saved with an old line icon gets the closest Pip.
  assert.equal(cleanLearner({ name: "Ana", icon: "rocket" })?.icon, "pip-jolly");
  assert.equal(ok?.weeklyGoal, 3);
  const bad = cleanLearner({ name: "Ana", style: "shouty", icon: "<svg>", weeklyGoal: 9 });
  assert.equal(bad?.style, null);
  assert.equal(bad?.icon, "letter");
  assert.equal(bad?.weeklyGoal, null);
  assert.equal(cleanLearner({ name: "Ana", weeklyGoal: 2.5 })?.weeklyGoal, null);
  assert.equal(cleanLearner({ name: "Ana", blob: "moss" })?.blob, "moss");
  assert.equal(cleanLearner({ name: "Ana", blob: "<script>" })?.blob, null);
  assert.equal(cleanLearner({ name: "Ana" })?.blob, null);
  const sent = learnerForPip(cleanLearner({ name: "Ana", style: "technical" }));
  assert.match(sent?.style ?? "", /technical/);
});

test("lesson explanations accept the learner profile, answer feedback and other tasks do not", () => {
  const learner = { name: "Ana", style: "step by step, in small numbered steps" };
  const section = { moduleId: "fundamentals", sectionId: "x" };
  for (const task of ["simplify", "example", "deeper"]) assert.equal(validLearningRequest({ task, ...section, learner }), true, task);
  assert.equal(validLearningRequest({ task: "feedback", moduleId: "fundamentals", questionId: "q", choiceIndex: 0, learner }), false);
  assert.equal(validLearningRequest({ task: "compare", prompt: "hi", learner }), false);
  assert.equal(validLearningRequest({ task: "help", prompt: "hi", learner: { style: "x".repeat(61) } }), false);
});

const ev = (concept, correct, i) => ({ id: `${concept}-${i}`, concept, activity: "check", correct, source: "quiz", at: new Date(Date.UTC(2026, 10, 1, i)).toISOString() });

test("picked-for-you starts with the learner's weak spot, then their goal and interests", () => {
  const events = [ev("ethics", false, 1), ev("ethics", false, 2), ev("ethics", true, 3), ev("tools", true, 4), ev("tools", false, 5)];
  assert.equal(weakSpot(events), "ethics");
  assert.equal(weakSpot([ev("tools", false, 1)]), null);
  const learner = cleanLearner({ name: "Ana", goal: "school", interests: ["writing", "coding"] });
  const picks = pickChallenges(learner, events);
  assert.equal(picks.length, 2);
  assert.equal(picks[0].to, "/challenges/ethics-courtroom");
  assert.equal(picks[1].to, "/challenges/hallucination-hunt");
  // The goal and the "writing" interest both point at Hallucination Hunt: it appears once.
  const noWeak = pickChallenges(learner, []);
  assert.deepEqual(noWeak.map((p) => p.to), ["/challenges/hallucination-hunt", "/challenges/debug-the-ai"]);
  assert.deepEqual(pickChallenges(null, []), []);
});

test("the weekly goal counts Monday to Sunday", () => {
  const week = weekDays(new Date(2026, 10, 29, 9)); // a Sunday
  assert.equal(week.length, 7);
  assert.equal(week[0], "2026-11-23");
  assert.equal(week[6], "2026-11-29");
  assert.equal(weekDays(new Date(2026, 10, 23, 0, 30))[0], "2026-11-23");
});

test('a request may ask for replies in the site language, and only in one it has', () => {
  const base = { task: 'help' as const, prompt: 'What is a token?' };
  assert.equal(validLearningRequest({ ...base, language: 'es' }), true);
  assert.equal(validLearningRequest({ ...base, language: 'hi' }), true);
  assert.equal(validLearningRequest({ ...base, language: 'fr' }), false);
  assert.equal(validLearningRequest({ ...base, language: 'toString' }), false);
});

test("feedback resolves both alternate banks and uses the canonical selected choice", async () => {
  const module = MODULES.find((item) => item.id === "ethics")!;
  for (const bank of ["B", "C"] as const) {
    const question = getQuestions(module, bank)[0];
    const shuffled = buildQuestionAttempt([question], 7)[0];
    const choiceIndex = shuffled.choiceOrder[(shuffled.correctIndex + 1) % shuffled.choices.length];
    let called = false;
    for (const questionId of [question.canonicalId, question.id]) {
      await runLearningTask({ task: "feedback", moduleId: module.id, questionId, choiceIndex }, {
        apiKey: "test",
        model: "test",
        fetcher: async (_url, options) => {
          const request = JSON.parse(options!.body as string);
          const resolved = JSON.parse(request.messages[1].content).question;
          assert.equal(resolved.prompt, question.prompt);
          assert.equal(resolved.selectedAnswer, question.choices[choiceIndex]);
          called = true;
          return mock()();
        },
      });
      assert.ok(called);
      called = false;
    }
  }
});
