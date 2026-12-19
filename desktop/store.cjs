"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

function createStore(root) {
  const base = path.resolve(root);
  const statePath = path.join(base, "state.json");

  function writeJsonAtomic(filePath, value) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const temporaryPath = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
    try {
      fs.writeFileSync(
        temporaryPath,
        `${JSON.stringify(value, null, 2)}\n`,
        "utf8",
      );
      fs.renameSync(temporaryPath, filePath);
    } finally {
      try {
        fs.unlinkSync(temporaryPath);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  }

  return {
    load() {
      try {
        return JSON.parse(fs.readFileSync(statePath, "utf8"));
      } catch (error) {
        if (error.code === "ENOENT") return null;
        if (error instanceof SyntaxError) {
          fs.copyFileSync(
            statePath,
            path.join(base, "damaged-" + crypto.randomUUID() + ".json"),
          );
          const backup = path.join(base, "sessions/current.json");
          return fs.existsSync(backup)
            ? JSON.parse(fs.readFileSync(backup, "utf8"))
            : null;
        }
        throw error;
      }
    },

    save(state) {
      writeJsonAtomic(statePath, state);
      const nodes = state.history?.length
        ? [...state.history, state]
            .sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0))
            .flatMap((course, i) =>
              course.nodes.map((n) => ({
                ...n,
                id: i + ":" + n.id,
                requires: n.requires.map((id) => i + ":" + id),
                session: i,
                goal: course.goal,
                localId: n.id,
              })),
            )
        : state.nodes;
      writeJsonAtomic(path.join(base, "knowledge", "propositions.json"), nodes);
      writeJsonAtomic(
        path.join(base, "knowledge", "connections.json"),
        nodes.map(({ id, requires }) => ({ id, requires })),
      );
      writeJsonAtomic(path.join(base, "sessions", "current.json"), state);
      writeJsonAtomic(
        path.join(base, "practice", "attempts.json"),
        state.attempts.filter((attempt) => attempt.phase === "practice"),
      );
      writeJsonAtomic(path.join(base, "sources", "current.json"), state.source);
      writeJsonAtomic(path.join(base, "settings.json"), { model: state.model });
      for (const directory of ["notes", "prompts"]) {
        fs.mkdirSync(path.join(base, directory), { recursive: true });
      }
    },
  };
}

module.exports = { createStore };
