const { _electron } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const dir = "dist/adaptive/screenshots";
fs.mkdirSync(dir, { recursive: true });
async function run(name, reason, width, height) {
  const root = fs.mkdtempSync("/tmp/learning-adaptive-");
  fs.writeFileSync(root + "/languages.json", JSON.stringify({interfaceLanguage:"tr",defaultLearningLanguage:"auto"}));
  const env = { ...process.env, LEARNING_ROOT: root };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({
    ...(process.argv[2]
      ? { executablePath: process.argv[2] }
      : { args: ["."] }),
    env,
  });
  try {
    const p = await app.firstWindow();
    p.setDefaultTimeout(6000);
    await p.setViewportSize({ width, height });
    const state = () => JSON.parse(fs.readFileSync(root + "/state.json"));
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (text) => p.getByText(text, { exact: true }).first().click();
    const card = p.locator("form.question-card");
    const field = card.locator('input[aria-label="Yanıt"]');
    const why = card.locator("textarea");
    async function shot(step) {
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (await card.isVisible()) {
        const box = await card.boundingBox();
        assert.ok(
          box.y >= 0 && box.y + box.height <= height,
          JSON.stringify(box),
        );
      }
      await p.screenshot({ path: dir + "/" + name + "-" + step + ".png" });
    }
    async function send(answer, reason = "", model = false) {
      const before = state();
      await field.fill(answer);
      await why.fill(reason);
      await card.locator("input[type=range]").press("End");
      if (model) await card.getByRole("checkbox").check();
      await card.evaluate((f) => {
        f.requestSubmit();
        f.requestSubmit();
      });
      await p.waitForFunction(
        (id) =>
          document.querySelector(".question-card")?.dataset.question !== id,
        before.adaptive.question.id,
      );
      if (!model)
        await p.waitForFunction(() => !document.querySelector(".pending"));
      assert.equal(state().attempts.length, before.attempts.length + 1);
    }
    await click("Derse başla");
    await field.waitFor();
    assert.ok(state().adaptive, "adaptive Python default");
    await send("0", "İndeks sıfırdan başlar");
    await card.getByText(/12, 24, 36, 48/).waitFor();
    if (name === "value") {
      await app.evaluate(({ ipcMain }, root) => {
        ipcMain.removeHandler("suggest");
        ipcMain.handle("suggest", (_, model, id) => {
          const s = process
            .getBuiltinModule("fs")
            .readFileSync(root + "/state.json", "utf8");
          if (JSON.parse(s).adaptive.pending !== id)
            throw Error("save missing");
          if (globalThis.savedId)
            return { ...JSON.parse(s).attempts.at(-1).next, id: "stale" };
          globalThis.savedId = id;
          throw Error("offline");
        });
      }, root);
      await p.locator(".meta-strip select").selectOption("Ollama");
    }
    await send("3", reason, name === "value");
    if (name === "value") {
      await p.locator(".pending button:enabled").first().waitFor();
      const id = state().adaptive.pending;
      assert.equal(await app.evaluate(() => globalThis.savedId), id);
      await p.reload();
      await click("Modelle yeniden dene");
      await p.locator(".pending button:enabled").first().waitFor();
      assert.equal(state().attempts.length, 2);
      await click("Yerel devam et");
      await card.getByText(/üçüncü öğenin/).waitFor();
      await shot("probe");
      await send("36");
      await p
        .locator(".current")
        .getByText(/Sıra 3, indeks 2/)
        .waitFor();
    } else {
      await card.getByText(/ilk öğenin indeksi/).waitFor();
      await shot("zero");
      await send("1");
      await card.getByText(/8, 3, 5/).waitFor();
      await shot("review");
      await send("8");
      await card.getByText(/12, 24, 36, 48/).waitFor();
      assert.equal(await field.inputValue(), "3");
      assert.equal(await why.inputValue(), reason);
      await send("36");
    }
    await click("Yeni sorularla çalış");
    await card.getByText(/satışlar/).waitFor();
    if (width === 760) await p.getByLabel("Plan paneli").click();
    await p
      .locator(".adaptive-plan")
      .getByText("Alıştırma", { exact: false })
      .waitFor();
    assert.doesNotMatch(
      await p.locator(".adaptive-plan").textContent(),
      /32|36|İlk konum 0/,
    );
    if (width === 760) await p.keyboard.press("Escape");
    await shot("practice");
    if (name === "tr") {
      await field.fill("32");
      await click("İpucu al");
      await click("Ön koşulu çalış · İlk konum");
      await card.getByText(/8, 3, 5/).waitFor();
      await p.reload();
      await card.getByText(/8, 3, 5/).waitFor();
      await send("8");
      assert.equal(await field.inputValue(), "32");
      await send("32");
      await card.getByText(/Sıcaklıklar/).waitFor();
      await send("16", "Sıfırdan iki adım ilerledim");
    } else await send("32", "Sıfırdan üç adım ilerledim");
    if (name !== "value") await send("0", "İlk indeks sıfır");
    await p.locator(".summary .results").waitFor();
    assert.equal(state().phase, "done");
    assert.match(await p.locator(".results").textContent(), /Yardım alındı/);
    assert.ok(state().adaptive.evidence["py.lookup"].independent);
    await shot("summary");
    assert.deepEqual(errors, []);
    console.log(name, "passed");
  } finally {
    await app.close();
  }
}
(async () => {
  await run("value", "Sıfırdan sayıram", 1440, 900);
  await run("tr", "İkinci sıradaki sayı", 760, 600);
  await run("az", "İkinci yerdədir", 1280, 800);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
