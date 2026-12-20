import teaching from "../desktop/teaching.cjs";
import answers from "../desktop/answers.cjs";
import mastery from "../desktop/mastery.cjs";
const { awardFor, hasMastery, expressesDoubt, isUncertain } = mastery;

const INDEX = "py.index",
  LOOKUP = "py.lookup",
  VALUE = "py.value";
const skills = [INDEX, LOOKUP];

// Concepts behind the adaptive Python lesson. The value distinction has no
// lesson node of its own: its evidence is the distinction check that the
// lookup question asks when an ordinal is read as an index.
export const curriculum = [
  {
    id: INDEX,
    title: "İlk konum",
    summary: "Bir listede ilk öğeyi hangi indeksle seçtiğini bilmek.",
    requires: [],
  },
  {
    id: VALUE,
    title: "İndeks ve değer farkı",
    summary:
      "Bir öğenin sıra numarasını, indeksini ve o konumdaki değeri birbirinden ayırmak.",
    explanation:
      "Sıra numarası 1’den, indeks 0’dan başlar. Değer ise o konumda duran öğedir; sıra numarası değildir.",
    requires: [],
  },
  {
    id: LOOKUP,
    title: "Verilen indeksteki değeri bul",
    summary: "liste[i] ifadesinin listedeki hangi öğeyi verdiğini okumak.",
    requires: [INDEX, VALUE],
  },
];

export function attemptsFor(attempts, skill) {
  return attempts.filter((x) =>
    skill === VALUE ? x.kind === "value" : x.id === skill,
  );
}

// Probes are evidence for choosing a next step, never independent solutions.
export function evidenceOf(attempts, skill) {
  const own = attemptsFor(attempts, skill);
  const last = own.at(-1);
  const state = !last
    ? "untested"
    : hasMastery(last)
      ? "independent"
      : last.correct && last.help
        ? "helped"
        : "recheck";
  return {
    state,
    helped: own.filter((x) => x.help && x.correct).length,
    independent: own.filter(hasMastery).length,
    needsCheck: state !== "independent",
    usedHelp: own.some((x) => x.help),
  };
}

function refreshEvidence(s) {
  const a = s.adaptive;
  for (const skill of skills) {
    const evidence = evidenceOf(s.attempts, skill);
    const last = s.attempts.findLast((x) => x.id === skill);
    a.evidence[skill] = evidence;
    s.nodes[skills.indexOf(skill)].status = {
      untested: "gray",
      independent: last?.phase === "practice" ? "purple" : "green",
      helped: "green",
      recheck: "yellow",
    }[evidence.state];
  }
}

function present(s, phase, skill, item, kind = "task", support) {
  const a = s.adaptive;
  s.index = skills.indexOf(skill);
  s.phase = phase;
  delete s.draft;
  delete s.support;
  s.help = !!support;
  if (support) s.support = support;
  a.question = {
    ...item,
    prompt:teaching.text(item.prompt,s.sessionLearningLanguage),
    kind,
    skill,
    id: a.sessionId + ":" + (s.attempts.length + 1),
  };
  return s;
}

export function beginAdaptive(s) {
  s.adaptive = { sessionId: crypto.randomUUID(), evidence: {}, message: "" };
  refreshEvidence(s);
  const n = s.nodes[0];
  return present(s, "measure", INDEX, { prompt: n.measure, key: n.measureKey });
}

function seenPrompts(s) {
  const seen = new Set();
  for (const course of [...s.history, s]) {
    const exposed = course !== s && mastery.exposedPractice(course);
    if (exposed) seen.add(exposed);
    const topics = new Map(course.nodes.map((n) => [n.id, n]));
    for (const attempt of course.attempts)
      seen.add(mastery.answeredPrompt(attempt, topics.get(attempt.id)));
  }
  return seen;
}

function fresh(s, skill, kind = "task") {
  const node = s.nodes[skills.indexOf(skill)];
  const seen = seenPrompts(s);
  const choices = node.alternatives.map((x) => ({
    prompt: x.text,
    key: x.answer,
  }));
  if (kind === "task")
    choices.unshift({ prompt: node.practice, key: node.practiceKey });
  let item = choices.find((x) => !seen.has(mastery.normalizedPrompt(x.prompt)));
  if (!item) {
    let n = 51;
    do {
      const values = [n, n + 5, n + 3, n + 7];
      const i = skill === INDEX ? 0 : 1 + (n % 3);
      item = {
        prompt:
          "Okumalar [" + values.join(", ") + "]. okumalar[" + i + "] kaçtır?",
        key: String(values[i]),
      };
      n++;
    } while (seen.has(item.prompt));
  }
  return item;
}

