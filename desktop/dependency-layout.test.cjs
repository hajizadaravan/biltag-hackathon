const assert = require("node:assert/strict");
const test = require("node:test");

const makeConcepts = (...incoming) =>
  incoming.map((entries) => ({ incoming: entries }));

test("dependency layout keeps each prerequisite and separates disconnected concepts", async () => {
  const { layoutDependencies, nodeHeight } =
    await import("../app/dependency-layout.mjs");
  const { nodes, edges, height } = layoutDependencies(
    makeConcepts([], [], [0, 1, 1, 15], [0, 2], []),
  );
  assert.deepEqual(
    edges.map(({ from, to }) => [from, to]),
    [
      [0, 2],
      [1, 2],
      [0, 3],
      [2, 3],
    ],
  );
  assert.equal(nodes[0].x, nodes[1].x);
  assert.ok(nodes[0].x < nodes[2].x && nodes[2].x < nodes[3].x);
  assert.ok(
    nodes[4].y > Math.max(...nodes.slice(0, 4).map(({ y }) => y)) + nodeHeight,
  );
  assert.ok(height > nodes[4].y + nodeHeight);
});

test("cycles share a column and preserve outgoing progression", async () => {
  const { layoutDependencies } = await import("../app/dependency-layout.mjs");
  const { nodes, edges } = layoutDependencies(
    makeConcepts([], [0, 2], [1], [2]),
  );
  assert.ok(nodes[0].x < nodes[1].x);
  assert.equal(nodes[1].x, nodes[2].x);
  assert.notEqual(nodes[1].y, nodes[2].y);
  assert.ok(nodes[2].x < nodes[3].x);
  assert.ok(
    edges.every(({ path }) => path.startsWith("M ") && !path.includes("NaN")),
  );
});
