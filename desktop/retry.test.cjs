const test = require("node:test"),
  a = require("node:assert/strict");
const {
  start,
  lesson,
  material,
  submit,
  requestHelp,
  retry,
  canRetry,
} = require("../app/flow.mjs");

test("retry replaces only the first practice and preserves its attempt", () => {
  let s = start("Python", material, lesson, "Yerel");
  for (const answer of ["0", "7"]) s = submit(s, answer, 90, "Doğru");
  a.equal(s.phase, "ready");
  s = submit(s, "", 90, "");
  s = requestHelp(s);
  a.equal(s.support, "hint");
  s = submit(s, lesson[0].practiceKey, 90, "İpucunu kullandım");
  s = submit(s, lesson[1].practiceKey, 90, "Biliyorum");
  a.equal(s.phase, "done");
  a.equal(s.nodes[0].status, "green");
  a.equal(s.nodes[1].status, "purple");
  a.equal(canRetry(s, 0), true);
  a.equal(canRetry(s, 1), false);

  const originalQuestion = s.nodes[0].practice;
  const originalKey = s.nodes[0].practiceKey;
  const retried = retry(s, 0);
  a.equal(retried.phase, "practice");
  a.equal(retried.index, 0);
  a.notEqual(retried.nodes[0].practice, originalQuestion);
  a.notEqual(retried.nodes[0].practiceKey, originalKey);
  a.equal(retried.help, false);
  a.equal(retried.attempts.length, s.attempts.length);
  a.equal(
    retried.attempts.find((x) => x.phase === "practice").prompt,
    originalQuestion,
  );

  const finished = submit(
    retried,
    retried.nodes[0].practiceKey,
    90,
    "Biliyorum",
  );
  a.equal(finished.phase, "done");
  a.equal(finished.index, 0);
  a.equal(finished.nodes[0].status, "purple");
  a.equal(finished.nodes[1].status, "purple");
});

test("assisted follow-ups keep their own prompts and stop when the bank runs out", () => {
  let s = start("Python", material, lesson, "Yerel");
  for (const x of ["0", "7", ""]) s = submit(s, x, 50, "");
  s = submit(requestHelp(s), "0", 50, "");
  s = submit(s, "32", 50, "");
  for (let i = 0; i < 2; i++) {
    s = retry(s, 0);
    const prompt = s.nodes[0].practice;
    s = submit(s, "wrong", 80, "test");
    a.equal(s.nodes[0].practice, prompt);
    s = submit(s, s.nodes[0].practiceKey, 80, "");
    a.equal(s.nodes[0].status, "green");
    a.equal(s.phase, "done");
  }
  a.equal(canRetry(s, 0), false);
  a.throws(() => retry(s, 0));
  const attempts = s.attempts.filter(
    (x) => x.phase === "practice" && x.id === lesson[0].id,
  );
  a.equal(new Set(attempts.map((x) => x.prompt)).size, 3);
  a.equal(attempts.length, 5);
});
