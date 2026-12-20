// Checks the window shell: themes, shortcuts, command palette, sidebar, the
// side panel and the selection menu. Set LEARNING_SCREENSHOTS to a folder to
// save each screen.
const { _electron } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const root = fs.mkdtempSync("/tmp/learning-workspace-");
const shots = process.env.LEARNING_SCREENSHOTS;
fs.writeFileSync(root + "/languages.json", JSON.stringify({interfaceLanguage:"tr",defaultLearningLanguage:"auto"}));
const env = { ...process.env, LEARNING_ROOT: root };
delete env.ELECTRON_RUN_AS_NODE;
const charcoal = "rgb(25, 25, 25)",
  paper = "rgb(255, 255, 255)";
let app, p;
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
async function scheme(name) {
  await p.emulateMedia({ colorScheme: name });
}
async function size(width, height) {
  await p.setViewportSize({ width, height });
}
async function fits(name) {
  await p.waitForTimeout(120);
  const overflow = await p.evaluate(() => {
    // Anything inside a clipping box that itself fits the window is fine.
    const clipped = (e) => {
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement)
        if (
          getComputedStyle(a).overflowX !== "visible" &&
          a.getBoundingClientRect().right <= innerWidth + 1
        )
          return true;
      return false;
    };
    const wide = [...document.querySelectorAll("body *")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width && r.right > innerWidth + 1 && !clipped(e);
    });
    return {
      page: document.documentElement.scrollWidth - innerWidth,
      elements: wide.map((e) => e.className || e.tagName).slice(0, 5),
    };
  });
  assert.ok(overflow.page <= 0, name + " " + JSON.stringify(overflow));
  assert.deepEqual(overflow.elements, [], name);
  if (!shots) return;
  await p.evaluate(() => document.activeElement?.blur?.());
  await p.mouse.move(1, 1);
  await p.waitForTimeout(180);
  await p.screenshot({ path: path.join(shots, name + ".png") });
}
async function background(color) {
  await p.waitForFunction(
    (c) => getComputedStyle(document.body).backgroundColor === c,
    color,
  );
}
async function theme(name) {
  await p.keyboard.press("Meta+,");
  const dialog = p.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Görünüm" }).click();
  await dialog.getByRole("button", { name, exact: true }).click();
  await p.keyboard.press("Escape");
  await p.locator(".preferences").waitFor({ state: "detached" });
}

