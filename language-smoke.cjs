// node language-smoke.cjs <96-page PDF> <screenshot directory> [packaged executable]
const { _electron } = require("playwright");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { message } = require("./desktop/desktop-i18n.cjs");
const { systemLanguage } = require("./desktop/language.cjs");
const pdf = fs.realpathSync(process.argv[2]);
const output = path.resolve(process.argv[3]);
fs.mkdirSync(output, { recursive: true });
const errors = [];
let root, app, page;
const file = (name) => path.join(root, name + ".json");
const read = (name = "state") =>
  JSON.parse(fs.readFileSync(file(name), "utf8"));
const lang = (key) => page.locator('[data-language="' + key + '"]');
const html = () => page.locator("html").getAttribute("lang");
const { tIn } = require("./app/ui-strings.mjs");
const locales = ["en", "az", "tr"];
const samples = {
  en: "Lecture 1. Business basics\nRevenue is total income from sales.\nCost is money spent on production.\nProfit is revenue minus cost.",
  az: "Mühazirə 1. Biznes\nGəlir satışdan əldə edilən ümumi məbləğdir.\nXərc istehsal üçün sərf edilən puldur.\nMənfəət gəlirdən xərclər çıxıldıqdan sonra qalan məbləğdir.",
  tr: "Ders 1. İşletme\nGelir toplam satış tutarıdır.\nMaliyet üretim için harcanan paradır.\nKâr gelirden maliyet çıkarıldıktan sonra kalan tutardır.",
};
const newRoot = () =>
  fs.mkdtempSync(path.join(os.tmpdir(), "zehin-lang-test-"));
