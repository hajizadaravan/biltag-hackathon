// Plan panel and session map, driven from the normal lesson in a fresh store.
const { _electron } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const dir = "dist/adaptive/screenshots";
fs.mkdirSync(dir, { recursive: true });

(async () => {
  const root = fs.mkdtempSync("/tmp/learning-map-");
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
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const state = () => JSON.parse(fs.readFileSync(root + "/state.json"));
    const card = p.locator("form.question-card");
    const field = card.locator('input[aria-label="Yanıt"]');
    const why = card.locator("textarea");
    const panel = p.locator(".right-panel");
    const plan = panel.locator(".plan");
    const map = p.locator("dialog.session-map");
    let size = { width: 1440, height: 900 };
    async function resize(width, height) {
      size = { width, height };
      await p.setViewportSize(size);
    }
    async function shot(name) {
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflows",
      );
      await p.screenshot({ path: dir + "/" + name + ".png" });
    }
    async function send(answer, reason = "") {
      const before = state();
      await field.fill(answer);
      await why.fill(reason);
      await card.evaluate((f) => {
        f.requestSubmit();
        f.requestSubmit();
      });
      await p.waitForFunction(
        (id) =>
          document.querySelector(".question-card")?.dataset.question !== id,
        before.adaptive.question?.id,
      );
      await p.waitForFunction(() => !document.querySelector(".pending"));
      assert.equal(state().attempts.length, before.attempts.length + 1);
    }
    const transform = () =>
      map.locator(".smap-plane").evaluate((e) => e.style.transform);
    const current = () =>
      plan.locator('.plan-topic[aria-current="step"]').innerText();

    await resize(1440, 900);
    await p.getByText("Derse başla", { exact: true }).click();
    await field.waitFor();
    await send("0", "İndeks sıfırdan başlar");
    await card.getByText(/12, 24, 36, 48/).waitFor();

    // Plan: four stages, Ders active, the main target active.
    await plan.waitFor();
    const stages = plan.locator(".lesson-path li");
    assert.equal(await stages.count(), 4);
    assert.equal(
      await plan.locator('.lesson-path [aria-current="step"]').innerText(),
      "2\nDers",
    );
    assert.ok(
      await plan
        .getByRole("button", { name: "Ön değerlendirme · tamamlandı" })
        .isVisible(),
    );
    assert.match(await current(), /Verilen indeksteki değeri bul/);
    assert.deepEqual(
      await plan.locator("[data-topic]").evaluateAll((l) =>
        l.map((x) => x.dataset.topic),
      ),
      ["py.index", "py.value", "py.lookup"],
    );
    assert.match(
      await plan.locator(".plan-count").innerText(),
      /3 konu · 1 ders · 1 kayıt/,
    );
    // A later stage neither moves on nor closes the question.
    await plan
      .getByRole("button", { name: "Alıştırma · sırada" })
      .click({ force: true });
    assert.equal(state().phase, "teach");
    assert.ok(await card.isVisible());

    await field.fill("3");
    await why.fill("Sıfırdan sayıram");
    await card.locator("input[type=range]").press("ArrowLeft");
    await shot("plan-wide");

    // Map opens on the active target; closing keeps the typed answer.
    await plan.getByRole("button", { name: "Bilgi haritam" }).click();
    await map.waitFor();
    assert.equal(await map.locator(".smap-node").count(), 3);
    assert.deepEqual(
      await map
        .locator(".smap-edge")
        .evaluateAll((l) => l.map((e) => e.dataset.edge).sort()),
      ["py.index>py.lookup", "py.value>py.lookup"],
    );
    const target = map.locator('.smap-node[data-node="py.lookup"]');
    assert.equal(await target.getAttribute("aria-pressed"), "true");
    assert.equal(await target.getAttribute("data-active"), "true");
    assert.equal(
      await map.locator(".smap-detail h3").innerText(),
      "Verilen indeksteki değeri bul",
    );
    await map
      .locator(".smap-detail .smap-quiet", {
        hasText: /^Henüz değerlendirilmedi$/,
      })
      .waitFor();
    // Prerequisites sit to the left of the skill that needs them.
    const x = async (id) =>
      (await map.locator(`.smap-node[data-node="${id}"]`).boundingBox()).x;
    assert.ok((await x("py.index")) < (await x("py.lookup")));
    assert.ok((await x("py.value")) < (await x("py.lookup")));
    // Everything for the goal fits in the visible area on open.
    const area = await map.locator(".smap-viewport").boundingBox();
    for (const node of await map.locator(".smap-node").all()) {
      const b = await node.boundingBox();
      assert.ok(
        b.x >= area.x && b.x + b.width <= area.x + area.width,
        "node fits",
      );
    }
    // The open question hides answer texts in the map.
    assert.doesNotMatch(await map.innerText(), /\b36\b|\[8, 3, 5\]/);
    await shot("map-wide");

    const fitted = await transform();
    await map.getByRole("button", { name: "Yakınlaştır" }).click();
    assert.notEqual(await transform(), fitted);
    await map.getByRole("button", { name: "Uzaklaştır" }).click();
    await map.getByRole("button", { name: "Uzaklaştır" }).click();
    const zoomed = await transform();
    const view = await map.locator(".smap-viewport").boundingBox();
    await p.mouse.move(view.x + 30, view.y + view.height - 60);
    await p.mouse.down();
    await p.mouse.move(view.x + 130, view.y + view.height - 20, { steps: 4 });
    await p.mouse.up();
    assert.notEqual(await transform(), zoomed);
    await map.locator(".smap-viewport").focus();
    await p.keyboard.press("ArrowLeft");
    await map.getByRole("button", { name: "Sahaya sığdır" }).click();
    assert.equal(await transform(), fitted);

    // Keyboard list shows the same nodes and links.
    await map.getByRole("button", { name: "Liste", exact: true }).click();
    const rows = map.locator(".smap-row");
    assert.equal(await rows.count(), 3);
    await rows.first().focus();
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("Enter");
    assert.equal(
      await map.locator(".smap-detail h3").innerText(),
      "İndeks ve değer farkı",
    );
    assert.equal(
      await map.locator(".smap-list .smap-rel").count(),
      4,
    );
    await shot("map-list");
    await map.getByRole("button", { name: "Graf", exact: true }).click();

    await p.keyboard.press("Escape");
    await map.waitFor({ state: "detached" });
    assert.equal(await field.inputValue(), "3");
    assert.equal(await why.inputValue(), "Sıfırdan sayıram");
    assert.equal(state().phase, "teach");

    // From the map to the İlk konum prerequisite, before any error.
    await plan.locator('[data-topic="py.index"] button').click();
    await map.waitFor();
    assert.equal(await map.locator(".smap-detail h3").innerText(), "İlk konum");
    await map
      .getByRole("button", { name: "Ön koşulu çalış · İlk konum" })
      .click();
    await map.waitFor({ state: "detached" });
    await card.getByText(/8, 3, 5/).waitFor();
    assert.equal(state().adaptive.original.draft.answer, "3");
    assert.equal(state().adaptive.original.chosen, true);
    assert.match(await current(), /İlk konum/);
    assert.match(await current(), /Bu ön koşulu sen açtın/);
    assert.doesNotMatch(await plan.innerText(), /karıştı|tutmadı/);
    assert.match(
      await plan.locator('[data-topic="py.lookup"]').innerText(),
      /İlk konum/,
    );
    assert.match(
      await plan.locator('.lesson-path [aria-current="step"]').innerText(),
      /Ders/,
    );
    await shot("plan-detour");
    await plan.getByRole("button", { name: "Bilgi haritam" }).click();
    await map.locator('.smap-node[data-node="py.index"][data-active]').waitFor();
    assert.ok(
      await map.locator('.smap-edge[data-edge="py.index>py.lookup"][data-active]').count(),
    );
    await shot("map-detour");
    await p.keyboard.press("Escape");

    // Reload keeps the detour; finishing it returns to the main task.
    await p.reload();
    await card.getByText(/8, 3, 5/).waitFor();
    await send("8", "İlk öğe sıfırda");
    await card.getByText(/12, 24, 36, 48/).waitFor();
    assert.equal(await field.inputValue(), "3");
    assert.equal(await why.inputValue(), "Sıfırdan sayıram");
    assert.equal(state().help, true);
    assert.match(await current(), /Verilen indeksteki değeri bul/);
    await send("36", "Sıfırdan iki adım ilerledim");
    assert.equal(state().attempts.at(-1).help, true);
    assert.equal(state().attempts.at(-1).mastered, false);
    assert.equal(state().adaptive.evidence["py.lookup"].state, "helped");

    // Completed stages open for reading.
    await plan
      .getByRole("button", { name: "Ön değerlendirme · tamamlandı" })
      .click();
    await p.locator('.flow .stage[aria-label="Ön değerlendirme"]').waitFor();

    // Independent practice: opening the map is recorded as help.
    await p.getByText("Yeni sorularla çalış", { exact: true }).click();
    await card.getByText(/satışlar/).waitFor();
    const guarded = plan.locator(".map-link[data-help]");
    await guarded.waitFor();
    await plan.getByText(/yardımlı kaydedilir/).waitFor();
    assert.equal(state().help, false);
    await field.fill("32");
    await guarded.click();
    await map.waitFor();
    assert.equal(state().help, true);
    assert.equal(state().support, "source");
    await p.keyboard.press("Escape");
    assert.equal(await field.inputValue(), "32");
    await send("32", "Sıfırdan üç adım");
    assert.equal(state().attempts.at(-1).help, true);

    // Narrow window: floating panel, detail below the graph.
    await resize(760, 600);
    await p.getByLabel("Plan paneli").click();
    await plan.waitFor();
    await shot("plan-narrow");
    await plan.getByRole("button", { name: /Bilgi haritam/ }).click();
    await map.waitFor();
    const graph = await map.locator(".smap-canvas").boundingBox();
    const detail = await map.locator(".smap-detail").boundingBox();
    assert.ok(detail.y >= graph.y + graph.height - 1, "detail below graph");
    const dialogBox = await map.boundingBox();
    assert.ok(dialogBox.x + dialogBox.width <= 760);
    await shot("map-narrow");
    await map.locator(".smap-body").evaluate((e) => (e.scrollTop = 400));
    await shot("map-narrow-detail");
    await map.getByRole("button", { name: "Haritayı kapat" }).click();
    await map.waitFor({ state: "detached" });

    // A classic lesson uses the same Plan and map from its own nodes.
    await resize(1440, 900);
    await p.getByRole("button", { name: "Yeni hedef", exact: true }).first().click();
    await p.getByLabel("Örnek hedef").selectOption("2");
    await p.getByText("Derse başla", { exact: true }).click();
    await p.getByText("İlk öğenin indeksi kaçtır?").first().waitFor();
    assert.equal(state().adaptive, undefined);
    await field.fill("0");
    await card.evaluate((f) => f.requestSubmit());
    await card.getByText(/4, 7, 2/).waitFor();
    await plan.waitFor();
    assert.equal(await plan.locator("[data-topic]").count(), 2);
    await plan.getByRole("button", { name: "Bilgi haritam" }).click();
    await map.waitFor();
    assert.equal(await map.locator(".smap-node").count(), 2);
    assert.equal(
      await map.locator('.smap-node[data-node="py.lookup"]').getAttribute("data-active"),
      "true",
    );
    await shot("map-classic");
    await p.keyboard.press("Escape");

    // A broken prerequisite graph is a load failure, not an empty map.
    const broken = state();
    broken.nodes[0].requires = [broken.nodes[1].id];
    fs.writeFileSync(root + "/state.json", JSON.stringify(broken));
    await p.reload();
    await card.getByText(/4, 7, 2/).waitFor();
    await plan.getByRole("button", { name: "Bilgi haritam" }).click();
    await map.locator('[data-state="error"]').waitFor();
    assert.match(await map.innerText(), /Harita yüklenemedi[\s\S]*döngü/);
    assert.equal(await map.locator('[data-state="empty"]').count(), 0);
    await shot("map-error");
    await map.getByRole("button", { name: "Derse dön" }).click();
    await map.waitFor({ state: "detached" });
    assert.ok(await card.isVisible());

    assert.deepEqual(errors, []);
    console.log("map passed", root);
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
