"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { setImmediate } = require("node:timers/promises");
const { completeDocument } = require("./generate.cjs");
const { desktopError } = require("./desktop-i18n.cjs");
const { extract, translateDocument } = require("./document-ai.cjs");
const { analyzeText } = require("./document.cjs");
const { outline } = require("./outline.cjs");

function mockOllama(t, respond) {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/tags"))
      return Response.json({
        models: [{ name: process.env.OLLAMA_MODEL || "qwen3:4b" }],
      });
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    const body = JSON.parse(options.body);
    assert.equal(body.stream, true);
    return respond(options.signal, JSON.parse(body.prompt));
  });
}

const run = () => completeDocument("Ollama", "Extract", "{}", {}, "az");

test("document completions assemble UTF-8 and the last unterminated record", async (t) => {
  const wire = Buffer.from(
    JSON.stringify({ response: '[{"title":"Ə', done: false }) +
      "\n" +
      JSON.stringify({ response: 'laqə"}]', done: true }),
  );
  const cut = wire.indexOf("Ə") + 1;
  mockOllama(t, () => ({
    ok: true,
    body: [wire.subarray(0, cut), wire.subarray(cut)],
  }));
  assert.equal(await run(), '[{"title":"Əlaqə"}]');
});

test("extraction, connections and translation all request streaming by default", async (t) => {
  const stages = [];
  mockOllama(t, (_, prompt) => {
    const stage = Object.keys(prompt).find((key) =>
      ["source", "targets", "strings"].includes(key),
    );
    stages.push(stage);
    const response = prompt.strings
      ? JSON.stringify({
          title0: "Ton",
          description0: "Ton parlaqlıq göstəricisidir.",
        })
      : "[]";
    return Response.json({ done: true, response });
  });
  const graph = await analyzeText(
    "Tone is a brightness value.",
    "Color",
    null,
    undefined,
    "Ollama",
  );
  await translateDocument(
    { analysisModel: "Ollama", document: { graph } },
    "az",
  );
  assert.deepEqual(stages, ["source", "targets", "strings"]);
});

test("document completions reject incomplete, truncated and remote streams", async (t) => {
  const records = [
    { done: false },
    { done: true, done_reason: "length" },
    { done: true, remote_model: "remote" },
    { done: true, remote_host: "remote" },
  ];
  mockOllama(t, () => Response.json({ response: "[]", ...records.shift() }));
  while (records.length) await assert.rejects(run(), /complete local response/);
});

async function openStream(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stream, signal;
  mockOllama(t, (requestSignal) => {
    signal = requestSignal;
    return new Response(
      new ReadableStream({
        start(controller) {
          stream = controller;
          signal.addEventListener("abort", () =>
            stream.error(new Error("aborted")),
          );
        },
      }),
    );
  });
  const result = run();
  await setImmediate();
  return {
    result,
    signal,
    async send() {
      stream.enqueue(Buffer.from('{"response":" ","done":false}\n'));
      await setImmediate();
    },
  };
}

test("each chunk resets document inactivity and a stall keeps the translated timeout", async (t) => {
  const { signal, send, result } = await openStream(t);
  t.mock.timers.tick(80_000);
  await send();
  t.mock.timers.tick(89_999);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  await assert.rejects(result, (error) => {
    assert.equal(error.name, "TimeoutError");
    assert.equal(
      desktopError("tr", error),
      "İstek zaman aşımına uğradı. Yeniden dene.",
    );
    assert.equal(
      desktopError("az", error),
      "Sorğunun vaxtı bitdi. Yenidən cəhd et.",
    );
    return true;
  });
});

test("a continuously active document stream still stops at fifteen minutes", async (t) => {
  const { signal, send, result } = await openStream(t);
  for (let minute = 1; minute < 15; minute++) {
    t.mock.timers.tick(60_000);
    assert.equal(signal.aborted, false);
    await send();
  }
  t.mock.timers.tick(60_000);
  await assert.rejects(result, { name: "TimeoutError" });
});

test("extraction keeps sentences whole and limits evidence IDs to the current batch", async () => {
  const sentences = [
    "Alpha " + "a".repeat(1300) + ".",
    "Beta " + "b".repeat(1300) + ".",
    "Gamma.",
    "Delta " + "d".repeat(2600) + ".",
    ...Array.from({ length: 17 }, (_, i) => "Term " + i + "."),
  ];
  const doc = outline(sentences.join(" "), "Terms");
  const batches = [];
  const found = await extract({
    doc,
    lecture: doc.lectures[0],
    model: "Ollama",
    goal: "Terms",
    progress() {},
    stage: (_, produce) => produce(),
    complete: async (_model, _policy, input, format) => {
      const { source } = JSON.parse(input);
      const ids = format.items.properties.evidenceId.enum;
      assert.deepEqual(ids, Object.keys(source));
      assert.equal(format.items.properties.title.maxLength, 160);
      assert.equal(format.items.properties.learningTitle.maxLength, 160);
      batches.push(Object.values(source));
      return JSON.stringify([
        {
          title: "Term " + batches.length,
          description: "A term.",
          evidenceId: ids.at(-1),
          learningObjectives: ["Define it."],
          misconceptions: [],
        },
      ]);
    },
  });
  assert.deepEqual(
    batches.map((batch) => batch.length),
    [1, 2, 1, 16, 1],
  );
  assert.deepEqual(batches.flat(), sentences);
  assert.deepEqual(
    found.map((n) => n.sourceQuote),
    batches.map((batch) => batch.at(-1)),
  );
});
