"use strict";

// Normalize Turkish and Azerbaijani spelling, including keyboards without
// diacritics. Match words so e.g. "tahmin" does not also match "tahminci".
const doubt = [
  /\b(?:tahmin|texmin|belke|belki|galiba|sanirim|rastgele|tesadufen|bilmiyorum|bilmirem|bilmir[ei]k|anlamadim|karistirdim)\b/,
  /\bemin (?:degil|deyil)[a-z]*\b/,
  /\b(?:guess(?:ed|ing)?|unsure|uncertain|not sure|maybe|no idea|don'?t know)\b/,
];

function expressesDoubt(reason) {
  const text = String(reason ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i")
    .replaceAll("ə", "e")
    .replaceAll("’", "'")
    .replace(/\s+/g, " ");
  return doubt.some((pattern) => pattern.test(text));
}

function isUncertain(confidence, reason) {
  return (
    !Number.isFinite(confidence) ||
    confidence <= 35 ||
    confidence > 100 ||
    expressesDoubt(reason)
  );
}

function evaluateEvidence({
  correct,
  help,
  confidence,
  reason,
  repeated,
  eligible,
  taskType,
}) {
  // Picking a displayed option with a blank explanation at the default
  // confidence supplies less evidence than producing an answer unaided.
  const unconfirmedChoice =
    (taskType === "application" || taskType === "situation") &&
    confidence <= 50 && !String(reason ?? "").trim();
  const uncertain = isUncertain(confidence, reason) || unconfirmedChoice;
  const independent =
    correct === true && help === false && !uncertain && !repeated;
  return { uncertain, independent, mastered: independent && eligible === true };
}

// A strong answer can guide a diagnostic without earning an award.
function awardFor(input) {
  const { uncertain, mastered } = evaluateEvidence(input);
  return { uncertain, independent: mastered, mastered };
}

// Persisted evidence must have been awarded explicitly. Re-check the raw
// answer as older versions could award mastery to a low-confidence check.
function hasMastery(attempt) {
  return (
    attempt.mastered === true &&
    !attempt.uncertain &&
    (!attempt.next || attempt.next.step === "advance") &&
    attempt.independent !== false &&
    evaluateEvidence(attempt).independent
  );
}

// Classic lessons may store the question on the topic, without copying
// it to each attempt. Recover it when comparing prompts across modes.
function normalizedPrompt(text,topic) {
  text=topic?.promptAliases?.find(([prompt])=>prompt===text)?.[1]??text;
  return require("./teaching.cjs").text(text.normalize("NFC").trim().replace(/\s+/gu, " "), "tr");
}

function answeredPrompt(attempt, topic) {
  const text =
    attempt.prompt ??
    {
      measure: topic?.measure,
      predict: topic?.predict,
      teach: topic?.question,
      review: topic?.question,
      practice: topic?.practice,
    }[attempt.phase];
  return text && normalizedPrompt(text,topic);
}

// An unanswered question may already have been explained in a paused lesson.
function exposedPractice(course) {
  if (course.phase !== "practice" || !course.help) return;
  const prompt = course.adaptive?.question?.prompt ?? course.nodes[course.index]?.practice;
  return prompt && normalizedPrompt(prompt,course.nodes[course.index]);
}

module.exports = {
  exposedPractice,
  normalizedPrompt,
  answeredPrompt,
  evaluateEvidence,
  awardFor,
  hasMastery,
  isUncertain,
  expressesDoubt,
};
