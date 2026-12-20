const { recallText } = require("./lesson-copy.cjs");
const {
  languageName,
  assertLanguage,
  checkedTranslation,
} = require("./ai-language.cjs");
const childProcess = require("node:child_process");
const path = require("node:path");
const binary =
  process.resourcesPath && __dirname.includes("app.asar")
    ? path.join(process.resourcesPath, "lesson")
    : path.resolve(__dirname, "../bin/lesson");
function run(input, language) {
  return new Promise((resolve, reject) => {
    const child = childProcess.execFile(
      binary,
      input ? [] : language ? ["--check", language] : ["--check"],
      { timeout: input ? 120000 : 10000, maxBuffer: 256 * 1024 },
      (error, out) => {
        if (error?.code === 4)
          reject(Error("Apple Intelligence language unavailable"));
        else if (error)
          reject(
            new Error(
              "Apple Intelligence yanıt veremedi. Daha kısa bir metinle tekrar dene.",
            ),
          );
        else resolve(out.trim());
      },
    );
    child.stdin?.on("error", () => {});
    child.stdin?.end(input);
  });
}
const available = (language) =>
  run(undefined, language).then(
    (x) => x === "ready",
    () => false,
  );
const lower = (x) => x.toLowerCase().replaceAll("i\u0307", "i");
const stopWords = new Set([
  "the",
  "and",
  "with",
  "from",
  "that",
  "for",
  "are",
  "this",
  "its",
  "üçün",
  "kimi",
  "olan",
  "hər",
  "daha",
  "sonra",
  "olaraq",
  "bir",
  "ile",
  "için",
  "her",
  "veya",
  "gibi",
  "olarak",
]);
function build(result, source, language) {
  languageName(language ?? "tr");
  const error = () => {
    throw Error(
      "Kaynakla eşleşen bir konu doğrulanamadı. Hedefle ilgili daha ayrıntılı metin ekle.",
    );
  };
  if (
    !result?.supported ||
    !Array.isArray(result.topics) ||
    !result.topics.length
  )
    error();
  const seen = new Set();
  return result.topics.map(
    ({ quote, title, terms, explanation, predict, languageExercise }, i) => {
      if (
        typeof quote !== "string" ||
        !quote.trim() ||
        !source.includes(quote) ||
        seen.has(quote) ||
        !Array.isArray(terms) ||
        terms.some((term) => typeof term !== "string")
      )
        error();
      seen.add(quote);
      const words = quote.match(/[\p{L}\p{N}]+/gu) || [];
      const preferred = terms.flatMap(
        (x) => lower(x).match(/[\p{L}\p{N}]+/gu) || [],
      );
      const candidates = words.filter(
        (w) =>
          w.length >= 3 &&
          w.length <= 48 &&
          !stopWords.has(lower(w)) &&
          words.filter((v) => lower(v) === lower(w)).length === 1,
      );
      candidates.sort(
        (a, b) =>
          Number(preferred.includes(lower(b))) -
            Number(preferred.includes(lower(a))) || b.length - a.length,
      );
      if (candidates.length < 3) error();
      const [measureKey, key, practiceKey] = candidates;
      return recallText(
        {
          id: "recall-" + i,
          ...(language && { languageExercise: languageExercise === true }),
          title,
          quote,
          requires: [],
          explanation,
          predict,
          measureKey,
          key,
          practiceKey,
        },
        language,
      );
    },
  );
}
async function apple(goal, source, language) {
  if (goal.length > 200 || source.length > 4000)
    throw Error("Hedef 200, kaynak 4000 karakteri aşamaz.");
  languageName(language ?? "tr");
  const result = JSON.parse(
    await run(JSON.stringify({ goal, source, language })),
  );
  if (result === null) return "null";
  const nodes = build(result, source, language);
  // Foundation Models sometimes follows the language of the source. Retry
  // only the teaching prose, on this device, after verifying every quote.
  for (const node of nodes) {
    try {
      assertLanguage(language, node.title, node.explanation, node.predict);
    } catch (error) {
      if (error.message !== "Model response language mismatch") throw error;
      Object.assign(node, await translateApple(node, language));
    }
  }
  return JSON.stringify(nodes);
}

async function appleReading(goal, language) {
  if (goal.length > 200)
    throw Error("Hedef 200, kaynak 4000 karakteri aşamaz.");
  languageName(language);
  return run(JSON.stringify({ goal, source: "", language, reading: true }));
}
async function translateApple(node, language) {
  languageName(language);
  const { quote: source, title, explanation, predict } = node;
  const goal = JSON.stringify({ title, explanation, predict });
  if (
    typeof source !== "string" ||
    !source.trim() ||
    source.length > 4000 ||
    goal.length > 4000
  )
    throw Error("Invalid Apple translation input");
  const result = JSON.parse(
    await run(JSON.stringify({ goal, source, language, translate: true })),
  );
  const translated = {};
  for (const field of ["title", "explanation", "predict"]) {
    if (
      typeof result?.[field] !== "string" ||
      !result[field].trim() ||
      result[field].length > 4000
    )
      throw Error("Invalid Apple translation");
    translated[field] = checkedTranslation(
      language,
      node[field],
      result[field],
    );
  }
  return translated;
}

module.exports = { available, build, apple, appleReading, translateApple };
