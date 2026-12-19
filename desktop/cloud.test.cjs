"use strict";

const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const path = require("node:path");
const { EventEmitter } = require("node:events");
const { test } = require("node:test");
const { setKey, hasKey, complete } = require("./cloud.cjs");

const openAIKey = "mock-openai-key";
const openRouterKey = "mock-openrouter-key";

function mockKeychain(t, initial = []) {
  const keys = new Map(initial);
  const calls = t.mock.method(childProcess, "execFile", (file, args, options, callback) => {
    const stdin = new EventEmitter();
    stdin.end = (input) =>
      queueMicrotask(() => {
        const [operation, model] = args;
        if (operation === "set") {
          if (input === "") keys.delete(model);
          else keys.set(model, input);
          return callback(null, "");
        }
        if (!keys.has(model)) return callback({ code: 3 });
        callback(null, operation === "get" ? keys.get(model) : "");
      });
    return { stdin };
  });
  return { calls, keys };
}

const routerResponse = (content, finish_reason = "stop") =>
  Response.json({ choices: [{ finish_reason, message: { content } }] });

test("credential operations isolate providers and send keys only over stdin", async (t) => {
  const { calls, keys } = mockKeychain(t);

  assert.equal(await hasKey("OpenAI"), false);
  await setKey("OpenAI", openAIKey);
  await setKey("OpenRouter", openRouterKey);
  assert.equal(await hasKey("OpenAI"), true);
  assert.equal(await hasKey("OpenRouter"), true);
  await setKey("OpenAI", " replacement-key ");
  assert.equal(keys.get("OpenAI"), "replacement-key");
  await setKey("OpenAI", "");
  await setKey("OpenAI", "");
  assert.equal(await hasKey("OpenAI"), false);
  assert.equal(await hasKey("OpenRouter"), true);

  for (const call of calls.mock.calls) {
    const [file, args, options] = call.arguments;
    assert.equal(file, path.resolve(__dirname, "../bin/credentials"));
    assert.equal(args.length, 2);
    assert.match(args[0], /^(set|has)$/);
    assert.match(args[1], /^(OpenAI|OpenRouter)$/);
    assert.ok(options.timeout > 0 && options.maxBuffer > 0);
    assert.equal(options.killSignal, "SIGKILL");
    assert.doesNotMatch(JSON.stringify(options), /mock-openai|mock-openrouter/);
  }
});

test("packaged Electron resolves credentials in resources", async (t) => {
  const { calls } = mockKeychain(t);
  const resources = path.join(__dirname, "mock-resources");
  Object.defineProperty(process.versions, "electron", { value: "39.0.0", configurable: true });
  Object.defineProperty(process, "resourcesPath", { value: resources, configurable: true });
  t.after(() => {
    delete process.versions.electron;
    delete process.resourcesPath;
  });
  assert.equal(await hasKey("OpenAI"), false);
  assert.equal(calls.mock.calls[0].arguments[0], path.join(resources, "credentials"));
});

test("OpenAI extracts the original lesson JSON text from Responses output", async (t) => {
  mockKeychain(t, [["OpenAI", openAIKey]]);
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      status: "completed",
      output: [
        { type: "reasoning" },
        {
          type: "message",
          role: "assistant",
          content: [
            { type: "output_text", text: " [\n" },
            { type: "output_text", text: '  {"id":"bir"}\n] ' },
          ],
        },
      ],
    }),
  );

  assert.equal(await complete("OpenAI", "Talimat", "{}"), ' [\n  {"id":"bir"}\n] ');
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://api.openai.com/v1/responses");
  assert.equal(options.method, "POST");
  assert.equal(options.redirect, "error");
  assert.ok(options.signal instanceof AbortSignal);
  assert.equal(options.headers.Authorization, `Bearer ${openAIKey}`);
  assert.deepEqual(JSON.parse(options.body), {
    model: "gpt-5.4-mini",
    instructions: "Talimat",
    input: "{}",
    store: false,
    max_output_tokens: 8_192,
  });
});

