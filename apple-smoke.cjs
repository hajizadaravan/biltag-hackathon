const { _electron } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const root = fs.mkdtempSync("/tmp/learning-apple-");
fs.writeFileSync(root + "/languages.json", JSON.stringify({interfaceLanguage:"tr",defaultLearningLanguage:"auto"}));
const env = { ...process.env, LEARNING_ROOT: root };
delete env.ELECTRON_RUN_AS_NODE;
const source =
  "Bitkiler fotosentez sırasında güneş ışığını kullanarak su ve karbondioksitten glikoz üretir. Kökler topraktan su ve mineral alarak bunları gövdeye iletir.";
(async () => {
  const app = await _electron.launch({
    ...(process.argv[2]
      ? { executablePath: process.argv[2] }
      : { args: ["."] }),
    env,
  });
  try {
    const p = await app.firstWindow();
    p.setDefaultTimeout(15000);
    await p.getByLabel("Model").selectOption("Apple");
    await p.getByRole("textbox", { name: /^Hedef\b/ }).fill("Bitkilerin beslenmesi");
    await p.locator("textarea").fill(source);
    await p.getByText("Derse başla").click();
    await p.locator("form, p[role=alert]").first().waitFor({ timeout: 130000 });
    if (await p.locator("p[role=alert]").count())
      throw Error(await p.locator("p[role=alert]").innerText());
    const read = () => JSON.parse(fs.readFileSync(root + "/state.json"));
    const s = read();
    assert.equal(s.model, "Apple");
    for (const n of s.nodes) {
      assert.ok(source.includes(n.quote));
      assert.equal(
        n.measure
          .split("\n")
          .slice(1)
          .join("\n")
          .replace("_____", n.measureKey),
        n.quote,
      );
      await p.getByLabel("Yanıt", { exact: true }).fill(n.measureKey);
      await p.getByText("Yanıtla", { exact: true }).click();
      await p.waitForFunction(
        () => !document.querySelector('[aria-label="Yanıt"]')?.value,
      );
    }
    assert.equal(read().phase, "ready");
    console.log(
      "PASS",
      s.nodes.map((n) => n.title),
    );
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
