"use strict";

const childProcess = require("node:child_process");
const path = require("node:path");

const MAX_CANDIDATES = 128;
const MAX_TITLE = 160;
const MAX_QUOTE = 480;
const STOP_WORDS = new Set(
  ("ama ancak bazı bile bir birçok biz bu bütün çünkü çok daha da de değil diğer diye " +
    "eden eder etmek en göre hem her içerir için ile ise kadar kendi kez nasıl neden olan olarak " +
    "oldu olur onlar önce sadece sen sonra şu tarafından tüm üzere var ve veya ya yani " +
    "yeni yerine yok konu kavram giriş temel örnek örneğin açıklama bölüm").split(" "),
);
const MIN_NATIVE_SCORE = { "nl-sentence": 0.86, "nl-word": 0.9 };

function itemText(item) {
  const field = (value, limit) =>
    typeof value === "string" ? value.slice(0, limit).toWellFormed().trim() : "";
  return { title: field(item?.title, MAX_TITLE), quote: field(item?.quote, MAX_QUOTE) };
}

function terms(text) {
  const words = text.normalize("NFC").toLocaleLowerCase("tr").match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  return new Set(words.filter((word) => word.length >= 2 && !STOP_WORDS.has(word)));
}

function profile({ title, quote }) {
  const titleTerms = terms(title);
  return { titleTerms, words: new Set([...titleTerms, ...terms(quote)]) };
}

function lexicalScore(source, candidate) {
  let shared = 0;
  let titleShared = 0;
  let anchored = false;
  for (const word of source.words) {
    if (!candidate.words.has(word)) continue;
    shared++;
    const inSourceTitle = source.titleTerms.has(word);
    const inCandidateTitle = candidate.titleTerms.has(word);
    if (inSourceTitle && inCandidateTitle) titleShared++;
    anchored ||= inSourceTitle || inCandidateTitle;
  }

  const overlap = (2 * shared) / (source.words.size + candidate.words.size);
  const titleOverlap =
    (2 * titleShared) / (source.titleTerms.size + candidate.titleTerms.size);
  if (titleShared >= 2 && titleOverlap >= 0.67) return Math.max(titleOverlap, overlap);
  if (anchored && shared >= 2 && overlap >= 0.4) return overlap;
  if (shared >= 3 && overlap >= 0.55) return overlap;
  return 0;
}

function nativeScores(source, candidates) {
  if (process.platform !== "darwin") return Promise.resolve(null);
  const binary =
    process.resourcesPath && __dirname.includes("app.asar")
      ? path.join(process.resourcesPath, "similarity")
      : path.resolve(__dirname, "../bin/similarity");
  return new Promise((resolve) => {
    const child = childProcess.execFile(binary, [], {
      timeout: 2500,
      killSignal: "SIGKILL",
      maxBuffer: 32 * 1024,
    }, (error, output) => {
      if (error) return resolve(null);
      try {
        const scores = JSON.parse(output);
        resolve(Array.isArray(scores) && scores.length === candidates.length ? scores : null);
      } catch {
        resolve(null);
      }
    });
    child.stdin?.on("error", () => {});
    child.stdin?.end(JSON.stringify({ source, candidates }));
  });
}

async function similar(items, currentIndex) {
  if (!Array.isArray(items) || !Number.isInteger(currentIndex) ||
      currentIndex < 0 || currentIndex >= items.length) return [];
  const source = itemText(items[currentIndex]);
  if (!source.title && !source.quote) return [];

  // The archive lists older concepts first. Keep original indexes for the caller.
  const candidates = [];
  const indexes = [];
  const first = Math.max(0, items.length - MAX_CANDIDATES - 1);
  for (let index = items.length - 1; index >= first && indexes.length < MAX_CANDIDATES; index--) {
    if (index === currentIndex) continue;
    const candidate = itemText(items[index]);
    if (!candidate.title && !candidate.quote) continue;
    candidates.push(candidate);
    indexes.push(index);
  }
  if (!candidates.length) return [];

  const sourceProfile = profile(source);
  const withWords = (text, { words }) => ({ ...text, words: [...words].slice(0, 24) });
  const profiles = candidates.map(profile);
  const scores = await nativeScores(
    withWords(source, sourceProfile),
    candidates.map((text, i) => withWords(text, profiles[i])),
  );
  const matches = [];
  for (let i = 0; i < candidates.length; i++) {
    const native = scores?.[i];
    const index = indexes[i];
    if (native && Object.hasOwn(MIN_NATIVE_SCORE, native.method) &&
        Number.isFinite(native.score) && native.score >= -1 && native.score <= 1) {
      if (native.score >= MIN_NATIVE_SCORE[native.method]) {
        matches.push({ index, score: native.score, method: native.method });
      }
      continue;
    }
    const score = lexicalScore(sourceProfile, profiles[i]);
    if (score > 0) matches.push({ index, score, method: "lexical" });
  }
  return matches.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 4);
}

module.exports = { similar };
