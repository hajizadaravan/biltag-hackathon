import {
  beginAdaptive,
  beginPractice,
  leaveIndexReview,
  reviewIndex,
} from "./adaptive.mjs";
export { recordAnswer, resolveAnswer } from "./adaptive.mjs";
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
    alternatives: [
      { text: "[64, 22, 17][0] hangi değeri verir?", answer: "64" },
      {
        text: "Günlük ölçümler [19, 12, 8]. ölçümler[0] kaçtır?",
        answer: "19",
      },
    ],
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
    alternatives: [
      {
        text: "Sıcaklıklar [7, 11, 16, 9]. sıcaklıklar[2] kaçtır?",
        answer: "16",
      },
      {
        text: "[21, 43, 65] içinden 43’ü almak için hangi indeksi yazarsın?",
        answer: "1",
      },
    ],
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
function prepareDiagnostic(node, goal, history) {
  const topic = { ...node, status: "gray", priorGoal: undefined };
  delete topic.repeatedMeasure;
  if (node.recall) return topic;
  const normalized = (text) =>
    text.normalize("NFC").trim().replace(/\s+/gu, " ");
  const seen = new Set();
  let prior;
  for (const course of history) {
    for (const other of course.nodes) {
      if (
        other.recall ||
        other.title !== node.title ||
        other.quote !== node.quote
      )
        continue;
      const prompts = {
        measure: other.measure,
        predict: other.predict,
        teach: other.question,
        practice: other.practice,
      };
      for (const attempt of course.attempts) {
        if (attempt.id !== other.id) continue;
        const prompt = attempt.prompt ?? prompts[attempt.phase];
        if (prompt) seen.add(normalized(prompt));
        if (
          course.goal !== goal &&
          attempt.phase === "practice" &&
          attempt.correct &&
          attempt.help === false
        )
          prior = course.goal;
      }
    }
  }
  if (!prior) return topic;
  if (seen.has(normalized(node.measure))) {
    const reserved = [node.question, node.practice, node.predict].map(
      normalized,
    );
    const fresh = node.alternatives?.find(
      ({ text }) =>
        !seen.has(normalized(text)) && !reserved.includes(normalized(text)),
    );
    if (!fresh) return { ...topic, repeatedMeasure: true };
    topic.measure = fresh.text;
    topic.measureKey = fresh.answer;
    topic.alternatives = node.alternatives.filter(
      ({ text }) => normalized(text) !== normalized(fresh.text),
    );
  }
  topic.priorGoal = prior;
  return topic;
}
export function start(goal, source, nodes, model, old, options = undefined) {
  if (
    !goal.trim() ||
    !source.trim() ||
    !nodes.length ||
    nodes.some((n) => !n.quote || !source.includes(n.quote))
  )
    throw Error("Yeterli kaynak yok. İlgili metni ekle.");
  const history = old ? archive(old) : [];
  const session = {
    ordinal: history.length,
    goal,
    source,
    nodes: nodes.map((n) => prepareDiagnostic(n, goal, history)),
    model,
    history,
    phase: "measure",
    index: 0,
    attempts: [],
    help: false,
  };
  return options?.adaptive && nodes === lesson
    ? beginAdaptive(session)
    : session;
}
export function canRetry(s, index) {
  if (s.adaptive) return false;
  const n = s.nodes[index];
  if (s.phase !== "done" || !n || n.recall || !n.alternatives?.length)
    return false;
  const last = s.attempts.findLast(
    (a) => a.id === n.id && a.phase === "practice",
  );
  return !!(last?.correct && last.help);
}
export function retry(prev, index) {
  if (!canRetry(prev, index)) throw Error("Bu konu için yeni soru yok.");
  const s = structuredClone(prev),
    n = s.nodes[index];
  for (const a of s.attempts) {
    if (a.id === n.id && a.phase === "practice") a.prompt ??= n.practice;
  }
  const next = n.alternatives.shift();
  n.practice = next.text;
  n.practiceKey = next.answer;
  delete s.support;
  delete s.draft;
  return { ...s, index, phase: "practice", help: false, singlePractice: true };
}
export function openEvidence(prev) {
  if (prev.adaptive?.pending || prev.phase !== "practice" || prev.help)
    return prev;
  return { ...prev, help: true, support: "source" };
}
export function requestHelp(prev) {
  if (prev.adaptive?.pending || prev.phase !== "practice") return prev;
  return {
    ...prev,
    help: true,
    support: prev.help && prev.support !== "source" ? "example" : "hint",
  };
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

export function reviewPrerequisite(prev, id) {
  if (prev.adaptive) return reviewIndex(prev, id);
  const node = prev.nodes[prev.index];
  const index = prev.nodes.findIndex((x) => x.id === id);
  if (
    !prev.help ||
    !["teach", "practice"].includes(prev.phase) ||
    !node.requires.includes(id) ||
    index < 0 ||
    index >= prev.index ||
    prev.nodes[index].recall
  )
    throw Error("Bu adım için ön koşul tekrarı yok.");
  const { phase, index: original, help, support, draft, ...rest } = prev;
  return {
    ...rest,
    phase: "review",
    index,
    help: false,
    returnPoint: { phase, index: original, help, support, draft },
  };
}

export function returnToQuestion(state) {
  if (state.phase !== "review" || !state.returnPoint)
    throw Error("Bekleyen soru yok.");
  const { returnPoint, draft, support, ...rest } = state;
  return { ...rest, ...returnPoint };
}

export function canReviewPrerequisite(s, id) {
  try {
    return reviewPrerequisite(s, id) !== s;
  } catch {
    return false;
  }
}

export function leaveReview(state) {
  if (state.adaptive) return leaveIndexReview(state);
  return state.phase === "review" && state.returnPoint
    ? returnToQuestion(state)
    : state;
}

export function submit(prev, answer, confidence, reason) {
  if (prev.adaptive) return prev.phase === "ready" ? beginPractice(prev) : prev;
  const s = structuredClone(prev),
    { phase, index, nodes } = s,
    n = nodes[index];
  delete s.draft;
  if (phase === "ready") {
    return { ...s, index: 0, phase: "practice", help: false };
  }
  if (phase === "done") return s;
  const key = {
    measure: n.measureKey,
    teach: n.key,
    review: n.key,
    practice: n.practiceKey,
  }[phase];
  const normalize = (value) =>
    n.recall ? value.trim().toLocaleLowerCase("tr") : value.trim();
  const correct = key ? normalize(answer) === normalize(key) : null;
  s.attempts.push({
    id: n.id,
    prompt:
      phase === "review"
        ? n.question
        : phase === "practice"
          ? n.practice
          : undefined,
    phase,
    answer,
    confidence,
    reason,
    correct,
    help: s.help,
    support: s.support,
    time: Date.now(),
  });
  if (phase === "review" && correct) {
    if (n.status === "yellow") n.status = "green";
    return returnToQuestion(s);
  }
  if (phase === "predict") {
    s.phase = "teach";
    n.status = "blue";
    return s;
  }
  if (phase === "measure") {
    const uncertain = practiceSupport(false, confidence, reason) === "example";
    n.status =
      correct && !uncertain && !n.repeatedMeasure
        ? n.recall
          ? "recalled"
          : "green"
        : "yellow";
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
    if (!s.singlePractice && index + 1 < nodes.length) s.index++;
    else s.phase = "done";
    delete s.singlePractice;
  } else {
    const next = nodes.findIndex((x) => x.status === "yellow");
    s.index = Math.max(0, next);
    s.phase = next < 0 ? "ready" : "predict";
  }
  return s;
}
