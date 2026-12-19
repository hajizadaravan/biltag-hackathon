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
  await p.setViewportSize({ width: 760, height: 600 });
  const start = p.getByText("Derse başla →");
  await start.waitFor();
  const box = await start.boundingBox();
  assert.ok(box.y + box.height <= 600, JSON.stringify(box));
  await start.click();
  for (const x of ["0", "8", "son", "12"]) await answer(x);
  const field = p.getByLabel("Yanıt", { exact: true });
  await field.fill("3");
  await p.locator("form textarea").fill("Sıfırdan sayıyorum");
  await click("Ön koşulu çalış · İlk konum");
  await field.fill("8");
  await field.press("Enter");
  await p
    .getByText(/12, 24, 36, 48/)
    .first()
    .waitFor();
  assert.equal(await field.inputValue(), "3");
  await answer("36");
  await click("Yeni sorularla çalış →");
  await click("Kaynağı aç · Yardımlı çözüm");
  await p.locator("form details[open]").waitFor();
  await answer("0");
  await answer("32");
  const state = JSON.parse(fs.readFileSync(root + "/state.json"));
  assert.deepEqual(
    state.nodes.map((n) => n.status),
    ["green", "purple"],
  );
  await click("+ Yeni hedef");
  await p.getByLabel("Örnek hedef").selectOption("1");
  await start.click();
  await p.getByText(/bağımsız çözdün/).waitFor();
  await answer("20");
  await answer("0");
  await p.getByText(/Farkı bulurken/).waitFor();
  await p.locator(".node").first().click();
  await p.locator("article summary").first().click();
  assert.equal(await p.locator("article").count(), 2);
  assert.equal(
    await p.locator("mark").first().innerText(),
    state.nodes[1].quote,
  );
  console.log("DEMO PASS", box, root);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => app?.close());
