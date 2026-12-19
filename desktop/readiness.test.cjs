"use strict";

const assert = require("node:assert/strict");
const { afterEach, test, mock } = require("node:test");
const childProcess = require("node:child_process");
const { readiness } = require("./readiness.cjs");

const originalFetch = global.fetch;
const originalModel = process.env.OLLAMA_MODEL;

afterEach(() => {
  mock.restoreAll();
  global.fetch = originalFetch;
  if (originalModel === undefined) delete process.env.OLLAMA_MODEL;
  else process.env.OLLAMA_MODEL = originalModel;
});

function mockClaude(stdout, error = null) {
  return mock.method(
    childProcess,
    "execFile",
    (command, args, options, callback) => {
      assert.equal(command, "claude");
      assert.deepEqual(args, ["auth", "status", "--json"]);
      assert.equal(options.timeout, 5_000);
      assert.equal(options.env.USER, process.env.USER);
      callback(error, stdout, "");
      return {};
    },
  );
}

function mockOllama(models, options = {}) {
  global.fetch = async (url, init) => {
    assert.equal(url, "http://127.0.0.1:11434/api/tags");
    assert.equal(init.redirect, "error");
    assert.ok(init.signal instanceof AbortSignal);
    if (options.reject) throw new Error("offline");
    return {
      ok: options.ok !== false,
      json: async () => ({ models }),
    };
  };
}

test("reports Claude login only when loggedIn is true", async () => {
  mockClaude('{"loggedIn":true}');
  mockOllama([{ name: "local-model" }]);
  assert.deepEqual(await readiness(), { Claude: true, Ollama: true });
});

test("fails closed for Claude errors and malformed output", async (t) => {
  mockOllama([]);
  for (const [stdout, error] of [
    ["{}", null],
    ["not json", null],
    ['{"loggedIn":true}', new Error()],
  ]) {
    await t.test(`${stdout} ${Boolean(error)}`, async () => {
      mockOllama([]);
      mockClaude(stdout, error);
      assert.deepEqual(await readiness(), { Claude: false, Ollama: false });
      mock.restoreAll();
    });
  }
});

test("accepts installed local Ollama models and honors OLLAMA_MODEL", async () => {
  process.env.OLLAMA_MODEL = "qwen2.5:7b";
  mockClaude('{"loggedIn":false}');
  mockOllama([
    { name: "remote", remote_model: true },
    { name: "llama3.2:cloud" },
    { name: "qwen2.5:7b" },
  ]);
  assert.deepEqual(await readiness(), { Claude: false, Ollama: true });
});

test("returns false for mismatched, failed, or unreachable Ollama", async (t) => {
  process.env.OLLAMA_MODEL = "missing";
  mockClaude('{"loggedIn":true}');
  mockOllama([{ name: "local" }]);
  assert.deepEqual(await readiness(), { Claude: true, Ollama: false });

  await t.test("HTTP error", async () => {
    mock.restoreAll();
    mockClaude('{"loggedIn":true}');
    mockOllama([], { ok: false });
    assert.deepEqual(await readiness(), { Claude: true, Ollama: false });
  });

  await t.test("fetch rejection", async () => {
    mock.restoreAll();
    mockClaude('{"loggedIn":true}');
    mockOllama([], { reject: true });
    assert.deepEqual(await readiness(), { Claude: true, Ollama: false });
  });
});
