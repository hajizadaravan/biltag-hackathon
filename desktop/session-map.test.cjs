const test = require("node:test");
const assert = require("node:assert/strict");
const {
  start,
  lesson,
  material,
  submit,
  recordAnswer,
  resolveAnswer,
  requestHelp,
  reviewPrerequisite,
  canReviewPrerequisite,
  leaveReview,
} = require("../app/flow.mjs");
const {
  buildSessionMap,
  validateGraph,
  describeProblem,
  stageIndex,
} = require("../app/session-map.mjs");

const begin = () =>
  start("Python", material, lesson, "Yerel", null, { adaptive: true });
const q = (s) => s.adaptive.question;
const take = (s, a, r = "", c = 80) =>
  resolveAnswer(recordAnswer(s, q(s).id, a, c, r), q(s).id);
const target = () => take(begin(), "0", "İndeks sıfırdan başlar");
const node = (m, id) => m.nodes.find((x) => x.id === id);

test("graph validation reports missing, duplicate, self and cyclic prerequisites", () => {
  assert.deepEqual(
    validateGraph([
      { id: "a", requires: [] },
      { id: "b", requires: ["a"] },
    ]),
    [],
  );
  const missing = validateGraph([{ id: "a", requires: ["x"] }]);
  assert.deepEqual(missing, [{ type: "missing", id: "a", missing: "x" }]);
  assert.match(describeProblem(missing[0]), /x/);
  assert.deepEqual(validateGraph([{ id: "a", requires: ["a"] }]), [
    { type: "cycle", path: ["a", "a"] },
  ]);
  const cycle = validateGraph([
    { id: "a", requires: ["c"] },
    { id: "b", requires: ["a"] },
    { id: "c", requires: ["b"] },
  ]);
  assert.equal(cycle.length, 1);
  assert.equal(cycle[0].type, "cycle");
  assert.deepEqual([...cycle[0].path].sort(), ["a", "a", "b", "c"]);
  assert.deepEqual(
    validateGraph([
      { id: "a", requires: [] },
      { id: "a", requires: [] },
    ]),
    [{ type: "duplicate", id: "a" }],
  );
  assert.equal(validateGraph([{ requires: [] }])[0].type, "id");
});

test("invalid session graphs and unreadable sessions are separate from an empty map", () => {
  const s = start("Python", material, lesson, "Yerel");
  const broken = structuredClone(s);
  broken.nodes[0].requires = ["py.lookup"];
  const loop = buildSessionMap(broken);
  assert.equal(loop.problems[0].type, "cycle");
  const dangling = structuredClone(s);
  dangling.nodes[1].requires = ["py.gone"];
  assert.equal(buildSessionMap(dangling).problems[0].type, "missing");
  const empty = buildSessionMap({ ...s, nodes: [], index: 0 });
  assert.equal(empty.nodes.length, 0);
  assert.deepEqual(empty.problems, []);
  assert.throws(() => buildSessionMap({ goal: "x" }), /okunamadı/);
  assert.throws(() => buildSessionMap(null), /okunamadı/);
});

test("adaptive Python map has the three stable prerequisite nodes", () => {
  const m = buildSessionMap(target());
  assert.deepEqual(
    m.nodes.map((x) => x.id),
    ["py.index", "py.value", "py.lookup"],
  );
  assert.deepEqual(
    m.edges.map((e) => e.from + ">" + e.to),
    ["py.index>py.lookup", "py.value>py.lookup"],
  );
  assert.equal(node(m, "py.lookup").title, "Verilen indeksteki değeri bul");
  assert.equal(node(m, "py.index").title, "İlk konum");
  assert.equal(node(m, "py.value").title, "İndeks ve değer farkı");
  assert.equal(m.stage, 1);
  assert.equal(m.activeId, "py.lookup");
  assert.equal(m.targetId, "py.lookup");
  assert.equal(m.detour, null);
  assert.deepEqual(m.counts, { topics: 3, lessons: 1, records: 1 });
  assert.equal(node(m, "py.index").status, "independent");
  assert.equal(node(m, "py.lookup").status, "untested");
  assert.equal(node(m, "py.lookup").last, null);
  assert.equal(node(m, "py.lookup").reason, "Henüz değerlendirilmedi.");
  assert.equal(node(m, "py.value").status, "untested");
  assert.deepEqual(node(m, "py.lookup").requires, ["py.index", "py.value"]);
  assert.deepEqual(node(m, "py.index").dependents, ["py.lookup"]);
  assert.ok(node(m, "py.index").onPath && node(m, "py.lookup").onPath);
});

