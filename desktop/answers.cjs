"use strict";
// Compare an entire answer, never a keyword contained in a longer claim.
const forms = [
  ["light", "işıq", "ışık"],
  ["water", "su"],
  ["sun", "günəş", "güneş"],
  ["ice", "buz"],
  ["carbon dioxide", "karbon qazı", "karbondioksit", "co2", "co₂"],
  ["oxygen", "oksigen", "oksijen", "o₂", "o2"],
  ["photosynthesis", "fotosintez", "fotosentez"],
  ["glucose", "qlükoza", "glikoz"],
  ["energy", "enerji"],
  ["cell", "hüceyrə", "hücre"],
  ["plant", "bitki"],
  ["leaf", "yarpaq", "yaprak"],
  ["roots", "köklər", "kökler"],
  ["root", "kök"],
  ["temperature", "temperatur", "sıcaklık"],
  ["pixel", "piksel"],
  ["image", "şəkil", "görüntü", "təsvir"],
  ["computer", "kompüter", "bilgisayar"],
  ["index", "indeks"],
  ["first", "ilk", "birinci"],
  ["second", "ikinci"],
  ["third", "üçüncü"],
  ["last", "son", "sonuncu"],
  ["revenue", "gəlir", "gelir"],
  ["profit", "mənfəət", "kâr", "kar"],
  ["cost", "xərc", "maliyet"],
  ["sales", "satışlar"],
  ["true", "doğru", "düzdür", "doğrudur"],
  ["false", "yanlış", "səhv", "səhvdir"],
  ["yes", "bəli", "evet"],
  ["no", "xeyr", "hayır"],
];
// A capital I may be English i or Turkish/Azerbaijani ı. Compare both
// readings without treating lowercase i and ı as interchangeable.
function spellings(text) {
  const value = text.trim().normalize("NFC").replace(/\s+/gu, " ");
  const basic = value.toLowerCase().replaceAll("i\u0307", "i");
  return value.includes("I") ? [basic, value.toLocaleLowerCase("tr")] : [basic];
}
const equivalents = new Map(
  forms.flatMap((group, i) => group.map((word) => [word, i])),
);
const numbers = new Map();
for (const [units, tens, minus] of [
  [
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen",
    "twenty thirty forty fifty sixty seventy eighty ninety",
    "minus",
  ],
  [
    "sıfır bir iki üç dörd beş altı yeddi səkkiz doqquz on",
    "iyirmi otuz qırx əlli altmış yetmiş səksən doxsan",
    "mənfi",
  ],
  [
    "sıfır bir iki üç dört beş altı yedi sekiz dokuz on",
    "yirmi otuz kırk elli altmış yetmiş seksen doksan",
    "eksi",
  ],
]) {
  const a = units.split(" "),
    b = tens.split(" ");
  for (let i = 0; i < 100; i++) {
    const word =
      a[i] ??
      (i < 20 ? a[10] : b[Math.floor(i / 10) - 2]) +
        (i % 10 ? " " + a[i % 10] : "");
    numbers.set(word, String(i));
    if (i) numbers.set(minus + " " + word, String(-i));
  }
}

// Use strings so long decimals do not round to a different correct answer.
function numericValue(text) {
  for (const spelling of spellings(text)) {
    const n = numbers.get(spelling.replace(/(?<=\p{L})-(?=\p{L})/gu, " "));
    if (n !== undefined) return n;
    if (/^-?(?:0|[1-9]\d*)(?:[.,]\d+)?$/u.test(spelling))
      return spelling
        .replace(",", ".")
        .replace(/(\.\d*?)0+$/u, "$1")
        .replace(/\.$/u, "");
  }
}

function matchesAnswer(node, phase, answer, key) {
  if (typeof key !== "string" || typeof answer !== "string" || !answer.trim())
    return false;
  if (answer.trim() === key.trim()) return true;
  if (node.languageExercise || node.exactAnswer) return false;
  const target = numericValue(key);
  if (target !== undefined) return numericValue(answer) === target;
  const a = spellings(answer);
  const same = (word) =>
    typeof word === "string" && spellings(word).some((w) => a.includes(w));
  const aliases = node.acceptedAnswers?.[phase === "review" ? "teach" : phase];
  if (Array.isArray(aliases) && aliases.some(same)) return true;
  for (const word of spellings(key)) {
    const group = equivalents.get(word);
    if (group !== undefined && a.some((w) => equivalents.get(w) === group))
      return true;
  }
  return (
    (node.recall === true || (key.length > 1 && !/[\d_{}=()[\]]/u.test(key))) &&
    same(key)
  );
}
module.exports = { matchesAnswer, numericValue };