async function open() {
  const env = { ...process.env, LEARNING_ROOT: root };
  delete env.ELECTRON_RUN_AS_NODE;
  app = await _electron.launch({
    ...(process.argv[4]
      ? { executablePath: path.resolve(process.argv[4]) }
      : { args: [__dirname] }),
    env,
  });
  page = await app.firstWindow();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.locator('.app:not([data-view="loading"])').waitFor();
}
async function shot(name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.screenshot({
    path: path.join(output, name + ".png"),
    animations: "disabled",
  });
}
async function settings() {
  await page.locator(".sidebar-bottom button").click();
  await lang("interface").waitFor();
}
async function closeSettings() {
  await page.keyboard.press("Escape");
  await lang("interface").waitFor({ state: "hidden" });
}
async function ui(code) {
  await lang("interface").selectOption(code);
  await page.waitForFunction((x) => document.documentElement.lang === x, code);
  assert.equal(
    await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items[1].label),
    message(code, "file"),
  );
}
async function documentForm() {
  await page.locator("[data-document-open]").first().click();
  await page.locator("#document-goal").waitFor();
}
async function importPDF() {
  await app.evaluate(({ dialog }, file) => {
    const original = dialog.showOpenDialog;
    dialog.showOpenDialog = async () => {
      dialog.showOpenDialog = original;
      return { canceled: false, filePaths: [file] };
    };
  }, pdf);
  await page.locator("[data-document-pdf]").click();
  await page
    .locator('[data-detected-language="az"]')
    .waitFor({ timeout: 120000 });
  await page.locator("[data-start-pdf]").waitFor();
}
async function checkDocument(ui, source, lesson) {
  await page.locator(".document-question legend").waitFor({ timeout: 120000 });
  const s = read(),
    d = s.document;
  assert.equal(s.detectedSourceLanguage, source);
  assert.equal(s.sessionLearningLanguage, lesson);
  assert.equal(d.graph.language, lesson);
  assert.equal(await html(), ui);
  assert.equal(
    await page.locator(".document-lesson header h1").getAttribute("lang"),
    lesson,
  );
  assert.ok(d.graph.nodes.every((n) => s.source.includes(n.sourceQuote)));
  assert.ok(
    (await page.locator(".document-question legend").textContent()).includes(
      d.question.prompt.split("\n")[0],
    ),
  );
  return s;
}
async function run() {
  root = newRoot();
  await open();
  const locale = await app.evaluate(
    ({ app }) => app.getPreferredSystemLanguages()[0] || app.getLocale(),
  );
  assert.equal(await html(), systemLanguage(locale));
  await settings();
  for (const code of locales) {
    await ui(code);
    assert.equal(await lang("default").inputValue(), "auto");
    assert.equal(
      await lang("interface").getAttribute("aria-label"),
      tIn(code, "Arayüz dili"),
    );
    assert.equal(
      await lang("default").getAttribute("aria-label"),
      tIn(code, "Varsayılan ders dili"),
    );
    assert.equal(
      await page.locator(".language-settings h3").innerText(),
      tIn(code, "Diller"),
    );
    await shot("settings-" + code);
  }
  await closeSettings();
  await documentForm();
  await importPDF();
  assert.equal(
    await page.locator("[data-detected-language]").innerText(),
    "Algılanan dil · Azərbaycan dili",
  );
  await shot("detected-az");
  assert.equal(await lang("session").inputValue(), "auto");
  await page.locator("[data-start-pdf]").click();
  const before = await checkDocument("tr", "az", "az");
  assert.equal(before.document.graph.coverage.pages, 96);
  assert.equal(before.document.graph.nodes.length, 166);
  await shot("tr-az");
  await page.locator(".document-option").first().click();
  await page.locator("#document-reason").fill("My first answer");
  await settings();
  await ui("en");
  assert.deepEqual(read(), before);
  await lang("default").selectOption("az");
  await page.waitForFunction(
    async () =>
      (await window.learning.languages()).defaultLearningLanguage === "az",
  );
  await closeSettings();
  await checkDocument("en", "az", "az");
  assert.equal(
    await page.locator(".session-open .session-name").innerText(),
    tIn("en", "7 günde sınava hazırlanmak"),
  );
  assert.equal(
    await page.locator(".document-props dd").first().innerText(),
    tIn("en", "7 günde sınava hazırlanmak"),
  );
  await shot("en-az");
  await app.close();
  await open();
  const resumed = await checkDocument("en", "az", "az");
  assert.equal(resumed.draft.reason, "My first answer");
  assert.equal(resumed.draft.answer, before.document.question.options[0]);
  assert.equal(
    await page.locator("#document-reason").inputValue(),
    "My first answer",
  );
  await settings();
  assert.equal(await lang("default").inputValue(), "az");
  await lang("current").selectOption("tr");
  await page.waitForFunction(
    async () => (await window.learning.load()).sessionLearningLanguage === "tr",
  );
  await closeSettings();
  const changed = await checkDocument("en", "az", "tr");
  assert.deepEqual(changed.attempts, before.attempts);
  assert.deepEqual(changed.draft, resumed.draft);
  assert.deepEqual(
    changed.document.graph.nodes.map((n) => [
      n.id,
      n.sourceQuote,
      n.sourcePages,
      n.requires,
    ]),
    before.document.graph.nodes.map((n) => [
      n.id,
      n.sourceQuote,
      n.sourcePages,
      n.requires,
    ]),
  );
  await page.locator("[data-document-submit]").click();
  await page.waitForFunction(
    async () => (await window.learning.load()).attempts.length === 1,
  );
  await page.locator(".document-feedback").waitFor();
  await shot("en-tr");
  console.log(
    "PDF",
    read().document.question?.prompt,
    read().document.graph.coverage.pages,
    read().document.graph.nodes.length,
  );
  await app.close();
  root = newRoot();
  await open();
  await documentForm();
  await page.locator("#document-text").fill("A = B + C");
  await page.locator("[data-document-text]").click();
  await lang("confirm").waitFor();
  assert.ok(!fs.existsSync(file("state")));
  await page.keyboard.press("Escape");
  await lang("confirm").waitFor({ state: "hidden" });
  await app.close();
  let count = 0;
  for (const code of locales) {
    root = newRoot();
    await open();
    await settings();
    await ui(code);
    await closeSettings();
    for (const source of locales)
      for (const choice of ["auto", ...locales]) {
        if (count % 12)
          await page.locator(".sidebar-actions button").first().click();
        await documentForm();
        await page.locator("#document-text").fill(samples[source]);
        await page
          .locator('[data-detected-language="' + source + '"]')
          .waitFor();
        await lang("session").selectOption(choice);
        await page.locator("[data-document-text]").click();
        const s = await checkDocument(
          code,
          source,
          choice === "auto" ? source : choice,
        );
        const language = choice === "auto" ? source : choice;
        assert.equal(s.document.question.language, language);
        assert.equal(
          await page
            .locator(".document-question fieldset")
            .getAttribute("lang"),
          language,
        );
        assert.equal(
          await page.locator("[data-document-submit]").innerText(),
          tIn(code, "Kontrol et"),
        );
        assert.match(
          s.document.question.prompt,
          { en: /Which concept/, tr: /hangi kavram/i, az: /hansı anlayış/ }[
            language
          ],
        );
        assert.equal(s.history.length, count % 12);
        assert.equal(read("languages").defaultLearningLanguage, "auto");
        if (code === "az" && source === "en" && choice === "auto")
          await shot("az-en");
        count++;
      }
    await app.close();
  }
  console.log("Electron combinations", count);
  if (process.env.ZEHIN_LEGACY_STATE) {
    root = newRoot();
    fs.copyFileSync(process.env.ZEHIN_LEGACY_STATE, file("state"));
    const original = read();
    assert.equal(original.sessionLearningLanguage, undefined);
    await open();
    await page.locator(".document-question legend").waitFor();
    await settings();
    assert.equal(await lang("current").inputValue(), "az");
    await ui("en");
    assert.deepEqual(read(), original);
    await lang("current").selectOption("tr");
    await page.waitForFunction(
      async () =>
        (await window.learning.load()).sessionLearningLanguage === "tr",
    );
    await closeSettings();
    const updated = await checkDocument("en", "az", "tr");
    assert.deepEqual(updated.attempts, original.attempts);
    assert.deepEqual(updated.document.learner, original.document.learner);
    assert.equal(updated.source, original.source);
    assert.equal(updated.document.question.id, original.document.question.id);
    assert.equal(updated.document.question.language, "tr");
    assert.equal(
      updated.document.question.options.indexOf(updated.document.question.key),
      original.document.question.options.indexOf(
        original.document.question.key,
      ),
    );
    await app.close();
    await open();
    assert.deepEqual(await checkDocument("en", "az", "tr"), updated);
    await app.close();
    console.log("Legacy course and restart", updated.nodes.length);
  }
  assert.deepEqual(errors, []);
}
run()
  .catch(async (e) => {
    console.error(e, errors, root);
    console.error(
      (
        await page
          ?.locator("body")
          .innerText()
          .catch(() => "")
      )?.slice(-850),
    );
    await shot("failure").catch(() => {});
    process.exitCode = 1;
  })
  .finally(() => app?.close().catch(() => {}));
