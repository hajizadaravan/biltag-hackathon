const test = require("node:test"),
  assert = require("node:assert/strict");
const { generate } = require("./generate.cjs");
test("compound practice uses primitive quantities and respects dependency order", async () => {
  const [first, second] = await generate(
    "Formula",
    "Kâr",
    "Kâr = Gelir - gider\nGelir = fiyat × adet",
  );
  assert.equal(first.title, "Gelir");
  assert.deepEqual(second.requires, [first.id]);
  const values = Object.fromEntries(
    [...second.practice.matchAll(/(\p{L}+) = (\d+)/gu)].map(([, name, n]) => [
      name,
      Number(n),
    ]),
  );
  assert.equal(
    Number(second.practiceKey),
    values.fiyat * values.adet - values.gider,
  );
  assert.ok(!second.practice.includes("Gelir"));
});
test("sum with repeated variable gives one input", async () => {
  const [node] = await generate("Formula", "Çift", "Çift = sayı + sayı");
  assert.equal(Number(node.key), 2 * Number(node.question.match(/\d+/)[0]));
});