test("OpenRouter uses only the free router and returns a JSON null unchanged", async (t) => {
  mockKeychain(t, [["OpenAI", openAIKey], ["OpenRouter", openRouterKey]]);
  const fetch = t.mock.method(globalThis, "fetch", async () => routerResponse("null"));

  assert.equal(await complete("OpenRouter", "Talimat", "{}"), "null");
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(options.redirect, "error");
  assert.equal(options.headers.Authorization, `Bearer ${openRouterKey}`);
  assert.deepEqual(JSON.parse(options.body), {
    model: "openrouter/free",
    messages: [
      { role: "system", content: "Talimat" },
      { role: "user", content: "{}" },
    ],
    stream: false,
    provider: { max_price: { prompt: 0, completion: 0, request: 0 } },
    max_tokens: 8_192,
  });
});

test("missing keys and invalid providers, keys, or oversized requests never reach fetch", async (t) => {
  const { calls } = mockKeychain(t);
  const fetch = t.mock.method(globalThis, "fetch", async () => assert.fail("Unexpected fetch"));
  await assert.rejects(complete("OpenAI", "Talimat", "{}"), /API anahtarı ekleyin/);
  await assert.rejects(complete("__proto__", "Talimat", "{}"), /desteklenmiyor/);
  await assert.rejects(setKey("OpenAI", "key\r\nsecond"), /geçersiz/);
  await assert.rejects(setKey("OpenAI", "x".repeat(2_049)), /geçersiz/);
  await assert.rejects(complete("OpenAI", "Talimat", "ı".repeat(33_000)), /boyut sınırı/);
  await assert.rejects(complete("OpenAI", "Talimat", "\\".repeat(33_000)), /boyut sınırı/);
  assert.equal(calls.mock.callCount(), 1);
  assert.equal(fetch.mock.callCount(), 0);
});

test("failed Keychain operations hide helper diagnostics", async (t) => {
  t.mock.method(childProcess, "execFile", (_file, _args, _options, callback) => {
    queueMicrotask(() => callback(new Error(openAIKey), openAIKey, openAIKey));
    return { stdin: Object.assign(new EventEmitter(), { end() {} }) };
  });
  await assert.rejects(hasKey("OpenAI"), { message: "Mac Anahtar Zinciri işlemi başarısız oldu." });
});

test("HTTP failures and redirect rejection expose only localized messages", async (t) => {
  mockKeychain(t, [["OpenRouter", openRouterKey]]);
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ message: openRouterKey }, { status: 401 }),
  );
  await assert.rejects(complete("OpenRouter", "Talimat", "{}"), {
    message: "OpenRouter API anahtarını veya erişim iznini kabul etmedi.",
  });
  fetch.mock.mockImplementation(async () => {
    throw new TypeError(openRouterKey);
  });
  await assert.rejects(complete("OpenRouter", "Talimat", "{}"), {
    message: "OpenRouter bağlantısı başarısız oldu.",
  });
  assert.equal(fetch.mock.callCount(), 2);
});

test("response limits and invalid model output have localized errors", async (t) => {
  mockKeychain(t, [["OpenRouter", openRouterKey]]);
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    new Response("x".repeat(512 * 1024 + 1)),
  );
  await assert.rejects(complete("OpenRouter", "Talimat", "{}"), /yanıtı boyut sınırını aştı/);
  for (const output of [
    () => routerResponse("null", "length"),
    () => routerResponse("geçersiz JSON"),
    () => routerResponse(JSON.stringify(openRouterKey)),
    () => Response.json({ error: { message: openRouterKey } }),
  ]) {
    fetch.mock.mockImplementation(async () => output());
    await assert.rejects(complete("OpenRouter", "Talimat", "{}"), {
      message: "OpenRouter geçerli bir ders JSON'u döndürmedi.",
    });
  }
});

test("the request deadline covers response body reads", async (t) => {
  mockKeychain(t, [["OpenAI", openAIKey]]);
  const controller = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => controller.signal);
  t.mock.method(globalThis, "fetch", async (_url, { signal }) =>
    new Response(
      new ReadableStream({
        start(stream) {
          signal.addEventListener("abort", () => stream.error(signal.reason));
          queueMicrotask(() => controller.abort());
        },
      }),
    ),
  );
  await assert.rejects(complete("OpenAI", "Talimat", "{}"), {
    message: "OpenAI isteği zaman aşımına uğradı.",
  });
  assert.ok(timeout.mock.calls[0].arguments[0] > 0);
});
