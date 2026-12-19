import { counted, getUILanguage, percent, t, tIn } from "./ui-i18n";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { label as languageLabel } from "./Languages";
import { ExampleLab } from "./ExampleLab";
import { ModelMeta } from "./HomeView";
import {
  advice,
  aids,
  labels,
  questionFor,
  states,
  type Attempt,
  type Session,
  type Topic,
} from "./model";
import { curriculum, evidenceOf } from "./adaptive.mjs";
import { StateIcon, StatePill } from "./Plan";
import { Icon } from "./workspace";

const stops = [0, 30, 50, 70, 90, 100];
const snap = (v: number) =>
  stops.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best));

function Confidence({
  value,
  set,
  disabled,
}: {
  value: number;
  set: (v: number) => void;
  disabled: boolean;
}) {
  return (
    <div className="confidence">
      <span className="confidence-label" aria-hidden="true">
        {t("Eminlik")}
      </span>
      <span
        className="range"
        style={{ "--value": value / 100 } as React.CSSProperties}
      >
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          disabled={disabled}
          aria-label={t("Eminlik")}
          aria-valuetext={t("Yüzde {0}", value)}
          onChange={(e) => set(snap(+e.target.value))}
          onKeyDown={(e) => {
            const i = stops.indexOf(snap(value));
            const step =
              e.key === "ArrowRight" || e.key === "ArrowUp"
                ? 1
                : e.key === "ArrowLeft" || e.key === "ArrowDown"
                  ? -1
                  : 0;
            if (!step) return;
            e.preventDefault();
            set(stops[Math.min(stops.length - 1, Math.max(0, i + step))]);
          }}
        />
      </span>
      <output>{percent(value)}</output>
      <ol className="confidence-stops" aria-hidden="true">
        {stops.map((x) => (
          <li
            key={x}
            style={{ left: x + "%" }}
            data-on={x === value || undefined}
          >
            {x}
          </li>
        ))}
      </ol>
    </div>
  );
}

const stageOf = (phase: string) =>
  phase === "measure"
    ? t("Ön değerlendirme")
    : phase === "practice"
      ? t("Alıştırma")
      : phase === "ready" || phase === "done"
        ? t("Özet")
        : t("Ders");

function Divider({ label }: { label: string }) {
  return (
    <div className="stage" role="separator" aria-label={label}>
      <span>{label}</span>
    </div>
  );
}

// The adaptive message repeats the reason recorded with the latest decided
// answer, so its callout takes that answer's outcome. Local decisions store
// the same authored reason; a model decision stores its own wording, so there
// the question on screen must still be the one that decision presented.
// Opening or leaving the prerequisite review writes plain guidance (blue).
function messageTone(s: Session) {
  const a = s.adaptive!;
  const last = s.attempts.at(-1);
  const next = last?.next;
  const q = a.question;
  const fresh = a.sessionId + ":" + (s.attempts.length + 1);
  const presented =
    next?.step === "assist"
      ? q?.id === last.questionId
      : next?.step === "return"
        ? !!q && q.id !== fresh && q.id !== last.questionId
        : !q || q.id === fresh;
  const decided =
    !!next &&
    last.sessionId === a.sessionId &&
    (next.reason === a.message ||
      (last.decisionSource === "model" &&
        presented &&
        !(last.kind === "value" && last.correct)));
  if (!decided) return { tone: "blue", icon: "info" };
  if (!last.correct) return { tone: "red", icon: "circle-x" };
  if (next.step === "check" || next.step === "assist")
    return { tone: "yellow", icon: "circle-alert" };
  if (last.mastered && last.phase === "practice")
    return { tone: "purple", icon: "badge-check" };
  return { tone: "green", icon: "circle-check" };
}

