export const lesson = [
  {
    id: "py.index",
    title: "İlk konum",
    requires: [],
    quote:
      "Python listelerinde ilk öğenin indeksi 0’dır. Sonraki her öğede indeks bir artar.",
    explanation:
      "Köşeli parantezdeki sayı, baştan kaç adım ilerleyeceğini söyler.",
    example: "[7, 4][0] → 7. Hiç adım atmadan ilk öğeyi alırsın.",
    measure: "İlk öğenin indeksi kaçtır?",
    measureKey: "0",
    predict: "İndeks bir artınca hangi yöne gidersin?",
    question: "[8, 3, 5][0] hangi sayıyı verir?",
    key: "8",
    practice: "[31, 18, 12] içinden 31’i almak için hangi indeksi yazarsın?",
    practiceKey: "0",
    hint: "Başlangıç noktasında kaç adım attın?",
  },
  {
    id: "py.lookup",
    title: "Değeri bulma",
    requires: ["py.index"],
    quote:
      "liste[i] ifadesi i indeksindeki öğeyi verir. Örneğin [6, 9, 2][1] sonucu 9’dur.",
    explanation:
      "İlk konum 0. İkinci konum 1, üçüncü konum 2. Önce konumu bul, sonra oradaki değeri oku.",
    example: "[10, 20, 30][2] → 30 çünkü 0’dan başlayıp iki adım ilerledik.",
    measure: "[4, 7, 2][1] sonucu nedir?",
    measureKey: "7",
    predict: "[15, 30, 45][2] ilk mi, son mu?",
    question: "[12, 24, 36, 48][2] hangi sayıyı verir?",
    key: "36",
    practice: "Günlük satışlar [23, 40, 11, 32]. satışlar[3] kaçtır?",
    practiceKey: "32",
    hint: "Her sayının altına sıfırdan başlayarak konumunu yaz.",
  },
];
export const material = lesson.map((n) => n.quote).join("\n");
function archive({ history, model, ...course }) {
  return [
    ...history.map((entry, i) => ({ ...entry, ordinal: entry.ordinal ?? i })),
    { ...course, ordinal: course.ordinal ?? history.length },
  ].sort((a, b) => a.ordinal - b.ordinal);
}
export function resume(s, index) {
  const selected = Number.isInteger(index) && s.history[index];
  if (!selected?.phase || !selected.nodes[selected.index])
    throw Error("Bu kayıtta devam noktası yok.");
  const ordinal = selected.ordinal ?? index;
  return {
    ...selected,
    ordinal,
    model: s.model,
    history: archive(s).filter((h) => h.ordinal !== ordinal),
  };
}
export function start(goal, source, nodes, model, old) {
  if (
    !goal.trim() ||
    !source.trim() ||
    !nodes.length ||
    nodes.some((n) => !n.quote || !source.includes(n.quote))
  )
    throw Error("Yeterli kaynak yok. İlgili metni ekle.");
  const history = old ? archive(old) : [];
  return {
    ordinal: history.length,
    goal,
    source,
    nodes: nodes.map((n) => {
      const prior = history.findLast(
        (course) =>
          course.goal !== goal &&
          course.nodes.some(
            (x) =>
              !x.recall &&
              !n.recall &&
              x.title === n.title &&
              x.quote === n.quote &&
              x.measure !== n.measure &&
              course.attempts.some(
                (a) =>
                  a.id === x.id &&
                  a.phase === "practice" &&
                  a.correct &&
                  !a.help,
              ),
          ),
      );
      return { ...n, status: "gray", priorGoal: prior?.goal };
    }),
    model,
    history,
    phase: "measure",
    index: 0,
    attempts: [],
    help: false,
  };
}
export function requestHelp(prev) {
  if (prev.phase !== "practice") return prev;
  return { ...prev, help: true, support: prev.help ? "example" : "hint" };
}

function practiceSupport(previousHelp, confidence, reason) {
  const unsure =
    /emin değil|bilmiyorum|anlamadım|karıştırdım|tahmin ettim/u.test(
      reason.toLocaleLowerCase("tr"),
    );
  if (previousHelp || confidence <= 35 || unsure) return "example";
  if (confidence >= 75 && reason.trim()) return "reflect";
  return "hint";
}

export function submit(prev, answer, confidence, reason) {
  const s = structuredClone(prev),
    { phase, index, nodes } = s,
    n = nodes[index];
  delete s.draft;
  if (phase === "ready") {
    return { ...s, index: 0, phase: "practice", help: false };
  }
  if (phase === "done") return s;
  const key = { measure: n.measureKey, teach: n.key, practice: n.practiceKey }[
    phase
  ];
  const normalize = (value) =>
    n.recall ? value.trim().toLocaleLowerCase("tr") : value.trim();
  const correct = key ? normalize(answer) === normalize(key) : null;
  s.attempts.push({
    id: n.id,
    phase,
    answer,
    confidence,
    reason,
    correct,
    help: s.help,
    support: s.support,
    time: Date.now(),
  });
  if (phase === "predict") {
    s.phase = "teach";
    n.status = "blue";
    return s;
  }
  if (phase === "measure") {
    n.status = correct ? (n.recall ? "recalled" : "green") : "yellow";
    if (++s.index < nodes.length) return s;
  } else if (!correct) {
    s.support =
      phase === "practice"
        ? practiceSupport(s.help, confidence, reason)
        : "example";
    s.help = true;
    n.status = "yellow";
    return s;
  } else {
    n.status = n.recall
      ? "recalled"
      : phase === "practice" && !s.help
        ? "purple"
        : "green";
    delete s.support;
    s.help = false;
  }
  if (phase === "practice") {
    if (index + 1 < nodes.length) s.index++;
    else s.phase = "done";
  } else {
    const next = nodes.findIndex((x) => x.status === "yellow");
    s.index = Math.max(0, next);
    s.phase = next < 0 ? "ready" : "predict";
  }
  return s;
}
