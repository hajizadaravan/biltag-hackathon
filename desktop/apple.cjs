const { execFile } = require("node:child_process");
const path = require("node:path");
const binary =
  process.resourcesPath && __dirname.includes("app.asar")
    ? path.join(process.resourcesPath, "lesson")
    : path.resolve(__dirname, "../bin/lesson");
function run(input) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      binary,
      input ? [] : ["--check"],
      { timeout: input ? 120000 : 10000, maxBuffer: 256 * 1024 },
      (error, out) => {
        if (error)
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
const available = () =>
  run().then(
    (x) => x === "ready",
    () => false,
  );
const lower = (x) => x.toLocaleLowerCase("tr");
function build(result, source) {
  const error = () => {
    throw Error(
      "Kaynakta iki ayrı bölüm doğrulanamadı. Hedefle ilgili daha ayrıntılı metin ekle.",
    );
  };
  if (!result?.supported || result.topics?.length !== 2) error();
  const seen = new Set();
  return result.topics.map(
    ({ quote, title, terms, explanation, predict }, i) => {
      if (
        !quote ||
        !source.includes(quote) ||
        seen.has(quote) ||
        !Array.isArray(terms)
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
          ![
            "bir",
            "ile",
            "için",
            "olan",
            "her",
            "veya",
            "gibi",
            "daha",
            "sonra",
            "olarak",
          ].includes(lower(w)) &&
          words.filter((v) => lower(v) === lower(w)).length === 1,
      );
      candidates.sort(
        (a, b) =>
          Number(preferred.includes(lower(b))) -
            Number(preferred.includes(lower(a))) || b.length - a.length,
      );
      if (candidates.length < 3) error();
      const [measureKey, key, practiceKey] = candidates;
      const blank = (word) =>
        "Boşluğa hangi kelime gelir?\n" +
        quote.replace(/[\p{L}\p{N}]+/gu, (x) => (x === word ? "_____" : x));
      return {
        id: "recall-" + i,
        title,
        quote,
        requires: [],
        explanation,
        predict,
        measure: blank(measureKey),
        measureKey,
        question: blank(key),
        key,
        practice: blank(practiceKey),
        practiceKey,
        hint: "Boşluğun hemen öncesini ve sonrasını birlikte oku.",
        example: "Kaynakla karşılaştır: " + quote,
      };
    },
  );
}
async function apple(goal, source) {
  if (goal.length > 200 || source.length > 4000)
    throw Error("Hedef 200, kaynak 4000 karakteri aşamaz.");
  return JSON.stringify(
    build(JSON.parse(await run(JSON.stringify({ goal, source }))), source),
  );
}
module.exports = { available, build, apple };
