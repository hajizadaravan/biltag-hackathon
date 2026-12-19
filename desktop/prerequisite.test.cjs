const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  start,
  submit,
  resume,
  lesson,
  material,
  reviewPrerequisite,
  returnToQuestion,
} = require("../app/flow.mjs");
function stuck() {
  let s = start("Python", material, lesson, "Yerel");
  for (const a of ["0", "7", "", "0", "12"]) s = submit(s, a, 80, "");
  s.draft = { answer: "3", reason: "son", confidence: 68 };
  return s;
}
test("review survives course switching and returns to the same assisted question and draft", () => {
  const s = stuck();
  let r = reviewPrerequisite(s, lesson[0].id);
  assert.equal(r.index, 0);
  assert.equal(r.phase, "review");
  assert.equal(r.draft, undefined);
  r = submit(r, "wrong", 50, "");
  assert.equal(r.nodes[0].status, "yellow");
  assert.equal(r.phase, "review");
  r = resume(
    start("other", material, lesson, "Yerel", JSON.parse(JSON.stringify(r))),
    0,
  );
  r = submit(r, "8", 90, "");
  assert.equal(r.phase, "practice");
  assert.equal(r.index, 1);
  assert.deepEqual(r.draft, s.draft);
  assert.equal(r.support, s.support);
  assert.equal(r.nodes[0].status, "green");
  assert.equal(r.attempts.at(-1).prompt, lesson[0].question);
  const end = submit(r, "32", 90, "");
  assert.equal(end.nodes[1].status, "green");
  assert.equal(end.attempts.at(-1).help, true);
  assert.equal(end.phase, "done");
});
test("review cannot grant mastery, nest, or jump to unrelated topics", () => {
  const s = stuck();
  assert.throws(() => reviewPrerequisite(s, lesson[1].id));
  assert.throws(() => reviewPrerequisite({ ...s, help: false }, lesson[0].id));
  const r = reviewPrerequisite(s, lesson[0].id);
  assert.throws(() => reviewPrerequisite(r, lesson[0].id));
  assert.deepEqual(returnToQuestion(r), s);
  assert.equal(submit(r, "8", 90, "").nodes[0].status, "purple");
});
test("choose either prerequisite and resume teaching after a correct check", () => {
  const nodes = [
    ...lesson,
    { ...lesson[1], id: "both", requires: lesson.map((n) => n.id) },
  ];
  let s = start("Both", material, nodes, "Yerel");
  for (const a of ["0", "7", "wrong", "prediction", "wrong"])
    s = submit(s, a, 80, "");
  for (const n of lesson) {
    const r = submit(reviewPrerequisite(s, n.id), n.key, 90, "");
    assert.equal(r.phase, "teach");
    assert.equal(r.index, 2);
    assert.equal(r.help, true);
  }
});
