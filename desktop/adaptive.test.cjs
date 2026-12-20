const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  start,
  lesson,
  material,
  recordAnswer,
  resolveAnswer,
  submit,
  requestHelp,
  openEvidence,
  resume,
} = require("../app/flow.mjs");
const begin = (old) =>
  start("Python", material, lesson, "Yerel", old, { adaptive: true });
const q = (s) => s.adaptive.question;
const record = (s, a, r = "", c = 80) => recordAnswer(s, q(s).id, a, c, r);
const take = (s, ...args) => resolveAnswer(record(s, ...args), q(s).id);
const target = () => take(begin(), "0", "İndeks sıfırdan başlar");
const practice = (s) => submit(s, "", 0, "");
const state = (s, key = "py.lookup") => s.adaptive.evidence[key];
test("opt-in only, no direct bypass", () => {
  assert.equal(start("Python", material, lesson, "Yerel").adaptive, undefined);
  assert.equal(
    start("Python", material, [lesson[0]], "Yerel", null, { adaptive: true })
      .adaptive,
    undefined,
  );
  const s = begin();
  assert.equal(state(s).state, "untested");
  assert.equal(submit(s, "0", 80, ""), s);
});
test("ordinal confusion gets a value probe then fresh independent work", () => {
  let s = target();
  assert.match(q(s).prompt, /12, 24, 36, 48/);
  s = take(s, "3", "Sıfırdan sayıram");
  assert.match(q(s).prompt, /üçüncü.*değer/i);
  assert.equal(s.help, true);
  s = take(s, "36");
  assert.equal(s.phase, "ready");
  assert.match(s.adaptive.message, /3.*2.*36/);
  assert.equal(state(s).state, "helped");
  s = practice(s);
  assert.equal(s.help, false);
  assert.equal(s.support, undefined);
  assert.doesNotMatch(q(s).prompt, /36/);
  s = take(s, "32", "Sıfırdan üç adım ilerledim");
  assert.equal(s.phase, "done");
  assert.equal(state(s).state, "independent");
  assert.equal(state(s).helped, 1);
  assert.equal(state(s).independent, 1);
});
for (const reason of [
  "İkinci sıradaki sayı",
  "İkinci yerdədir",
  "2-ci element",
])
  test("checks prerequisite and restores draft " + reason, () => {
    let s = take(target(), "3", reason);
    assert.equal(q(s).kind, "zero");
    assert.equal(s.index, 0);
    assert.equal(s.help, false);
    s = take(s, "1");
    assert.equal(s.phase, "review");
    assert.equal(s.help, true);
    s = take(JSON.parse(JSON.stringify(s)), "8");
    assert.equal(s.phase, "teach");
    assert.equal(s.index, 1);
    assert.deepEqual(s.draft, { answer: "3", reason, confidence: 80 });
    assert.equal(s.help, true);
    assert.match(q(s).prompt, /12, 24/);
    s = take(s, "36");
    assert.equal(s.phase, "ready");
    assert.equal(q(practice(s)).skill, "py.lookup");
  });
