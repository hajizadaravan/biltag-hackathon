const { _electron } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const root = fs.mkdtempSync("/tmp/learning-smoke-");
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
  await click("Derse başla →");
  await answer("0");
  await answer("8");
  await answer("son");
  await answer("12");
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await app.close();
  await launch();
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await p.locator("select").selectOption("Ollama");
  await answer("36");
  await click("Yeni sorularla çalış →");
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
  assert.equal(s.attempts.length, 7);
  await click("+ Yeni hedef");
  await p.getByLabel("Model").selectOption("Yerel");
  await p.getByLabel("Örnek hedef").selectOption("1");
  await click("Derse başla →");
  await p.getByText(/bağımsız çözdün/).waitFor();
  await answer("20");
  await answer("0");
  await p.getByText(/Farkı bulurken/).waitFor();
  await p.locator(".node").first().click();
  assert.equal(await p.locator("article").count(), 2);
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
