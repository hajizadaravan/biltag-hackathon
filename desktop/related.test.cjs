const test = require("node:test");
const assert = require("node:assert/strict");
const { related, sentences } = require("../app/related.mjs");
const { material } = require("../app/flow.mjs");
const { analysisMaterial } = require("../app/analysis.mjs");
test("splits a source into sentences", () => {
  assert.deepEqual(sentences("Bir. İki!\n\nÜç?  Dört"), [
    "Bir.",
    "İki!",
    "Üç?",
    "Dört",
  ]);
});
test("finds the source sentences that match a side question", () => {
  const found = related(
    analysisMaterial,
    "Bir gün 57, diğer gün 29 satış yaptı.",
    "Farkı nasıl bulurum?",
  );
  assert.ok(found.length > 0 && found.length <= 3);
  assert.ok(found.some((s) => /fark/iu.test(s)));
  for (const s of found) assert.ok(analysisMaterial.includes(s));
});
test("word endings still match and order follows the source", () => {
  const source =
    "Listeler köşeli parantezle yazılır. Satışlar günlük tutulur. Liste konumu sıfırdan başlar.";
  assert.deepEqual(related(source, "listenin", "konum neden sıfır?"), [
    "Listeler köşeli parantezle yazılır.",
    "Liste konumu sıfırdan başlar.",
  ]);
});
test("returns nothing when no words match", () => {
  assert.deepEqual(related(material, "zzz", "qqq?"), []);
  assert.deepEqual(related("", "liste", "neden?"), []);
});
