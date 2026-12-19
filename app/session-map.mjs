import { displayGoal, t, tIn, getUILanguage } from "./ui-strings.mjs";
import mastery from "../desktop/mastery.cjs";
import { attemptsFor, curriculum, evidenceOf } from "./adaptive.mjs";

// One derived view of the current session. The Plan panel and the session
// map both read it, so a topic, its status and the active step always agree.

export const stages = ["Ön değerlendirme", "Ders", "Alıştırma", "Özet"];

export function stageIndex(phase) {
  if (phase === "measure") return 0;
  if (phase === "done") return 3;
  if (phase === "practice" || phase === "ready") return 2;
  return 1;
}

export const statusInfo = {
  untested: { dot: "gray", get label() { return t("Henüz değerlendirilmedi"); }, mark: "○" },
  learning: { dot: "blue", get label() { return t("Öğreniliyor"); }, mark: "◐" },
  review: { dot: "yellow", get label() { return t("Tekrar gerekli"); }, mark: "!" },
  check: { dot: "yellow", get label() { return t("Kontrol bekliyor"); }, mark: "?" },
  applied: { dot: "green", get label() { return t("Uygulandı"); }, mark: "✓" },
  helped: { dot: "green", get label() { return t("Yardımla çözüldü"); }, mark: "✓" },
  independent: { dot: "purple", get label() { return t("Bağımsız çözüldü"); }, mark: "★" },
  recalled: { dot: "recalled", get label() { return t("Hatırlandı"); }, mark: "↺" },
};
// Shown in the map header. Applied and helped share a colour, so one entry.
export const legend = ["untested", "review", "helped", "independent"];

export function validateGraph(nodes) {
  const problems = [];
  const ids = new Map();
  for (const n of nodes) {
    if (typeof n?.id !== "string" || !n.id) {
      problems.push({ type: "id" });
      continue;
    }
    if (ids.has(n.id)) problems.push({ type: "duplicate", id: n.id });
    else ids.set(n.id, n);
  }
  for (const n of ids.values())
    for (const r of n.requires ?? []) {
      if (r === n.id) problems.push({ type: "cycle", path: [r, r] });
      else if (!ids.has(r))
        problems.push({ type: "missing", id: n.id, missing: r });
    }
  // Depth-first search over existing edges; a grey node seen again is a cycle.
  const colour = new Map();
  const stack = [];
  function visit(id) {
    colour.set(id, 1);
    stack.push(id);
    for (const r of ids.get(id).requires ?? []) {
      if (r === id || !ids.has(r)) continue;
      if (colour.get(r) === 1) {
        problems.push({
          type: "cycle",
          path: [...stack.slice(stack.indexOf(r)), r],
        });
        if (problems.length > 20) return;
      } else if (!colour.has(r)) visit(r);
    }
    stack.pop();
    colour.set(id, 2);
  }
  for (const id of ids.keys()) if (!colour.has(id)) visit(id);
  return problems;
}

export function describeProblem(p, title = (id) => id) {
  if (p.type === "missing")
    return t("“{0}” olmayan bir ön koşula bağlı: {1}.", title(p.id), p.missing);
  if (p.type === "cycle")
    return t("Ön koşullar döngü oluşturuyor: {0}.", p.path.map(title).join(" → "));
  if (p.type === "duplicate") return t("Aynı kimlik iki kez kullanılmış: {0}.", p.id);
  return t("Kimliği olmayan bir konu var.");
}

const answered = (a) => a.correct === true || a.correct === false;

function classicStatus(topic, own) {
  const last = own.filter(answered).at(-1);
  if (!own.length) return "untested";
  // A shown explanation is not an answer.
  if (!last) return "learning";
  if (!last.correct) return "review";
  if (topic.recall) return "recalled";
  if (last.phase === "practice")
    return last.help ? "helped" : mastery.hasMastery(last) ? "independent" : "check";
  // The flow re-teaches an uncertain diagnostic even when it was correct.
  if (last.phase === "measure" && topic.status === "yellow")
    return last.help ? "helped" : "check";
  return "applied";
}

function adaptiveStatus(state, last) {
  if (state === "untested") return "untested";
  if (state === "independent") return "independent";
  if (state === "helped") return "helped";
  return last?.correct ? "check" : "review";
}

