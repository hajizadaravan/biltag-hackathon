// node integrity-smoke.cjs [packaged-executable] [three-page business PDF]
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { _electron } = require("playwright");

const course = `Lecture 1. Business basics
Revenue is total income from sales.
Cost is money spent on production.
Margin is profit as a fraction of sales.
Lecture 2. Business analysis
Profit requires Revenue.
Forecast is an estimate of future demand.
Budget is a plan for future spending.
Lecture 3. Finance
Interest is the price of borrowing money.
Principal is the initial money borrowed.
Balance is the outstanding sum.`;

function scenario(name, run) {
  test(name, async (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "learning-integrity-"));
    fs.writeFileSync(root + "/languages.json", JSON.stringify({interfaceLanguage:"tr",defaultLearningLanguage:"auto"}));
    const env = { ...process.env, LEARNING_ROOT: root };
    delete env.ELECTRON_RUN_AS_NODE;
    const state = () =>
      JSON.parse(fs.readFileSync(path.join(root, "state.json")));
    const errors = [];
    let app;
    async function launch() {
      if (app) await app.close();
      app = await _electron.launch({
        ...(process.argv[2]
          ? { executablePath: path.resolve(process.argv[2]) }
          : { args: [__dirname] }),
        env,
      });
      const p = await app.firstWindow();
      p.setDefaultTimeout(10000);
      p.on("pageerror", (e) => errors.push(e.message));
      return p;
    }
    t.after(async () => {
      await app?.close();
      if (t.passed) fs.rmSync(root, { recursive: true, force: true });
      else t.diagnostic("Retained state at " + root);
    });
    const p = await launch();
    await run({ p, app, state, launch });
    assert.deepEqual(errors, []);
  });
}

const click = (p, text) => p.getByText(text, { exact: true }).first().click();
const field = (p) => p.getByLabel("Yanıt", { exact: true });
async function answer(p, value, reason = "", guess = false) {
  await field(p).fill(value);
  await p.locator("form textarea").fill(reason);
  if (guess) await p.locator("form input[type=range]").press("Home");
  await field(p).press("Enter");
  await p.waitForFunction(
    () =>
      !document.querySelector('[aria-label="Yanıt"]')?.value &&
      !document.querySelector(".pending"),
  );
}

async function practice(p, adaptive) {
  await p.getByLabel("Örnek hedef").selectOption(adaptive ? "0" : "2");
  await click(p, "Derse başla");
  await answer(p, "0", "İndeks sıfırdan başlar");
  await answer(p, adaptive ? "36" : "7", "Sıfırdan sayıram");
  await click(p, "Yeni sorularla çalış");
  await field(p).waitFor();
}

for (const adaptive of [false, true]) {
  scenario(
    (adaptive ? "adaptive" : "classic") + " Home source access",
    async ({ p, state }) => {
      await practice(p, adaptive);
      const value = adaptive ? "32" : "0";
      await field(p).fill(value);
      await p.locator("form textarea").fill("İndeks sıfırdan başlar");
      await click(p, "Ana ekran");
      await p.locator(".home").waitFor();
      const composer = await p
        .locator(".source-field textarea")
        .evaluateAll((els) =>
          els.some((el) => el.value.includes("ilk öğenin indeksi")),
        );
      const graph = await p.locator(".home-canvas").isVisible();
      if (graph) {
        await p.locator(".dependency-node").first().click();
        await click(p, "Kaynağın tamamı");
        await p.locator("mark").first().waitFor();
        await click(p, "Oturuma dön");
      } else {
        await p.locator(".session-open").click();
      }
      assert.equal(await field(p).inputValue(), value);
      assert.equal(
        await p.locator("form textarea").inputValue(),
        "İndeks sıfırdan başlar",
      );
      await answer(p, value, "İndeks sıfırdan başlar");
      const last = state().attempts.at(-1);
      console.log({
        composer,
        graph,
        help: last.help,
        mastered: last.mastered,
        status: state().nodes.find((n) => n.id === last.id).status,
      });
      assert.equal(last.correct, true);
      assert.equal(last.help, composer || graph);
      if (composer || graph) {
        assert.notEqual(last.mastered, true);
        assert.notEqual(
          state().nodes.find((n) => n.id === last.id).status,
          "purple",
        );
      }
    },
  );
}

scenario("unconfirmed guess cannot transfer to sales", async ({ p, state }) => {
  await practice(p, true);
  await answer(p, "32", "tahmin ettim", true);
  const last = state().attempts.at(-1);
  assert.equal(last.correct, true);
  assert.equal(last.mastered, false);
  assert.equal(last.next.step, "check");
  await p
    .getByRole("button", { name: "Yeni hedef", exact: true })
    .first()
    .click();
  await p.getByLabel("Örnek hedef").selectOption("1");
  await click(p, "Derse başla");
  await field(p).waitFor();
  assert.equal(state().nodes[0].priorGoal, undefined);
  assert.doesNotMatch(await p.locator("main").innerText(), /bağımsız çözdün/);
});

