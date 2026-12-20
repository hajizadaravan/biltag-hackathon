// Fills a demo data folder by taking two lessons in the real app, the same way
// a learner would. Nothing is written to state.json by hand: every attempt goes
// through the lesson engine and is graded and saved by it.
//
//   node demo-seed.cjs <data folder> [app executable]
//
// Python listelerini okumak: finished. One answer after opening the source
// (assisted, green) and one without help (independent, purple).
// Satış verilerini okumak: started, one question answered, the rest open.
const { _electron } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const [root, executable] = process.argv.slice(2);
if (!root) {
  console.error("Usage: node demo-seed.cjs <data folder> [app executable]");
  process.exit(2);
}
fs.mkdirSync(root, { recursive: true });
if (fs.existsSync(path.join(root, "state.json"))) {
  console.error("Data folder already has lessons: " + root);
  process.exit(2);
}
const languages = path.join(root, "languages.json");
if (!fs.existsSync(languages))
  fs.writeFileSync(languages, JSON.stringify({ interfaceLanguage: "tr", defaultLearningLanguage: "auto" }));

const env = { ...process.env, LEARNING_ROOT: path.resolve(root) };
delete env.ELECTRON_RUN_AS_NODE;
let app;

(async () => {
  app = await _electron.launch({
    ...(executable ? { executablePath: path.resolve(executable) } : { args: [__dirname] }),
    env,
  });
  const p = await app.firstWindow();
  p.setDefaultTimeout(8000);
  const click = (text) => p.getByText(text, { exact: true }).first().click();
  const answer = async (text) => {
    const field = p.getByLabel("Yanıt", { exact: true });
    await field.fill(text);
    await field.press("Enter");
    await p.waitForFunction(() => !document.querySelector('[aria-label="Yanıt"]')?.value);
  };

  await p.getByLabel("Model", { exact: true }).selectOption("Yerel");
  await p.getByLabel("Örnek hedef").selectOption("2");
  await click("Derse başla");
  for (const text of ["0", "8", "son", "12"]) await answer(text);
  await p.getByText(/Tekrar deneyelim/).waitFor();
  await answer("36");
  await click("Yeni sorularla çalış");
  await click("Kaynağı aç · Yardımlı çözüm");
  await p.locator("form details[open]").waitFor();
  await answer("0");
  await answer("32");
  let state = JSON.parse(fs.readFileSync(path.join(root, "state.json"), "utf8"));
  assert.deepEqual(state.nodes.map((n) => n.status), ["green", "purple"]);

  await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
  await p.getByLabel("Örnek hedef").selectOption("1");
  await click("Derse başla");
  await p.getByText(/bağımsız çözdün/).waitFor();
  await answer("20");
  await p.locator("form h2").first().waitFor();

  state = JSON.parse(fs.readFileSync(path.join(root, "state.json"), "utf8"));
  assert.equal(state.history?.length, 1);
  assert.equal(state.history[0].phase, "done");
  assert.notEqual(state.phase, "done");
  console.log("Seeded " + path.resolve(root));
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => app?.close());
