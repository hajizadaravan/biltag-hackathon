const test = require("node:test"),
  a = require("node:assert/strict");
const { graph } = require("../app/graph.mjs");
const { lesson } = require("../app/flow.mjs");
const { analysisLesson } = require("../app/analysis.mjs");
function course(nodes) {
  return { nodes, attempts: nodes.map(({ id }) => ({ id })) };
}
test("join shared concepts across courses while retaining original evidence", () => {
  const courses = [course(lesson), course(analysisLesson)],
    copy = structuredClone(courses);
  const g = graph(courses);
  a.equal(g.length, 3);
  a.deepEqual(g[1].incoming, [0]);
  a.deepEqual(g[1].outgoing, [2]);
  a.deepEqual(
    g[1].entries.map((e) => e.courseIndex),
    [0, 1],
  );
  a.equal(g[1].entries[1].attempts[0], courses[1].attempts[0]);
  a.deepEqual(courses, copy);
});
test("reused ID does not merge different excerpts or recall and application", () => {
  const n = lesson[0];
  a.equal(
    graph([
      course([n]),
      course([{ ...n, quote: "other" }]),
      course([{ ...n, recall: true }]),
    ]).length,
    3,
  );
});
test("multiple prerequisites, repeated edges and self references", () => {
  const c = course([
    ...lesson,
    {
      ...analysisLesson[1],
      requires: [...lesson.map((n) => n.id), analysisLesson[1].id],
    },
  ]);
  const g = graph([c, c]);
  a.deepEqual(g[2].incoming, [0, 1]);
  a.deepEqual(g[0].outgoing, [1, 2]);
});
test("shared concept uses latest attempted status even if a previous lesson was resumed", () => {
  const first = { ...lesson[0], status: "purple" };
  const second = { ...lesson[0], status: "yellow" };
  const make = (node, time) => ({
    nodes: [node],
    attempts: time ? [{ id: node.id, time }] : [],
  });
  a.equal(graph([make(first, 3), make(second, 4)])[0].topic.status, "yellow");
  a.equal(graph([make(first, 5), make(second, 4)])[0].topic.status, "purple");
  a.equal(
    graph([make(first, 3), make({ ...second, status: "gray" }, 0)])[0].topic
      .status,
    "purple",
  );
});
