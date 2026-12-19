"use strict";

const childProcess = require("node:child_process");

const ollamaUrl = "http://127.0.0.1:11434/api/tags";

function claudeReady() {
  return new Promise((resolve) => {
    childProcess.execFile(
      "claude",
      ["auth", "status", "--json"],
      {
        env: require("./cli-env.cjs")(),
        timeout: 5_000,
        windowsHide: true,
        maxBuffer: 64 * 1024,
      },
      (error, stdout) => {
        if (error) return resolve(false);
        try {
          resolve(JSON.parse(stdout).loggedIn === true);
        } catch {
          resolve(false);
        }
      },
    );
  });
}

async function ollamaReady() {
  try {
    const response = await fetch(ollamaUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(2_000),
    });
    if (!response.ok) return false;
    const { models } = await response.json();
    const preferred = process.env.OLLAMA_MODEL;
    return (
      Array.isArray(models) &&
      models.some(
        (entry) =>
          typeof entry?.name === "string" &&
          entry.name &&
          !entry.remote_model &&
          !entry.remote_host &&
          !/[:\-]cloud(?:[:\-]|$)/i.test(entry.name) &&
          (!preferred || entry.name === preferred),
      )
    );
  } catch {
    return false;
  }
}

async function readiness() {
  const [Claude, Ollama] = await Promise.all([claudeReady(), ollamaReady()]);
  return { Claude, Ollama };
}

module.exports = { readiness };
