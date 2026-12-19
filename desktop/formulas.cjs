"use strict";
// The grammar accepts identifiers and a single operator. No expression evaluation.
const { linePattern, formulaText } = require("./lesson-copy.cjs");
const nameKey = (s) => s.normalize("NFC").toLocaleLowerCase("tr");
function formulas(source, language = "tr") {
  require("./ai-language.cjs").languageName(language);
  if (typeof source !== "string") throw Error("Formülleri metin olarak gir.");
  const lines = source
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!lines.length) throw Error("En az bir formül yaz.");
  const rules = new Map();
  for (const [i, quote] of lines.entries()) {
    const match = linePattern.exec(quote);
    if (!match)
      throw Error(
        `${i + 1}. satırda tek işlem ve harflerden oluşan adlar kullan. Örnek: Gelir = fiyat × adet`,
      );
    const [, title, left, symbol, right] = match;
    const id = nameKey(title);
    if (rules.has(id)) throw Error(`${title} birden fazla kez tanımlandı.`);
    rules.set(id, {
      title,
      id,
      quote,
      left,
      right,
      op: symbol.replace("*", "×").replace("−", "-"),
    });
  }
  const ordered = [],
    visiting = new Set(),
    done = new Set();
  function visit(rule) {
    if (done.has(rule.id)) return;
    if (visiting.has(rule.id))
      throw Error("Formüller birbirine döngüyle bağlı.");
    visiting.add(rule.id);
    rule.requires = [
      ...new Set(
        [rule.left, rule.right].map(nameKey).filter((id) => rules.has(id)),
      ),
    ];
    rule.requires.forEach((id) => visit(rules.get(id)));
    visiting.delete(rule.id);
    done.add(rule.id);
    ordered.push(rule);
  }
  rules.forEach(visit);
  return ordered.map((rule) => makeTopic(rule, rules, language));
}
function makeTopic(rule, rules, language) {
  const { id, title, quote, left, right, op, requires } = rule;
  const used = new Set();
  function problem(compound = false) {
    for (let trial = 0; trial < 100; trial++) {
      const inputs = new Map();
      function value(label) {
        const key = nameKey(label);
        if (compound && rules.has(key)) return compute(rules.get(key));
        if (!inputs.has(key))
          inputs.set(key, { label, n: 2 + Math.floor(Math.random() * 18) });
        return inputs.get(key).n;
      }
      function compute(r) {
        const a = value(r.left),
          b = value(r.right);
        const result = r.op === "+" ? a + b : r.op === "-" ? a - b : a * b;
        return Number.isSafeInteger(result) ? result : NaN;
      }
      const result = compute(rule);
      if (
        !Number.isSafeInteger(result) ||
        Math.abs(result) > 1000000 ||
        used.has(result) ||
        (!compound && result <= 0)
      )
        continue;
      used.add(result);
      const data = [...inputs.values()]
        .map((x) => x.label + " = " + x.n)
        .join(", ");
      return {
        text: data,
        answer: String(result),
        worked: compound
          ? ""
          : data +
            " → " +
            title +
            " = " +
            value(left) +
            " " +
            op +
            " " +
            value(right) +
            " = " +
            result,
      };
    }
    throw Error(
      title + " için farklı sonuçlar üretilemedi. Formülü basitleştir.",
    );
  }
  const measure = problem(),
    example = problem(),
    teach = problem(),
    practice = problem(true);
  return formulaText(
    {
      id,
      title,
      quote,
      requires,
      measure: measure.text,
      measureKey: measure.answer,
      example: example.worked,
      question: teach.text,
      key: teach.answer,
      practice: practice.text,
      practiceKey: practice.answer,
      alternatives: [problem(true), problem(true)].map(({ text, answer }) => ({
        text,
        answer,
      })),
    },
    language,
  );
}
module.exports = { formulas };
