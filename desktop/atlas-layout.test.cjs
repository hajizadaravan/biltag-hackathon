const test = require("node:test");
const assert = require("node:assert/strict");
const layout = import("../app/atlas-layout.mjs");

const groups = new Map();
const nodes = Array.from({ length: 132 }, (_, i) => {
  const lecture = "lecture" + Math.floor(i / 6);
  const section = "section" + Math.floor(i / 3);
  groups.set(lecture, {
    id: lecture,
    title:
      "Mühazirə " + (Math.floor(i / 6) + 1) + ". Mövzu " + Math.floor(i / 6),
  });
  groups.set(section, { id: section, parentId: lecture });
  return {
    id: String(i),
    parentId: section,
    requires: i ? [String(i - 1)] : [],
  };
});

function checkSpacing({ positions, clusters, width, height }, card) {
  const points = [...positions.values(), ...clusters];
  for (const [i, a] of points.entries()) {
    const dx = card ? card.nodeWidth / 2 : a.r;
    const dy = card ? card.nodeHeight / 2 : a.r;
    assert.ok(
      a.x >= dx && a.x + dx <= width && a.y >= dy && a.y + dy <= height,
    );
    for (const b of points.slice(i + 1)) {
      if (card)
        assert.ok(
          Math.abs(a.x - b.x) >= card.nodeWidth ||
            Math.abs(a.y - b.y) >= card.nodeHeight,
        );
      else assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r);
    }
  }
}

test("map settles deterministically around one hub per lecture across viewport sizes", async () => {
  const { atlasLayout } = await layout;
  const original = structuredClone(nodes);
  for (const aspect of [0.5, 1.75, 2]) {
    const atlas = atlasLayout(nodes, groups, false, new Set(), aspect);
    checkSpacing(atlas);
    assert.equal(atlas.clusters.length, 22);
    assert.equal(atlas.positions.size, 132);
    assert.equal(atlas.arrows.filter((e) => e.type === "contains").length, 132);
    assert.equal(atlas.arrows.filter((e) => e.type === "requires").length, 131);
    assert.ok(
      atlas.arrows.every(
        (e) => e.path.includes(" Q ") && !/NaN|Infinity/.test(e.path),
      ),
    );
    assert.equal(atlas.positions.get("4").groupId, "lecture0");
    assert.ok(atlas.positions.get("4").r > atlas.positions.get("0").r);
    if (aspect === 1.75) {
      assert.ok(
        atlas.width / atlas.height > 1.5 && atlas.width / atlas.height < 2,
      );
      assert.deepEqual(
        atlas,
        atlasLayout(nodes, groups, false, new Set(), aspect),
      );
    }
  }
  assert.deepEqual(nodes, original);
});

test("folding preserves the hub and its membership, hiding every edge to its concepts", async () => {
  const { atlasLayout } = await layout;
  const atlas = atlasLayout(nodes, groups, false, new Set(["lecture1"]));
  const folded = atlas.clusters.find((c) => c.id === "lecture1");
  assert.equal(folded.closed, true);
  assert.equal(folded.ids.length, 6);
  assert.equal(atlas.positions.size, 126);
  assert.equal(atlas.arrows.filter((e) => e.type === "requires").length, 124);
  assert.ok(
    atlas.arrows.every(
      (e) => !folded.ids.includes(e.from) && !folded.ids.includes(e.to),
    ),
  );
  const closed = atlasLayout(nodes, groups, false, new Set(groups.keys()));
  assert.equal(closed.positions.size, 0);
  assert.equal(closed.arrows.length, 0);
  checkSpacing(closed);
});

test("lecture labels retain distinctive source phrases and keep full titles available", async () => {
  const { atlasLayout } = await layout;
  const samples = [
    [
      "Mühazirə 24. Fənninin məqsədi, əsas anlayışlar. İnkişaf tarixi",
      "Əsas anlayışlar",
    ],
    [
      "Mühazirə 3. Multimediyanın aparat-proqram vəsaitləri: diqitayzer, screenşotlar",
      "Diqitayzer",
    ],
    [
      "Mühazirə 2. Multimediyanın video mühiti. Animasiya Animasiyanın yaradılması",
      "Video və animasiya",
    ],
    [
      "Mühazirə 19. Vektor və fraktal qrafikalar",
      "Vektor və fraktal qrafikalar",
    ],
    ["Lecture 1. Typography", "Typography"],
  ];
  const roots = new Map(
    samples.map(([title], i) => ["g" + i, { id: "g" + i, title }]),
  );
  const list = samples.map((_, i) => ({
    id: "n" + i,
    parentId: "g" + i,
    requires: [],
  }));
  const { clusters } = atlasLayout(list, roots, false);
  assert.deepEqual(
    clusters.map((c) => [c.title, c.label]),
    samples,
  );
});

