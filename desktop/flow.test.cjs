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