function reasonFor(status, last, language) {
  switch (status) {
    case "untested":
      return tIn(language, "Henüz değerlendirilmedi.");
    case "learning":
      return tIn(language, "Açıklamayı gördün ama bu konuda puanlanan bir yanıtın yok.");
    case "review":
      return tIn(language, "Son yanıtın beklenen sonuçla eşleşmedi.");
    case "check":
      return tIn(language, "Son yanıtın doğru, yeni bir örnekle doğrulanmayı bekliyor.");
    case "applied":
      return tIn(language, "Ders sırasında doğru yanıtladın, bağımsız alıştırma henüz yok.");
    case "helped":
      return tIn(language, "Son doğru yanıtını yardımla verdin, yardımsız kontrol bekliyor.");
    case "independent":
      return last?.phase === "practice"
        ? tIn(language, "Alıştırmada yardımsız doğru yanıt verdin.")
        : tIn(language, "Yardım almadan doğru yanıtladın.");
    case "recalled":
      return tIn(language, "Metni doğru hatırladın.");
  }
}

function adaptiveDetour(a, nodes, language) {
  const q = a.question;
  if (!q || !["zero", "review", "value"].includes(q.kind)) return null;
  const chosen = !!a.original?.chosen || q.id.endsWith(":review");
  const title = (id) => nodes.find((n) => n.id === id)?.title ?? id;
  const reason =
    q.kind === "value"
      ? tIn(language, "Sıra numarasını değerle karıştırmamak için aynı listede kısa bir ayrım yapıyoruz.")
      : q.kind === "zero"
        ? tIn(language, "Bekleyen soruya geçmeden önce ilk indeksi ayrı bir soruyla kontrol ediyoruz.")
        : chosen
          ? tIn(language, "Bu ön koşulu sen açtın, doğru yanıtlayınca asıl soruya döneceksin.")
          : tIn(language, "İlk indeks kontrolü tutmadı, bu yüzden önce ilk konumu bir örnekle çalışıyoruz.");
  return {
    kind: q.kind,
    chosen,
    reason,
    returns: q.kind !== "value",
    tag:
      q.kind === "value"
        ? t("Ara adım · ") + title("py.lookup")
        : t("Ara adım · asıl soru bekliyor"),
  };
}

export function buildSessionMap(s) {
  if (!s || !Array.isArray(s.nodes) || !Array.isArray(s.attempts))
    throw Error(t("Oturum verisi okunamadı."));
  const a = s.adaptive;
  const language = s.sessionLearningLanguage ?? getUILanguage();
  const base = a
    ? curriculum.map((c) => {
        const topic = s.nodes.find((n) => n.id === c.id);
        return {
          ...c,
          title: tIn(language, c.title),
          summary: tIn(language, c.summary),
          explanation: c.explanation ? tIn(language, c.explanation) : topic?.explanation ?? null,
          quote: topic?.quote ?? null,
        };
      })
    : s.nodes.map((n) => ({
        id: n.id,
        title: n.title,
        summary: null,
        explanation: n.explanation ?? null,
        quote: n.quote ?? null,
        requires: Array.isArray(n.requires) ? [...n.requires] : [],
        recall: !!n.recall,
      }));
  const problems = validateGraph(base);
  const ids = new Set(base.map((n) => n.id));

  let activeId = null,
    targetId = null,
    detour = null,
    canReturn = false;
  const phase = a?.original?.phase ?? s.phase;
  if (a) {
    const q = a.question;
    if (q) activeId = q.kind === "value" ? "py.value" : q.skill;
    targetId = a.original
      ? a.original.question.skill
      : q?.kind === "value"
        ? "py.lookup"
        : activeId;
    detour = adaptiveDetour(a, base, language);
    canReturn = !a.pending && !!a.original && q?.kind === "review";
  } else {
    const current = s.nodes[s.index];
    if (current && !["ready", "done"].includes(s.phase)) activeId = current.id;
    targetId = activeId;
    if (s.phase === "review" && s.returnPoint) {
      targetId = s.nodes[s.returnPoint.index]?.id ?? activeId;
      canReturn = true;
      detour = {
        kind: "review",
        chosen: true,
        returns: true,
        reason:
          tIn(language, "Bekleyen soruya geçmeden önce bu ön koşulu bir soruyla kontrol ediyoruz."),
        tag: t("Ara adım · asıl soru bekliyor"),
      };
    }
  }

  // Concepts the current goal depends on, used for the light path highlight.
  const path = new Set();
  const climb = (id) => {
    if (path.has(id) || !ids.has(id)) return;
    path.add(id);
    for (const r of base.find((n) => n.id === id).requires) climb(r);
  };
  if (!problems.length && targetId) climb(targetId);

  const nodes = base.map((n) => {
    const own = a
      ? attemptsFor(s.attempts, n.id)
      : s.attempts.filter((x) => x.id === n.id);
    const last = own.findLast(answered) ?? null;
    let status;
    if (a) {
      const e = evidenceOf(s.attempts, n.id);
      status = adaptiveStatus(e.state, own.at(-1));
    } else {
      const topic = s.nodes.find((x) => x.id === n.id);
      status = classicStatus(topic, own);
    }
    const info = statusInfo[status];
    return {
      ...n,
      dependents: base.filter((m) => m.requires.includes(n.id)).map((m) => m.id),
      status,
      dot: info.dot,
      label: info.label,
      mark: info.mark,
      reason: reasonFor(status, last, language),
      decision: last?.next?.reason ?? null,
      attempts: own.length,
      last,
      active: n.id === activeId,
      target: n.id === targetId,
      onPath: path.has(n.id),
    };
  });
  const edges = problems.length
    ? []
    : nodes.flatMap((n) =>
        n.requires.map((from) => ({
          from,
          to: n.id,
          onPath: path.has(from) && path.has(n.id),
          active: !!detour && from === activeId && n.id === targetId,
        })),
      );
  return {
    goal: displayGoal(s),
    stage: stageIndex(phase),
    nodes,
    edges,
    problems,
    activeId,
    targetId,
    detour,
    canReturn,
    counts: {
      topics: nodes.length,
      lessons: (s.history?.length ?? 0) + 1,
      records: s.attempts.length,
    },
  };
}

