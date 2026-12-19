const test = require("node:test");
const assert = require("node:assert/strict");
const {
  start,
  submit,
  requestHelp,
  lesson,
  material,
} = require("../app/flow.mjs");

function practiceState() {
  const nodes = lesson.map((node) => ({ ...node, requires: [] }));
  let state = start("Python", material, nodes, "Yerel");
  state = submit(state, nodes[0].measureKey, 80, "test");
  state = submit(state, nodes[1].measureKey, 80, "test");
  assert.equal(state.phase, "ready");
  state = submit(state, "", 80, "test");
  assert.equal(state.phase, "practice");
  return state;
}

test("help requests progress from hint to example without an attempt", () => {
  const initial = practiceState();
  const hinted = requestHelp(initial);
  assert.equal(hinted.help, true);
  assert.equal(hinted.support, "hint");
  assert.equal(hinted.attempts.length, initial.attempts.length);

  const example = requestHelp(hinted);
  assert.equal(example.support, "example");
  assert.equal(example.attempts.length, initial.attempts.length);
  assert.equal(initial.help, false);
  assert.equal(initial.support, undefined);
});

test("correct assisted practice is green and the next question is independent", () => {
  const initial = practiceState();
  const assisted = requestHelp(initial);
  const answered = submit(assisted, lesson[0].practiceKey, 80, "test");
  assert.equal(answered.nodes[0].status, "green");
  assert.equal(answered.attempts.at(-1).support, "hint");
  assert.equal(answered.index, 1);
  assert.equal(answered.support, undefined);
  assert.equal(answered.help, false);
  const independent = submit(answered, lesson[1].practiceKey, 80, "test");
  assert.equal(independent.nodes[1].status, "purple");
});

test("wrong confident practice asks for reflection, then an example", () => {
  let state = practiceState();
  state = submit(state, "wrong", 80, "test");
  assert.equal(state.support, "reflect");
  assert.equal(state.attempts.at(-1).reason, "test");
  state = submit(state, "wrong", 80, "test");
  assert.equal(state.support, "example");
});

test("wrong low confidence practice requests an example", () => {
  const state = submit(practiceState(), "wrong", 20, "test");
  assert.equal(state.support, "example");
});

test("opening evidence marks only the active practice as assisted and preserves its draft", () => {
  const { openEvidence } = require("../app/flow.mjs");
  const s = practiceState();
  s.draft = { answer: "0", reason: "ilk", confidence: 75 };
  const aided = openEvidence(s);
  assert.equal(s.help, false);
  assert.equal(aided.support, "source");
  assert.deepEqual(aided.draft, s.draft);
  const next = submit(aided, "0", 75, "ilk");
  assert.equal(next.attempts.at(-1).support, "source");
  assert.equal(next.nodes[0].status, "green");
  assert.equal(next.help, false);
  assert.equal(requestHelp(aided).support, "hint");
  assert.equal(openEvidence(requestHelp(s)).support, "hint");
});