async function documentLesson(p, text, app, pdf) {
  await p.locator("[data-document-open]").first().click();
  await p.locator("#document-goal").fill("exam");
  await p.locator(".document-provider select").selectOption("");
  if (pdf) {
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: [file],
      });
    }, fs.realpathSync(pdf));
    await p.locator("[data-document-pdf]").click();
    await p.locator("[data-start-pdf]").click({timeout:180000});
  } else {
    await p.locator("#document-text").fill(text);
    await p.locator("[data-document-text]").click();
  }
  await p.locator(".document-question").waitFor();
}

scenario(
  "blind business exam cannot clear the path or disclose interim results",
  async ({ p, app, state }) => {
    await documentLesson(p, course, app, process.argv[3]);
    await p.locator('[data-atlas="days"]').click();
    await p.locator('[data-day-start="6"]').click();
    await p.locator(".document-day").first().waitFor();
    const counts = [];
    let shortcuts = 0;
    for (let i = 0; i < 9; i++) {
      counts.push(
        ...(await p
          .locator(".document-props .pill, .document-feedback")
          .allTextContents()),
      );
      const awaitDay = await p.locator(".document-day").first().textContent();
      const options = await p
        .locator(".document-option .option-text")
        .allTextContents();
      const right = options.map((label) => label.split(" → ")[1]);
      const singletons = right.filter(
        (v) => v && right.filter((x) => x === v).length === 1,
      );
      if (singletons.length === 1) shortcuts++;
      const pick = singletons.length === 1 ? right.indexOf(singletons[0]) : 0;
      await p.locator(".document-option").nth(pick).click();
      await p.locator("[data-document-submit]").click();
      await p.waitForFunction(
        (prev) =>
          document.querySelector(".document-result") ||
          document.querySelector(".document-day")?.textContent !== prev,
        awaitDay,
      );
    }
    await p.locator(".document-result").waitFor();
    const { attempts, document: d } = state();
    const result = {
      shortcuts,
      correct: attempts.filter((a) => a.correct).length,
      mastered: attempts.filter((a) => a.mastered).length,
      remaining: d.roadmap.path.length,
      counts,
    };
    console.log(result);
    assert.equal(attempts.length, 9);
    assert.equal(shortcuts, 0);
    assert.ok(result.correct < 9);
    assert.equal(result.mastered, 0);
    assert.equal(result.remaining, 9);
    assert.deepEqual(counts, []);
  },
);

scenario(
  "Sun and Ice save a correct answer only once across restart",
  async ({ p, state, launch }) => {
    await documentLesson(p, "Sun is hot. Ice is cold.");
    await p.locator(".document-option").filter({ hasText: "Sun" }).click();
    await p.locator(".document-question").evaluate((form) => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await p
      .locator(".document-feedback, [role=alert], .document-result")
      .first()
      .waitFor();
    console.log(
      await p.locator(".document-feedback, [role=alert]").allTextContents(),
    );
    assert.equal(state().attempts.length, 1);
    assert.equal(state().attempts[0].correct, true);
    assert.equal(state().attempts[0].answer, "Sun");
    const reopened = await launch();
    await reopened.locator(".document-lesson").waitFor();
    assert.equal(state().attempts.length, 1);
    assert.equal(state().document.question, null);
    assert.equal(state().document.exhausted, true);
    assert.equal(await reopened.locator("[data-document-submit]").count(), 0);
    await reopened.locator('[data-atlas="map"]').click();
    await reopened.locator("dialog.atlas[open]").waitFor();
    assert.equal(state().attempts.length, 1);
  },
);

scenario(
  "classic uncertain practice stays unverified in the lesson and plan",
  async ({ p, state }) => {
    await practice(p, false);
    await answer(p, "0", "tahmin ettim", true);
    const rail = p.locator(".practice-rail");
    if (!(await rail.isVisible())) await p.keyboard.press("Meta+j");
    await rail.waitFor();
    assert.doesNotMatch(
      await rail.locator("li").first().innerText(),
      /Bağımsız/,
    );
    assert.equal(state().attempts.at(-1).mastered, false);
    assert.equal(await p.locator(".verdict [data-tone=purple]").count(), 0);
    await answer(p, "32", "Sıfırdan sayıram");
    await click(p, "Yeni soruyla dene");
    await p
      .locator("form h2")
      .filter({ hasText: /64, 22, 17/ })
      .waitFor();
  },
);

scenario(
  "classic diagnostic map saves assistance before display and across restart",
  async ({ p, state, launch }) => {
    await p.getByLabel("Örnek hedef").selectOption("2");
    await click(p, "Derse başla");
    await field(p).fill("0");
    await p.locator("form textarea").fill("Sıfırdan sayıram");
    const map = p.locator(".map-link");
    if (!(await map.isVisible())) await p.keyboard.press("Meta+j");
    await map.click();
    await p.locator(".smap-detail").waitFor();
    assert.equal(state().help, true);
    const reopened = await launch();
    assert.equal(await field(reopened).inputValue(), "0");
    assert.equal(
      await reopened.locator("form textarea").inputValue(),
      "Sıfırdan sayıram",
    );
    await answer(reopened, "0", "Sıfırdan sayıram");
    assert.equal(state().attempts[0].help, true);
    assert.equal(state().help, false);
  },
);