// Topics ordered so prerequisites come first, keeping the authored order.
export function planOrder(map) {
  if (map.problems.length) return map.nodes;
  const done = new Set();
  const out = [];
  const add = (n) => {
    if (done.has(n.id)) return;
    done.add(n.id);
    for (const r of n.requires) add(map.nodes.find((m) => m.id === r));
    out.push(n);
  };
  map.nodes.forEach(add);
  return out;
}

// Layered left-to-right layout: a concept sits one column right of its
// furthest prerequisite. Only called on validated, acyclic graphs.
export const box = { width: 216, height: 40, gapX: 72, gapY: 36, pad: 32 };

export function layoutMap(nodes) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rank = new Map();
  const rankOf = (id) => {
    if (rank.has(id)) return rank.get(id);
    const r = Math.max(
      -1,
      ...byId
        .get(id)
        .requires.filter((x) => byId.has(x))
        .map(rankOf),
    );
    rank.set(id, r + 1);
    return r + 1;
  };
  const columns = [];
  for (const n of nodes) (columns[rankOf(n.id)] ??= []).push(n.id);
  const tallest = Math.max(0, ...columns.map((c) => c?.length ?? 0));
  const place = {};
  columns.forEach((column = [], x) => {
    const offset = ((tallest - column.length) * (box.height + box.gapY)) / 2;
    column.forEach((id, row) => {
      place[id] = {
        x: box.pad + x * (box.width + box.gapX),
        y: box.pad + offset + row * (box.height + box.gapY),
      };
    });
  });
  const edges = nodes.flatMap((n) =>
    n.requires
      .filter((from) => place[from])
      .map((from) => {
        const a = place[from],
          b = place[n.id];
        const sx = a.x + box.width,
          sy = a.y + box.height / 2,
          ex = b.x - 7,
          ey = b.y + box.height / 2,
          bend = Math.max(24, (ex - sx) / 2);
        return {
          from,
          to: n.id,
          path: `M ${sx} ${sy} C ${sx + bend} ${sy}, ${ex - bend} ${ey}, ${ex} ${ey}`,
        };
      }),
  );
  return {
    place,
    edges,
    width: box.pad * 2 + columns.length * box.width + Math.max(0, columns.length - 1) * box.gapX,
    height: box.pad * 2 + tallest * box.height + Math.max(0, tallest - 1) * box.gapY,
  };
}
