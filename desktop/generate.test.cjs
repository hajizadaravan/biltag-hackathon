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
    ["empty lesson", "[]", /grounded concept/],
    ["duplicate ids", JSON.stringify(Array(7).fill(lesson[0])), /duplicate id/],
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

test("Codex uses isolated read-only execution with shell, integrations and agents disabled", async (t) => {
  const cli = mockCli(t, (command, args, options, input) => {
    assert.equal(command, "codex");
    for (const flag of [
      "--strict-config",
      "--ignore-user-config",
      "--ignore-rules",
      "--ephemeral",
      "read-only",
      'web_search="disabled"',
      'approval_policy="never"',
    ])
      assert.ok(args.includes(flag));
    for (const tool of [
      "shell_tool",
      "unified_exec",
      "hooks",
      "apps",
      "plugins",
      "computer_use",
      "multi_agent",
    ])
      assert.equal(args[args.indexOf(tool) - 1], "--disable");
    assert.deepEqual(JSON.parse(input.split("\n\n").at(-1)), { goal, source });
    return JSON.stringify(lesson);
  });
  assert.deepEqual(await generate("Codex", goal, source), lesson);
  assert.equal(cli.mock.callCount(), 1);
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

function mockStreamingOllama(t, chunks) {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/tags"))
      return Response.json({
        models: [{ name: process.env.OLLAMA_MODEL || "test:latest" }],
      });
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    const body = JSON.parse(options.body);
    assert.equal(body.stream, true);
    assert.deepEqual(JSON.parse(body.prompt), { goal, source });
    return new Response(
      new ReadableStream({
        start(controller) {
          for (const chunk of chunks) controller.enqueue(Buffer.from(chunk));
          controller.close();
        },
      }),
    );
  });
}

function ollamaRecords(...records) {
  return records.map((record) => JSON.stringify(record)).join("\n");
}

test("streams cumulative titles across record and multibyte chunk boundaries", async (t) => {
  const expected = [
    { ...lesson[0], title: 'Küçük "sayı" ]', hint: 'Fake {"title":"No"}' },
    lesson[1],
  ];
  const firstNode = JSON.stringify(expected[0]);
  const wire = Buffer.from(
    ollamaRecords(
      { done: false, response: "[" + firstNode.slice(0, 13) },
      { done: false, response: firstNode.slice(13) + "," },
      { done: true, response: JSON.stringify(expected[1]) + "]" },
    ),
  );
  mockStreamingOllama(
    t,
    Array.from(wire, (byte) => Uint8Array.of(byte)),
  );
  const updates = [];
  assert.deepEqual(
    await generate("Ollama", goal, source, (titles) => updates.push(titles)),
    expected,
  );
  assert.deepEqual(updates, [
    [expected[0].title],
    expected.map((node) => node.title),
  ]);
});

test("rejects malformed, incomplete, remote and oversized streams", async (t) => {
  const firstRecord = {
    done: false,
    response: "[" + JSON.stringify(lesson[0]),
  };
  const fixtures = {
    malformed: ollamaRecords(firstRecord) + "\n{broken",
    incomplete: ollamaRecords(firstRecord),
    truncated: ollamaRecords({
      done: true,
      response: "",
      done_reason: "length",
    }),
    remote: ollamaRecords({ done: false, response: "", remote_model: "test" }),
    oversizedOutput: ollamaRecords({
      done: true,
      response: "a".repeat(256 * 1024 + 1),
    }),
    oversizedRecord: " ".repeat(1024 * 1024 + 1),
    afterCompletion: ollamaRecords({ done: true, response: "" }, firstRecord),
  };
  for (const [name, wire] of Object.entries(fixtures)) {
    await t.test(name, async (subtest) => {
      mockStreamingOllama(subtest, [wire]);
      await assert.rejects(
        generate("Ollama", goal, source, () => {}),
        /complete local response/,
      );
    });
  }
});

test("omits oversized titles but keeps all provisional concepts and validates IDs", async (t) => {
  const nodes = [
    { ...lesson[0], title: "a".repeat(161) },
    ...Array.from({ length: 7 }, (_, i) => ({
      ...lesson[1],
      title: String(i),
    })),
  ];
  mockStreamingOllama(t, [
    ollamaRecords({ done: true, response: JSON.stringify(nodes) }),
  ]);
  const updates = [];
  await assert.rejects(
    generate("Ollama", goal, source, (titles) => updates.push(titles)),
    /duplicate id/,
  );
  assert.deepEqual(updates, [["0", "1", "2", "3", "4", "5", "6"]]);
});

test("rejects a complete streamed lesson with an invalid source quote", async (t) => {
  const nodes = [{ ...lesson[0], quote: "missing from source" }, lesson[1]];
  mockStreamingOllama(t, [
    ollamaRecords({ done: true, response: JSON.stringify(nodes) }),
  ]);
  await assert.rejects(
    generate("Ollama", goal, source, () => {}),
    /quote is absent from source/,
  );
});

test(
  "emits a provisional title while the response is still open",
  { timeout: 1000 },
  async (t) => {
    const body = new TransformStream();
    t.mock.method(globalThis, "fetch", async (url) =>
      url.endsWith("/tags")
        ? Response.json({
            models: [{ name: process.env.OLLAMA_MODEL || "test:latest" }],
          })
        : new Response(body.readable),
    );
    let firstUpdate;
    const firstProgress = new Promise((resolve) => {
      firstUpdate = resolve;
    });
    const generation = generate("Ollama", goal, source, firstUpdate);
    const writer = body.writable.getWriter();
    await writer.write(
      Buffer.from(
        ollamaRecords({
          done: false,
          response: "[" + JSON.stringify(lesson[0]) + ",",
        }) + "\n",
      ),
    );
    assert.deepEqual(await firstProgress, [lesson[0].title]);
    await writer.write(
      Buffer.from(
        ollamaRecords({
          done: true,
          response: JSON.stringify(lesson[1]) + "]",
        }),
      ),
    );
    await writer.close();
    assert.deepEqual(await generation, lesson);
  },
);

test("one supported concept is sufficient", async t => {
  mockOllama(t,JSON.stringify([lesson[0]]));
  assert.deepEqual(await generate("Ollama",goal,source),[lesson[0]]);
});

test("schema, response and stream allow large lessons", async t => {
  const many = Array.from({length: 36},(_,i)=>({...lesson[0],id:String(i),title:"Konu "+i}));
  mockStreamingOllama(t,[ollamaRecords({done:true,response:JSON.stringify(many)})]);
  let progress;
  assert.deepEqual(await generate("Ollama",goal,source,titles=>progress=titles), many);
  assert.equal(progress.length,many.length);
});

test("bounded provider parts preserve the input, local IDs, dependencies and quotes", async t => {
  const large = Array.from({length:9},(_,i)=> i+" "+source+"😀".repeat(860)+"\n").join("");
  const parts=[];
  mockCli(t,(_,a,o,input)=>{
    const part = JSON.parse(input).source;
    parts.push(part);
    return JSON.stringify(lesson.map(n=>({...n,title:n.title+parts.length})));
  });
  const result = await generate("Claude",goal,large);
  assert.ok(parts.length>1 && parts.every(s=>s.length<=4000));
  assert.equal(parts.join(""), large);
  assert.equal(new Set(result.map(n=>n.id)).size, result.length);
  for(let i=1;i<result.length;i+=2) assert.deepEqual(result[i].requires,[result[i-1].id]);
});