test("value distinction is evidence for its own node, helped not independent", () => {
  let s = take(target(), "3", "Sıfırdan sayıram");
  let m = buildSessionMap(s);
  assert.equal(m.activeId, "py.value");
  assert.equal(m.detour.kind, "value");
  assert.equal(node(m, "py.lookup").status, "review");
  assert.equal(node(m, "py.lookup").label, "Tekrar gerekli");
  s = take(s, "36");
  m = buildSessionMap(s);
  assert.equal(node(m, "py.value").status, "helped");
  assert.equal(node(m, "py.value").last.answer, "36");
  assert.equal(m.activeId, null);
  assert.equal(s.adaptive.evidence["py.lookup"].state, "helped");
});

test("lesson exposure is not counted as applied and classic status comes from attempts", () => {
  let s = start("Python", material, lesson, "Yerel");
  for (const a of ["0", "9"]) s = submit(s, a, 80, "");
  assert.equal(s.phase, "predict");
  let m = buildSessionMap(s);
  assert.equal(node(m, "py.index").status, "applied");
  assert.equal(node(m, "py.lookup").status, "review");
  s = submit(s, "son", 80, "");
  assert.equal(s.phase, "teach");
  m = buildSessionMap(s);
  assert.equal(node(m, "py.lookup").status, "review");
  const fresh = start("Python", material, lesson, "Yerel");
  fresh.nodes[1].status = "blue";
  fresh.attempts.push({ id: "py.lookup", phase: "predict", correct: null });
  assert.equal(node(buildSessionMap(fresh), "py.lookup").status, "learning");
  s = submit(s, "36", 80, "");
  s = submit(s, "", 0, "");
  s = submit(s, "0", 90, "");
  m = buildSessionMap(s);
  assert.equal(node(m, "py.index").status, "independent");
  assert.equal(m.stage, 2);
});

test("map prerequisite from the main target works before an error, keeps draft and records help", () => {
  const s = target();
  assert.equal(s.help, false);
  assert.ok(canReviewPrerequisite(s, "py.index"));
  assert.equal(canReviewPrerequisite(s, "py.value"), false);
  assert.equal(canReviewPrerequisite(s, "py.lookup"), false);
  const typed = {
    ...s,
    draft: { answer: "3", reason: "Sıfırdan sayıram", confidence: 70 },
  };
  let r = reviewPrerequisite(typed, "py.index");
  assert.equal(r.phase, "review");
  assert.equal(r.adaptive.original.chosen, true);
  let m = buildSessionMap(r);
  assert.equal(m.activeId, "py.index");
  assert.equal(m.targetId, "py.lookup");
  assert.equal(m.stage, 1);
  assert.equal(m.detour.chosen, true);
  assert.doesNotMatch(m.detour.reason, /karış|yanlış/i);
  assert.ok(m.canReturn);
  r = take(JSON.parse(JSON.stringify(r)), "8");
  assert.equal(r.phase, "teach");
  assert.deepEqual(r.draft, typed.draft);
  assert.equal(r.help, true);
  m = buildSessionMap(r);
  assert.equal(m.activeId, "py.lookup");
  assert.equal(m.detour, null);
  r = take(r, "36", "Sıfırdan iki adım");
  assert.equal(r.attempts.at(-1).help, true);
  assert.equal(r.attempts.at(-1).mastered, false);
  assert.equal(r.adaptive.evidence["py.lookup"].state, "helped");
});

