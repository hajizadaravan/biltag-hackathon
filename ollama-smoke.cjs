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
// Opt-in, runs only against a local Ollama model. No real student data.
const state = () => JSON.parse(fs.readFileSync(root + "/state.json"));
const source =
  "Bir dikdörtgenin alanı, uzun kenar ile kısa kenarın çarpımıdır. Bir dikdörtgenin çevresi, uzun kenar ile kısa kenarın toplamının iki katıdır.";
function solve(prompt) {
  const [a, b] = prompt.match(/\d+/g).map(Number);
  assert.ok(a > 0 && b > 0);
  if (/alan/iu.test(prompt)) return String(a * b);
  assert.match(prompt, /çevre/iu);
  return String(2 * (a + b));
}
(async () => {
  await launch();
  await p.getByLabel("Model").selectOption("Ollama");
  await p.locator("section textarea").fill("");
  await p.getByText(/Yerleşik kaynak/).waitFor();
  await p
    .locator("section input")
    .first()
    .fill("Dikdörtgenin çevresini ve alanını hesaplamak");
  await p.getByText(/kayıtlı kaynak yok/).waitFor();
  await p.locator("section textarea").fill(source);
  await p.evaluate(() => {
    window.titleEvents = [];
    window.learning.onLessonProgress((titles) =>
      window.titleEvents.push(titles),
    );
  });
  await click("Derse başla");
  await p
    .locator("form h2, p[role=alert]")
    .first()
    .waitFor({ timeout: 145000 });
  assert.equal(
    await p.locator("p[role=alert]").count(),
    0,
    await p.locator("body").innerText(),
  );
  const [first, second] = state().nodes;
  const events = await p.evaluate(() => window.titleEvents);
  assert.deepEqual(events.at(-1), [first.title, second.title]);
  assert.equal(await p.locator(".lesson-stream").count(), 0);
  assert.equal(state().nodes.length, 2);
  for (const n of [first, second]) {
    assert.ok(source.includes(n.quote));
    assert.equal(solve(n.measure), n.measureKey);
    assert.equal(solve(n.question), n.key);
    assert.equal(solve(n.practice), n.practiceKey);
  }
  await answer(solve(first.measure));
  await answer("-1");
  assert.equal(state().index, 1);
  await answer("Önce iki kenarı toplarım");
  await p
    .locator("form textarea")
    .fill("Sadece iki kenarı topladım, diğer ikisini saymadım.");
  await answer("-1");
  await click("Gerekçemi incele");
  await p.getByLabel("Yanıt", { exact: true }).waitFor();
  await p.waitForFunction(
    () => !document.querySelector('input[aria-label="Yanıt"]').disabled,
    null,
    { timeout: 120000 },
  );
  assert.ok(state().attempts.at(-1).feedback);
  await app.close();
  await launch();
  await p.getByText(/Tekrar deneyelim/).waitFor();
  assert.equal(await p.locator("form h2").innerText(), second.question);
  await p.getByLabel("Model").selectOption("Yerel");
  await answer(solve(second.question));
  await click("Yeni sorularla çalış");
  await answer(solve(first.practice));
  await answer(solve(second.practice));
  assert.equal(state().nodes[1].status, "purple");
  await p.locator(".node").last().click();
  await click("Kaynağın tamamı");
  assert.equal(await p.locator("mark").innerText(), second.quote);
  assert.equal(await p.locator(".evidence").count(), 5);
  console.log("PASS", root);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => app?.close());
