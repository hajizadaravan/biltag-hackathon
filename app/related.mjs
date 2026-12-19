// Offline answer for side questions: the source sentences that share the
// most words with the selected passage and the question.
const stopwords = new Set(
  "acaba ama ancak bana bazı belki ben beni bir biri birkaç biz bu buna bunu bunun çok da daha de değil diye en gibi hem her için ile ise kaç kadar ki kim mi mı mu mü nasıl ne neden nedir niçin niye o olan olarak ona onu onun sen siz şey şu ve veya ya yani".split(
    " ",
  ),
);
const stem = (word) => word.slice(0, 5);

function words(text) {
  return (text.toLocaleLowerCase("tr").match(/[\p{L}\p{N}]+/gu) || []).filter(
    (w) => (w.length > 2 || /^\p{N}+$/u.test(w)) && !stopwords.has(w),
  );
}

export function sentences(source) {
  return source
    .split(/(?<=[.!?…])\s+|\n+/u)
    .map((s) => s.trim())
    .filter((s) => /[\p{L}\p{N}]/u.test(s));
}

export function related(source, passage, question, limit = 3) {
  const passageStems = new Set(words(passage).map(stem));
  const questionStems = new Set(words(question).map(stem));
  const scored = sentences(source).map((text, index) => {
    const own = new Set(words(text).map(stem));
    let score = 0;
    for (const s of own) {
      if (questionStems.has(s)) score += 2;
      if (passageStems.has(s)) score += 1;
    }
    return { text, index, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.text);
}
