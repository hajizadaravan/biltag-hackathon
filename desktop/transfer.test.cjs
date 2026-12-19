const { test } = require("node:test");
const assert = require("node:assert/strict");
const { start, submit, lesson, material } = require("../app/flow.mjs");
function prior() {
  let s = start("Python", material, lesson, "Yerel");
  for (const answer of ["0", "7", "", "0", "32"]) s = submit(s, answer, 90, "");
  return s;
}
function next(s, patch = {}) {
  return start(
    "Sales",
    material,
    [{ ...lesson[1], requires: [], ...patch }],
    "Yerel",
    s,
  );
}
test("previously seen diagnostic is replaced with an unused example and matching key", () => {
  const s = prior(),
    before = structuredClone(s);
  const n = next(s).nodes[0];
  assert.equal(n.measure, lesson[1].alternatives[0].text);
  assert.equal(n.measureKey, "16");
  assert.equal(n.alternatives.length, 1);
  assert.equal(n.priorGoal, "Python");
  assert.deepEqual(s, before);
  assert.equal(submit(next(s), "16", 90, "").phase, "ready");
});
test("no fresh example means replay alone cannot establish transfer", () => {
  const s = next(prior(), {
    alternatives: [],
    measure: "  " + lesson[1].practice + " ",
    measureKey: "32",
  });
  assert.equal(s.nodes[0].priorGoal, undefined);
  assert.equal(s.nodes[0].repeatedMeasure, true);
  const result = submit(s, "32", 90, "");
  assert.equal(result.phase, "predict");
  assert.equal(result.attempts[0].correct, true);
});
test("never attribute independent evidence to assisted or recall-only history", () => {
  for (const mode of ["assisted", "recall"]) {
    const old = prior();
    if (mode === "assisted") old.attempts.at(-1).help = true;
    else old.nodes[1].recall = true;
    assert.equal(next(old, { measure: "fresh" }).nodes[0].priorGoal, undefined);
  }
});
