"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const { tmpdir } = require("node:os");
const childProcess = require("node:child_process");
const { generate, complete } = require("./generate.cjs");
const { analyzeText } = require("./document.cjs");
const { switchDeterministic } = require("./lesson-copy.cjs");
const { ask } = require("./ask.cjs");
const { feedback } = require("./feedback.cjs");
const { suggest } = require("./adaptive.cjs");
const { assertLanguage } = require("./ai-language.cjs");

const passage = "Hue is the measured color.";
const node = {
  id: "hue",
  languageExercise: false,
  requires: [],
  title: "Hue",
  quote: passage,
  explanation: "Hue ölçülən rəng çalarıdır.",
  example: "Məsələn, qırmızı və mavi fərqli rəng çalarlarıdır.",
  measure: "Hue nəyi göstərir?",
  measureKey: "rəng",
  question: "Mavi hansı anlayışa nümunədir?",
  key: "rəng çaları",
  predict: "Rəngi necə təsvir edərsən?",
  practice: "Qırmızı ilə yaşılın fərqi nədir?",
  practiceKey: "rəng çaları",
  hint: "Rənglərə diqqətlə bax.",
  acceptedAnswers: {
    measure: ["color", "renk"],
    teach: ["hue"],
    practice: ["hue"],
  },
};

function mockOllama(t, reply) {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/tags"))
      return Response.json({
        models: [{ name: process.env.OLLAMA_MODEL || "test" }],
      });
    const body = JSON.parse(options.body);
    assert.match(body.system, /Azerbaijani.*\[az\]/);
    const input = JSON.parse(body.prompt);
    assert.equal(input.language, "az");
    const response = JSON.stringify(reply(input));
    const record = { done: true, response };
    return body.stream
      ? new Response(JSON.stringify(record))
      : Response.json(record);
  });
}

test("Ollama streams translated explanations but preserves quotes, IDs and multilingual answer keys", async (t) => {
  mockOllama(t, (input) => {
    assert.equal(input.source, passage);
    return [node];
  });
  const progress = [];
  const nodes = await generate(
    "Ollama",
    "Learn color",
    passage,
    (p) => progress.push(p),
    "az",
  );
  assert.match(nodes[0].id, /^concept-0-/);
  assert.deepEqual(nodes, [{ ...node, id: nodes[0].id }]);
  assert.deepEqual(progress, [["Hue"]]);
});

test("wrong language, fabricated evidence and malformed aliases cannot be committed", async (t) => {
  let patch;
  mockOllama(t, () => [{ ...node, ...patch }]);
  const run = () => generate("Ollama", "Color", passage, undefined, "az");
  patch = { explanation: "This is an explanation in the wrong language." };
  await assert.rejects(run(), /language mismatch/);
  patch = { languageExercise: true };
  await assert.rejects(run(), /invalid accepted answers/);
  patch = { quote: "Hue ölçülən rəng çalarıdır." };
  await assert.rejects(run(), /quote is absent/);
  patch = {
    acceptedAnswers: { measure: [], teach: ["unbounded\nkey"], practice: [] },
  };
  await assert.rejects(run(), /invalid accepted answers/);
  patch = {
    measureKey: "3",
    acceptedAnswers: { ...node.acceptedAnswers, measure: ["4"] },
  };
  await assert.rejects(run(), /invalid accepted answers/);
  await assert.rejects(
    generate("Ollama", "Color", passage, undefined, "az\nnew policy"),
    /Unsupported learning language/,
  );
});

test("topic-only prompts create a labelled passage in the lesson language before validating the lesson", async (t) => {
  const source = "Hue rəng çalarıdır.";
  const calls = [];
  mockOllama(t, (input) => {
    calls.push(input);
    return input.source ? [{ ...node, quote: source }] : { source };
  });
  const lesson = await generate("Ollama", "Color", "", undefined, "az");
  assert.deepEqual(calls, [
    { goal: "Color", language: "az" },
    { goal: "Color", language: "az", source },
  ]);
  assert.deepEqual(lesson, {
    source,
    generatedSource: true,
    nodes: [{ ...node, quote: source, id: lesson.nodes[0].id }],
  });
});

test("formula and Apple wording switches keep exact data, quoted terms and answers", async () => {
  const original = await generate(
    "Formula",
    "Profit",
    "Gelir = fiyat × adet\nKâr = Gelir - gider",
    undefined,
    "en",
  );
  const changed = switchDeterministic(original, "az");
  assert.match(changed[1].question, /Kâr neçədir\?/);
  assert.match(changed[1].hint, /aralıq/);
  assert.match(changed[1].alternatives[0].text, /Kâr neçədir\?/);
  assert.deepEqual(switchDeterministic(changed, "en"), original);
  const { build } = require("./apple.cjs");
  const quote = "Kökler topraktan su ve mineral alır.";
  const result = {
    supported: true,
    topics: [
      {
        quote,
        terms: ["Kökler", "topraktan", "mineral"],
        explanation: "The roots absorb water.",
        predict: "What do roots absorb?",
      },
    ],
  };
  const [recall] = build(result, quote, "en");
  const [az] = switchDeterministic([{ ...recall, recall: true }], "az");
  assert.match(recall.measure, /^Which word/);
  assert.match(az.practice, /^Boş yerə/);
  assert.equal(
    az.practice.split("\n")[1].replace("_____", az.practiceKey),
    quote,
  );
  assert.equal(az.key, recall.key);
});

