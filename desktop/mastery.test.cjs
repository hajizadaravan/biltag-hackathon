const test = require("node:test");
const assert = require("node:assert/strict");
const {
  start,
  lesson,
  material,
  submit,
  recordAnswer,
  resolveAnswer,
  openEvidence,
  resume,
  retry,
  canRetry,
} = require("../app/flow.mjs");
const { buildSessionMap } = require("../app/session-map.mjs");

const rule = "Sıfırdan sayıram";
const begin = () =>
  start("Python", material, lesson, "Yerel", null, { adaptive: true });
const sales = (s) =>
  start("Sales", material, [{ ...lesson[1], requires: [] }], "Yerel", s);
const record = (s, confidence = 90, reason = rule) =>
  recordAnswer(
    s,
    s.adaptive.question.id,
    s.adaptive.question.key,
    confidence,
    reason,
  );
const solve = (s, ...args) =>
  resolveAnswer(record(s, ...args), s.adaptive.question.id);
const practice = () =>
  submit(solve(solve(begin(), 90, "İndeks sıfırdan başlar")), "", 0, "");
const classic = () =>
  ["0", "7", ""].reduce(
    (s, a) => submit(s, a, 90, ""),
    start("Python", material, lesson, "Yerel"),
  );

test("adaptive guess awaiting verification cannot transfer to sales", () => {
  const s = solve(practice(), 0, "tahmin ettim");
  assert.equal(s.attempts.at(-1).answer, "32");
  assert.equal(s.attempts.at(-1).mastered, false);
  assert.equal(s.adaptive.question.kind, "check");
  assert.equal(sales(s).nodes[0].priorGoal, undefined);
  const verified = solve(s);
  assert.equal(verified.attempts.at(-1).mastered, true);
  const next = sales(verified).nodes[0];
  assert.equal(next.priorGoal, "Python");
  assert.ok(!verified.attempts.some((a) => a.prompt === next.measure));
});

test("a saved pending answer must be resolved before it can transfer", () => {
  const s = JSON.parse(JSON.stringify(record(practice())));
  assert.ok(s.adaptive.pending);
  assert.equal(sales(s).nodes[0].priorGoal, undefined);
  assert.equal(
    sales(resolveAnswer(s, s.adaptive.pending)).nodes[0].priorGoal,
    "Python",
  );
});

for (const [confidence, reason] of [
  [10, rule],
  [90, "tahmin ettim"],
  [90, "Əmin deyiləm"],
  [90, "I guessed"],
]) {
  test(
    "second uncertain adaptive check finishes without credit: " + reason,
    () => {
      const s = solve(solve(practice(), 10), confidence, reason);
      assert.equal(s.phase, "done");
      assert.equal(s.attempts.at(-1).correct, true);
      assert.equal(s.attempts.at(-1).mastered, false);
      assert.equal(s.adaptive.evidence["py.lookup"].needsCheck, true);
      assert.equal(buildSessionMap(s).nodes.at(-1).status, "check");
      assert.equal(sales(s).nodes[0].priorGoal, undefined);
    },
  );
}

test("opening evidence before adaptive measure or teaching survives resume as help", () => {
  for (const s of [begin(), solve(begin())]) {
    s.draft = { answer: s.adaptive.question.key, reason: rule, confidence: 85 };
    const restored = resume(sales(openEvidence(s)), 0);
    assert.deepEqual(restored.draft, s.draft);
    const last = solve(restored).attempts.at(-1);
    assert.equal(last.help, true);
    assert.equal(last.mastered, false);
  }
});

test("source-assisted classic diagnostic cannot skip instruction", () => {
  const s = submit(
    openEvidence(start("Python", material, lesson, "Yerel")),
    "0",
    90,
    "",
  );
  assert.equal(s.attempts[0].help, true);
  assert.equal(s.help, false);
  assert.equal(submit(s, "7", 90, "").phase, "predict");
});

