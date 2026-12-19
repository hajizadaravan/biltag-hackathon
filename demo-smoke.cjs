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
  await p.setViewportSize({ width: 760, height: 600 });
  const start = p.getByText("Derse başla");
  await start.waitFor();
  const box = await start.boundingBox();
  assert.ok(box.y + box.height <= 600, JSON.stringify(box));
  await click("Model ayarları");
  const dialog = p.getByRole("dialog");
  await dialog.getByRole("button", { name: /OpenRouter Free/ }).click();
  await dialog.locator("input[type=password]").fill("demo-not-a-key");
  await dialog.getByRole("button", { name: /OpenAI API/ }).click();
  assert.equal(await dialog.locator("input").inputValue(), "");
  await p.keyboard.press("Escape");
  await p.getByLabel("Örnek hedef").selectOption("2");
  await start.click();
  for (const x of ["0", "8", "son", "12"]) await answer(x);
  const field = p.getByLabel("Yanıt", { exact: true });
  await p
    .locator(".example-lab")
    .getByRole("button", { name: /İndeks 1/ })
    .press("Enter");
  await p.getByText("puanlar[1] → 84", { exact: true }).waitFor();
  await field.fill("3");
  await click("Model ayarları");
  await dialog.getByRole("button", { name: /Formül atölyesi/ }).click();
  await click("Bu modeli kullan");
  assert.equal(await field.inputValue(), "3");
  await p.getByLabel("Model", { exact: true }).selectOption("Yerel");
  await p.locator("form textarea").fill("Sıfırdan sayıyorum");
  await click("Ön koşulu çalış · İlk konum");
  await field.fill("8");
  await field.press("Enter");
  // Past questions stay in the reading flow, so wait for the question card.
  await p.locator("form h2", { hasText: /12, 24, 36, 48/ }).waitFor();
  assert.equal(await field.inputValue(), "3");
  await answer("36");
  await click("Yeni sorularla çalış");
  await click("Kaynağı aç · Yardımlı çözüm");
  await p.locator("form details[open]").waitFor();
  await answer("0");
  await answer("32");
  const state = JSON.parse(fs.readFileSync(root + "/state.json"));
  assert.deepEqual(
    state.nodes.map((n) => n.status),
    ["green", "purple"],
  );
  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Örnek hedef").selectOption("1");
  await start.click();
  await p.getByText(/bağımsız çözdün/).waitFor();
  await answer("20");
  await answer("0");
  await p.getByText(/Farkı bulurken/).waitFor();
  await p.locator(".node").first().click();
  assert.equal(await p.locator(".dependency-node").count(), 3);
  await p.getByRole("button", { name: "Yakınlaştır", exact: true }).click();
  await p.getByText("%125", { exact: true }).waitFor();
  await p.locator(".dependency-node").last().press("Enter");
  assert.equal(
    await p.locator(".selected-topic").innerText(),
    "Satış farkını bulma",
  );
  await p.locator(".dependency-node").nth(1).click();
  await p.locator("article summary").first().click();
  assert.equal(await p.locator("article").count(), 2);
  assert.equal(
    await p.locator("mark").first().innerText(),
    state.nodes[1].quote,
  );
  await click("Oturuma dön");
  await answer("57");
  await click("Farkı vurgula");
  await p.getByText("86 − 35 = 51", { exact: true }).waitFor();
  await answer("28");
  await p.getByText("Yeni sorularla çalış").waitFor();
  assert.equal(await p.locator(".example-lab").count(), 0);
  console.log("DEMO PASS", box, root);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => app?.close());