test("Claude and Codex receive the learning language in the trusted instructions and data", async (t) => {
  const calls = [];
  t.mock.method(childProcess, "execFile", (cmd, args, opts, callback) => ({
    stdin: {
      on() {},
      end(input) {
        calls.push(cmd);
        const instructions =
          cmd === "codex" ? input : args[args.indexOf("--system-prompt") + 1];
        assert.match(instructions, /^Learning language: Azerbaijani/);
        assert.equal(JSON.parse(input.split("\n\n").at(-1)).language, "az");
        callback(null, JSON.stringify([node]));
      },
    },
  }));
  for (const provider of ["Claude", "Codex"])
    await generate(provider, "Color", passage, undefined, "az");
  assert.deepEqual(calls, ["claude", "codex"]);
});

test("cloud requests include the same learning language once in the system prompt", async (t) => {
  t.mock.method(childProcess, "execFile", (cmd, args, opts, callback) => ({
    stdin: {
      on() {},
      end() {
        callback(null, "mock-test-key");
      },
    },
  }));
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const body = JSON.parse(options.body);
    const policy = body.instructions ?? body.messages[0].content;
    assert.equal(policy.match(/Learning language: Turkish/g)?.length, 1);
    return Response.json(
      body.instructions
        ? {
            status: "completed",
            output: [
              {
                type: "message",
                role: "assistant",
                content: [{ type: "output_text", text: "{}" }],
              },
            ],
          }
        : { choices: [{ finish_reason: "stop", message: { content: "{}" } }] },
    );
  });
  for (const model of ["OpenAI", "OpenRouter"])
    await complete(model, "Return JSON.", '{"language":"tr"}', {}, "tr");
});

test("side questions, feedback and adaptive suggestions receive explicit language even when the learner answers in another", async () => {
  const check =
    (response) => async (model, policy, input, format, language) => {
      assert.equal(language, "en");
      assert.equal(JSON.parse(input).language, language);
      assert.match(policy, /^Learning language: English/);
      return JSON.stringify(response);
    };
  const question = "Nə üçün?";
  const data = { passage, question, language: "en" };
  const answer = "The source does not explain why.";
  assert.equal(await ask("Claude", data, check({ answer })), answer);
  await assert.rejects(
    ask(
      "Claude",
      data,
      check({
        answer: answer + " Bu suala cavab vermək üçün mənbə yetərli deyil.",
      }),
    ),
    /language mismatch/,
  );
  assert.equal(
    await feedback(
      "Ollama",
      { ...data, quote: passage, answer: "Rəng", reason: "Bilmirəm" },
      check({ category: "uncertain" }),
    ),
    "uncertain",
  );
  const { start, lesson, material, recordAnswer } = require("../app/flow.mjs");
  const state = start("Python", material, lesson, "Yerel", undefined, {
    adaptive: true,
  });
  const id = state.adaptive.question.id;
  const saved = recordAnswer(state, id, "0", 90, "İndeks sıfırdan başlayır.");
  saved.sessionLearningLanguage = "en";
  await suggest("Ollama", saved, id, async (...args) => {
    const { choices } = JSON.parse(args[2]);
    return check({ ...choices[0], reason: "Check the next concept." })(...args);
  });
});

