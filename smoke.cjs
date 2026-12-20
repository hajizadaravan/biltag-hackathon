const { _electron } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const root = fs.mkdtempSync("/tmp/learning-smoke-");
fs.writeFileSync(root + "/languages.json", JSON.stringify({interfaceLanguage:"tr",defaultLearningLanguage:"auto"}));
const env = { ...process.env, LEARNING_ROOT: root };
delete env.ELECTRON_RUN_AS_NODE;
let app, p;
async function launch() {
  app = await _electron.launch({
    ...(process.argv[2]
      ? { executablePath: process.argv[2] }
      : { args: ["."] }),
    env,
  });
  p = await app.firstWindow();
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => console.error(e.message));
}
async function click(t) {
  await p.getByText(t, { exact: true }).first().click();
}
async function answer(t) {
  const a = p.getByLabel("Yanıt", { exact: true });
  await a.fill(t);
  await a.press("Enter");
  await p.waitForFunction(
    () => !document.querySelector('[aria-label="Yanıt"]')?.value,
  );
}
(async () => {
  await launch();
  await p.getByLabel("Model").selectOption("Claude");
  await p
    .getByRole("status")
    .filter({ hasText: /Claude oturumu/ })
    .waitFor({ timeout: 9000 });
  await p.getByLabel("Model").selectOption("Yerel");
  await p.getByLabel("Örnek hedef").selectOption("2");
  await click("Derse başla");
  await answer("0");
  await answer("8");
  await answer("son");
  await answer("12");
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await app.close();
  await launch();
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await p.locator("select").selectOption("Ollama");
  const draft = p.getByLabel("Yanıt", { exact: true });
  await draft.fill("3");
  await p.locator("form textarea").fill("Sıfırdan sayıyorum");
  await click("Ön koşulu çalış · İlk konum");
  await answer("3");
  await app.close();
  await launch();
  await p.getByText("Asıl soruya dön").waitFor();
  const check = p.getByLabel("Yanıt", { exact: true });
  await check.fill("8");
  await check.press("Enter");
  // Past questions stay in the reading flow, so wait for the question card.
  await p.locator("form h2", { hasText: /12, 24, 36, 48/ }).waitFor();
  assert.equal(await check.inputValue(), "3");
  assert.equal(
    await p.locator("form textarea").inputValue(),
    "Sıfırdan sayıyorum",
  );
  await answer("36");
  await click("Yeni sorularla çalış");
  await click("İpucu al");
  await click("Çözümlü örneği göster");
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await app.close();
  await launch();
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await answer("0");
  await answer("32");
  await p.locator("h2").filter({ hasText: "Oturum özeti" }).waitFor();
  await p.locator(".node").last().click();
  await p.locator("blockquote").waitFor();
  const s = JSON.parse(fs.readFileSync(root + "/state.json"));
  assert.equal(s.nodes[0].status, "green");
  assert.equal(s.attempts.at(-2).support, "example");
  assert.equal(s.nodes[1].status, "purple");
  assert.equal(s.model, "Ollama");
  assert.equal(s.attempts.length, 9);
  assert.deepEqual(
    s.attempts.filter((a) => a.phase === "review").map((a) => a.correct),
    [false, true],
  );
  await click("Oturuma dön");
  await click("Yeni soruyla dene");
  await p.getByText(/64, 22, 17/).waitFor();
  await app.close();
  await launch();
  await p.getByText(/64, 22, 17/).waitFor();
  await answer("64");
  await p.locator("h2").filter({ hasText: "Oturum özeti" }).waitFor();
  assert.equal(await p.getByText("Yeni soruyla dene").count(), 0);
  await p.locator(".node").first().click();
  await p.getByText(/31, 18, 12/).waitFor();
  await p.getByText(/64, 22, 17/).waitFor();
  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Model").selectOption("Yerel");
  await p.getByLabel("Örnek hedef").selectOption("1");
  await click("Derse başla");
  await p.getByText(/bağımsız çözdün/).waitFor();
  await answer("20");
  await answer("0");
  await p.getByText(/Farkı bulurken/).waitFor();
  await p.locator(".node").first().click();
  assert.equal(await p.locator("article").count(), 2);
  assert.equal(await p.locator(".map nav button").count(), 3);
  await p.locator("article summary").first().click();
  assert.equal(
    await p.locator("article mark").first().innerText(),
    s.nodes[1].quote,
  );
  await p.locator(".topic-links summary").click();
  await p.locator(".topic-links button").first().click();
  assert.equal(await p.locator(".selected-topic").innerText(), "İlk konum");
  await p.getByRole("searchbox").fill("satış");
  assert.equal(await p.locator(".map nav button").count(), 2);
  await p.locator(".map nav button").first().click();
  await p.locator(".topic-links button").last().click();
  assert.equal(
    await p.locator(".selected-topic").innerText(),
    "Satış farkını bulma",
  );
  await click("Oturuma dön");
  await p.getByLabel("Yanıt", { exact: true }).fill("57");
  await click("Bilgi haritam");
  await p.locator("dialog.session-map .smap-node").first().waitFor();
  await p.getByRole("button", { name: "Haritayı kapat" }).click();
  assert.equal(await p.getByLabel("Yanıt", { exact: true }).inputValue(), "57");
  await p.locator("form textarea").fill("İlk gün daha yüksek");
  await p.locator("input[type=range]").press("End");
  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Örnek hedef").selectOption("2");
  await click("Derse başla");
  await p.getByText("İlk öğenin indeksi kaçtır?").waitFor();
  await app.close();
  await launch();
  await p
    .locator(".previous summary")
    .filter({ hasText: "Satış verilerini" })
    .click();
  await click("Kaldığım yerden devam et");
  await p.getByText(/Farkı bulurken/).waitFor();
  assert.equal(await p.getByLabel("Yanıt", { exact: true }).inputValue(), "57");
  assert.equal(
    await p.locator("form textarea").inputValue(),
    "İlk gün daha yüksek",
  );
  assert.equal(await p.locator("input[type=range]").inputValue(), "100");
  assert.equal(await p.locator(".previous").count(), 2);
  await answer("57");
  await p.getByText(/Bir gün 57/).waitFor();
  await app.close();
  await launch();
  await p.getByText(/Bir gün 57/).waitFor();
  assert.equal(await p.getByLabel("Yanıt", { exact: true }).inputValue(), "");
  await p.getByLabel("Yanıt", { exact: true }).fill("28");
  await app.close();
  await launch();
  await p.getByText(/Bir gün 57/).waitFor();
  assert.equal(await p.getByLabel("Yanıt", { exact: true }).inputValue(), "28");
  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Model").selectOption("Formula");
  await p
    .locator("section textarea")
    .fill("Kâr = Gelir - gider\nGelir = fiyat × adet");
  await click("Derse başla");
  await p.getByText(/Gelir kaçtır/).waitFor();
  const formulaState = () => JSON.parse(fs.readFileSync(root + "/state.json"));
  const [income, profit] = formulaState().nodes;
  assert.equal(income.title, "Gelir");
  await answer(income.measureKey);
  await answer(profit.measureKey);
  await click("Yeni sorularla çalış");
  await answer(income.practiceKey);
  const prompt = await p.locator("form h2").innerText();
  const numbers = Object.fromEntries(
    [...prompt.matchAll(/(\p{L}+) = (\d+)/gu)].map(([, k, v]) => [
      k,
      Number(v),
    ]),
  );
  await answer(String(numbers.fiyat * numbers.adet - numbers.gider));
  await p.locator("h2").filter({ hasText: "Oturum özeti" }).waitFor();
  assert.equal(formulaState().nodes[1].status, "purple");
  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Model").selectOption("Yerel");
  await p.getByLabel("Örnek hedef").selectOption("1");
  await click("Derse başla");
  await p.getByText(/90, 72, 61/).waitFor();
  await app.close();
  await launch();
  await p.getByText(/90, 72, 61/).waitFor();
  await answer("72");
  assert.equal(formulaState().nodes[0].status, "green");
  assert.equal(formulaState().nodes[0].alternatives.length, 1);
  await answer("24");
  await click("Yeni sorularla çalış");
  await p.getByText("Sıra sende").waitFor();
  // The only map entry in independent practice is the one recorded as help.
  assert.equal(
    await p.locator(".node, .map-link:not([data-help]), form details").count(),
    0,
  );
  await p.locator("#map-help-note").waitFor();
  await p.getByLabel("Yanıt", { exact: true }).fill("33");
  await click("Kaynağı aç · Yardımlı çözüm");
  await p.locator("form details[open]").waitFor();
  await app.close();
  await launch();
  await p.locator("form details[open]").waitFor();
  assert.equal(await p.getByLabel("Yanıt", { exact: true }).inputValue(), "33");
  await answer("33");
  assert.equal(formulaState().attempts.at(-1).support, "source");
  assert.equal(formulaState().nodes[0].status, "green");
  await p.getByText("Sıra sende").waitFor();
  await answer("38");
  assert.equal(formulaState().nodes[1].status, "purple");
  console.log("PASS", root);
})()
  .catch(async (e) => {
    console.error(
      e,
      await p
        ?.locator("body")
        .innerText()
        .catch(() => ""),
    );
    process.exitCode = 1;
  })
  .finally(() => app?.close());
