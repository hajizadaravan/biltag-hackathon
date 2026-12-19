"use strict";

const formulaCopy = {
  en: {
    question: (title) => `What is the value of ${title}?`,
    same: "How many times does the same value appear in the formula?",
    change: (left, right, title) =>
      `How does ${title} change when ${left} increases and ${right} stays constant?`,
    explanation:
      "Substitute the given numbers for the variables and calculate the result.",
    compound:
      "Find the missing intermediate values first. Then substitute them into the final formula.",
    hint: "Match the given variables to their positions in the formula.",
  },
  az: {
    question: (title) => `${title} neçədir?`,
    same: "Eyni qiymət düsturda neçə dəfə işlənir?",
    change: (left, right, title) =>
      `${left} artsa və ${right} sabit qalsa, ${title} necə dəyişər?`,
    explanation:
      "Dəyişənlərin yerinə verilən ədədləri yaz və nəticəni hesabla.",
    compound:
      "Əvvəlcə çatışmayan aralıq qiymətləri tap. Sonra onları son düsturda yerinə yaz.",
    hint: "Verilən dəyişənlərin düsturda hansı ardıcıllıqla yazıldığına bax.",
  },
  tr: {
    question: (title) => `${title} kaçtır?`,
    same: "Aynı değer formülde kaç kez kullanılıyor?",
    change: (left, right, title) =>
      `${left} artarken ${right} sabit kalırsa ${title} nasıl değişir?`,
    explanation: "Verilen sayıları adların yerine yaz ve işlemi yap.",
    compound:
      "Önce eksik ara değerleri bul. Ardından son formülde yerlerine yaz.",
    hint: "Verilen adları formüldeki sıralarıyla eşleştir.",
  },
};

const recallCopy = {
  en: {
    blank: "Which word or number fills the blank?",
    hint: "Read the words immediately before and after the blank together.",
    example: "Compare with the source",
  },
  az: {
    blank: "Boş yerə hansı söz və ya ədəd yazılmalıdır?",
    hint: "Boşluqdan əvvəlki və sonrakı sözləri birlikdə oxu.",
    example: "Mənbə ilə müqayisə et",
  },
  tr: {
    blank: "Boşluğa hangi kelime gelir?",
    hint: "Boşluğun hemen öncesini ve sonrasını birlikte oku.",
    example: "Kaynakla karşılaştır",
  },
};

const linePattern = /^([\p{L}]+)\s*=\s*([\p{L}]+)\s*([+*×−-])\s*([\p{L}]+)$/u;

function recallText(node, language = "tr") {
  const copy = recallCopy[language];
  const blank = (word) =>
    copy.blank +
    "\n" +
    node.quote.replace(/[\p{L}\p{N}]+/gu, (x) => (x === word ? "_____" : x));
  return {
    ...node,
    measure: blank(node.measureKey),
    question: blank(node.key),
    practice: blank(node.practiceKey),
    hint: copy.hint,
    example: copy.example + ": " + node.quote,
  };
}

// The operands and generated numbers are evidence. Switching the language
// must keep them and any replacement questions already drawn from alternatives.
function formulaText(node, language = "tr") {
  const match = linePattern.exec(node.quote);
  if (!match || !node.alternatives) return node;
  const [, title, left, , right] = match;
  const copy = formulaCopy[language];
  const prompt = (text) => text.split(". ", 1)[0] + ". " + copy.question(title);
  return {
    ...node,
    measure: prompt(node.measure),
    question: prompt(node.question),
    practice: prompt(node.practice),
    alternatives: node.alternatives.map((a) => ({
      ...a,
      text: prompt(a.text),
    })),
    predict: left === right ? copy.same : copy.change(left, right, title),
    explanation: node.quote + ". " + copy.explanation,
    hint: node.requires.length ? copy.compound : copy.hint,
  };
}

function switchDeterministic(nodes, language) {
  if (!Object.hasOwn(formulaCopy, language))
    throw Error("Unsupported learning language");
  return nodes.map((n) =>
    n.recall ? recallText(n, language) : formulaText(n, language),
  );
}
module.exports = { switchDeterministic, linePattern, formulaText, recallText };
