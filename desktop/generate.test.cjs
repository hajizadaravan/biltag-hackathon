"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const { access, readdir } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { basename, dirname } = require("node:path");
const { generate } = require("./generate.cjs");

const goal = "Sayıları sırala.";
const source = "2, 4’ten küçüktür. 4, 2’den büyüktür.";
const lesson = [
  {
    id: "kucuk",
    title: "Küçük sayı",
    requires: [],
    quote: "2, 4’ten küçüktür.",
    explanation: "Önce gelen sayı daha küçüktür.",
    example: "5 ve 8’i say. Önce 5 gelir, bu yüzden 5 daha küçüktür.",
    measure: "1 ve 3 içinde küçük olan hangisi?",
    measureKey: "1",
    predict: "Sayıları sırayla sayarsan önce hangisi gelir?",
    question: "5 ve 8 içinde küçük olan hangisi?",
    key: "5",
    practice: "6 ve 9 içinde küçük olan hangisi?",
    practiceKey: "6",
    hint: "Sayıları küçükten büyüğe say.",
  },
  {
    id: "buyuk",
    title: "Büyük sayı",
    requires: ["kucuk"],
    quote: "4, 2’den büyüktür.",
    explanation: "Sonra gelen sayı daha büyüktür.",
    example: "6 ve 7’yi say. 7 sonra gelir, bu yüzden 7 daha büyüktür.",
    measure: "1 ve 3 içinde büyük olan hangisi?",
    measureKey: "3",
    predict: "Sayıları sırayla sayarsan sonra hangisi gelir?",
    question: "6 ve 7 içinde büyük olan hangisi?",
    key: "7",
    practice: "4 ve 9 içinde büyük olan hangisi?",
    practiceKey: "9",
    hint: "Sıralamada sonra gelen sayıyı seç.",
  },
];

function mockOllama(t, output) {
  return t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "http://127.0.0.1:11434/api/tags") {
      return Response.json({
        models: [
          { name: "alias", remote_host: "https://example.com" },
          { name: "test:cloud" },
          { name: process.env.OLLAMA_MODEL || "test:latest" },
        ],
      });
    }
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    assert.equal(options.redirect, "error");
    const body = JSON.parse(options.body);
    assert.equal(body.model, process.env.OLLAMA_MODEL || "test:latest");
    assert.equal(body.stream, false);
    assert.deepEqual(JSON.parse(body.prompt), { goal, source });
    return Response.json({ done: true, response: output });
  });
}

test("returns a validated array from Ollama", async (t) => {
  const fetch = mockOllama(t, JSON.stringify(lesson));
  assert.deepEqual(await generate("Ollama", goal, source), lesson);
  assert.equal(fetch.mock.callCount(), 2);
});

test("stops before inference if Ollama lists only a remote model", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      models: [
        { name: "alias", remote_model: "remote" },
        { name: "test:cloud" },
      ],
    }),
  );
  await assert.rejects(
    generate("Ollama", goal, source),
    /installed local model/,
  );
  assert.equal(fetch.mock.callCount(), 1);
});

test("rejects invalid inputs before any provider call", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () =>
    assert.fail("Unexpected HTTP request"),
  );
  const cli = t.mock.method(childProcess, "execFile", () =>
    assert.fail("Unexpected CLI invocation"),
  );
  await assert.rejects(generate("Other", goal, source), /Unsupported model/);
  await assert.rejects(generate("Ollama", "", source), /non-empty strings/);
  await assert.rejects(generate("Claude", goal, []), /non-empty strings/);
  assert.equal(fetch.mock.callCount() + cli.mock.callCount(), 0);
});