test("classic guesses show a check on the map and permit fresh verification", () => {
  const s = submit(submit(classic(), "0", 10, ""), "32", 90, "Təxmin edirəm");
  assert.equal(s.phase, "done");
  assert.deepEqual(
    s.nodes.map((n) => n.status),
    ["yellow", "yellow"],
  );
  assert.deepEqual(
    buildSessionMap(s).nodes.map((n) => n.status),
    ["check", "check"],
  );
  assert.equal(sales(s).nodes[0].priorGoal, undefined);
  assert.equal(canRetry(s, 1), true);
  const check = retry(s, 1);
  assert.notEqual(check.nodes[1].practice, lesson[1].practice);
  const verified = submit(check, check.nodes[1].practiceKey, 90, rule);
  assert.equal(verified.nodes[1].status, "purple");
  assert.equal(sales(verified).nodes[0].priorGoal, "Python");
});

test("a later error supersedes a previously independent solution", () => {
  const first = submit(submit(classic(), "0", 90, ""), "32", 90, "");
  const later = submit(sales(first), "wrong", 90, "");
  assert.equal(later.attempts[0].correct, false);
  const next = start("Finance", material, lesson, "Yerel", later);
  assert.equal(next.nodes[1].priorGoal, undefined);
  assert.equal(next.nodes[0].priorGoal, "Python");
});

test("legacy adaptive evidence with missing or explicit false mastery cannot transfer", () => {
  for (const result of [undefined, false]) {
    const s = solve(practice());
    s.attempts.at(-1).mastered = result;
    assert.equal(sales(s).nodes[0].priorGoal, undefined);
  }
});

test("classic recall practice never establishes transfer", () => {
  const n = { ...lesson[1], requires: [], recall: true };
  let s = start("Recall", material, [n], "Yerel");
  for (const a of ["7", "", "32"]) s = submit(s, a, 90, "");
  assert.equal(s.nodes[0].status, "recalled");
  assert.equal(s.attempts.at(-1).mastered, false);
  assert.equal(sales(s).nodes[0].priorGoal, undefined);
});

test("answer quality, uncertainty and task eligibility are distinct", () => {
  const { evaluateEvidence } = require("./mastery.cjs");
  const input = {
    correct: true,
    confidence: 36,
    reason: rule,
    help: false,
    repeated: false,
    eligible: true,
  };
  assert.deepEqual(evaluateEvidence(input), {
    uncertain: false,
    independent: true,
    mastered: true,
  });
  assert.deepEqual(evaluateEvidence({ ...input, eligible: false }), {
    uncertain: false,
    independent: true,
    mastered: false,
  });
  for (const change of [{ help: true }, { repeated: true }, { correct: false }])
    assert.deepEqual(evaluateEvidence({ ...input, ...change }), {
      uncertain: false,
      independent: false,
      mastered: false,
    });
  for (const change of [
    { confidence: 35 },
    { confidence: undefined },
    ...[
      "TƏXMİN EDİRƏM",
      "Əmin deyiləm",
      "Bilmirəm",
      "tahmin ettim",
      "EMİN DEĞİLİM",
      "Bilmiyorum",
      "emin degilim",
      "I guessed",
      "I’m not sure",
      "Just a guess",
    ].map((reason) => ({ reason })),
  ]) {
    assert.deepEqual(evaluateEvidence({ ...input, ...change }), {
      uncertain: true,
      independent: false,
      mastered: false,
    });
  }
});

test("ineligible and pending attempts never store an independent award", () => {
  for (const attempt of [
    classic().attempts[0],
    record(practice()).attempts.at(-1),
    solve(practice(), 90, "").attempts.at(-1),
    submit(
      { ...classic(), nodes: [{ ...lesson[0], recall: true }] },
      "0",
      90,
      rule,
    ).attempts.at(-1),
  ]) {
    assert.equal(attempt.mastered, false);
    assert.equal(attempt.independent, false);
  }
});

test("a repeated classic practice needs a genuinely unused retry", () => {
  const first = submit(submit(classic(), "0", 90, ""), "32", 90, "");
  let s = sales(first);
  assert.equal(s.nodes[0].priorGoal, "Python");
  s = submit(s, s.nodes[0].measureKey, 90, "");
  s = submit(s, "", 90, "");
  s = submit(s, s.nodes[0].practiceKey, 90, "");
  assert.equal(s.attempts.at(-1).repeated, true);
  assert.equal(s.attempts.at(-1).mastered, false);
  assert.equal(s.nodes[0].status, "yellow");
  assert.equal(retry(s, 0).nodes[0].practiceKey, "1");
});

