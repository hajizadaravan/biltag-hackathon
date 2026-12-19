import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { Icon } from "./workspace";

const stops = [0, 30, 50, 70, 90, 100];
const snap = (v: number) =>
  stops.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best));
export const tone = (v: number) => `oklch(0.7 0.15 ${25 + v * 1.3})`;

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
    <div
      className="confidence"
      style={{ "--tone": tone(value) } as React.CSSProperties}
    >
      <span className="confidence-head">
        <span className="tiny-label">Eminlik</span>
        <output>%{value}</output>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        disabled={disabled}
        aria-label="Eminlik"
        aria-valuetext={`Yüzde ${value}`}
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
    ? "Ön değerlendirme"
    : phase === "practice"
      ? "Alıştırma"
      : phase === "ready" || phase === "done"
        ? "Özet"
        : "Ders";

function Divider({ label }: { label: string }) {
  return (
    <div className="stage" role="separator" aria-label={label}>
      <span>{label}</span>
    </div>
  );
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
  const phase = s.phase;
  const adaptive = s.adaptive;
  const probe = adaptive?.question;
  const pending = adaptive?.pending;
  const canAnalyze =
    !!adaptive &&
    ["Claude", "Codex", "OpenAI", "OpenRouter", "Ollama"].includes(p.model);
  const disclosure =
    "Soru, yanıt, gerekçe, eminlik ve değerlendirme bilgileri " +
    (p.model === "Ollama"
      ? "bu Mac’te Ollama ile işlenir."
      : p.model + " hizmetine gönderilir.");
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

  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      reading.current?.style.setProperty("--dock-h", el.offsetHeight + "px"),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
      !area.contains(range.commonAncestorContainer)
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
            aria-label="Bu bölüm hakkında sor"
            title="Sor"
            onClick={() => askAbout(text)}
          >
            <Icon name="ask" size={14} />
          </button>
        )}
        {canCite && (
          <button
            type="button"
            className="edge-button"
            aria-label="Gerekçeye alıntıla"
            title="Alıntıla"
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
  const named = (t: { id: string; title: string }) =>
    (adaptive && curriculum.find((c) => c.id === t.id)?.title) || t.title;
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
    const t = topicOf(a);
    const prompt = a.prompt ?? (t ? questionFor(t, a.phase) : "");
    const label = stageOf(a.phase);
    if (label !== stage) {
      items.push(
        <Divider
          key={"d" + i}
          label={independent ? "Bağımsız çalışma" : label}
        />,
      );
      stage = label;
    }
    const verdict =
      a.correct === null ? null : (
        <span className="verdict" data-result={a.correct ? "yes" : "no"}>
          {a.correct ? "✓ Doğru" : "× Yanlış"}
          {a.help && <em> · {aids[a.support || ""] || "Yardımlı"}</em>}
          {!a.help && a.phase === "practice" && <em> · Yardımsız</em>}
        </span>
      );
    const you = (
      <div className="you">
        <small>Sen</small>
        <p className="you-answer">{a.answer}</p>
        {a.reason.trim() && (
          <details className="you-reason">
            <summary>Gerekçe</summary>
            <p>{a.reason}</p>
          </details>
        )}
        <span className="you-meta">
          <span style={{ color: tone(a.confidence) }}>●</span> %{a.confidence}{" "}
          eminlik
        </span>
      </div>
    );
    if (a.phase === "practice")
      items.push(
        <div
          className="result-card"
          key={i}
          data-result={a.correct ? "yes" : "no"}
        >
          <header>
            <small className="tiny-label">
              {independent || !t ? labels.practice : named(t)}
            </small>
            {verdict}
          </header>
          <div className="block">
            <p className="teacher">{prompt}</p>
            {actions(prompt)}
          </div>
          {you}
        </div>,
      );
    else
      items.push(
        <div className="turn" key={i}>
          <div className="block">
            <small className="tiny-label">
              {labels[a.phase]}
              {t ? " · " + named(t) : ""}
            </small>
            <p className="teacher">{prompt}</p>
            {actions(prompt)}
          </div>
          {you}
          {verdict && <p className="turn-verdict">{verdict}</p>}
        </div>,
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
        label={independent && !adaptive ? "Bağımsız çalışma" : currentStage}
      />,
    );
  if (independent && !shown.length && !adaptive)
    items.push(
      <p className="flow-note" key="hidden">
        <Icon name="lock" size={14} />
        Bu bölümde ders metni gizli. Soruları kendi başına çöz; yanıtların
        burada birikir.
      </p>,
    );

  const support = s.help && s.support !== "source" && question && (
    <blockquote className="support" data-support={s.support}>
      {s.support === "reflect" ? (
        <>
          “{s.attempts.at(-1)?.reason}”
          <br />
          Bu adımı kaynakla karşılaştır. Hangi varsayımını değiştirirdin?
        </>
      ) : s.support === "hint" ? (
        <>İpucu · {n.hint}</>
      ) : (
        <>
          Tekrar deneyelim. {n.hint}
          <br />
          {n.example}
        </>
      )}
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
      <p className="advice">
        {advice[last.feedback]}{" "}
        {last.feedback === "concept" && <q>{n.quote}</q>}
      </p>
    ) : (
      ["Claude", "Codex", "OpenAI", "OpenRouter", "Ollama"].includes(p.model) &&
      p.ready?.[p.model] && (
        <div className="advice-request">
          <small>
            Son yanıt, gerekçe, soru ve alıntı{" "}
            {p.model === "Ollama"
              ? "bu Mac’te işlenir"
              : p.model + " hizmetine gönderilir"}
            .
          </small>
          <button
            type="button"
            className="aid"
            disabled={busy}
            onClick={() => p.askFeedback(last)}
          >
            Gerekçemi incele
          </button>
        </div>
      )
    ));

  const current = adaptive ? (
    <div className="current" aria-live="polite">
      {!pending && practice && !adaptive.message && (
        <p className="flow-note">
          Önce kendi başına çöz. Gerekçen, bir sonraki soruyu belirlemeye
          yardımcı olur.
        </p>
      )}
      {adaptive.message && !pending && (
        <p className="callout">{adaptive.message}</p>
      )}
      {probe?.kind === "review" && (
        <div className="lesson-text">
          <h3>Ön koşulu çalış · {n.title}</h3>
          <p>{n.explanation} Doğru yanıtlayınca asıl soruya döneceksin.</p>
          {adaptive.original && !pending && (
            <button
              type="button"
              className="aid"
              disabled={busy}
              onClick={p.returnToQuestion}
            >
              Asıl soruya dön
            </button>
          )}
        </div>
      )}
      {(probe?.kind !== "value" || s.support !== "reflect") && support}
      {!probe && (
        <div className="summary">
          <h2>{labels[phase]}</h2>
          {phase === "ready" ? (
            <p>Şimdi farklı bir listeyi kendi başına oku.</p>
          ) : (
            <ul className="results adaptive-results">
              {curriculum.map((node) => {
                const e = evidenceOf(s.attempts, node.id);
                return (
                  <li key={node.id}>
                    <b
                      className={
                        {
                          untested: "gray",
                          recheck: "yellow",
                          helped: "green",
                          independent: "purple",
                        }[e.state]
                      }
                    />
                    <div>
                      <strong>{node.title}</strong>
                      <em>
                        Bağımsız başarı · {e.independent} ·{" "}
                        {e.usedHelp ? "Yardım alındı" : "Yardım alınmadı"} ·
                        Yardımlı başarı · {e.helped}
                      </em>
                      <em>
                        {e.state === "untested"
                          ? "Henüz değerlendirilmedi"
                          : e.needsCheck
                            ? "Yeniden kontrol gerekli"
                            : "Bekleyen kontrol yok"}
                      </em>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  ) : (
    <div className="current">
      {phase === "review" && s.returnPoint && (
        <div className="callout review block">
          <p>
            “{s.nodes[s.returnPoint.index].title}” sorusuna dönmeden önce{" "}
            {n.title} konusunu kontrol edelim.
          </p>
          <p>{n.explanation}</p>
          <button
            type="button"
            className="aid"
            disabled={busy}
            onClick={p.returnToQuestion}
          >
            Asıl soruya dön
          </button>
          {actions(n.explanation)}
        </div>
      )}
      {phase === "predict" && n.repeatedMeasure && (
        <p className="callout">
          Bu soruyu daha önce gördün. Şimdi konuyu uygulayarak kontrol edelim.
        </p>
      )}
      {phase === "predict" &&
        !n.repeatedMeasure &&
        s.attempts.some(
          (a) => a.id === n.id && a.phase === "measure" && a.correct,
        ) && (
          <p className="callout">
            İlk yanıtın doğruydu. Emin olmadığın bu adımı yeni bir soruyla
            pekiştirelim.
          </p>
        )}
      {phase === "teach" && (
        <div className="lesson-text">
          <h3>{n.title}</h3>
          <div className="block">
            <p className="explanation teacher">{n.explanation}</p>
            {actions(n.explanation)}
          </div>
          {p.showExample && <ExampleLab id={p.exampleId} />}
        </div>
      )}
      {phase === "measure" && n.priorGoal && (
        <p className="callout">
          “{n.priorGoal}” dersinde bunu bağımsız çözdün. Yeni bir örnekle
          kontrol edelim.
        </p>
      )}
      {support}
      {feedback}
      {!question && (
        <div className="summary">
          <h2>{labels[phase]}</h2>
          {phase === "ready" ? (
            <p>
              Şimdi aynı konuları farklı sorularla dene. Önce kendi başına çöz,
              ihtiyacın olursa ipucu iste.
            </p>
          ) : (
            <p>
              Yanıtlarını ve kaynaklarını görmek için öğrenme yolundan bir konu
              seç.
            </p>
          )}
          {phase === "done" && (
            <ul className="results">
              {s.nodes.map((node, i) => {
                const lastPractice = s.attempts.findLast(
                  (a) => a.id === node.id && a.phase === "practice",
                );
                return (
                  <li key={node.id}>
                    <b className={node.status} />
                    <div>
                      <strong>{node.title}</strong>
                      <em>
                        {lastPractice?.help
                          ? "Yardımla çözüldü"
                          : states[node.status]}
                      </em>
                    </div>
                    {p.canRetry(i) && (
                      <button
                        className="go"
                        disabled={busy}
                        onClick={() => p.retry(i)}
                      >
                        Yeni soruyla dene
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );

  const label =
    probe?.kind === "zero"
      ? "İlk konumu kontrol et"
      : probe?.kind === "value"
        ? "Değeri bul"
        : probe?.kind === "check"
          ? "Yeni örnek"
          : s.singlePractice && phase !== "review"
            ? "Yeni soru"
            : n.recall && phase === "practice"
              ? "Hatırlama çalışması"
              : phase === "practice" && s.help
                ? "Yardımlı çalışma"
                : labels[phase];
  const split = !!question && question.length <= 150;
  const where = p.model;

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
              ? "Bağımsız çalışma"
              : n.recall
                ? "Metin hatırlama"
                : "Öğrenme oturumu"}
          </p>
        </div>
        {!independent && (
          <div className="topic-dots" role="list" aria-label="Konular">
            {s.nodes.map((x, i) => (
              <span role="listitem" key={x.id}>
                <button
                  className={"node" + (i === s.index ? " current" : "")}
                  aria-current={i === s.index ? "step" : undefined}
                  aria-label={named(x) + " · " + states[x.status]}
                  title={named(x) + " · " + states[x.status]}
                  onClick={() => p.openTopic(x)}
                >
                  <b className={x.status} />
                </button>
              </span>
            ))}
          </div>
        )}
        <button
          className="palette-trigger"
          disabled={busy}
          onClick={p.palette}
          aria-label="Hızlı erişim"
          title="Hızlı erişim (⌘K)"
        >
          <Icon name="search" size={14} />
          <span>Ara</span>
          <kbd>⌘K</kbd>
        </button>
        <button
          className="icon-button"
          aria-label="Plan paneli"
          aria-pressed={p.panelOpen}
          title="Plan paneli (⌘J)"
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
            <article className="flow" aria-label="Ders akışı">
              {items}
              {current}
            </article>
          </div>
          {menu && (
            <div
              className="selection-menu"
              role="toolbar"
              aria-label="Seçili metin"
              style={{ left: menu.x, top: menu.y }}
              onMouseDown={(e) => e.preventDefault()}
            >
              {!independent && (
                <button type="button" onClick={() => askAbout(menu.text)}>
                  <Icon name="ask" size={14} />
                  Sor
                </button>
              )}
              {canCite && (
                <button type="button" onClick={() => cite(menu.text)}>
                  <Icon name="quote" size={14} />
                  Alıntıla
                </button>
              )}
            </div>
          )}
          <div className="dock" ref={dock}>
            {pending && last ? (
              <div className="question-card pending" role="status">
                <strong>
                  {busy
                    ? "Yanıtın değerlendiriliyor…"
                    : "Yanıtın kayıtlı. Değerlendirmeye devam et."}
                </strong>
                <p>{last.prompt}</p>
                <p>
                  {last.answer} · %{last.confidence} eminlik · {last.reason}
                </p>
                {canAnalyze && last.reason.trim() && (
                  <small>{disclosure}</small>
                )}
                <div className="card-foot">
                  {canAnalyze && last.reason.trim() && (
                    <button
                      className="aid"
                      disabled={busy}
                      onClick={() => p.resolvePending(pending, true)}
                    >
                      Modelle yeniden dene
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => p.resolvePending(pending, false)}
                  >
                    Yerel devam et
                  </button>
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
                  p.submitAnswer(new FormData(e.currentTarget).has("analyze"));
                }}
              >
                <div className="card-head">
                  <small className="phase-label" data-independent={independent}>
                    {independent && <Icon name="lock" size={13} />}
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
                    aria-label={collapsed ? "Soruyu genişlet" : "Soruyu daralt"}
                    aria-expanded={!collapsed}
                    title={collapsed ? "Soruyu genişlet" : "Soruyu daralt"}
                    onClick={() => setCollapsed(!collapsed)}
                  >
                    <Icon name={collapsed ? "up" : "down"} size={14} />
                  </button>
                </div>
                <div className="card-grid">
                  <h2 className="card-question">{question}</h2>
                  <div className="card-answer">
                    <input
                      aria-label="Yanıt"
                      placeholder="Kısa yanıtın"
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
                    <span className="tiny-label">Nasıl düşündün?</span>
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
                      placeholder="Aklından geçenleri yaz…"
                    />
                  </label>
                </div>
                {canAnalyze && p.reason.trim() && (
                  <label key={p.model} className="model-consent">
                    <input type="checkbox" name="analyze" disabled={busy} />
                    Bu yanıtı modelle incele. {disclosure}
                  </label>
                )}
                <div className="card-foot">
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
                            className="aid"
                            disabled={busy}
                            onClick={() => p.reviewPrerequisite(x.id)}
                          >
                            Ön koşulu çalış · {x.title}
                          </button>
                        ))}
                    {phase === "practice" && s.support !== "example" && (
                      <button
                        type="button"
                        className="aid"
                        disabled={busy}
                        onClick={p.requestHelp}
                      >
                        {s.help && s.support !== "source"
                          ? "Çözümlü örneği göster"
                          : "İpucu al"}
                      </button>
                    )}
                    {practice && independent && (
                      <button
                        type="button"
                        className="aid show-source"
                        disabled={busy}
                        onClick={p.openEvidence}
                      >
                        <Icon name="book" size={14} />
                        Kaynağı aç · Yardımlı çözüm
                      </button>
                    )}
                  </div>
                  <button
                    disabled={busy || !p.answer.trim()}
                    className="primary"
                  >
                    {phase === "predict" ? "Açıklamayı gör" : "Yanıtla →"}
                  </button>
                </div>
                {phase === "practice" && !s.help && (
                  <p className="practice-note">
                    İpucu alırsan veya kaynağı açarsan çözümün yardımlı
                    kaydedilir.
                  </p>
                )}
                {!independent && (!adaptive || s.support === "source") && (
                  <details
                    className="source"
                    open={s.support === "source"}
                    key={phase + s.index}
                  >
                    <summary>
                      <Icon name="book" size={14} />
                      Kaynak bölümünü göster
                    </summary>
                    <div>{n.quote}</div>
                  </details>
                )}
              </form>
            ) : (
              <div className="next-card">
                <small className="phase-label">
                  <Icon name="check" size={13} />
                  {labels[phase]}
                </small>
                {phase === "ready" ? (
                  <button className="go" disabled={busy} onClick={p.next}>
                    Yeni sorularla çalış →
                  </button>
                ) : (
                  <button className="primary" onClick={p.newGoal}>
                    Yeni hedef seç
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
              <span className="meta-context">
                {s.nodes.length} konu · {s.attempts.length} kayıt
              </span>
              {question && (
                <span className="meta-hint">
                  <kbd>↵</kbd> yanıtla
                </span>
              )}
            </ModelMeta>
          </div>
        </div>
        {p.panel}
      </div>
    </main>
  );
}
