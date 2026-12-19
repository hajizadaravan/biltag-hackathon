"use strict";

const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const path = require("node:path");
const test = require("node:test");
const { similar } = require("./similarity.cjs");

const photosynthesis = Object.freeze({
  title: "IŞIK ŞİDDETİ",
  quote: "Işık şiddeti fotosentez hızını artırır.",
  recall: true,
});
const related = Object.freeze({
  title: "Fotosentez ve ışık şiddeti",
  quote: "Işık şiddeti yükseldikçe fotosentez hızlanır.",
});
const unrelated = {
  title: "Bileşik faiz",
  quote: "Faiz oranı yükseldikçe toplam borç artar.",
};

function mockHelper(t, respond) {
  return t.mock.method(childProcess, "execFile", (file, args, options, done) => ({
    stdin: {
      on() {},
      end(input) {
        queueMicrotask(() => respond({ file, args, options, input }, done));
      },
    },
  }));
}

function missingHelper(t) {
  return mockHelper(t, (_, done) => done(new Error("ENOENT")));
}

test("lexical fallback matches Turkish casing and preserves original indexes", async (t) => {
  missingHelper(t);
  const items = Object.freeze([unrelated, photosynthesis, related]);
  const matches = await similar(items, 1);
  assert.deepEqual(matches.map(({ index, method }) => ({ index, method })), [
    { index: 2, method: "lexical" },
  ]);
  assert.ok(matches[0].score > 0 && matches[0].score <= 1);
  assert.equal(items[1].recall, true);
});

test("lexical fallback rejects generic wording and a single ambiguous term", async (t) => {
  missingHelper(t);
  const items = [
    { title: "Hücre", quote: "Hücre bir zar ve çekirdek içerir." },
    { title: "Hücre", quote: "Hücre bir tablo ve formül içerir." },
    { title: "Bir örnek", quote: "Bu bir örnek, ve bu da bir örnek." },
  ];
  assert.deepEqual(await similar(items, 0), []);
  assert.deepEqual(await similar(items, 2), []);
});

test("returns at most four matches in descending score order", async (t) => {
  missingHelper(t);
  const items = [photosynthesis, related, ...Array(5).fill(photosynthesis)];
  const matches = await similar(items, 0);
  assert.deepEqual(matches.map(({ index }) => index), [2, 3, 4, 5]);
  assert.deepEqual(matches.map(({ score }) => score), [1, 1, 1, 1]);
});

test("invalid and empty selections do not start a helper", async (t) => {
  const helper = missingHelper(t);
  for (const [items, index] of [
    [null, 0], [[], 0], [[photosynthesis], -1], [[photosynthesis], 0.5],
    [[photosynthesis], "0"], [[photosynthesis], 1], [[null], 0], [[photosynthesis], 0],
  ]) {
    assert.deepEqual(await similar(items, index), []);
  }
  assert.equal(helper.mock.callCount(), 0);
});

test("limits field lengths and examines a bounded recent window", async (t) => {
  missingHelper(t);
  const items = [photosynthesis, related, ...Array(180).fill(unrelated), related];
  Object.defineProperty(items, 1, {
    get() { assert.fail("read outside the recent candidate window"); },
  });
  assert.deepEqual((await similar(items, 0)).map(({ index }) => index), [items.length - 1]);

  const title = "a".repeat(160) + " Işık şiddeti";
  const quote = " ".repeat(480) + photosynthesis.quote;
  assert.deepEqual(await similar([photosynthesis, { title, quote }], 0), []);
});

test("uses strong native scores and falls back for missing vectors", {
  skip: process.platform !== "darwin",
}, async (t) => {
  const helper = mockHelper(t, ({ file, args, options, input }, done) => {
    assert.equal(file, path.resolve(__dirname, "../bin/similarity"));
    assert.deepEqual(args, []);
    assert.equal(options.timeout, 2500);
    assert.equal(JSON.parse(input).source.title, photosynthesis.title);
    assert.equal(JSON.parse(input).source.recall, undefined);
    done(null, JSON.stringify([
      { score: 0.95, method: "nl-word" },
      { score: 0.89, method: "nl-sentence" },
      null,
      { score: 0.1, method: "nl-sentence" },
    ]));
  });
  const lexical = { title: "Işık şiddeti ve yaprak", quote: "Işık şiddeti fotosentez değiştirir." };
  const matches = await similar([photosynthesis, related, lexical, unrelated, unrelated], 0);
  assert.deepEqual(matches.map(({ index, method }) => ({ index, method })), [
    { index: 4, method: "nl-word" },
    { index: 3, method: "nl-sentence" },
    { index: 2, method: "lexical" },
  ]);
  assert.equal(helper.mock.callCount(), 1);
});

test("invalid helper JSON falls back to lexical matching", {
  skip: process.platform !== "darwin",
}, async (t) => {
  mockHelper(t, (_, done) => done(null, "{truncated"));
  const matches = await similar([photosynthesis, related], 0);
  assert.deepEqual(matches.map(({ method }) => method), ["lexical"]);
});