test("successful zero check returns without review, repeated error avoids probe loop", () => {
  let s = take(take(target(), "3", "ikinci"), "0");
  assert.equal(s.phase, "teach");
  assert.equal(q(s).kind, "task");
  s = take(s, "3", "ikinci");
  assert.equal(q(s).kind, "task");
  assert.ok(s.help);
});
test("unclear correct or low confidence gets one fresh check, no partial credit", () => {
  for (const [reason, c] of [
    ["", 90],
    ["belki", 80],
    ["Sıfırdan başladım", 15],
  ]) {
    let s = take(target(), "36", reason, c);
    assert.equal(q(s).kind, "check");
    assert.equal(state(s).state, "recheck");
    assert.equal(state(s).independent, 0);
    s = take(s, q(s).key);
    assert.equal(s.phase, "ready");
  }
  let s = take(target(), "3");
  assert.equal(q(s).kind, "zero");
  assert.equal(state(take(s, "0")).independent, 0);
});
test("aided practice always changes example, clearing aid and draft", () => {
  for (const aid of [openEvidence, requestHelp]) {
    let s = practice(take(target(), "36", "Sıfırdan saydım"));
    const original = q(s).prompt;
    s = take(aid(s), "32");
    assert.equal(s.phase, "practice");
    assert.equal(s.help, false);
    assert.equal(s.support, undefined);
    assert.equal(s.draft, undefined);
    assert.notEqual(q(s).prompt, original);
    assert.equal(s.attempts.at(-1).help, true);
    s = take(s, q(s).key, "Sıfırdan saydım");
    assert.equal(s.phase, "done");
  }
});
test("saved pending answer is idempotent, survives resume and provider failure", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "biltag-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = require("./store.cjs").createStore(dir);
  const s = target(),
    id = q(s).id;
  const pending = record(s, "3", "üç olduğunu düşündüm");
  store.save(pending);
  const saved = resume(begin(store.load()), 0);
  assert.equal(saved.adaptive.pending, id);
  assert.equal(record(saved, "4"), saved);
  assert.equal(requestHelp(saved), saved);
  const { suggest } = require("./adaptive.cjs");
  await assert.rejects(
    suggest("Ollama", saved, id, async () => {
      throw Error("offline");
    }),
    /offline/,
  );
  const suggestion = await suggest(
    "Ollama",
    saved,
    id,
    async (model, policy, input) => {
      assert.equal(JSON.parse(input).answer, "3");
      return JSON.stringify({
        step: "value",
        skill: "py.lookup",
        reason: "Sıra ile değer karışmış.",
      });
    },
  );
  const next = resolveAnswer(saved, id, suggestion);
  assert.equal(q(next).kind, "value");
  assert.equal(next.attempts.length, 2);
  assert.equal(next.attempts.at(-1).next.step, "value");
  assert.equal(resolveAnswer(next, id), next);
  assert.equal(recordAnswer(next, id, "4", 50, ""), next);
  assert.equal(resolveAnswer(saved, id, "bad"), saved);
  assert.equal(q(resolveAnswer(saved, id)).kind, "zero");
});
test("rejects stale or invalid model decisions", async () => {
  const { suggest } = require("./adaptive.cjs");
  let s = record(target(), "3", "ikinci");
  const id = q(s).id;
  const valid = await suggest("Ollama", s, id, async () =>
    JSON.stringify({
      step: "zero",
      skill: "py.index",
      reason: "Konumu kontrol et.",
    }),
  );
  for (const bad of [
    { step: "advance" },
    { skill: "py.lookup" },
    { sessionId: "x" },
    { id: "x" },
    { phase: "practice" },
    { correct: true },
    { reason: "" },
  ]) {
    assert.equal(resolveAnswer(s, id, { ...valid, ...bad }), s);
  }
  await assert.rejects(
    suggest("Ollama", s, id, async () =>
      JSON.stringify({ step: "advance", skill: "py.lookup", reason: "ok" }),
    ),
  );
});
test("index weakness retains a separate outstanding check after lookup practice", () => {
  let s = take(take(take(target(), "3", "ikinci"), "1"), "8");
  assert.equal(state(s, "py.index").needsCheck, true);
  s = practice(take(s, "36"));
  s = take(s, "32", "Sıfırdan ilerledim");
  assert.equal(s.index, 0);
  assert.equal(state(s, "py.index").state, "helped");
  s = take(s, "0", "İlk indeks sıfır");
  assert.equal(s.phase, "done");
  assert.equal(state(s, "py.index").helped, 1);
  assert.equal(state(s, "py.index").needsCheck, false);
});
test("prior successful examples and all previously aided examples are avoided", () => {
  let s = practice(take(target(), "36", "Sıfırdan saydım"));
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    assert.ok(!seen.has(q(s).prompt));
    seen.add(q(s).prompt);
    s = take(requestHelp(s), q(s).key);
    assert.equal(s.attempts.at(-1).next.skill, "py.lookup");
  }
  s = take(s, q(s).key, "Sıfırdan saydım");
  seen.add(s.attempts.at(-1).prompt);
  s = practice(
    take(take(begin(s), "0", "İlk indeks sıfır"), "36", "Sıfırdan saydım"),
  );
  assert.ok(!seen.has(q(s).prompt));
});
test("weak index and low-confidence checks use a different frame then target the error", () => {
  let s = take(begin(), "1");
  assert.equal(q(s).kind, "check");
  s = take(s, "0");
  assert.equal(s.help, true);
  assert.equal(q(s).kind, "check");
  s = take(s, q(s).key);
  assert.equal(s.phase, "teach");
  assert.equal(state(s, "py.index").state, "helped");
});
test("wrong practice answer with clear rule gets help, then a fresh example", () => {
  let s = practice(take(target(), "36", "Sıfırdan saydım"));
  s = take(s, "23", "Sıfırdan saydım");
  assert.ok(s.help);
  s = take(s, "32");
  assert.equal(q(s).key, "16");
  assert.equal(state(s).usedHelp, true);
  assert.equal(s.help, false);
});
test("invalid extra model metadata cannot override context", async () => {
  const { suggest } = require("./adaptive.cjs");
  const s = record(target(), "3", "ikinci");
  await assert.rejects(
    suggest("Ollama", s, q(s).id, async () =>
      JSON.stringify({
        step: "zero",
        skill: "py.index",
        reason: "test",
        phase: "practice",
      }),
    ),
  );
});
test("practice detour returns to practice and cannot promote the retried item", () => {
  let s = practice(take(target(), "36", "Sıfırdan saydım"));
  const id = q(s).id;
  s = take(s, "40", "ikinci");
  assert.equal(q(s).kind, "zero");
  s = take(s, "0");
  assert.equal(s.phase, "practice");
  assert.notEqual(q(s).id, id);
  assert.equal(s.draft.answer, "40");
  assert.equal(s.help, true);
  s = take(s, "32");
  assert.equal(q(s).key, "16");
  assert.equal(state(s).needsCheck, true);
});
test("second position phrased as an ordinal and doubt override a surface rule match", () => {
  assert.equal(q(take(target(), "3", "2. öğe")).kind, "zero");
  assert.equal(
    q(take(target(), "36", "Emin değilim, sıfırdan başladım")).kind,
    "check",
  );
});
test("an explicit guess cannot be upgraded by a suggestion", async () => {
  const { suggest } = require("./adaptive.cjs");
  const s = record(target(), "3", "sanırım üç");
  await assert.rejects(
    suggest("Ollama", s, q(s).id, async () =>
      JSON.stringify({ step: "value", skill: "py.lookup", reason: "Sıra." }),
    ),
  );
  assert.equal(q(resolveAnswer(s, q(s).id)).kind, "zero");
});
test("correct sales value with the wrong ordinal must be checked before mastery", () => {
  const s = practice(take(target(), "36", "Üçüncü öğe"));
  const checked = take(s, "32", "Üçüncü öğeyi aldım", 95);
  assert.equal(checked.phase, "practice");
  assert.equal(q(checked).kind, "check");
  assert.equal(checked.attempts.at(-1).mastered, false);
  assert.equal(state(checked).state, "recheck");
  assert.equal(take(s, "32", "Dördüncü öğeyi aldım").phase, "done");
  const coached = take(checked, "16", "İkinci öğe");
  assert.equal(coached.help, true);
  assert.equal(coached.attempts.at(-1).mastered, false);
});
test("negated ordinals and reverse index questions use the actual position", () => {
  const ready = take(target(), "36", "İkinci değil, üçüncü öğe");
  assert.equal(ready.phase, "ready");
  const afterHint = take(requestHelp(practice(ready)), "32");
  const reverse = take(requestHelp(afterHint), "16");
  assert.equal(q(reverse).key, "1");
  assert.equal(take(reverse, "1", "İkinci öğe").phase, "done");
  assert.equal(q(take(reverse, "1", "Üçüncü öğe")).kind, "check");
});
for (const reason of [
  "Dördüncü sırada değil, üçüncü öğe",
  "4. öğe değil, üçüncü öğe",
]) {
  test("negated position does not contradict the target — " + reason, () => {
    const s = take(target(), "36", reason);
    assert.equal(s.phase, "ready");
    assert.equal(s.attempts.at(-1).mastered, true);
  });
}
for (const reason of [
  "4 - cü öğeyi aldım, sıfırdan saydım",
  "Dördüncü sırada değilse üçüncü öğe",
]) {
  test("conflicting position still needs verification — " + reason, () => {
    const s = take(target(), "36", reason);
    assert.equal(s.phase, "teach");
    assert.equal(q(s).kind, "check");
    assert.equal(s.attempts.at(-1).mastered, false);
  });
}
test("deliberate prerequisite review preserves assisted draft and rejects stale submissions", () => {
  const { reviewPrerequisite } = require("../app/flow.mjs");
  const s = requestHelp(
    practice(take(target(), "36", "Sıfırdan iki adım ilerledim")),
  );
  s.draft = { answer: "32", reason: "dört", confidence: 70 };
  const review = reviewPrerequisite(s, "py.index");
  assert.equal(review.phase, "review");
  assert.notEqual(q(review).id, q(s).id);
  assert.equal(recordAnswer(review, q(s).id, "32", 70, ""), review);
  const back = take(review, "8");
  assert.deepEqual(back.draft, s.draft);
  assert.equal(back.help, true);
  assert.equal(q(back).prompt, q(s).prompt);
  assert.equal(reviewPrerequisite(s, "py.lookup"), s);
  const pending = record(s, "32");
  assert.equal(reviewPrerequisite(pending, "py.index"), pending);
});
