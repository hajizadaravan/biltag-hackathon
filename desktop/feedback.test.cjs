const test = require("node:test");
const assert = require("node:assert/strict");
const { feedback } = require("./feedback.cjs");
const data = { quote: "a", question: "b", answer: "c", reason: "d" };
test("only selected evidence reaches feedback and model prose is discarded", async () => {
  assert.equal(
    await feedback(
      "Ollama",
      { ...data, history: "private" },
      async (_, p, input) => {
        assert.deepEqual(JSON.parse(input), data);
        return '{"category":"concept","text":"untrusted"}';
      },
    ),
    "concept",
  );
  await assert.rejects(
    feedback("Claude", data, async () => '{"category":"pass"}'),
  );
  await assert.rejects(feedback("OpenAI", { ...data, reason: " " }));
});
