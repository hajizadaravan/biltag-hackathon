"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { formulas } = require("../desktop/formulas.cjs");

const source = "Gelir = fiyat × adet\nKâr = Gelir - gider";

test("turns Turkish formula lines into standard lesson nodes", () => {
  const nodes = formulas(source);

  assert.equal(nodes.length, 2);
  assert.equal(typeof nodes[0].id, "string");
  assert.deepEqual(nodes[0].requires, []);
  assert.deepEqual(nodes[1].requires, [nodes[0].id]);
  assert.equal(nodes[0].quote, "Gelir = fiyat × adet");
  assert.equal(nodes[1].quote, "Kâr = Gelir - gider");

  const keys = nodes.flatMap(({ measureKey, key, practiceKey }) => [
    measureKey,
    key,
    practiceKey,
  ]);
  assert.equal(keys.length, 6);
  assert.ok(keys.every((k) => typeof k === "string" && /^-?\d+$/.test(k)));
  for (const n of nodes)
    assert.equal(new Set([n.measureKey, n.key, n.practiceKey]).size, 3);

  const questions = nodes.flatMap(
    ({ measure, predict, question, practice }) => [
      measure,
      predict,
      question,
      practice,
    ],
  );
  assert.ok(
    questions.every(
      (question) => typeof question === "string" && question.trim(),
    ),
  );
  assert.equal(new Set(questions).size, questions.length);
});

test("rejects empty input", () => {
  for (const input of ["", "  \n\t  "]) {
    assert.throws(() => formulas(input));
  }
});

test("rejects code-like lines", () => {
  assert.throws(() =>
    formulas("Gelir = fiyat × adet\nconst kâr = gelir - gider"),
  );
});

test("rejects duplicate formulas", () => {
  assert.throws(() => formulas("Gelir = fiyat × adet\nGelir = fiyat × adet"));
});

test("rejects circular dependencies", () => {
  assert.throws(() => formulas("A = B + fiyat\nB = A - adet"));
});

test("rejects more than six formulas", () => {
  assert.throws(() =>
    formulas(
      [
        "A = 1",
        "B = A + fiyat",
        "C = B + fiyat",
        "D = C + fiyat",
        "E = D + fiyat",
        "F = E + fiyat",
        "G = F + fiyat",
      ].join("\n"),
    ),
  );
});
