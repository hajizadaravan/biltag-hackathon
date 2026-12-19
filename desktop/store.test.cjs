"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createStore } = require("./store.cjs");

function withTempDir(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "learning-mac-store-"));
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test("save writes state and derived JSON files; load roundtrips state", () => {
  withTempDir((root) => {
    const store = createStore(root);
    const state = {
      nodes: [
        { id: "a", requires: ["b"], label: "A" },
        { id: "b", requires: [] },
      ],
      attempts: [
        { id: 1, phase: "practice" },
        { id: 2, phase: "review" },
      ],
      source: { id: "source-1" },
      model: "test-model",
    };

    assert.equal(store.load(), null);
    store.save(state);
    assert.deepEqual(store.load(), state);
    assert.deepEqual(
      JSON.parse(
        fs.readFileSync(path.join(root, "knowledge/propositions.json")),
      ),
      state.nodes,
    );
    assert.deepEqual(
      JSON.parse(
        fs.readFileSync(path.join(root, "knowledge/connections.json")),
      ),
      [
        { id: "a", requires: ["b"] },
        { id: "b", requires: [] },
      ],
    );
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(root, "sessions/current.json"))),
      state,
    );
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(root, "practice/attempts.json"))),
      [{ id: 1, phase: "practice" }],
    );
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(root, "sources/current.json"))),
      state.source,
    );
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(root, "settings.json"))),
      { model: "test-model" },
    );
    assert.ok(fs.statSync(path.join(root, "notes")).isDirectory());
    assert.ok(fs.statSync(path.join(root, "prompts")).isDirectory());
  });
});

test("load returns null when saved state is corrupt", () => {
  withTempDir((root) => {
    fs.writeFileSync(path.join(root, "state.json"), "{invalid json", "utf8");
    assert.equal(createStore(root).load(), null);
  });
});
test("preserve evidence when another goal reuses the same node ID", () =>
  withTempDir((root) => {
    const course = {
      goal: "one",
      source: "first",
      nodes: [{ id: "a", requires: [], title: "A", quote: "first" }],
      attempts: [],
    };
    createStore(root).save({
      ...course,
      history: [course],
      source: "second",
      nodes: [{ ...course.nodes[0], quote: "second" }],
    });
    assert.equal(
      JSON.parse(
        fs.readFileSync(path.join(root, "knowledge/propositions.json")),
      ).length,
      2,
    );
  }));
