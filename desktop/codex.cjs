const cp = require("node:child_process");
const disabled = [
  "shell_tool",
  "unified_exec",
  "apps",
  "plugins",
  "hooks",
  "multi_agent",
  "computer_use",
  "image_generation",
  "memories",
];
const args = [
  "exec",
  "--strict-config",
  "--ignore-user-config",
  "--ignore-rules",
  "--ephemeral",
  "--sandbox",
  "read-only",
  "--skip-git-repo-check",
  "-c",
  'approval_policy="never"',
  "-c",
  'web_search="disabled"',
  "-c",
  'model_reasoning_effort="low"',
  ...disabled.flatMap((name) => ["--disable", name]),
  "-",
];
function available() {
  return new Promise((resolve) =>
    cp.execFile(
      "codex",
      ["login", "status"],
      { env: require("./cli-env.cjs")(), timeout: 5000 },
      (e) => resolve(!e),
    ),
  );
}
module.exports = { args, available };
