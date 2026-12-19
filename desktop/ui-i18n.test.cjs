const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { catalog, t, setUILanguage } = require("../app/ui-strings.mjs");

test("UI translations include all locales and keep interpolation arguments", () => {
  const fields = (text) => (text.match(/\{\d+\}/g) || []).sort();
  for (const [key, message] of Object.entries(catalog)) {
    for (const lang of ["tr", "az", "en"]) {
      assert.ok(message[lang]?.trim(), key + " / " + lang);
      assert.deepEqual(fields(message[lang]), fields(key), key + " / " + lang);
    }
  }
});

test("language switches immediately and treats interpolated text as data", () => {
  for (const [lang, expected] of [
    ["en", "Settings"],
    ["az", "Ayarlar"],
    ["tr", "Ayarlar"],
  ]) {
    setUILanguage(lang);
    assert.equal(t("Ayarlar"), expected);
    assert.ok(t("Ön koşulu çalış · {0}", "A $& {1}").endsWith("A $& {1}"));
  }
});

test("TSX labels and translation calls are covered by the UI catalog", () => {
  const root = path.join(__dirname, "../app");
  const missed = [];
  for (const file of fs
    .readdirSync(root)
    .filter((name) =>
      /\.tsx$|^(theme|model|ui-i18n)\.ts$|^session-map\.mjs$/.test(name),
    )) {
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(path.join(root, file), "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(node) {
      const report = () =>
        missed.push(
          file +
            ":" +
            (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) +
            " " +
            node.getText().trim(),
        );
      if (
        ts.isCallExpression(node) &&
        ["t", "tIn"].includes(node.expression.getText())
      ) {
        const offset = node.expression.getText() === "tIn" ? 1 : 0;
        const key = node.arguments[offset];
        if (ts.isStringLiteralLike(key)) {
          if (!Object.hasOwn(catalog, key.text)) report();
          const fields = new Set(key.text.match(/\{\d+\}/g) || []);
          if (fields.size !== node.arguments.length - offset - 1) report();
        }
      }
      // Some copy is selected by the current question or feedback category.
      // Check its source keys even though the translation call uses a variable.
      if (
        ts.isVariableDeclaration(node) &&
        ((file === "model.ts" && node.name.getText() === "advice") ||
          (file === "DocumentLesson.tsx" &&
            ["labels", "taskLabels"].includes(node.name.getText())))
      ) {
        for (const property of node.initializer.properties)
          if (!Object.hasOwn(catalog, property.initializer.text)) report();
      }
      if (
        ts.isJsxText(node) ||
        (ts.isStringLiteral(node) &&
          ts.isJsxAttribute(node.parent) &&
          [
            "aria-label",
            "title",
            "placeholder",
            "alt",
            "aria-description",
            "aria-valuetext",
          ].includes(node.parent.name.getText()))
      ) {
        if (
          /\p{L}/u.test(node.text) &&
          !/^(Zehin|Z|S|esc|px|⌘\w)$/.test(node.text.trim())
        )
          report();
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  assert.deepEqual(missed, []);
});

test("map controls follow the interface while topics and guidance follow the lesson", () => {
  const {
    buildSessionMap,
    statusInfo,
    stages,
  } = require("../app/session-map.mjs");
  const { curriculum } = require("../app/adaptive.mjs");
  const { tIn, getUILanguage } = require("../app/ui-strings.mjs");
  const initial = getUILanguage();
  const lesson = {
    nodes: [],
    attempts: [],
    adaptive: {
      question: { id: "pending:review", kind: "review", skill: "py.index" },
    },
  };
  try {
    for (const key of [
      ...stages,
      ...curriculum.flatMap((c) =>
        [c.title, c.summary, c.explanation].filter(Boolean),
      ),
    ])
      assert.ok(Object.hasOwn(catalog, key), key);
    for (const language of ["en", "az", "tr"]) {
      for (const ui of ["az", "tr", "en"]) {
        setUILanguage(ui);
        const map = buildSessionMap({
          ...lesson,
          sessionLearningLanguage: language,
        });
        assert.equal(
          statusInfo.untested.label,
          tIn(ui, "Henüz değerlendirilmedi"),
        );
        assert.equal(map.nodes[0].label, statusInfo.untested.label);
        assert.equal(map.nodes[0].title, tIn(language, "İlk konum"));
        assert.equal(
          map.nodes[0].reason,
          tIn(language, "Henüz değerlendirilmedi."),
        );
        assert.equal(
          map.detour.reason,
          tIn(
            language,
            "Bu ön koşulu sen açtın, doğru yanıtlayınca asıl soruya döneceksin.",
          ),
        );
        assert.equal(map.detour.tag, tIn(ui, "Ara adım · asıl soru bekliyor"));
        assert.equal(getUILanguage(), ui);
      }
    }
  } finally {
    setUILanguage(initial);
  }
});

test("only marked built-in goals follow the UI, including when a user typed the same words", () => {
  const { displayGoal, tIn } = require("../app/ui-strings.mjs");
  const goal = "7 günde sınava hazırlanmak";
  for (const code of ["en", "az", "tr"]) {
    assert.equal(
      displayGoal({ goal, goalPreset: "exam-week" }, code),
      tIn(code, goal),
    );
    assert.equal(displayGoal({ goal }, code), goal);
  }
});

test("language settings, confirmation and detection controls use catalog entries", () => {
  const source = ts.createSourceFile(
    "Languages.tsx",
    fs.readFileSync(path.join(__dirname, "../app/Languages.tsx"), "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const entries = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText() === "copy") {
      for (const property of node.initializer.expression.properties)
        entries.push(property.initializer.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(entries.length > 0);
  for (const key of entries) assert.ok(Object.hasOwn(catalog, key), key);
});
