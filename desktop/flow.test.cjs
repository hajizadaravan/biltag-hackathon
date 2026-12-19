const test = require("node:test"),
  a = require("node:assert/strict");
const { start, submit, lesson, material } = require("../app/flow.mjs");
test("source, diagnostic skip, retry and independent practice", () => {
  a.throws(() => start("x", "", lesson, "Yerel"));
  let s = start("Python", material, lesson, "Yerel");
  const step = (answer) => (s = submit(s, answer, 70, "test"));
  step("0");
  step("x");
  a.equal(s.phase, "predict");
  a.equal(s.index, 1);
  step("x");
  step("x");
  a.equal(s.phase, "teach");
  a.equal(s.help, true);
  step(lesson[1].key);
  a.equal(s.nodes[1].status, "green");
  a.equal(s.attempts.at(-1).help, true);
  a.equal(s.phase, "ready");
  step("");
  step(lesson[0].practiceKey);
  step(lesson[1].practiceKey);
  a.equal(s.nodes[1].status, "purple");
});
test("two failed diagnostics advance after each corrected retry", () => {
  let s = start("test", material, lesson, "Yerel");
  for (const x of ["x", "x", "guess", "x", "8"]) s = submit(s, x, 50, "");
  a.equal(s.phase, "predict");
  a.equal(s.index, 1);
  for (const x of ["guess", "x", "36"]) s = submit(s, x, 50, "");
  a.equal(s.phase, "ready");
});
test("new goals verify prior independent evidence with a fresh question", () => {
  let s = start("Python", material, lesson, "Yerel");
  for (const answer of ["0", "7", "", "0", "32"]) s = submit(s, answer, 90, "");
  const next = start(
    "Sales",
    material,
    [{ ...lesson[1], requires: [], measure: "new", measureKey: "42" }],
    "Yerel",
    s,
  );
  a.equal(next.nodes[0].priorGoal, "Python");
  a.equal(next.nodes[0].status, "gray");
  a.equal(submit(next, "7", 90, "").phase, "predict");
  a.equal(submit(next, "42", 90, "").phase, "ready");
  a.equal(
    start("Other", material, [{ ...lesson[1], title: "unrelated" }], "Yerel", s)
      .nodes[0].priorGoal,
    undefined,
  );
});
test("an uncertain explanation triggers a worked example regardless of confidence", () => {
  let s = start("Python", material, lesson, "Yerel");
  for (const x of ["0", "7", ""]) s = submit(s, x, 90, "");
  s = submit(s, "1", 90, "Emin değilim");
  a.equal(s.support, "example");
  a.equal(s.attempts.at(-1).help, false);
  s = submit(s, "0", 90, "");
  a.equal(s.attempts.at(-1).support, "example");
  a.equal(s.nodes[0].status, "green");
});
test("resuming a lesson preserves its number and consumes drafts on submission", () => {
  const { resume } = require("../app/flow.mjs");
  const first = start("A", material, lesson, "Yerel");
  first.draft = { answer: "0", reason: "start", confidence: 70 };
  const second = start("B", material, lesson, "Yerel", first);
  const restored = resume(second, 0);
  a.equal(restored.ordinal, 0);
  a.equal(restored.history[0].ordinal, 1);
  a.equal(submit(restored, "0", 70, "start").draft, undefined);
  a.equal(restored.draft.answer, "0");
});
test("uncertain correct measurements retain evidence but schedule a check", () => {
  for (const [confidence, reason] of [
    [20, ""],
    [90, "Tahmin ettim"],
  ]) {
    let s = start("Python", material, lesson, "Yerel");
    s = submit(s, "0", confidence, reason);
    s = submit(s, "7", 90, "");
    a.equal(s.attempts[0].correct, true);
    a.equal(s.phase, "predict");
    a.equal(s.index, 0);
    a.equal(s.nodes[1].status, "green");
  }
});