test("leaving a prerequisite returns to the original task with help and draft", () => {
  const typed = {
    ...target(),
    draft: { answer: "3", reason: "Sıfırdan", confidence: 50 },
  };
  const r = reviewPrerequisite(typed, "py.index");
  const back = leaveReview(r);
  assert.equal(back.phase, "teach");
  assert.equal(q(back).prompt, q(typed).prompt);
  assert.deepEqual(back.draft, typed.draft);
  assert.equal(back.help, true);
  assert.equal(back.adaptive.original, undefined);
  assert.equal(leaveReview(typed), typed);
  const zero = take(target(), "3", "İkinci sıradaki sayı");
  assert.equal(q(zero).kind, "zero");
  assert.equal(leaveReview(zero), zero);
  const pending = recordAnswer(r, q(r).id, "8", 50, "");
  assert.equal(leaveReview(pending), pending);
});

test("automatic and voluntary detours use different Plan reasons", () => {
  const zero = take(target(), "3", "İkinci sıradaki sayı");
  let m = buildSessionMap(zero);
  assert.equal(m.detour.kind, "zero");
  assert.equal(m.detour.chosen, false);
  assert.equal(m.canReturn, false);
  const review = take(zero, "1");
  m = buildSessionMap(review);
  assert.equal(m.detour.kind, "review");
  assert.equal(m.detour.chosen, false);
  const assisted = requestHelp(
    submit(take(target(), "36", "Sıfırdan saydım"), "", 0, ""),
  );
  const chosen = buildSessionMap(reviewPrerequisite(assisted, "py.index"));
  assert.equal(chosen.detour.chosen, true);
  assert.notEqual(chosen.detour.reason, m.detour.reason);
});

test("classic prerequisite flow is exposed only where the existing flow allows it", () => {
  let s = start("Python", material, lesson, "Yerel");
  for (const a of ["0", "7", "", "0", "12"]) s = submit(s, a, 80, "");
  assert.equal(s.phase, "practice");
  assert.ok(canReviewPrerequisite(s, "py.index"));
  const r = reviewPrerequisite(s, "py.index");
  const m = buildSessionMap(r);
  assert.equal(m.activeId, "py.index");
  assert.equal(m.targetId, "py.lookup");
  assert.ok(m.canReturn);
  assert.equal(leaveReview(r).phase, "practice");
  const fresh = start("Python", material, lesson, "Yerel");
  assert.equal(canReviewPrerequisite(fresh, "py.index"), false);
});

test("stage index follows the lesson flow and detours stay in Ders", () => {
  assert.deepEqual(
    ["measure", "predict", "teach", "review", "ready", "practice", "done"].map(
      stageIndex,
    ),
    [0, 1, 1, 1, 2, 2, 3],
  );
  const zero = take(target(), "3", "İkinci sıradaki sayı");
  assert.equal(buildSessionMap(zero).stage, 1);
});

test("legacy sessions without adaptive curriculum still build from their nodes", () => {
  const legacy = {
    goal: "Eski",
    source: "x",
    nodes: [{ id: "1", title: "A", status: "purple", requires: [] }],
    attempts: [],
    history: [],
    phase: "done",
    index: 0,
  };
  const m = buildSessionMap(legacy);
  assert.equal(m.nodes[0].status, "untested");
  assert.equal(m.counts.lessons, 1);
  assert.equal(m.stage, 3);
});

test("layout puts prerequisites left of the skills that depend on them", () => {
  const { layoutMap } = require("../app/session-map.mjs");
  const m = buildSessionMap(target());
  const l = layoutMap(m.nodes);
  assert.ok(l.place["py.index"].x < l.place["py.lookup"].x);
  assert.ok(l.place["py.value"].x < l.place["py.lookup"].x);
  assert.equal(l.place["py.index"].x, l.place["py.value"].x);
  assert.notEqual(l.place["py.index"].y, l.place["py.value"].y);
  assert.equal(l.edges.length, 2);
  assert.ok(l.width > 0 && l.height > 0);
  assert.deepEqual(layoutMap([]).edges, []);
});