(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  app = await _electron.launch({
    ...(process.argv[2]
      ? { executablePath: process.argv[2] }
      : { args: ["."] }),
    env,
  });
  p = await app.firstWindow();
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => console.error(e.message));
  await scheme("light");
  await size(1440, 900);
  const start = p.getByRole("button", { name: "Derse başla" });
  await start.waitFor();
  await p.waitForFunction(
    () => !document.querySelector(".composer-card .primary")?.disabled,
  );
  // The first launch follows macOS.
  await background(paper);
  await fits("start");
  await size(760, 600);
  await fits("start-compact");
  const box = await start.boundingBox();
  assert.ok(box.y + box.height <= 600, JSON.stringify(box));

  await p.keyboard.press("Meta+,");
  const dialog = p.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Görünüm", selected: true }).waitFor();
  await fits("settings-compact");
  await dialog.getByRole("button", { name: "macOS’u izle" }).click();
  await background(paper);
  await scheme("dark");
  await background(charcoal);
  await scheme("light");
  await dialog.getByRole("button", { name: "Açık", exact: true }).click();
  await dialog.getByRole("tab", { name: "Okuma" }).click();
  await dialog.getByRole("switch", { name: /serif/ }).waitFor();
  await dialog.getByRole("tab", { name: "Modeller" }).click();
  await dialog.getByRole("button", { name: /OpenAI API/ }).click();
  await fits("settings-models-compact");
  await p.keyboard.press("Escape");
  await p.locator(".preferences").waitFor({ state: "detached" });
  await scheme("dark");
  await background(paper);

  await size(1440, 900);
  await p.getByLabel("Örnek hedef").selectOption("2");
  await start.click();
  for (const x of ["0", "8", "son"]) await answer(x);
  await p.locator(".example-lab").waitFor();
  await p
    .locator(".example-lab")
    .getByRole("button", { name: /İndeks 2/ })
    .click();
  await fits("lesson-light");
  await theme("Koyu");
  await background(charcoal);
  await fits("lesson");
  await answer("12");
  await p.getByText(/Tekrar deneyelim/).waitFor();
  const field = p.getByLabel("Yanıt", { exact: true });
  const thinking = p.locator("form textarea");
  await field.fill("3");
  await thinking.fill("Sıfırdan sayıyorum");
  await fits("lesson-retry");

  // Selecting lesson text offers Sor and Alıntıla.
  const passage = p.locator(".flow p.teacher").first();
  const menu = p.getByRole("toolbar", { name: "Seçili metin" });
  await passage.click({ clickCount: 3 });
  await menu.waitFor();
  await fits("selection");
  await menu.getByRole("button", { name: "Alıntıla" }).click();
  assert.match(await thinking.inputValue(), /^Sıfırdan sayıyorum\n“.+” $/su);
  await thinking.fill("Sıfırdan sayıyorum");
  await passage.click({ clickCount: 3 });
  await menu.getByRole("button", { name: "Sor" }).click();
  const panel = p.locator(".right-panel");
  await panel.waitFor();
  await p.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Yan soru",
  );
  const side = p.getByLabel("Yan soru", { exact: true });
  await side.fill("Sayma sıfırdan mı başlıyor?");
  await side.press("Enter");
  await panel.locator(".chat-log .reply:not(.pending)").first().waitFor();
  assert.equal(await panel.locator(".chat-log .bubble").count(), 1);
  assert.equal(await field.inputValue(), "3");
  await fits("side-question");
  await panel.getByRole("tab", { name: "Plan" }).click();
  await fits("panel-plan");
  await p.keyboard.press("Meta+j");
  await panel.waitFor({ state: "detached" });
  await p.keyboard.press("Meta+j");
  await panel.waitFor();
  const before = await panel.evaluate((e) => e.offsetWidth);
  await panel.getByRole("separator").focus();
  await p.keyboard.press("ArrowLeft");
  assert.equal(await panel.evaluate((e) => e.offsetWidth), before + 16);
  await p.keyboard.press("Meta+j");
  await panel.waitFor({ state: "detached" });

  await theme("Açık");
  await size(760, 600);
  await fits("lesson-compact-light");
  await theme("Koyu");
  await fits("lesson-compact");
  await p.keyboard.press("Meta+j");
  await panel.waitFor();
  await fits("panel-compact");
  await p.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  await size(1440, 900);
  await p.locator(".sidebar").waitFor();

  await p.keyboard.press("Meta+b");
  await p.locator(".sidebar").waitFor({ state: "detached" });
  await fits("lesson-focus");
  await p.keyboard.press("Meta+b");
  await p.locator(".sidebar").waitFor();

  await p.keyboard.press("Meta+k");
  const search = p.getByRole("combobox", { name: "Komut veya ders ara" });
  await search.waitFor();
  await fits("palette");
  await search.fill("olmayan sonuç");
  await p.getByText("Eşleşme bulunamadı.").waitFor();
  await search.fill("harita");
  await search.press("Enter");
  await p.locator(".dependency-map").waitFor();
  assert.equal(await p.locator(".commands").count(), 0);
  await fits("map-from-palette");
  await p.keyboard.press("Escape");
  await p.locator("form h2").waitFor();
  assert.equal(await field.inputValue(), "3");
  assert.equal(await thinking.inputValue(), "Sıfırdan sayıyorum");

  await answer("36");
  await click("Yeni sorularla çalış");
  await p.locator(".phase-label[data-independent=true]").waitFor();
  await fits("practice");
  await p.keyboard.press("Meta+k");
  await search.waitFor();
  const options = await p.getByRole("option").allInnerTexts();
  for (const hidden of ["Bilgi haritam", "İlk konum", "Değeri bulma"])
    assert.ok(!options.some((o) => o.includes(hidden)), hidden);
  await p.keyboard.press("Escape");
  await p.locator(".commands").waitFor({ state: "detached" });
  assert.equal(
    await p.locator(".node, .map-link:not([data-help]), form details").count(),
    0,
  );
  await p.keyboard.press("Meta+j");
  await p.getByText("Sıra sende").waitFor();
  assert.ok(await panel.getByRole("tab", { name: "Yan soru" }).isDisabled());
  await fits("practice-panel");
  await p.keyboard.press("Meta+j");
  await answer("0");
  // Independent work keeps only Alıntıla.
  await p.locator(".flow .result-card p.teacher").first().click({ clickCount: 3 });
  await menu.waitFor();
  assert.deepEqual(await menu.getByRole("button").allInnerTexts(), ["Alıntıla"]);
  await fits("practice-result");
  await p.keyboard.press("Escape");
  await menu.waitFor({ state: "detached" });
  await answer("32");
  await p.locator("h2").filter({ hasText: "Oturum özeti" }).waitFor();
  await fits("summary");

  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Örnek hedef").selectOption("1");
  await fits("start-second-goal");
  await start.click();
  await p.getByText(/bağımsız çözdün/).waitFor();
  await fits("lesson-transfer");
  await answer("20");
  await answer("0");
  await p.getByText(/Farkı bulurken/).waitFor();
  await answer("57");
  await click("Farkı vurgula");
  await p.getByText("86 − 35 = 51", { exact: true }).waitFor();
  await fits("lesson-sales");
  await p.locator(".previous summary").first().click();
  await fits("lesson-history");

  await p.keyboard.press("Meta+k");
  await search.fill("python");
  await p.getByRole("option", { name: /Python listelerini okumak/ }).waitFor();
  await search.press("Enter");
  await p.locator("h2").filter({ hasText: "Oturum özeti" }).waitFor();
  assert.equal(await p.locator(".previous").count(), 1);
  await p.locator(".node").last().click();
  await p.locator(".dependency-node").nth(2).waitFor();
  assert.equal(await p.locator(".dependency-node").count(), 3);
  await p.locator(".dependency-node").nth(1).click();
  await p.locator("article summary").first().click();
  await fits("map");
  await p.getByRole("button", { name: "Liste", exact: true }).click();
  await p.locator(".relation-row").first().waitFor();
  await fits("map-list");
  await p.getByRole("button", { name: "Graf", exact: true }).click();
  await theme("Açık");
  await fits("map-light");
  await size(760, 600);
  await fits("map-compact-light");
  await size(1440, 900);
  await click("Oturuma dön");
  await p.getByRole("button", { name: "Model ayarları" }).first().click();
  await dialog.getByRole("button", { name: /Ollama/ }).click();
  await fits("settings-light");
  await dialog.getByRole("tab", { name: "Görünüm" }).click();
  await dialog.getByRole("button", { name: "Koyu", exact: true }).click();
  await fits("settings");
  await p.keyboard.press("Escape");
  await p.locator(".preferences").waitFor({ state: "detached" });
  await p.keyboard.press("Meta+k");
  await search.fill("model");
  await fits("palette-model");
  await search.press("Enter");
  await p.locator(".preferences[open]").waitFor();
  await p.keyboard.press("Escape");
  await p.locator(".preferences").waitFor({ state: "detached" });

  await click("Ana ekran");
  await p.locator(".home-canvas .dependency-node").first().waitFor();
  await fits("home-graph");
  await p.getByRole("button", { name: "Grafiği gizle" }).click();
  await p.locator(".home-summary").waitFor();
  await fits("home-summary");
  await p.getByRole("button", { name: "Grafiği göster" }).click();
  await size(1920, 1080);
  await fits("home-wide");
  await size(760, 600);
  await fits("home-compact");
  await size(1440, 900);

  await p.getByLabel("Model", { exact: true }).selectOption("Formula");
  await p.locator("section textarea").fill("Gelir = fiyat / adet");
  await start.click();
  await p.locator("p[role=alert]").waitFor();
  assert.match(await p.locator("p[role=alert]").innerText(), /^1\. satırda/u);
  await fits("start-error");
  await p.getByRole("button", { name: "Uyarıyı kapat" }).click();
  assert.equal(await p.locator("p[role=alert]").count(), 0);
  console.log("WORKSPACE PASS", root);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => app?.close());
