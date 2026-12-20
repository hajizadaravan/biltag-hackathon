const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  detectLanguage,
  resolveLanguage,
  systemLanguage,
} = require("./language.cjs");
const az =
  "Bu mövzunu öyrənmək istəyirəm. Şəkillər kiçik nöqtələrdən ibarətdir. Onların sayı artdıqca təsvir daha aydın görünür.";
const tr =
  "Bu konuyu öğrenmek istiyorum. Görüntüler küçük noktalardan oluşur. Bunların sayısı arttıkça görüntü daha net görünür.";
const en =
  "I want to learn how images are formed from pixels. The number of pixels determines the resolution of an image.";
test("first launch uses the base locale and an English fallback", () => {
  for (const [locale, want] of [
    ["az-Latn-AZ", "az"],
    ["tr_TR", "tr"],
    ["EN-us", "en"],
    ["ru-RU", "en"],
    [null, "en"],
  ])
    assert.equal(systemLanguage(locale), want);
});
for (const [lang, samples] of Object.entries({
  az: [
    az,
    "Bu prosesin necə baş verdiyini izah et.",
    "Rəqəmsal təsvirlər və onların xüsusiyyətləri",
    "Men bu movzunu oyrenmek isteyirem",
    "Python siyahılarını öyrənmək istəyirəm.",
    "Sənədləri kompüterdə necə saxlayırıq?",
    "Fizika qanunları haqqında danış.",
  ],
  tr: [
    tr,
    "Bu işlemin nasıl gerçekleştiğini açıkla.",
    "Bu konuyu anlamak için nereden başlamalıyım?",
    "Python listelerinde ilk öğenin indeksi 0’dır.",
    "Bana fotosentezi anlat",
    "Çemberin çevresi nasıl hesaplanır?",
  ],
  en: [
    en,
    "Sun is hot. Ice is cold.",
    "Explain linear algebra",
    "Teach me about photosynthesis.",
    "Revenue is total income from sales. Cost is money spent on production.",
  ],
}))
  for (const sample of samples)
    test("language " + lang + " · " + sample.slice(0, 40), () => {
      const result = detectLanguage(sample);
      assert.equal(result.language, lang);
      assert.equal(result.uncertain, false);
    });