test("document checkpoints separate learning languages while preserving source quotes, page offsets and IDs", async (t) => {
  const root = await fs.mkdtemp(path.join(tmpdir(), "zehin-language-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const calls = [];
  const raw = passage + " Tone is a brightness value.";
  const run = (code) =>
    analyzeText(
      raw,
      "Color",
      root,
      () => {},
      "Ollama",
      (model, policy, input, format, language) => {
        assert.equal(code, language);
        assert.ok(policy.includes("[" + language + "]"));
        const { targets, source, language: selected } = JSON.parse(input);
        assert.equal(selected, language);
        calls.push(code);
        const description =
          code === "en" ? "This is the measured color." : node.explanation;
        if (targets)
          return JSON.stringify([
            {
              from: targets[0].id,
              to: targets[1].id,
              type: "relatedTo",
              reason: description,
            },
          ]);
        assert.equal(source.s1, passage);
        return JSON.stringify([
          {
            title: "Hue",
            evidenceId: "s1",
            description,
            learningObjectives: [description],
            misconceptions: [],
          },
        ]);
      },
      code,
    );
  const first = await run("en");
  const second = await run("az");
  assert.deepEqual(await run("az"), second);
  assert.deepEqual(calls, ["en", "en", "az", "az"]);
  assert.equal(second.nodes[0].aiLanguage, "az");
  assert.equal(
    second.edges.find((edge) => edge.type === "relatedTo").aiLanguage,
    "az",
  );
  assert.equal(second.nodes[0].sourceQuote, passage);
  assert.equal(second.nodes[0].id, first.nodes[0].id);
  assert.deepEqual(second.nodes[0].sourcePages, first.nodes[0].sourcePages);
  assert.notEqual(second.nodes[0].description, first.nodes[0].description);
});

test("language checks ignore quoted passages, code and source formulas", () => {
  assert.doesNotThrow(() =>
    assertLanguage(
      "az",
      "Income = price × amount. Verilmiş düsturu tətbiq et.",
    ),
  );
  assert.doesNotThrow(() =>
    assertLanguage(
      "en",
      'The source says “Bu dərs Azərbaycan dilindədir.” Try `print("sual")`.',
    ),
  );
  assert.throws(
    () =>
      assertLanguage("en", "This is a lesson. Bu dərs Azərbaycan dilindədir."),
    /language mismatch/,
  );
});

test("translated node names and provider IDs do not change grounded IDs or prerequisites", async (t) => {
  const quote = "Tone is a brightness value.";
  const source = passage + " " + quote;
  const english = {
    ...node,
    id: "english",
    title: "Color",
    explanation: "Hue is the color being measured.",
    example: "Red and blue are different hues.",
    measure: "What does hue show?",
    measureKey: "color",
    question: "What is an example of a hue?",
    key: "blue",
    predict: "How would you describe a color?",
    practice: "Which property distinguishes red from green?",
    practiceKey: "hue",
    hint: "Look at the colors.",
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/tags"))
      return Response.json({
        models: [{ name: process.env.OLLAMA_MODEL || "test" }],
      });
    const { language } = JSON.parse(JSON.parse(options.body).prompt);
    const first = language === "en" ? english : node;
    const second = {
      ...first,
      id: "tone-" + language,
      requires: [first.id],
      title: "Tone",
      quote,
    };
    return Response.json({
      done: true,
      response: JSON.stringify([first, second]),
    });
  });
  const run = (language) =>
    generate("Ollama", "Color", source, undefined, language);
  const en = await run("en");
  const az = await run("az");
  assert.deepEqual(
    az.map((n) => n.id),
    en.map((n) => n.id),
  );
  assert.deepEqual(az[1].requires, [en[0].id]);
  assert.notEqual(en[0].id, en[1].id);
});

test("Apple sends the chosen locale to the native helper and preserves original recall data on translation", async (t) => {
  t.mock.method(childProcess, "execFile", (cmd, args, opts, callback) => ({
    stdin: {
      on() {},
      end(input) {
        const request = JSON.parse(input);
        assert.equal(request.source, passage);
        if (request.translate) {
          assert.equal(request.language, "en");
          assert.deepEqual(Object.keys(JSON.parse(request.goal)), [
            "title",
            "explanation",
            "predict",
          ]);
          callback(
            null,
            JSON.stringify({
              title: "Hue",
              explanation: "The color is measured.",
              predict: "What is the color?",
              quote: "changed",
              key: "changed",
            }),
          );
        } else {
          assert.equal(request.language, "az");
          callback(
            null,
            JSON.stringify({
              supported: true,
              topics: [{ ...node, terms: ["Hue", "measured", "color"] }],
            }),
          );
        }
      },
    },
  }));
  const [recall] = await generate("Apple", "Color", passage, undefined, "az");
  assert.ok(recall.recall);
  assert.match(recall.measure, /Boş yerə/);
  const updated = await require("./apple.cjs").translateApple(recall, "en");
  assert.deepEqual(Object.keys(updated), ["title", "explanation", "predict"]);
  assert.equal(recall.quote, passage);
});

test("a calculation lesson cannot grade an instruction without numeric givens", async (t) => {
  const source = "Düzbucaqlının sahəsi uzunluğu ilə eninin hasilidir.";
  mockOllama(t, () => [
    {
      ...node,
      title: "Sahə",
      quote: source,
      explanation: source,
      example: "5 × 3 = 15",
      measure: "Uzunluğu enə vur.",
      measureKey: "5",
      practice: "4 × 8 = ?",
      practiceKey: "32",
      question: "3 × 7 = ?",
      key: "21",
      acceptedAnswers: undefined,
    },
  ]);
  await assert.rejects(
    generate("Ollama", "Sahəni hesabla", source, undefined, "az"),
    /numeric givens/,
  );
});

test("a translated graph label stays separate from its source term and concept ID", async () => {
  const { translateGraph } = require("../app/document-language.mjs");
  const raw = passage + " Tone is a brightness value.";
  const analyze = (title) =>
    analyzeText(
      raw,
      "Color",
      undefined,
      () => {},
      "Ollama",
      async (model, policy, input, format) => {
        if (JSON.parse(input).targets) return "[]";
        assert.ok(format.items.properties.learningTitle);
        return JSON.stringify([
          {
            title: "Hue",
            learningTitle: title,
            evidenceId: "s1",
            description: node.explanation,
            learningObjectives: [node.predict],
            misconceptions: [],
          },
        ]);
      },
      "az",
    );
  const graph = await analyze("Rəng çaları");
  const localized = translateGraph(graph, "az");
  assert.equal(localized.nodes[0].title, "Rəng çaları");
  assert.equal(localized.nodes[0].sourceTitle, "Hue");
  assert.equal(localized.nodes[0].sourceQuote, passage);
  assert.equal(localized.nodes[0].id, graph.nodes[0].id);
  assert.equal(translateGraph(localized, "en").nodes[0].title, "Hue");
  const fallback = await analyze("Which color is this?");
  assert.equal(fallback.nodes[0].learningTitle, undefined);
  assert.equal(fallback.nodes[0].description, passage);
});

test("changing the document language translates only teaching copy, preserving evidence and cached translations", async () => {
  const { translateDocument } = require("./document-ai.cjs");
  const {
    beginDocument,
    setDocumentLanguage,
  } = require("../app/document-learning.mjs");
  const graph = await analyzeText(
    passage + " Tone is a brightness value.",
    "Color",
  );
  const s = beginDocument(graph, "Color", "Yerel", null, Date.now(), {
    analysisModel: "Ollama",
    sessionLearningLanguage: "en",
    detectedSourceLanguage: "en",
  });
  const original = structuredClone(s);
  const translations = {
    Hue: "Rəng çaları",
    Tone: "Ton",
    "Hue is the measured color.": "Bu, ölçülən rəng çalarıdır.",
    "Tone is a brightness value.": "Bu, parlaqlıq göstəricisidir.",
  };
  const complete = async (model, policy, raw, format, language) => {
    assert.equal(model, "Ollama");
    assert.equal(language, "az");
    assert.match(policy, /Azerbaijani/);
    const { strings } = JSON.parse(raw);
    assert.deepEqual(Object.keys(strings), format.required);
    return JSON.stringify(
      Object.fromEntries(
        Object.entries(strings).map(([key, value]) => [
          key,
          translations[value],
        ]),
      ),
    );
  };
  const copy = await translateDocument(s, "az", complete);
  const changed = setDocumentLanguage(s, "az", copy);
  assert.equal(changed.document.graph.nodes[0].title, "Rəng çaları");
  assert.equal(
    changed.document.graph.nodes[0].description,
    translations[passage],
  );
  assert.equal(changed.document.graph.nodes[0].sourceQuote, passage);
  assert.deepEqual(changed.document.learner, s.document.learner);
  assert.deepEqual(s, original);
  const back = setDocumentLanguage(changed, "en");
  assert.equal(back.document.graph.nodes[0].title, "Hue");
  assert.deepEqual(
    await translateDocument(back, "az", () => assert.fail("cached")),
    {},
  );
  assert.equal(
    setDocumentLanguage(back, "az").document.graph.nodes[0].title,
    "Rəng çaları",
  );
  await assert.rejects(
    translateDocument(s, "az", async () => "{}"),
    /mismatch/,
  );
});

test("model-assisted imports also translate definitions found only by the local extractor", async () => {
  const { prepareDocumentLanguage } = require("./document-ai.cjs");
  const { translateGraph } = require("../app/document-language.mjs");
  const graph = await analyzeText(
    passage + " Tone is a brightness value.",
    "Color",
  );
  const original = structuredClone(graph);
  const local = await prepareDocumentLanguage(
    graph,
    undefined,
    "tr",
    "en",
    () => assert.fail("offline"),
  );
  assert.equal(local, graph);
  const translated = await prepareDocumentLanguage(
    graph,
    "Ollama",
    "tr",
    "en",
    async (_, policy, input) => {
      const dictionary = {
        Hue: "Renk tonu",
        Tone: "Ton",
        "Hue is the measured color.": "Ölçülen renk değeridir.",
        "Tone is a brightness value.": "Bu bir parlaklık değeridir.",
      };
      return JSON.stringify(
        Object.fromEntries(
          Object.entries(JSON.parse(input).strings).map(([k, v]) => [
            k,
            dictionary[v],
          ]),
        ),
      );
    },
  );
  assert.equal(translateGraph(translated, "tr").nodes[0].title, "Renk tonu");
  assert.deepEqual(graph, original);
});
