module.exports = function cliEnv() {
  const env = Object.fromEntries(
    ["PATH", "USER", "HOME", "USERPROFILE", "SystemRoot", "LANG"]
      .filter((name) => Object.hasOwn(process.env, name))
      .map((name) => [name, process.env[name]]),
  );
  return env;
};
