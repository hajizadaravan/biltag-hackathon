const test = require("node:test"),
  assert = require("node:assert/strict");
const { apple } = require("./apple.cjs");
test("Apple enforces input budget before inference", async () => {
  await assert.rejects(apple("a", "x".repeat(4001)), /4000/);
  await assert.rejects(apple("a".repeat(201), "text"), /200/);
});
const { build } = require("./apple.cjs");
const { start, submit } = require("../app/flow.mjs");
const quotes = [
  "Kökler topraktan su ve mineral alır.",
  "Yapraklar güneş ışığından enerji alır.",
];
const source = quotes.join(" ");
const result = {
  supported: true,
  topics: quotes.map((quote) => ({
    quote,
    terms: ["topraktan", "güneş", "kökler"],
  })),
};
test("rejects unsupported goals, repeated or invented quotes", () => {
  for (const data of [
    null,
    { ...result, supported: false },
    { ...result, topics: [result.topics[0], result.topics[0]] },
  ])
    assert.throws(() => build(data, source));
  assert.throws(() => build(result, "unrelated"));
});
test("all recall answers reconstruct the original quote and do not grant mastery", () => {
  const nodes = build(result, source).map((n) => ({ ...n, recall: true }));
  for (const n of nodes) {
    assert.equal(new Set([n.key, n.measureKey, n.practiceKey]).size, 3);
    for (const [q, k] of [
      [n.measure, n.measureKey],
      [n.question, n.key],
      [n.practice, n.practiceKey],
    ])
      assert.equal(
        q.split("\n").slice(1).join("\n").replace("_____", k),
        n.quote,
      );
  }
  let s = start("Bitkiler", source, nodes, "Apple");
  for (const answer of [
    ...nodes.map((n) => n.measureKey),
    "",
    ...nodes.map((n) => n.practiceKey),
  ])
    s = submit(s, answer.toLocaleUpperCase("tr"), 80, "");
  assert.equal(s.phase, "done");
  assert.ok(s.nodes.every((n) => n.status === "recalled"));
});
test("Apple accepts a single supported topic", () => {
  assert.equal(build({...result,topics:result.topics.slice(0,1)},source).length,1);
});