test("dominance considers the body and handles close calls, code and shared terms", () => {
  for (const [text, lang] of [
    [en + "\f" + az.repeat(6), "az"],
    [az + "\f" + tr.repeat(8), "tr"],
    [tr + "\f" + en.repeat(6), "en"],
  ])
    assert.equal(detectLanguage(text).language, lang);
  for (const s of [
    "PDF",
    "Python",
    "A = B + C",
    "Bu bir test",
    "",
    az + " " + tr,
  ])
    assert.ok(detectLanguage(s).uncertain, s);
});
test("Auto uses material before request, never stores a request as the source", () => {
  for (const [lang, body] of Object.entries({ az, tr, en }))
    for (const ui of ["az", "tr", "en"])
      for (const pref of ["az", "tr", "en", "auto"]) {
        const x = resolveLanguage(pref, body, en, ui);
        assert.equal(x.sessionLearningLanguage, pref === "auto" ? lang : pref);
        assert.equal(x.detectedSourceLanguage, lang);
        assert.ok(!x.needsConfirmation);
      }
  assert.deepEqual(resolveLanguage("auto", "", tr, "en"), {
    sessionLearningLanguage: "tr",
    detectedSourceLanguage: null,
    needsConfirmation: false,
  });
  assert.equal(
    resolveLanguage("auto", "A=B+C", tr, "en").needsConfirmation,
    true,
  );
  assert.equal(
    resolveLanguage("az", "A=B+C", tr, "en").needsConfirmation,
    false,
  );
});
test(
  "the complete 96-page PDF is detected from its text layer",
  { skip: !process.env.ZEHIN_AZ_PDF },
  () => {
    const raw = require("node:child_process").execFileSync(
      "pdftotext",
      ["-layout", process.env.ZEHIN_AZ_PDF, "-"],
      { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 },
    );
    assert.equal(raw.split("\f").length - 1, 96);
    assert.deepEqual(detectLanguage(raw), { language: "az", uncertain: false });
  },
);
test("interface and default teaching preferences survive a session save independently", (t) => {
  const fs = require("node:fs"),
    path = require("node:path");
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "zehin-languages-"),
  );
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = require("./store.cjs").createStore(dir);
  assert.deepEqual(store.languageSettings("tr-TR"), {
    interfaceLanguage: "tr",
    defaultLearningLanguage: "auto",
  });
  store.saveLanguages({
    interfaceLanguage: "az",
    defaultLearningLanguage: "en",
  });
  store.save({
    model: "Yerel",
    nodes: [],
    attempts: [],
    source: "",
    sessionLearningLanguage: "tr",
    detectedSourceLanguage: "az",
  });
  assert.deepEqual(
    require("./store.cjs").createStore(dir).languageSettings("en-US"),
    { interfaceLanguage: "az", defaultLearningLanguage: "en" },
  );
  assert.equal(store.load().sessionLearningLanguage, "tr");
  assert.throws(() =>
    store.saveLanguages({
      interfaceLanguage: "invalid",
      defaultLearningLanguage: "auto",
    }),
  );
});
test("desktop menus, errors and progress are complete and preserve the formula line number", () => {
  const ui = require("./desktop-i18n.cjs");
  for (const row of [
    ...Object.values(ui.text),
    ...ui.errors.map(([, messages]) => messages),
  ]) {
    assert.equal(row.length, 3);
    assert.ok(row.every((value) => value.trim()));
  }
  for (const code of ["en", "az", "tr"]) {
    const reason = ui.desktopError(
      code,
      Error("12. satırda tek işlem ve harflerden oluşan adlar kullan."),
      "generate",
    );
    assert.match(
      reason,
      { en: /Line 12/, az: /Sətir 12/, tr: /^12\. satırda/ }[code],
    );
    assert.ok(ui.progress(code, "2/5 · 7/17 · Text").includes("7/17"));
  }
});
for (const [lang, sample] of [
  [
    "tr",
    "Bir dikdörtgenin alanı, uzun kenar ile kısa kenarın çarpımıdır. Bir dikdörtgenin çevresi, uzun kenar ile kısa kenarın toplamının iki katıdır.",
  ],
  ["tr", "Piksel bir görüntünün en küçük birimidir."],
  ["tr", "Su yüz derecede kaynar."],
  ["az", "Bu bir proqramdır."],
  ["az", "Bu işıq dalğasının uzunluğunu hesablayın."],
  ["en", "Listen to the audio recording."],
  ["tr", "Fizikte ısı ve sıcaklık arasındaki farkı açıklar mısın?"],
  ["tr", "Atomların yapısını anlatır mısınız?"],
  ["az", "Şəkli qrafik redaktorda necə açmaq olar?"],
])
  test("subject vocabulary does not override the sentence · " + sample, () => {
    assert.deepEqual(detectLanguage(sample), {
      language: lang,
      uncertain: false,
    });
  });
test("shared terms alone require confirmation", () => {
  for (const input of [
    "Piksel bir termindir.",
    "Bu bir test",
    "Bu onun kitabıdır.",
    "Piksel 1",
  ])
    assert.equal(detectLanguage(input).uncertain, true, input);
});
test("shared passive verbs do not reject Turkish or Azerbaijani explanations", () => {
  const { assertLanguage } = require("./ai-language.cjs");
  for (const phrase of ["Bu kabul edilir.", "Olan bu.", "Bu ifade edilir."])
    assert.ok(detectLanguage(phrase).uncertain, phrase);
  for (const [code, phrase] of [
    ["tr", "Bu formül, A = a × b şeklinde ifade edilir."],
    ["tr", "Bu sonuç kabul edilir."],
    ["az", "Bu düstur A = a × b şəklində ifadə edilir."],
    ["az", "Bu nəticə qəbul edilir."],
    ["en", "Calculate rectangle area"],
  ]) {
    assert.deepEqual(
      detectLanguage(phrase),
      { language: code, uncertain: false },
      phrase,
    );
    assert.doesNotThrow(() => assertLanguage(code, phrase));
    assert.throws(
      () => assertLanguage(code === "tr" ? "az" : "tr", phrase),
      /mismatch/,
    );
  }
});