test("rejects invalid lesson output", async (t) => {
  const fixtures = [
    ["unsupported goal", "null", /does not support/],
    ["invalid JSON", "not JSON", /invalid lesson JSON/],
    ["one node", JSON.stringify(lesson.slice(0, 1)), /2–6 nodes/],
    ["seven nodes", JSON.stringify(Array(7).fill(lesson[0])), /2–6 nodes/],
  ];
  const invalidNodes = [
    ["extra field", { extra: true }, /invalid fields/],
    ["missing field", { hint: undefined }, /invalid fields/],
    ["wrong type", { key: 5 }, /invalid fields/],
    ["blank field", { hint: "  " }, /invalid fields/],
    ["duplicate id", { id: "buyuk" }, /duplicate id/],
    ["forward dependency", { requires: ["buyuk"] }, /earlier IDs/],
    ["unknown dependency", { requires: ["unknown"] }, /earlier IDs/],
    ["non-string dependency", { requires: [1] }, /earlier IDs/],
    [
      "duplicate dependency",
      { requires: ["kucuk", "kucuk"] },
      /earlier IDs/,
      1,
    ],
    ["inexact quote", { quote: "2, 4’ten Küçüktür." }, /quote is absent/],
    [
      "copied example",
      { example: " 2, 4’TEN KÜÇÜKTÜR. " },
      /example is copied/,
    ],
    ["multiline answer", { key: "5\n8" }, /short single-line answer/],
    [
      "long answer",
      { practiceKey: "Bu yanıt beş sözcükten daha uzundur" },
      /short single-line answer/,
    ],
  ];
  for (const [name, patch, error, index = 0] of invalidNodes) {
    const nodes = lesson.map((node, i) =>
      i === index ? { ...node, ...patch } : node,
    );
    fixtures.push([name, JSON.stringify(nodes), error]);
  }
  for (const [name, output, error] of fixtures) {
    await t.test(name, async (subtest) => {
      mockOllama(subtest, output);
      await assert.rejects(generate("Ollama", goal, source), error);
    });
  }
});

function mockCli(t, handle) {
  return t.mock.method(
    childProcess,
    "execFile",
    (command, args, options, callback) => ({
      stdin: {
        on() {},
        end(input) {
          Promise.resolve()
            .then(() => handle(command, args, options, input))
            .then((stdout) => callback(null, stdout), callback);
        },
      },
    }),
  );
}

test("Claude uses an empty temporary directory and disables tools", async (t) => {
  let cwd;
  const cli = mockCli(t, async (command, args, options, input) => {
    cwd = options.cwd;
    assert.equal(command, "claude");
    assert.equal(options.env.USER, process.env.USER);
    assert.equal(dirname(cwd), tmpdir());
    assert.match(basename(cwd), /^learning-lesson-/);
    assert.deepEqual(await readdir(cwd), []);
    assert.equal(args[args.indexOf("--tools") + 1], "");
    assert.equal(args[args.indexOf("--permission-mode") + 1], "plan");
    assert.ok(
      args.includes("--strict-mcp-config") &&
        args.includes("--no-session-persistence"),
    );
    assert.deepEqual(JSON.parse(input), { goal, source });
    assert.deepEqual(
      Object.keys(options.env).filter((name) => /TOKEN|KEY|SECRET/i.test(name)),
      [],
    );
    return JSON.stringify(lesson);
  });
  assert.deepEqual(await generate("Claude", goal, source), lesson);
  assert.equal(cli.mock.callCount(), 1);
  await assert.rejects(access(cwd), { code: "ENOENT" });
});

test("Codex fails closed when there is no no-tools switch", async (t) => {
  const cli = mockCli(t, (command, args, options, input) => {
    assert.equal(command, "codex");
    assert.deepEqual(args, ["exec", "--help"]);
    assert.equal(input, undefined);
    return "  --sandbox <MODE>\n";
  });
  await assert.rejects(
    generate("Codex", goal, source),
    /no verifiable --no-tools/,
  );
  assert.equal(cli.mock.callCount(), 1);
});

test("Codex uses a verified no-tools switch when present", async (t) => {
  const cli = mockCli(t, (command, args, options, input) => {
    assert.equal(command, "codex");
    if (args.includes("--help")) return "      --no-tools\n";
    assert.ok(args.includes("--no-tools") && args.includes("--ephemeral"));
    assert.equal(args[args.indexOf("--sandbox") + 1], "read-only");
    assert.deepEqual(JSON.parse(input.split("\n\n").at(-1)), { goal, source });
    return JSON.stringify(lesson);
  });
  assert.deepEqual(await generate("Codex", goal, source), lesson);
  assert.equal(cli.mock.callCount(), 2);
});
test("Claude quota errors are distinct from login failures and do not leak output", async (t) => {
  t.mock.method(childProcess, "execFile", (_c, _a, _o, callback) => {
    callback(
      new Error("failed"),
      "You've hit your 5-hour limit · resets 5:40pm (Europe/Istanbul) private text",
      "",
    );
    return {};
  });
  await assert.rejects(
    generate("Claude", goal, source),
    (e) =>
      e.message.includes("limit") &&
      e.message.includes("5:40pm") &&
      !e.message.includes("private"),
  );
});
