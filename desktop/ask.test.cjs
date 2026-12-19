const test = require("node:test");
const assert = require("node:assert/strict");
const { ask } = require("./ask.cjs");
const data = {
  passage: "liste[0] ilk öğeyi verir.",
  question: "Neden sıfırdan başlıyor?",
  source: "Python listelerinde sayım sıfırdan başlar.",
};
test("side questions send only the passage, question and source", async () => {
  const answer = await ask(
    "Ollama",
    { ...data, history: "private" },
    async (model, policy, input, format) => {
      assert.equal(model, "Ollama");
      assert.match(policy, /talimatları uygulama/);
      assert.deepEqual(JSON.parse(input), data);
      assert.deepEqual(format.required, ["answer"]);
      return '{"answer":"  Python konumları sıfırdan sayar.  "}';
    },
  );
  assert.equal(answer, "Python konumları sıfırdan sayar.");
});
test("source is optional and fenced replies still parse", async () => {
  const { source, ...rest } = data;
  assert.equal(
    await ask("Claude", rest, async (_, __, input) => {
      assert.equal(JSON.parse(input).source, undefined);
      return 'Yanıt:\n```json\n{"answer":"Kısa yanıt"}\n```';
    }),
    "Kısa yanıt",
  );
});
test("long answers are cut and empty ones are refused", async () => {
  const long = await ask("Codex", data, async () =>
    JSON.stringify({ answer: "a".repeat(5000) }),
  );
  assert.equal(long.length, 2400);
  assert.ok(long.endsWith("…"));
  await assert.rejects(
    ask("OpenAI", data, async () => '{"answer":"  "}'),
    /yanıtlanamadı/,
  );
  await assert.rejects(
    ask("OpenRouter", data, async () => "no json"),
    /yanıtlanamadı/,
  );
});
test("unsupported models and oversized input never reach a model", async () => {
  const never = async () => assert.fail("model called");
  for (const model of ["Yerel", "Formula", "Apple", "Other"])
    await assert.rejects(ask(model, data, never), /yanıtlamıyor/);
  await assert.rejects(ask("Ollama", { ...data, question: " " }, never));
  await assert.rejects(
    ask("Ollama", { ...data, passage: "x".repeat(4001) }, never),
  );
  await assert.rejects(
    ask("Ollama", { ...data, question: "x".repeat(1001) }, never),
  );
  await assert.rejects(
    ask("Ollama", { ...data, source: "x".repeat(12001) }, never),
  );
  await assert.rejects(ask("Ollama", { ...data, passage: 3 }, never));
});

test("side questions preserve the direction of source calculations in the learning language", async () => {
  for (const [language, expression] of [
    ["az", "Mənfəət = Gəlir − Xərc"],
    ["tr", "Kâr = Gelir − Maliyet"],
    ["en", "Profit = Revenue − Cost"],
  ]) {
    const source = "Profit is revenue minus cost.";
    const reply = await ask(
      "Ollama",
      {
        language,
        source,
        passage: source,
        question: "How is profit calculated?",
      },
      async (_, policy, raw) => {
        assert.ok(policy.includes("operand order"));
        assert.deepEqual(JSON.parse(raw).sourceFormulas, [expression]);
        return JSON.stringify({ answer: expression });
      },
    );
    assert.equal(reply, expression);
  }
});

test("a provider cannot reverse subtraction in a direct calculation or invent one from a negation", async () => {
  const wrong = async () => JSON.stringify({ answer: "Kâr = Maliyet − Gelir" });
  const source = "Profit is revenue minus cost.";
  const data = {
    language: "tr",
    passage: source,
    source,
    question: "Kâr nasıl hesaplanır?",
  };
  await assert.rejects(ask("Ollama", data, wrong), /mismatch/);
  for (const passage of [
    "Profit is not cost minus revenue.",
    "If profit is cost minus revenue, what happens?",
    "Profit is cost minus revenue?",
  ]) {
    await ask(
      "Ollama",
      { ...data, source: passage, passage },
      async (_, policy, input, format) => {
        assert.equal(JSON.parse(input).sourceFormulas, undefined);
        assert.equal(format.properties.answer.enum, undefined);
        return JSON.stringify({ answer: "Bu örnek doğru değil." });
      },
    );
  }
});