test("the timestamp of a resumed lesson overrides its earlier course ordinal", () => {
  const old = classic();
  const later = start("Lists", material, lesson, "Yerel", old);
  const solved = ["0", "7", "", "0", "32"].reduce(
    (s, a) => submit(s, a, 90, ""),
    later,
  );
  const resumed = submit(
    submit(resume(solved, 0), "0", 90, ""),
    "wrong",
    90,
    "",
  );
  resumed.attempts.at(-1).time = solved.attempts.at(-1).time + 100;
  assert.equal(sales(resumed).nodes[0].priorGoal, undefined);
});

test("a legacy positive flag cannot override a guess or verification step", () => {
  for (const attemptChange of [
    { confidence: 10 },
    { reason: "Təxmin etdim" },
    { repeated: true },
    { next: { step: "check" } },
    { uncertain: true },
  ]) {
    const s = solve(practice());
    Object.assign(s.attempts.at(-1), attemptChange);
    assert.equal(sales(s).nodes[0].priorGoal, undefined);
    assert.equal(buildSessionMap(s).nodes.at(-1).status, "check");
  }
});

test("a later confirmed sales diagnostic preserves a fresh check after Python practice", () => {
  const { analysisLesson, analysisMaterial } = require("../app/analysis.mjs");
  const first = submit(submit(classic(), "0", 90, ""), "32", 90, "");
  const beginSales = (old) =>
    start("Sales", analysisMaterial, analysisLesson, "Yerel", old);
  const s = submit(submit(beginSales(first), "20", 50, ""), "0", 50, "");
  const next = beginSales(s);
  assert.equal(next.nodes[0].measure, analysisLesson[0].alternatives[0].text);
  assert.equal(next.nodes[0].measureKey, "72");
  assert.equal(next.nodes[0].alternatives.length, 1);
  assert.equal(next.nodes[1].measureKey, "24");
  assert.equal(submit(submit(next, "72", 50, ""), "24", 50, "").phase, "ready");
});

test("a classic diagnostic cannot reappear as adaptive independent practice", () => {
  const first = submit(submit(classic(), "0", 90, ""), "32", 90, "");
  const later = submit(sales(first), "16", 90, "");
  assert.equal(later.nodes[0].measure, lesson[1].alternatives[0].text);
  const s = start("Python", material, lesson, "Yerel", later, {
    adaptive: true,
  });
  const next = submit(solve(solve(s)), "", 0, "");
  assert.equal(next.phase, "practice");
  assert.equal(next.adaptive.question.key, "1");
});

test("a paused adaptive practice cannot earn credit for another lesson's completed prompt", () => {
  const paused = practice();
  const second = start("Lists", material, lesson, "Yerel", paused);
  const finished = ["0", "7", "", "0", "32"].reduce(
    (s, a) => submit(s, a, 90, ""),
    second,
  );
  const resumed = solve(resume(finished, 0));
  assert.equal(resumed.attempts.at(-1).repeated, true);
  assert.equal(resumed.attempts.at(-1).mastered, false);
  assert.equal(resumed.adaptive.question.kind, "check");
  assert.notEqual(
    resumed.adaptive.question.prompt,
    paused.adaptive.question.prompt,
  );
});

test("a paused source-assisted practice cannot be recycled as fresh in another goal", () => {
  const paused = openEvidence(practice());
  const repeated = ["0", "7", "", "0", "32"].reduce(
    (s, a) => submit(s, a, 90, ""),
    start("Lists", material, lesson, "Yerel", paused),
  );
  assert.equal(repeated.attempts.at(-1).repeated, true);
  assert.equal(repeated.attempts.at(-1).mastered, false);
  const next = start("Python", material, lesson, "Yerel", paused, { adaptive: true });
  const fresh = submit(solve(solve(next)), "", 0, "");
  assert.notEqual(fresh.adaptive.question.prompt, paused.adaptive.question.prompt);
  assert.equal(solve(fresh).attempts.at(-1).mastered, true);
});