test("only real prerequisites become roadmap links, including when filtering or merging inputs", async () => {
  const { atlasLayout } = await layout;
  const list = nodes.slice(7, 12).reverse();
  const edges = [
    { from: "7", to: "8", type: "requires" },
    { from: "6", to: "7", type: "requires" },
    { from: "7", to: "11", type: "requires" },
    { from: "7", to: "10", type: "relatedTo" },
    { from: "8", to: "9", type: "applies" },
    { from: "section2", to: "7", type: "contains" },
  ];
  const map = atlasLayout(list, groups, false, new Set(), 1.75, edges);
  assert.equal(map.arrows.length, 12);
  const { positions, arrows } = atlasLayout(
    list,
    groups,
    true,
    new Set(),
    1.75,
    edges,
  );
  assert.equal(arrows.length, 5);
  assert.ok(
    arrows.every(
      (e) =>
        e.type === "requires" &&
        positions.get(e.from).y < positions.get(e.to).y,
    ),
  );
  assert.ok(
    arrows.find((e) => e.from === "7" && e.to === "11").path.includes(" V "),
  );
});

test("roadmap packs independent branches into bands and keeps siblings on the same rank", async () => {
  const api = await layout;
  const list = nodes.map((n, i) => ({
    ...n,
    requires: i % 4 === 0 ? [] : [String(i - (i % 4))],
  }));
  const atlas = api.atlasLayout(list, groups, true);
  assert.deepEqual(atlas, api.atlasLayout(list, groups, true));
  assert.equal(atlas.arrows.length, 99);
  assert.equal(atlas.positions.size, list.length);
  assert.equal(atlas.clusters.length, 0);
  assert.ok(atlas.width / atlas.height < 2.5 && atlas.width / atlas.height > 1);
  assert.equal(atlas.positions.get("1").y, atlas.positions.get("2").y);
  checkSpacing(atlas, api);
  for (const e of atlas.arrows) {
    const a = atlas.positions.get(e.from),
      b = atlas.positions.get(e.to);
    assert.ok(a.y + api.nodeHeight < b.y);
    assert.ok(e.path.startsWith(`M ${a.x} ${a.y + api.nodeHeight / 2} C `));
    assert.ok(e.path.endsWith(` ${b.x} ${b.y - api.nodeHeight / 2 - 3}`));
  }
});

test("a single lecture stays together, even with 100+ concepts and no prerequisites", async () => {
  const api = await layout;
  const list = nodes.map((n) => ({ ...n, parentId: "lecture0", requires: [] }));
  const atlas = api.atlasLayout(list, groups, false);
  assert.equal(atlas.clusters.length, 1);
  checkSpacing(atlas);
  const road = api.atlasLayout(list, groups, true);
  assert.equal(road.arrows.length, 0);
  assert.ok(road.width / road.height < 2);
  checkSpacing(road, api);
});

test("empty views and malformed group ancestry are safe", async () => {
  const { groupPath, atlasLayout } = await layout;
  for (const road of [true, false]) {
    const empty = atlasLayout([], groups, road);
    assert.equal(empty.width, 0);
    assert.equal(empty.height, 0);
  }
  assert.deepEqual(
    groupPath(groups, "section0").map((g) => g.id),
    ["lecture0", "section0"],
  );
  assert.deepEqual(groupPath(groups, "missing"), []);
  assert.equal(
    groupPath(new Map([["a", { id: "a", parentId: "a" }]]), "a").length,
    1,
  );
});

test("route focus keeps transitive dependencies and descendants, excluding siblings and completed nodes", async () => {
  const { routeFocus } = await layout;
  const active = nodes.slice(2, 9).concat({ id: "sibling", requires: ["3"] });
  assert.deepEqual([...routeFocus(active, "5")].sort(), [
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
  ]);
});
