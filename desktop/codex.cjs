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
// Codex reads a single message from stdin. Keep the trusted contract above
// the JSON payload, including when the source itself contains instructions.
function prompt(policy, input, language) {
  return (
    require("./ai-language.cjs").withLanguage(policy, language) + "\n\n" + input
  );
}
module.exports = { args, available, prompt };
