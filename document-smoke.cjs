// node document-smoke.cjs "/path/to/text-based-course.pdf"
// Use an actual course with at least one prerequisite and two distinct concepts.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { _electron } = require("playwright");
const { setTimeout: delay } = require("node:timers/promises");

async function main() {
  assert.ok(process.argv[2], "Usage: node document-smoke.cjs <course.pdf>");
  const pdf = fs.realpathSync(process.argv[2]);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "learning-document-"));
  fs.writeFileSync(root + "/languages.json", JSON.stringify({interfaceLanguage:"tr",defaultLearningLanguage:"auto"}));
  const env = { ...process.env, LEARNING_ROOT: root };
  delete env.ELECTRON_RUN_AS_NODE;
  const state = () =>
    JSON.parse(fs.readFileSync(path.join(root, "state.json"), "utf8")).document;
  const errors = [];
  let app;
  async function open() {
    app = await _electron.launch({ ...(process.argv[3]?{executablePath:path.resolve(process.argv[3])}:{args:[__dirname]}), env });
    const page = await app.firstWindow();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (e) => errors.push(e.message));
    return page;
  }
  async function saved(predicate) {
    const end = Date.now() + 15000;
    while (Date.now() < end) {
      const d = state();
      if (predicate(d)) return d;
      await delay(100);
    }
    throw Error("The expected document transition was not saved.");
  }
  const lesson = ".document-lesson";
  const question = ".document-question";
  try {
    let page = await open();
    // Intercept only the OS picker. Extraction, analysis, storage, and all
    // subsequent interactions run through the actual application.
    await app.evaluate(({ dialog }, file) => {
      const original = dialog.showOpenDialog;
      dialog.showOpenDialog = async () => {
        dialog.showOpenDialog = original;
        return { canceled: false, filePaths: [file] };
      };
    }, pdf);
    await page.locator("[data-document-open]").first().click();
    await page
      .locator("#document-goal")
      .fill("Bütün mövzuları 7 günə imtahan üçün öyrənmək");
    await page.locator(".document-provider select").selectOption("");
    await page.locator("[data-document-pdf]").click();
    await page.locator("[data-start-pdf]").click({timeout:180000});
    await page.locator(question).waitFor({ timeout: 180000 });
    const initial = state();
    const { graph } = initial;
    const child = graph.nodes.find(
      (n) => n.requires.length && n.id !== initial.activeId,
    );
    assert.ok(child, "The PDF must contain an identifiable prerequisite.");
    assert.ok(graph.coverage.pages > 0);
    assert.equal(graph.coverage.analyzedPages.length, graph.coverage.pages);
    assert.equal(initial.roadmap.days.length, 7);
    assert.ok(
      initial.roadmap.path.indexOf(child.requires[0]) <
        initial.roadmap.path.indexOf(child.id),
    );
    assert.equal(initial.roadmap.weak.length, 0);

    await page.locator(lesson + ' [data-atlas="map"]').click();
    const map = page.locator("dialog.atlas[open]");
    await map.locator(".atlas-node[data-active]").waitFor();
    const dots = map.locator(".atlas-node[data-node]");
    assert.equal(await map.locator(".atlas-detail").count(), 0);
    assert.equal(await dots.locator(".atlas-dot").count(), graph.nodes.length);
    const labels = await dots.evaluateAll((elements) =>
      Object.fromEntries(
        elements.map((el) => [el.dataset.node, el.getAttribute("aria-label")]),
      ),
    );
    for (const n of graph.nodes) {
      assert.ok(
        labels[n.id]?.startsWith(n.title + " · "),
        "Source label for " + n.id,
      );
    }

    const hovered = map.locator(`.atlas-node[data-node="${child.id}"]`);
    await hovered.hover();
    const tooltip = map.getByRole("tooltip");
    await tooltip.waitFor();
    assert.ok((await tooltip.textContent()).startsWith(child.title));
    assert.equal(
      await map.locator(".atlas-detail").count(),
      0,
      "Hover only previews",
    );
    const neighbors = new Set([child.id]);
    for (const { from, to } of graph.edges) {
      if (from === child.id) neighbors.add(to);
      if (to === child.id) neighbors.add(from);
    }
    const dimmed = await map
      .locator(".atlas-node[data-dim]")
      .evaluateAll((elements) => elements.map((el) => el.dataset.node));
    assert.deepEqual(
      dimmed.sort(),
      graph.nodes
        .map((n) => n.id)
        .filter((id) => !neighbors.has(id))
        .sort(),
    );

    // Compare layout coordinates, independent of viewport scale and transitions.
    const positions = () =>
      dots.evaluateAll((elements) =>
        Object.fromEntries(
          elements.map((el) => [
            el.dataset.node,
            [el.style.left, el.style.top],
          ]),
        ),
      );
    const original = await positions();
    const collapse = map.locator('[data-tool="collapse"]');
    await collapse.click();
    await tooltip.waitFor({ state: "hidden" });
    assert.equal(await dots.count(), 0);
    assert.ok(await map.locator('.atlas-hub[aria-expanded="false"]').count());
    await collapse.click();
    assert.deepEqual(
      await positions(),
      original,
      "Expanding restores all concept positions",
    );
    await map.locator(".atlas-close").click();
    await map.waitFor({ state: "detached" });
    await page.locator(lesson + ' [data-atlas="map"]').click();
    await map.locator(".atlas-node[data-active]").waitFor();
    assert.deepEqual(
      await positions(),
      original,
      "Reopening preserves the layout",
    );

    const transform = () =>
      map.locator(".atlas-plane").evaluate((el) => el.style.transform);
    const initialCamera = await transform();
    await map.locator('[data-tool="plus"]').click();
    const zoomed = await transform();
    assert.notEqual(zoomed, initialCamera, "Zoom changed the camera");
    await map.locator(".atlas-viewport").press("ArrowLeft");
    assert.notEqual(await transform(), zoomed, "Pan moved the plane");
    await map.locator('[data-tool="fit"]').click();
    if (await map.locator(".atlas-summary").count()) {
      assert.ok((await map.locator(".atlas-summary").count()) > 1);
    }
    await map.locator(".atlas-search input").fill(child.title);
    await map
      .locator(".atlas-results button")
      .filter({ hasText: child.title })
      .first()
      .click();
    // A short title can also match another concept. Select by id in the
    // outline if the first text result is ambiguous.
    if (
      (await map
        .locator(".atlas-node[aria-pressed=true]")
        .getAttribute("data-node")) !== child.id
    ) {
      await map.locator('[data-view="tree"]').click();
      await map.locator(`.atlas-row[data-node="${child.id}"]`).click();
    }
    assert.equal(
      await map.locator(".atlas-detail h3").textContent(),
      child.title,
    );
    await map.locator('[data-view="days"]').click();
    assert.equal(await map.locator(".atlas-days [data-day]").count(), 7);
    await map.locator('[data-view="roadmap"]').click();
    await map.locator('[data-tool="focus"]').click();
    await map
      .locator(`.atlas-edge[data-edge="${child.requires[0]}>${child.id}"]`)
      .waitFor({ state: "attached" });
    await map.locator('[data-action="practice"]').click();
    await map.waitFor({ state: "detached" });
    const before = await saved(
      (d) => d.activeId === child.id && d.question.kind === "application",
    );
    const reason = "Seçimimə əminəm.";
    async function submit(d, correct) {
      const index = d.question.options.findIndex(
        (value) => (value === d.question.key) === correct,
      );
      assert.ok(index >= 0);
      const form = page.locator(question);
      const radio = form.locator('[name="document-answer"]').nth(index);
      await form.locator(".document-option").nth(index).click();
      assert.equal(await radio.inputValue(), d.question.options[index]);
      assert.ok(await radio.isChecked());
      await form.locator("#document-reason").fill(reason);
      await form.locator('input[type="range"]').press("End");
      await form.locator("[data-document-submit]").click();
      return saved((next) => next.question?.id !== d.question.id);
    }
    const missed = await submit(before, false);
    assert.ok(child.requires.includes(missed.activeId));
    assert.equal(missed.returnPoint.question.id, before.question.id);
    assert.equal(missed.learner[child.id].status, "misconception");
    assert.deepEqual(missed.roadmap.weak, [child.id]);
    const dayFive = missed.roadmap.days[4].ids;
    assert.deepEqual(dayFive, [
      child.id,
      ...initial.roadmap.days[4].ids.filter((id) => id !== child.id),
    ]);
    assert.equal(new Set(dayFive).size, dayFive.length);
    assert.deepEqual(missed.graph, graph);
    await page.locator(".document-teach").waitFor();
    await app.close();
    app = null;
    page = await open();
    await page.locator(".document-teach").waitFor();
    const restored = state();
    for (const key of [
      "activeId",
      "question",
      "returnPoint",
      "learner",
      "roadmap",
      "graph",
    ])
      assert.deepEqual(restored[key], missed[key], "Relaunch restores " + key);
    assert.equal(
      await page.locator(question + " legend").textContent(),
      missed.question.prompt,
    );
    const assisted = await submit(restored, true);
    assert.equal(assisted.learner[missed.activeId].status, "assisted");
    const resumed = await submit(assisted, true);
    assert.equal(resumed.question.id, before.question.id);
    assert.equal(resumed.learner[missed.activeId].status, "mastered");
    assert.ok(!resumed.roadmap.path.includes(missed.activeId));
    assert.ok(resumed.roadmap.path.includes(child.id));
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(root, "state.json"), "utf8")).draft,
      missed.returnPoint.draft,
      "The complete draft is already on disk",
    );
    // Saving finishes before Electron acknowledges the write. The previous
    // radio can still be checked until React mounts the restored question.
    await page.waitForFunction(
      (prompt) => document.querySelector(".document-question legend")?.textContent === prompt,
      before.question.prompt,
    );
    assert.equal(
      await page.locator("#document-confidence").inputValue(),
      String(missed.returnPoint.draft.confidence),
    );
    await page
      .locator(question + " [name=document-answer]:checked")
      .waitFor({ state: "attached" });
    assert.equal(await page.locator("#document-reason").inputValue(), reason);
    assert.equal(
      await page
        .locator(question + " [name=document-answer]:checked")
        .inputValue(),
      missed.returnPoint.draft.answer,
    );
    assert.deepEqual(errors, []);
    console.log("Document smoke passed", {
      pages: graph.coverage.pages,
      concepts: graph.nodes.length,
      lectures: graph.coverage.lectures,
    });
  } finally {
    await app?.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