export function beginPractice(prev) {
  const s = structuredClone(prev);
  s.adaptive.message = "";
  return present(s, "practice", LOOKUP, fresh(s, LOOKUP));
}

function statedPositions(text) {
  const words = ["birinci", "ikinci", "üçüncü", "dördüncü"];
  const claims = text.matchAll(
    /(birinci|ikinci|üçüncü|dördüncü)|\b([1-4])\s*(?:(?:[-.’']\s*)?n?c[iü]|\.?(?=\s*(?:sira|yer|eleman|öğe)))/gu,
  );
  // Bind negation only to the adjacent ordinal and its optional position noun.
  const negation =
    /^(?:\s*(?:öğe|eleman|sira|yer)\p{L}{0,5})?\s+(?:değil|deyil)(?![\p{L}\p{M}\p{N}_])/u;
  const positions = [];
  for (const match of claims) {
    const [ordinal, word, digit] = match;
    if (negation.test(text.slice(match.index + ordinal.length))) continue;
    positions.push(word ? words.indexOf(word) + 1 : Number(digit));
  }
  return positions;
}

function interpret(reason, q, correct) {
  const text = reason
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .replaceAll("ə", "e")
    .replace(/\b(?:first|1st)\b/g,"birinci")
    .replace(/\b(?:second|2nd)\b/g,"ikinci")
    .replace(/\b(?:third|3rd)\b/g,"üçüncü")
    .replace(/\b(?:fourth|4th)\b/g,"dördüncü")
    .replace(/\bnot (?:the )?(birinci|ikinci|üçüncü|dördüncü)/gu,"$1 değil");
  const positions = statedPositions(text);
  // Forward questions contain [i]. Reverse questions ask for the index itself.
  const index = Number(q.prompt.match(/\[(\d+)\]/)?.[1] ?? q.key);
  const oneBased = /birden baş|1['’ ]?den baş|(?:start|count)\w* (?:at|from) (?:one|1)\b/.test(text);
  if (
    correct &&
    (positions.some((position) => position !== index + 1) || oneBased)
  )
    return "conflict";
  if (expressesDoubt(reason)) return "unsure";
  if (positions.includes(2) || oneBased) return "second";
  if (
    positions.length ||
    /zero|index.*value|sifir|\b0(?:\D|$)|iki adim|indeks.*değer|indeks.*ilk|ilk.*indeks/.test(
      text,
    )
  )
    return "rule";
  return "unclear";
}

function choicesFor(s, attempt) {
  const q = s.adaptive.question;
  const { correct, confidence, reason, help, id } = attempt;
  const interpretation = interpret(reason, q, correct);
  const option = (step, skill, why) => ({ step, skill, reason: teaching.text(why,s.sessionLearningLanguage) });
  let nextSkill = LOOKUP;
  if (s.phase === "practice") {
    nextSkill = null;
    if (help) nextSkill = id;
    else if (id === LOOKUP && s.adaptive.evidence[INDEX].needsCheck)
      nextSkill = INDEX;
  }
  const advance = option(
    "advance",
    nextSkill,
    help
      ? "Yardımla çözüldü. Yeni bir soruda yardımsız kontrol edelim."
      : "Yanıt doğru. Bu adımı tamamladın.",
  );
  const check = option(
    "check",
    id,
    "Aynı beceriyi farklı bir örnekte doğrulayalım.",
  );
  const assist = option(
    "assist",
    id,
    id === INDEX
      ? "Başlangıç indeksini örnek üzerinde inceleyelim."
      : "İndeksin gösterdiği yerdeki değeri yeniden oku.",
  );
  const back = option(
    "return",
    LOOKUP,
    "Başlangıç konumunu kontrol ettik. Önceki soruya dönelim.",
  );
  if (q.kind === "zero")
    return [
      correct
        ? back
        : option(
            "review",
            INDEX,
            "İlk indeks karıştı. Önce başlangıç konumunu çalışalım.",
          ),
    ];
  if (q.kind === "review") return [correct ? back : assist];
  if (correct) {
    if (help) return [advance];
    if (interpretation === "conflict")
      return [q.kind === "check" ? assist : check];
    if (q.kind === "check") {
      if (isUncertain(confidence, reason) || attempt.repeated)
        return [
          option(
            "advance",
            nextSkill,
            "Yanıt doğru. Bağımsız çözüm için yeni bir kontrol gerekiyor.",
          ),
        ];
      return [advance];
    }
    if (isUncertain(confidence, reason) || !reason.trim() || attempt.repeated)
      return [check];
    if (interpretation === "unclear") return [check, advance];
    return [advance];
  }
  if (help || q.kind === "check") return [assist];
  if (id === INDEX)
    return ["unclear", "unsure"].includes(interpretation) ? [check] : [assist];
  const zero = option(
    "zero",
    INDEX,
    "İlk öğenin indeksini ayrı bir soruyla kontrol edelim.",
  );
  if (interpretation === "second") return [zero];
  const value = option(
    "value",
    LOOKUP,
    "Sıra numarasıyla listedeki değeri ayıralım.",
  );
  const ordinal =
    mastery.normalizedPrompt(q.prompt) === mastery.normalizedPrompt(s.nodes[1].question) && attempt.answer.trim() === "3";
  if (interpretation === "rule") return [ordinal ? value : assist];
  return reason.trim() && interpretation !== "unsure"
    ? [zero, ...(ordinal ? [value] : []), assist]
    : [zero];
}

export function recordAnswer(prev, id, answer, confidence, reason) {
  const a = prev.adaptive;
  if (
    !a?.question ||
    a.pending ||
    a.question.id !== id ||
    !answer.trim() ||
    !Number.isFinite(confidence) ||
    confidence < 0 ||
    confidence > 100
  )
    return prev;
  const s = structuredClone(prev);
  const q = a.question;
  const correct = answers.matchesAnswer(s.nodes[s.index],s.phase,answer,q.key);
  const attempt = {
    id: q.skill,
    sessionId: a.sessionId,
    questionId: id,
    kind: q.kind,
    prompt: q.prompt,
    phase: s.phase,
    answer,
    confidence,
    reason,
    help: s.help,
    support: s.support,
    correct,
    time: Date.now(),
    ...(s.sessionLearningLanguage && {language:s.sessionLearningLanguage}),
    evaluation: teaching.text(correct
      ? "Yanıt beklenen değerle eşleşiyor."
      : "Yanıt beklenen değerle eşleşmiyor.",s.sessionLearningLanguage),
  };
  // A paused practice item may have been answered in a different session.
  attempt.repeated =
    s.phase === "practice"
      ? seenPrompts(s).has(mastery.normalizedPrompt(q.prompt))
      : !!(
          s.phase === "measure" &&
          q.kind === "task" &&
          s.nodes[s.index].repeatedMeasure
        );
  Object.assign(attempt, awardFor(attempt));
  attempt.next = choicesFor(s, attempt)[0];
  s.attempts.push(attempt);
  s.adaptive.pending = id;
  delete s.draft;
  refreshEvidence(s);
  return s;
}

export function decisionContext(s, id) {
  const a = s?.adaptive,
    q = a?.question,
    last = s?.attempts.at(-1);
  if (
    !q ||
    a.pending !== id ||
    q.id !== id ||
    last?.questionId !== id ||
    last.sessionId !== a.sessionId ||
    last.phase !== s.phase ||
    last.id !== q.skill ||
    s.nodes[s.index].id !== q.skill ||
    last.prompt !== q.prompt ||
    last.correct !== answers.matchesAnswer(s.nodes[s.index],s.phase,last.answer,q.key)
  )
    throw Error("Bekleyen yanıt değişti.");
  const { phase, answer, reason, confidence, help, correct, prompt } = last;
  return {
    sessionId: a.sessionId,
    id,
    phase,
    correct,
    skill: q.skill,
    prompt,
    answer,
    reason,
    confidence,
    help,
    choices: choicesFor(s, last),
  };
}
export function validDecision(context, result) {
  return (
    !!result &&
    ["id", "sessionId", "phase", "correct"].every(
      (k) => context[k] === result[k],
    ) &&
    typeof result.reason === "string" &&
    !!result.reason.trim() &&
    result.reason.length <= 200 &&
    context.choices.some(
      (x) => x.step === result.step && x.skill === result.skill,
    )
  );
}

function advance(s, attempt) {
  const a = s.adaptive;
  if (s.phase === "measure") {
    const n = s.nodes[1];
    return present(s, "teach", LOOKUP, { prompt: n.question, key: n.key });
  }
  if (s.phase === "practice") {
    if (attempt.help)
      return present(s, "practice", attempt.id, fresh(s, attempt.id));
    if (attempt.next.skill === INDEX)
      return present(s, "practice", INDEX, fresh(s, INDEX));
  }
  s.phase = s.phase === "practice" ? "done" : "ready";
  s.help = false;
  delete s.support;
  delete s.draft;
  delete a.question;
  return s;
}

function coachIndex(s) {
  return present(
    s,
    "review",
    INDEX,
    { prompt: s.nodes[0].question, key: s.nodes[0].key },
    "review",
    "example",
  );
}

// The learner may open the prerequisite before any error. Returning marks the
// original question as helped, so the visit never counts as independent work.
export function reviewIndex(prev, id) {
  const a = prev.adaptive;
  if (
    id !== INDEX ||
    a.pending ||
    a.original ||
    a.question?.skill !== LOOKUP ||
    a.question.kind === "value" ||
    !["teach", "practice"].includes(prev.phase)
  )
    return prev;
  const s = structuredClone(prev);
  s.adaptive.original = {
    phase: s.phase,
    question: s.adaptive.question,
    draft: s.draft,
    chosen: true,
  };
  s.adaptive.message = teaching.text("İlk konumu bir örnekte çalışalım.",s.sessionLearningLanguage);
  coachIndex(s);
  // No answer was recorded, so the attempt counter has not advanced.
  s.adaptive.question.id += ":review";
  return s;
}

function restoreOriginal(s) {
  const { phase, question, draft } = s.adaptive.original;
  delete s.adaptive.original;
  present(s, phase, LOOKUP, question, question.kind, "hint");
  s.draft = draft;
  return s;
}

export function leaveIndexReview(prev) {
  const a = prev.adaptive;
  if (!a || a.pending || !a.original || a.question?.kind !== "review")
    return prev;
  const s = restoreOriginal(structuredClone(prev));
  s.adaptive.message = teaching.text("İlk konum çalışmasından asıl soruya döndün.",s.sessionLearningLanguage);
  return s;
}

export function resolveAnswer(prev, id, suggestion = undefined) {
  if (!id || prev.adaptive?.pending !== id) return prev;
  const context = decisionContext(prev, id);
  if (suggestion !== undefined && !validDecision(context, suggestion))
    return prev;
  const s = structuredClone(prev),
    a = s.adaptive,
    q = a.question,
    last = s.attempts.at(-1);
  const { step, skill, reason } = suggestion ?? context.choices[0];
  last.next = { step, skill, reason };
  last.decisionSource = suggestion ? "model" : "local";
  Object.assign(
    last,
    awardFor({
      ...last,
      eligible: step === "advance" && ["task", "check"].includes(q.kind),
    }),
  );
  delete a.pending;
  refreshEvidence(s);
  // Show only authored teaching copy, never arbitrary model text.
  a.message = context.choices.find((x) => x.step === step).reason;
  if (last.correct && q.kind === "value")
    a.message = teaching.text("Sıra 3, indeks 2, o konumdaki değer 36.",s.sessionLearningLanguage);
  switch (step) {
    case "advance":
      return advance(s, last);
    case "check":
      return present(s, s.phase, q.skill, fresh(s, q.skill, "check"), "check");
    case "value":
      return present(
        s,
        s.phase,
        LOOKUP,
        {
          prompt: "[12, 24, 36, 48] listesindeki üçüncü öğenin değeri nedir?",
          key: "36",
        },
        "value",
        "reflect",
      );
    case "zero":
      a.original = {
        phase: s.phase,
        question: q,
        draft: {
          answer: last.answer,
          confidence: last.confidence,
          reason: last.reason,
        },
      };
      return present(
        s,
        "review",
        INDEX,
        {
          prompt: "[17, 25, 41] listesinde ilk öğenin indeksi kaçtır?",
          key: "0",
        },
        "zero",
      );
    case "review":
      return coachIndex(s);
    case "return":
      return restoreOriginal(s);
    case "assist":
      return present(
        s,
        s.phase,
        q.skill,
        q,
        q.kind,
        s.help ? "example" : "hint",
      );
  }
}