export type SessionProps = {
  s: Session;
  n: Topic;
  question?: string;
  independent: boolean;
  busy: boolean;
  model: string;
  ready: Record<string, boolean> | null;
  answer: string;
  reason: string;
  confidence: number;
  setAnswer: (v: string) => void;
  setReason: (v: string) => void;
  setConfidence: (v: number) => void;
  submitAnswer: (analyze: boolean) => void;
  resolvePending: (id: string, analyze: boolean) => void;
  returnToQuestion: () => void;
  reviewPrerequisite: (id: string) => void;
  requestHelp: () => void;
  openEvidence: () => void;
  askFeedback: (last: Attempt) => void;
  retry: (i: number) => void;
  canRetry: (i: number) => boolean;
  next: () => void;
  newGoal: () => void;
  openTopic: (t: Topic) => void;
  showExample: boolean;
  exampleId: string;
  choose: (id: string) => void;
  settings: () => void;
  ask: (passage: string) => void;
  lead: React.ReactNode;
  palette: () => void;
  panelOpen: boolean;
  togglePanel: () => void;
  panel: React.ReactNode;
  pinned: boolean;
};

export function SessionView(p: SessionProps) {
  const { s, n, question, independent, busy } = p;
  const lessonLanguage = s.sessionLearningLanguage ?? getUILanguage();
  const phase = s.phase;
  const adaptive = s.adaptive;
  const probe = adaptive?.question;
  const pending = adaptive?.pending;
  const canAnalyze =
    !!adaptive &&
    ["Claude", "Codex", "OpenAI", "OpenRouter", "Ollama"].includes(p.model);
  const disclosure = p.model === "Ollama"
    ? t("Soru, yanıt, gerekçe, eminlik ve değerlendirme bilgileri bu Mac’te Ollama ile işlenir.")
    : t("Soru, yanıt, gerekçe, eminlik ve değerlendirme bilgileri {0} hizmetine gönderilir.", p.model);
  const practice = phase === "practice";
  const last = s.attempts.at(-1);
  const flow = useRef<HTMLDivElement>(null);
  const reading = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const thinking = useRef<HTMLTextAreaElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

  // Keep the newest step in view whenever the lesson moves forward.
  useLayoutEffect(() => {
    const el = flow.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [
    probe?.id,
    pending,
    s.attempts.length,
    phase,
    s.index,
    s.support,
    s.help,
    s.ordinal,
  ]);

  useEffect(() => {
    function hide() {
      const sel = getSelection();
      if (!sel || sel.isCollapsed) setMenu(null);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && menu) {
        e.stopPropagation();
        setMenu(null);
        getSelection()?.removeAllRanges();
      }
    }
    document.addEventListener("selectionchange", hide);
    window.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("selectionchange", hide);
      window.removeEventListener("keydown", key, true);
    };
  }, [menu]);

  function pick() {
    const sel = getSelection();
    const area = flow.current;
    const box = reading.current?.getBoundingClientRect();
    if (!sel || sel.isCollapsed || !area || !box) return setMenu(null);
    const text = sel.toString().trim();
    const range = sel.getRangeAt(0);
    if (
      !text ||
      text.length > 4000 ||
      !area.contains(range.commonAncestorContainer) ||
      dock.current?.contains(range.commonAncestorContainer)
    )
      return setMenu(null);
    const rect = range.getBoundingClientRect();
    setMenu({
      text,
      x: Math.min(
        Math.max(rect.left + rect.width / 2 - box.left, 64),
        box.width - 64,
      ),
      y: Math.max(rect.top - box.top, 8),
    });
  }

  function cite(text: string) {
    const quoted = "“" + text.replace(/\s+/gu, " ").trim() + "” ";
    const next = p.reason ? p.reason.replace(/\s*$/u, "\n") + quoted : quoted;
    p.setReason(next);
    setMenu(null);
    getSelection()?.removeAllRanges();
    setCollapsed(false);
    requestAnimationFrame(() => {
      const t = thinking.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
    });
  }

  function askAbout(text: string) {
    setMenu(null);
    getSelection()?.removeAllRanges();
    p.ask(text);
  }

  const canCite = !!question && !pending && !busy;
  function actions(text: string) {
    return (
      <span className="block-actions">
        {!independent && (
          <button
            type="button"
            className="edge-button"
            aria-label={t("Bu bölüm hakkında sor")}
            title={t("Sor")}
            onClick={() => askAbout(text)}
          >
            <Icon name="ask" size={14} />
          </button>
        )}
        {canCite && (
          <button
            type="button"
            className="edge-button"
            aria-label={t("Gerekçeye alıntıla")}
            title={t("Alıntıla")}
            onClick={() => cite(text)}
          >
            <Icon name="quote" size={14} />
          </button>
        )}
      </span>
    );
  }

  const topicOf = (a: Attempt) => s.nodes.find((x) => x.id === a.id);
  // The adaptive lesson names its topics after the concept map.
  const named = (topic: { id: string; title: string }) => {
    const concept = adaptive && curriculum.find((c) => c.id === topic.id);
    return concept ? tIn(lessonLanguage, concept.title) : topic.title;
  };
  const shown =
    adaptive && independent
      ? []
      : independent
        ? s.attempts.filter(
            (a, i) =>
              a.phase === "practice" &&
              s.attempts.slice(i).every((b) => b.phase === "practice"),
          )
        : s.attempts;
  const items: React.ReactNode[] = [];
  let stage = "";
  shown.forEach((a, i) => {
    const topic = topicOf(a);
    const prompt = a.prompt ?? (topic ? questionFor(topic, a.phase) : "");
    const label = stageOf(a.phase);
    if (label !== stage) {
      items.push(
        <Divider
          key={"d" + i}
          label={independent ? t("Bağımsız çalışma") : label}
        />,
      );
      stage = label;
    }
    const verdict =
      a.correct === null ? null : (
        <span className="verdict" data-result={a.correct ? "yes" : "no"}>
          <StatePill
            state={
              !a.correct
                ? "red"
                : a.mastered && a.phase === "practice"
                  ? "purple"
                  : "green"
            }
          >
            {a.correct ? t("Doğru") : t("Yanlış")}
          </StatePill>
          {a.help && <em>{aids[a.support || ""] || t("Yardımlı")}</em>}
          {!a.help && a.phase === "practice" && (
            <em>{a.correct && !a.mastered && !topic?.recall ? t("Kontrol bekliyor") : t("Yardımsız")}</em>
          )}
        </span>
      );
    const you = (
      <div className="you">
        <span className="avatar" aria-hidden="true">
          {t("Sen")[0]}
        </span>
        <small>{t("Sen")}</small>
        <p className="you-answer">{a.answer}</p>
        {a.reason.trim() && (
          <details className="toggle you-reason">
            <summary>
              <Icon name="chevron-right" />
              {t("Gerekçe")}
            </summary>
            <p>{a.reason}</p>
          </details>
        )}
        <span className="you-meta">{percent(a.confidence)} {t("eminlik")}</span>
      </div>
    );
    if (a.phase === "practice")
      items.push(
        <details
          className="toggle result-card"
          key={i}
          data-result={a.correct ? "yes" : "no"}
          open
        >
          <summary>
            <Icon name="chevron-right" />
            <span className="turn-label">
              {independent || !topic ? labels.practice : named(topic)}
            </span>
            {verdict}
          </summary>
          <div className="toggle-body">
            <div className="block">
              <p className="teacher">{prompt}</p>
              {actions(prompt)}
            </div>
            {you}
          </div>
        </details>,
      );
    else
      items.push(
        <details className="toggle turn" key={i} open>
          <summary>
            <Icon name="chevron-right" />
            <span className="turn-label">
              {labels[a.phase]}
              {topic ? " · " + named(topic) : ""}
            </span>
            {verdict}
          </summary>
          <div className="toggle-body">
            <div className="block">
              <p className="teacher">{prompt}</p>
              {actions(prompt)}
            </div>
            {you}
          </div>
        </details>,
      );
  });
  const currentStage = stageOf(
    adaptive?.original?.phase ??
      (adaptive && phase === "ready" ? "teach" : phase),
  );
  if (currentStage !== stage)
    items.push(
      <Divider
        key="dnow"
        label={independent && practice && !adaptive ? t("Bağımsız çalışma") : currentStage}
      />,
    );
  if (independent && !shown.length && !adaptive)
    items.push(
      <p className="flow-note" key="hidden">
        <Icon name="lock" />
        {tIn(lessonLanguage, "Bu bölümde ders metni gizli. Soruları kendi başına çöz; yanıtların burada birikir.")}
      </p>,
    );

  const support = s.help && s.support !== "source" && question && (
    <blockquote
      className="support callout"
      data-support={s.support}
      data-tone={
        s.support === "hint"
          ? "yellow"
          : s.support === "reflect"
            ? undefined
            : "blue"
      }
    >
      <Icon
        name={
          s.support === "hint"
            ? "lightbulb"
            : s.support === "reflect"
              ? "quote"
              : "book-open"
        }
      />
      <div lang={lessonLanguage}>
        {s.support === "reflect" ? (
          <>
            “{s.attempts.at(-1)?.reason}”
            <br />
            {tIn(lessonLanguage, "Bu adımı kaynakla karşılaştır. Hangi varsayımını değiştirirdin?")}
          </>
        ) : s.support === "hint" ? (
          <>{tIn(lessonLanguage, "İpucu ·")} {n.hint}</>
        ) : (
          <>
            {tIn(lessonLanguage, "Tekrar deneyelim.")} {n.hint}
            <br />
            {n.example}
          </>
        )}
      </div>
    </blockquote>
  );
  const feedback =
    !adaptive &&
    question &&
    s.help &&
    last?.id === n.id &&
    last.phase === phase &&
    last.correct === false &&
    last.reason.trim() &&
    (last.feedback ? (
      <p lang={lessonLanguage} className="advice callout" data-tone="yellow">
        <Icon name="circle-alert" />
        <span>
          {tIn(lessonLanguage, advice[last.feedback])}{" "}
          {last.feedback === "concept" && <q>{n.quote}</q>}
        </span>
      </p>
    ) : (
      ["Claude", "Codex", "OpenAI", "OpenRouter", "Ollama"].includes(p.model) &&
      p.ready?.[p.model] && (
        <div className="advice-request">
          <small>
            {p.model === "Ollama"
              ? t("Son yanıt, gerekçe, soru ve alıntı bu Mac’te işlenir.")
              : t("Son yanıt, gerekçe, soru ve alıntı {0} hizmetine gönderilir.", p.model)}
          </small>
          <button
            type="button"
            className="aid"
            disabled={busy}
            onClick={() => p.askFeedback(last)}
          >
            {t("Gerekçemi incele")}
          </button>
        </div>
      )
    ));

  const tone = adaptive && messageTone(s);
  const current = adaptive ? (
    <div className="current" aria-live="polite">
      {!pending && practice && !adaptive.message && (
        <p className="flow-note">
          <Icon name="info" />
          {tIn(lessonLanguage, "Önce kendi başına çöz. Gerekçen, bir sonraki soruyu belirlemeye yardımcı olur.")}
        </p>
      )}
      {adaptive.message && !pending && (
        <p className="callout" data-tone={tone.tone}>
          <Icon name={tone.icon} />
          <span lang={lessonLanguage}>{adaptive.message}</span>
        </p>
      )}
      {probe?.kind === "review" && (
        <div className="lesson-text">
          <h3 lang={lessonLanguage}>{tIn(lessonLanguage, "Ön koşulu çalış · {0}", n.title)}</h3>
          <p lang={lessonLanguage}>{n.explanation} {tIn(lessonLanguage, "Doğru yanıtlayınca asıl soruya döneceksin.")}</p>
          {adaptive.original && !pending && (
            <button
              type="button"
              className="aid"
              disabled={busy}
              onClick={p.returnToQuestion}
            >
              {t("Asıl soruya dön")}
            </button>
          )}
        </div>
      )}
      {(probe?.kind !== "value" || s.support !== "reflect") && support}
      {!probe && (
        <div className="summary">
          <h2>{labels[phase]}</h2>
          {phase === "ready" ? (
            <p>{tIn(lessonLanguage, "Şimdi farklı bir listeyi kendi başına oku.")}</p>
          ) : (
            <div className="table-wrap">
              <table className="table results adaptive-results">
                <thead>
                  <tr>
                    <th>
                      <Icon name="file-text" size={14} />
                      {t("Konu")}
                    </th>
                    <th>
                      <Icon name="circle-dashed" size={14} />
                      {t("Sonuç")}
                    </th>
                    <th>
                      <Icon name="lightbulb" size={14} />
                      {t("Yardım")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {curriculum.map((node) => {
                    const e = evidenceOf(s.attempts, node.id);
                    const state = {
                      untested: "gray",
                      recheck: "yellow",
                      helped: "green",
                      independent: "purple",
                    }[e.state as string] as string;
                    return (
                      <tr key={node.id}>
                        <td>
                          <strong lang={lessonLanguage}>{named(node)}</strong>
                          <em>
                            {e.state === "untested"
                              ? t("Henüz değerlendirilmedi")
                              : e.needsCheck
                                ? t("Yeniden kontrol gerekli")
                                : t("Bekleyen kontrol yok")}
                          </em>
                        </td>
                        <td>
                          <StatePill state={state}>{states[state]}</StatePill>
                        </td>
                        <td className="help-cell">
                          {t("Bağımsız başarı ·")} {e.independent} ·{" "}
                          {e.usedHelp ? t("Yardım alındı") : t("Yardım alınmadı")} {t("· Yardımlı başarı ·")} {e.helped}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  ) : (
    <div className="current">
      {phase === "review" && s.returnPoint && (
        <div className="callout review block" data-tone="yellow">
          <Icon name="corner-up-left" />
          <div>
            <p>
              {tIn(lessonLanguage, "“{0}” sorusuna dönmeden önce {1} konusunu kontrol edelim.", s.nodes[s.returnPoint.index].title, n.title)}
            </p>
            <p lang={lessonLanguage}>{n.explanation}</p>
            <button
              type="button"
              className="aid"
              disabled={busy}
              onClick={p.returnToQuestion}
            >
              {t("Asıl soruya dön")}
            </button>
          </div>
          {actions(n.explanation)}
        </div>
      )}
      {phase === "predict" && n.repeatedMeasure && (
        <p className="callout" data-tone="blue">
          <Icon name="info" />
          <span>
            {tIn(lessonLanguage, "Bu soruyu daha önce gördün. Şimdi konuyu uygulayarak kontrol edelim.")}
          </span>
        </p>
      )}
      {phase === "predict" &&
        !n.repeatedMeasure &&
        s.attempts.some(
          (a) => a.id === n.id && a.phase === "measure" && a.correct,
        ) && (
          <p className="callout" data-tone="blue">
            <Icon name="info" />
            <span>
              {tIn(lessonLanguage, "İlk yanıtın doğruydu. Bu adımı yeni bir soruyla pekiştirelim.")}
            </span>
          </p>
        )}
      {phase === "teach" && (
        <div className="lesson-text">
          <h3>{n.title}</h3>
          <div className="block">
            <p lang={lessonLanguage} className="explanation teacher">{n.explanation}</p>
            {actions(n.explanation)}
          </div>
          {p.showExample && <ExampleLab language={lessonLanguage} id={p.exampleId} />}
        </div>
      )}
      {phase === "measure" && n.priorGoal && (
        <p className="callout" data-tone="purple">
          <Icon name="badge-check" />
          <span>
            {tIn(lessonLanguage, "“{0}” dersinde bunu bağımsız çözdün. Yeni bir örnekle kontrol edelim.", n.priorGoal)}
          </span>
        </p>
      )}
      {support}
      {feedback}
      {!question && (
        <div className="summary">
          <h2>{labels[phase]}</h2>
          {phase === "ready" ? (
            <p>
              {tIn(lessonLanguage, "Şimdi aynı konuları farklı sorularla dene. Önce kendi başına çöz, ihtiyacın olursa ipucu iste.")}
            </p>
          ) : (
            <p>
              {tIn(lessonLanguage, "Yanıtlarını ve kaynaklarını görmek için öğrenme yolundan bir konu seç.")}
            </p>
          )}
          {phase === "done" && (
            <div className="table-wrap">
              <table className="table results">
                <thead>
                  <tr>
                    <th>
                      <Icon name="file-text" size={14} />
                      {t("Konu")}
                    </th>
                    <th>
                      <Icon name="circle-dashed" size={14} />
                      {t("Sonuç")}
                    </th>
                    <th>
                      <Icon name="lightbulb" size={14} />
                      {t("Yardım")}
                    </th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {s.nodes.map((node, i) => {
                    const lastPractice = s.attempts.findLast(
                      (a) => a.id === node.id && a.phase === "practice",
                    );
                    return (
                      <tr key={node.id}>
                        <td>
                          <strong lang={lessonLanguage}>{named(node)}</strong>
                        </td>
                        <td>
                          <StatePill state={node.status}>
                            {states[node.status]}
                          </StatePill>
                        </td>
                        <td className="help-cell">
                          {lastPractice?.help && (
                            <>
                              <Icon name="lightbulb" size={14} />
                              {t("Yardımla çözüldü")}
                            </>
                          )}
                        </td>
                        <td className="row-action">
                          {p.canRetry(i) && (
                            <button
                              className="quiet"
                              disabled={busy}
                              onClick={() => p.retry(i)}
                            >
                              <Icon name="refresh" />
                              {t("Yeni soruyla dene")}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const label =
    probe?.kind === "zero"
      ? tIn(lessonLanguage, "İlk konumu kontrol et")
      : probe?.kind === "value"
        ? tIn(lessonLanguage, "Değeri bul")
        : probe?.kind === "check"
          ? t("Yeni örnek")
          : s.singlePractice && phase !== "review"
            ? t("Yeni soru")
            : n.recall && phase === "practice"
              ? t("Hatırlama çalışması")
              : phase === "practice" && s.help
                ? t("Yardımlı çalışma")
                : labels[phase];
  const split = !!question && question.length <= 150;
  const where = p.model;
  const lockedStage = independent && practice && !adaptive;
  const stageName = lockedStage ? t("Bağımsız çalışma") : currentStage;

  return (
    <main
      className="view session"
      data-panel={p.panelOpen && p.pinned ? "pinned" : "none"}
    >
      <header className="view-bar">
        {p.lead}
        <div className="view-title">
          <h1 title={s.goal}>{s.goal}</h1>
          <p>
            {independent
              ? t("Bağımsız çalışma")
              : n.recall
                ? t("Metin hatırlama")
                : t("Öğrenme oturumu")}
          </p>
        </div>
        {!independent && (
          <div className="topic-dots" role="list" aria-label={t("Konular")}>
            {s.nodes.map((x, i) => (
              <span role="listitem" key={x.id}>
                <button
                  className={"node" + (i === s.index ? " current" : "")}
                  aria-current={i === s.index ? "step" : undefined}
                  aria-label={named(x) + " · " + states[x.status]}
                  title={named(x) + " · " + states[x.status]}
                  onClick={() => p.openTopic(x)}
                >
                  <StateIcon state={x.status} size={14} />
                </button>
              </span>
            ))}
          </div>
        )}
        <button
          className="palette-trigger"
          disabled={busy}
          onClick={p.palette}
          aria-label={t("Hızlı erişim")}
          title={t("Hızlı erişim (⌘K)")}
        >
          <Icon name="search" size={14} />
          <span>{t("Ara")}</span>
          <kbd>⌘K</kbd>
        </button>
        <button
          className="icon-button"
          aria-label={t("Plan paneli")}
          aria-pressed={p.panelOpen}
          title={t("Plan paneli (⌘J)")}
          onClick={p.togglePanel}
        >
          <Icon name="panel" />
        </button>
      </header>
      <div className="session-body">
        <div className="reading" ref={reading}>
          <div
            className="flow-scroll"
            ref={flow}
            onMouseUp={() => setTimeout(pick)}
            onKeyUp={(e) => e.shiftKey && pick()}
          >
            <article className="flow page" aria-label={t("Ders akışı")}>
              <header className="page-head">
                <h1 className="page-title">{s.goal}</h1>
                <dl className="props">
                  {s.generatedSource && (
                    <div className="prop" data-generated-source>
                      <dt><Icon name="file-text" />{t("Kaynak")}</dt>
                      <dd>{languageLabel(getUILanguage(), "generated")}</dd>
                    </div>
                  )}
                  <div className="prop">
                    <dt>
                      <Icon name="circle-dashed" />
                      {t("Aşama")}
                    </dt>
                    <dd>
                      {lockedStage ? (
                        <span className="pill" data-tone="blue">
                          <Icon name="lock" size={12} />
                          {stageName}
                        </span>
                      ) : (
                        <StatePill state={phase === "done" ? "green" : "blue"}>
                          {stageName}
                        </StatePill>
                      )}
                    </dd>
                  </div>
                  <div className="prop">
                    <dt>
                      <Icon name="list-checks" />
                      {t("İlerleme")}
                    </dt>
                    <dd className="prop-count">
                      {counted(s.nodes.length, "konu")} · {counted(s.attempts.length, "kayıt")}
                    </dd>
                  </div>
                </dl>
              </header>
              {items}
              {current}
            </article>
            <div className="dock" ref={dock}>
              {pending && last ? (
                <div className="question-card pending" role="status">
                  <strong>
                    {busy
                      ? t("Yanıtın değerlendiriliyor…")
                      : t("Yanıtın kayıtlı. Değerlendirmeye devam et.")}
                  </strong>
                  <p>{last.prompt}</p>
                  <p>
                    {last.answer} · {percent(last.confidence)} {t("eminlik ·")} {last.reason}
                  </p>
                  {canAnalyze && last.reason.trim() && (
                    <small>{disclosure}</small>
                  )}
                  <div className="card-foot">
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => p.resolvePending(pending, false)}
                    >
                      {t("Yerel devam et")}
                    </button>
                    {canAnalyze && last.reason.trim() && (
                      <button
                        className="aid"
                        disabled={busy}
                        onClick={() => p.resolvePending(pending, true)}
                      >
                        <Icon name="refresh" />
                        {t("Modelle yeniden dene")}
                      </button>
                    )}
                  </div>
                </div>
              ) : question ? (
                <form
                  key={probe?.id}
                  data-question={probe?.id}
                  className="question-card"
                  data-collapsed={collapsed || undefined}
                  data-split={split || undefined}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!p.answer.trim() || busy) return;
                    p.submitAnswer(
                      new FormData(e.currentTarget).has("analyze"),
                    );
                  }}
                >
                  <div className="card-head">
                    <small
                      className="phase-label"
                      data-independent={independent}
                    >
                      {independent && <Icon name="lock" size={14} />}
                      {label}
                      {!s.singlePractice && (
                        <span>
                          {1 + s.index} / {s.nodes.length}
                        </span>
                      )}
                    </small>
                    <button
                      type="button"
                      className="icon-button small"
                      aria-label={
                        collapsed ? t("Soruyu genişlet") : t("Soruyu daralt")
                      }
                      aria-expanded={!collapsed}
                      title={collapsed ? t("Soruyu genişlet") : t("Soruyu daralt")}
                      onClick={() => setCollapsed(!collapsed)}
                    >
                      <Icon name={collapsed ? "up" : "down"} size={14} />
                    </button>
                  </div>
                  <div className="card-grid">
                    <h2 className="card-question">{question}</h2>
                    <div className="card-answer">
                      <input
                        aria-label={t("Yanıt")}
                        placeholder={t("Kısa yanıtın")}
                        autoComplete="off"
                        spellCheck={false}
                        value={p.answer}
                        disabled={busy}
                        onChange={(e) => p.setAnswer(e.target.value)}
                      />
                      <Confidence
                        value={p.confidence}
                        set={p.setConfidence}
                        disabled={busy}
                      />
                    </div>
                    <label className="card-thinking">
                      <span className="field-title">{t("Nasıl düşündün?")}</span>
                      <textarea
                        ref={thinking}
                        rows={2}
                        value={p.reason}
                        disabled={busy}
                        onChange={(e) => p.setReason(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && e.metaKey) {
                            e.preventDefault();
                            e.currentTarget.form?.requestSubmit();
                          }
                        }}
                        placeholder={t("Aklından geçenleri yaz…")}
                      />
                    </label>
                  </div>
                  {canAnalyze && p.reason.trim() && (
                    <label key={p.model} className="model-consent">
                      <input type="checkbox" name="analyze" disabled={busy} />
                      {t("Bu yanıtı modelle incele.")} {disclosure}
                    </label>
                  )}
                  <div className="card-foot">
                    <button
                      disabled={busy || !p.answer.trim()}
                      className="primary"
                    >
                      {phase === "predict" ? (
                        t("Açıklamayı gör")
                      ) : (
                        <>
                          {t("Yanıtla")}
                          <Icon name="arrow-right" />
                        </>
                      )}
                    </button>
                    <div className="aids">
                      {probe?.kind !== "value" &&
                        s.help &&
                        (phase === "teach" || phase === "practice") &&
                        s.nodes
                          .filter((x) => n.requires.includes(x.id) && !x.recall)
                          .map((x) => (
                            <button
                              key={x.id}
                              type="button"
                              className="aid quiet"
                              disabled={busy}
                              onClick={() => p.reviewPrerequisite(x.id)}
                            >
                              <Icon name="corner-up-left" />
                              {t("Ön koşulu çalış · {0}", x.title)}
                            </button>
                          ))}
                      {phase === "practice" && s.support !== "example" && (
                        <button
                          type="button"
                          className="aid quiet"
                          disabled={busy}
                          onClick={p.requestHelp}
                        >
                          <Icon name="lightbulb" />
                          {s.help && s.support !== "source"
                            ? t("Çözümlü örneği göster")
                            : t("İpucu al")}
                        </button>
                      )}
                      {independent && (
                        <button
                          type="button"
                          className="aid quiet show-source"
                          disabled={busy}
                          onClick={p.openEvidence}
                        >
                          <Icon name="file-text" />
                          {t("Kaynağı aç · Yardımlı çözüm")}
                        </button>
                      )}
                    </div>
                  </div>
                  {phase === "practice" && !s.help && (
                    <p className="practice-note">
                      {t("İpucu alırsan veya kaynağı açarsan çözümün yardımlı kaydedilir.")}
                    </p>
                  )}
                  {!independent && (!adaptive || s.support === "source") && (
                    <details
                      className="toggle source"
                      open={s.support === "source"}
                      key={phase + s.index}
                    >
                      <summary>
                        <Icon name="chevron-right" />
                        {t("Kaynak bölümünü göster")}
                      </summary>
                      <div className="toggle-body">{n.quote}</div>
                    </details>
                  )}
                </form>
              ) : (
                <div className="next-card">
                  <small className="phase-label">
                    <Icon name="circle-check" size={14} />
                    {labels[phase]}
                  </small>
                  {phase === "ready" ? (
                    <button className="go" disabled={busy} onClick={p.next}>
                      {t("Yeni sorularla çalış")}
                      <Icon name="arrow-right" />
                    </button>
                  ) : (
                    <button className="primary" onClick={p.newGoal}>
                      {t("Yeni hedef seç")}
                    </button>
                  )}
                </div>
              )}
              <ModelMeta
                model={where}
                busy={busy}
                choose={p.choose}
                settings={p.settings}
              >
                {question && (
                  <span className="meta-hint">
                    <kbd>↵</kbd> {t("yanıtla")}
                  </span>
                )}
              </ModelMeta>
            </div>
          </div>
          {menu && (
            <div
              className="selection-menu toolbar-float"
              role="toolbar"
              aria-label={t("Seçili metin")}
              style={{ left: menu.x, top: menu.y }}
              onMouseDown={(e) => e.preventDefault()}
            >
              {!independent && (
                <button type="button" onClick={() => askAbout(menu.text)}>
                  <Icon name="ask" />
                  {t("Sor")}
                </button>
              )}
              {canCite && (
                <button type="button" onClick={() => cite(menu.text)}>
                  <Icon name="quote" />
                  {t("Alıntıla")}
                </button>
              )}
            </div>
          )}
        </div>
        {p.panel}
      </div>
    </main>
  );
}
