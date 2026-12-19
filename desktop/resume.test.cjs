const test = require("node:test"),
  a = require("node:assert/strict");
const { start, submit, lesson, material, resume } = require("../app/flow.mjs");

function unfinished(goal, model, phase, index, help, attempts, draft) {
  const s = start(goal, material, lesson, model);
  s.phase = phase;
  s.index = index;
  s.help = help;
  s.attempts = attempts;
  if (draft) s.draft = draft;
  return s;
}

test("resume restores either unfinished course without nesting or duplicating history", () => {
  const first = unfinished(
    "Python",
    "Local A",
    "teach",
    0,
    true,
    [
      { id: lesson[0].id, phase: "measure", answer: "wrong", correct: false },
      { id: lesson[0].id, phase: "predict", answer: "left", correct: null },
    ],
    { answer: "8", reason: "Başlangıcı düşündüm", confidence: 65 },
  );
  const second = unfinished("Diziler", "Local B", "practice", 1, false, [
    { id: lesson[1].id, phase: "practice", answer: "32", correct: true },
  ]);
  const middle = start(second.goal, material, lesson, second.model, first);
  Object.assign(middle, {
    phase: second.phase,
    index: second.index,
    attempts: second.attempts,
  });
  const current = start(
    "Şimdiki hedef",
    material,
    lesson,
    "Current model",
    middle,
  );

  const restoredFirst = resume(current, 0);
  a.equal(restoredFirst.phase, "teach");
  a.equal(restoredFirst.index, 0);
  a.equal(restoredFirst.help, true);
  a.deepEqual(restoredFirst.attempts, first.attempts);
  a.deepEqual(restoredFirst.draft, {
    answer: "8",
    reason: "Başlangıcı düşündüm",
    confidence: 65,
  });
  a.equal(restoredFirst.model, "Current model");
  a.equal(restoredFirst.history.length, 2);
  a.equal("history" in restoredFirst.history[0], false);

  const restoredSecond = resume(current, 1);
  a.equal(restoredSecond.phase, "practice");
  a.equal(restoredSecond.index, 1);
  a.equal(restoredSecond.help, false);
  a.deepEqual(restoredSecond.attempts, second.attempts);
  a.equal(restoredSecond.model, "Current model");
  a.equal(restoredSecond.history.length, 2);
  a.equal("history" in restoredSecond.history[1], false);

  const repeated = resume(restoredFirst, 1);
  a.equal(repeated.history.length, 2);
  a.deepEqual(
    repeated.history.map((course) => course.goal),
    ["Python", "Diziler"],
  );
});

test("resume rejects an invalid history index", () => {
  const current = start("Python", material, lesson, "Local");
  a.throws(() => resume(current, 0), /devam noktası/);
  a.throws(() => resume(current, -1), /devam noktası/);
});

test("resume rejects a legacy archived course without a phase", () => {
  const current = start("Python", material, lesson, "Local");
  current.history.push({
    goal: "Old",
    source: material,
    nodes: lesson,
    attempts: [],
  });
  a.throws(() => resume(current, 0), /devam noktası/);
});
