"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  matchesAnswer,
  evaluateAnswer,
  translateLesson,
} = require("./answer-language.cjs");

const topic = {
  id: "hue",
  requires: [],
  quote: "Hue is the measured color.",
  title: "Hue",
  measure: "What is measured?",
  measureKey: "color",
  explanation: "The code `x[1]` selects the second value.",
  example: "Blue and red are different hues.",
  predict: "How many hues do you see?",
  question: "Which value changes?",
  key: "color",
  practice: "Which color is the sky?",
  practiceKey: "blue",
  hint: "Look at the 2 colors.",
  acceptedAnswers: { measure: ["rəng"], teach: ["renk"], practice: ["mavi"] },
  languageExercise: false,
  status: "yellow",
};
const translated = {
  title: "Rəng çaları",
  measure: "Nə ölçülür?",
  explanation: "`x[1]` kodu ikinci qiyməti seçir.",
  example: "Mavi və qırmızı fərqli rəng çalarlarıdır.",
  predict: "Neçə rəng çaları görürsən?",
  question: "Hansı qiymət dəyişir?",
  practice: "Göy üzü hansı rəngdədir?",
  hint: "2 rəngə bax.",
};
const state = {
  model: "Ollama",
  generationModel: "Ollama",
  sessionLearningLanguage: "en",
  index: 0,
  nodes: [topic],
  phase: "practice",
};
const never = () => assert.fail("Unexpected model call");

test("Turkic casing, number words and decimal notation work in both directions", () => {
  for (const [key, answer] of [
    ["light", "İŞIQ"],
    ["ışığından", "IŞIĞINDAN"],
    ["seven", "yeddi"],
    ["7,5", "7.50"],
    ["-11", "minus eleven"],
    ["0", "SIFIR"],
    ["twenty-one", "21"],
  ])
    assert.ok(matchesAnswer({}, "measure", answer, key), key + " / " + answer);
  for (const answer of ["7.5", "-7", "seven or eight", "7 + 0", "07", "7,1"])
    assert.equal(matchesAnswer({}, "measure", answer, "7"), false, answer);
  assert.equal(
    matchesAnswer({ languageExercise: true }, "measure", "su", "water"),
    false,
  );
  assert.equal(
    matchesAnswer({ exactAnswer: true }, "measure", "Seven", "seven"),
    false,
  );
  assert.equal(matchesAnswer(topic, "review", "RENK", "color"), true);
});

test("local answer keys, exact forms and calculations do not call a model", async () => {
  assert.equal(await evaluateAnswer(state, "MAVİ", never), true);
  for (const node of [
    { languageExercise: true },
    { exactAnswer: true },
    { practiceKey: "3,5" },
    { practiceKey: "x[1]" },
  ])
    assert.equal(
      await evaluateAnswer(
        { ...state, nodes: [{ ...topic, ...node }] },
        "different",
        never,
      ),
      false,
    );
  assert.equal(
    await evaluateAnswer({ ...state, model: "Yerel" }, "different", never),
    false,
  );
});
test("semantic evaluation sends only the current question, quote, key, answer and language", async () => {
  const check = (response) => async (model, policy, raw, format, language) => {
    assert.equal(model, state.model);
    assert.equal(language, "en");
    assert.match(policy, /^Learning language: English/);
    assert.deepEqual(JSON.parse(raw), {
      language,
      question: topic.practice,
      quote: topic.quote,
      key: topic.practiceKey,
      answer: "göy rəng",
    });
    assert.deepEqual(format.required, ["correct"]);
    return JSON.stringify(response);
  };
  assert.equal(
    await evaluateAnswer(state, "göy rəng", check({ correct: true })),
    true,
  );
  assert.equal(
    await evaluateAnswer(state, "göy rəng", check({ correct: "true" })),
    false,
  );
  assert.equal(
    await evaluateAnswer(
      state,
      "göy rəng",
      check({ correct: true, explanation: "fabricated" }),
    ),
    false,
  );
});

test("generated lessons need no alternatives and preserve original grading and evidence", async () => {
  const snapshot = structuredClone(state);
  const [node] = await translateLesson(
    state,
    "az",
    async (provider, policy, raw, format, language) => {
      assert.equal(provider, "Ollama");
      assert.equal(language, "az");
      assert.match(policy, /^Learning language: Azerbaijani/);
      assert.deepEqual(
        Object.keys(JSON.parse(raw).strings).sort(),
        Object.keys(translated).sort(),
      );
      return JSON.stringify({
        ...translated,
        quote: "fabricated",
        key: "changed",
        id: "changed",
      });
    },
  );
  assert.deepEqual(node, { ...topic, ...translated });
  assert.deepEqual(state, snapshot);
  for (const patch of [
    { hint: "3 rəngə bax." },
    { explanation: "`y[1]` kodu ikinci qiyməti seçir." },
    { practice: "What is the answer?" },
  ])
    await assert.rejects(
      translateLesson(state, "az", async () =>
        JSON.stringify({ ...translated, ...patch }),
      ),
      /language mismatch/,
    );
});
test("translation preserves alternatives and respects a change to an offline provider", async () => {
  const original = {
    ...topic,
    alternatives: [{ text: "How many colors are there?", answer: "2" }],
  };
  const [result] = await translateLesson(
    { ...state, nodes: [original] },
    "az",
    async () => JSON.stringify({ ...translated, alt0: "Neçə rəng var?" }),
  );
  assert.deepEqual(result.alternatives, [
    { text: "Neçə rəng var?", answer: "2" },
  ]);
  await assert.rejects(
    translateLesson(
      { ...state, generationModel: "OpenAI", model: "Yerel" },
      "az",
      never,
    ),
    /Unsupported learning language/,
  );
  await assert.rejects(
    translateLesson(state, "invalid", never),
    /Unsupported learning language/,
  );
});

test("Apple translates wrong-language prose locally without changing the original cloze", async (t) => {
  const requests = [];
  const quote = "Plant roots absorb water and minerals from the soil.";
  const copy = {
    title: "Bitki beslenmesi",
    explanation: "Bitki kökleri büyümek için topraktan su ve mineralleri alır.",
    predict: "Kökler topraktan neyi emmelidir?",
  };
  const original = {
    title: "Plant nutrition",
    quote,
    terms: ["roots", "water", "minerals"],
    explanation: "The roots absorb water and minerals from the ground.",
    predict: "What do the roots absorb?",
    languageExercise: false,
  };
  let translation = copy;
  t.mock.method(
    require("node:child_process"),
    "execFile",
    (_cmd, _args, _opts, callback) => ({
      stdin: {
        on() {},
        end(input) {
          const request = JSON.parse(input);
          requests.push(request);
          assert.equal(request.language, "tr");
          assert.equal(request.source, quote);
          callback(
            null,
            JSON.stringify(
              request.translate
                ? translation
                : { supported: true, topics: [original] },
            ),
          );
        },
      },
    }),
  );
  const generate = () =>
    require("./generate.cjs").generate(
      "Apple",
      "Bitkilerin beslenmesi",
      quote,
      undefined,
      "tr",
    );
  const [node] = await generate();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].translate, true);
  assert.equal(node.quote, quote);
  assert.equal(node.explanation, copy.explanation);
  assert.equal(node.question.split("\n")[1].replace("_____", node.key), quote);
  translation = original;
  await assert.rejects(generate(), /language mismatch/);
  assert.equal(requests.length, 4);
});
