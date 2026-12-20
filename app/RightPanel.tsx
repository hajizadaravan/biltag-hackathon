import { t, tIn, getUILanguage } from "./ui-i18n";
import { useEffect, useId, useRef, useState } from "react";
import { label as languageLabel } from "./Languages";
import { providers } from "./Preferences";
import { related } from "./related.mjs";
import { type Session, type Topic } from "./model";
import { SessionPlan, StateIcon } from "./Plan";
import type { SessionMapData } from "./SessionMap";
import { Icon, errorText } from "./workspace";

export type Message = {
  role: "user" | "answer";
  passage?: string;
  text: string;
  lines?: string[];
  via?: string;
  error?: boolean;
};

const remote = ["Ollama", "Claude", "Codex", "OpenAI", "OpenRouter"];
const label = (id: string) => providers.find((p) => p.id === id)?.label ?? id;

function SideChat({
  s,
  model,
  ready,
  passage,
  setPassage,
  fallback,
  messages,
  push,
  focusKey,
}: {
  s: Session;
  model: string;
  ready: Record<string, boolean> | null;
  passage: string;
  setPassage: (v: string) => void;
  fallback: string;
  messages: Message[];
  push: (m: Message) => void;
  focusKey: number;
}) {
  const lessonLanguage = s.sessionLearningLanguage ?? getUILanguage();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const online = remote.includes(model) && !!ready?.[model];
  const part = passage || fallback;
  useEffect(() => {
    if (focusKey) input.current?.focus();
  }, [focusKey]);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending]);

  async function send() {
    const question = text.trim();
    if (!question || !part || pending) return;
    setText("");
    push({ role: "user", passage: part, text: question });
    setPending(true);
    try {
      if (online) {
        const answer = await window.learning.ask(model, {
          language: lessonLanguage,
          passage: part.slice(0, 4000),
          question: question.slice(0, 1000),
          source: s.source.slice(0, 12000),
        });
        push({ role: "answer", text: answer, via: label(model) });
      } else {
        const lines = related(s.source, part, question);
        push({
          role: "answer",
          text: lines.length
            ? tIn(lessonLanguage, "Kaynakta bununla ilgili şu cümleler var:")
            : tIn(lessonLanguage, "Kaynakta bu soruyla eşleşen bir cümle bulamadım. Soruyu başka sözcüklerle dene."),
          lines,
        });
      }
    } catch (e) {
      push({ role: "answer", text: errorText(e), error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="side-chat">
      <div className="chat-log" ref={log} aria-live="polite">
        {!messages.length && (
          <div className="chat-empty">
            <Icon name="ask" size={20} />
            <p>
              {t("Dersteki bir parçayı seç ve")} <strong>{t("Sor")}</strong>{t("’a bas. Ana ders olduğu yerde kalır.")}
            </p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div className="bubble" key={i}>
              <span className="avatar" aria-hidden="true">
                {t("Sen")[0]}
              </span>
              <div className="bubble-body">
                {m.passage && (
                  <span className="bubble-passage">
                    <Icon name="quote" />
                    <span>{m.passage}</span>
                  </span>
                )}
                <p>{m.text}</p>
              </div>
            </div>
          ) : (
            <div className="reply" key={i} data-error={m.error || undefined}>
              {(m.via || m.lines) && (
                <small className="reply-via">
                  <Icon name="cpu" />
                  {m.via ?? t("Ders kaynağı")}
                </small>
              )}
              <p>{m.text}</p>
              {m.lines?.map((line, j) => (
                <p className="source-line" key={j}>
                  {line}
                </p>
              ))}
            </div>
          ),
        )}
        {pending && (
          <div className="reply pending" role="status">
            <small className="reply-via">
              <Icon name="cpu" />
              {label(model)}
            </small>
            <p>{t("Yanıt hazırlanıyor…")}</p>
          </div>
        )}
      </div>
      <div className="chat-compose">
        <div className="chat-passage">
          <small className="tiny-label">
            {passage ? t("Seçili parça") : t("Şu anki soru")}
          </small>
          <span>{part || t("Parça seçilmedi")}</span>
          {passage && (
            <button
              type="button"
              className="edge-button"
              aria-label={t("Seçili parçayı kaldır")}
              title={t("Kaldır")}
              onClick={() => setPassage("")}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
        <div className="chat-field">
          <textarea
            ref={input}
            rows={2}
            aria-label={t("Yan soru")}
            placeholder={t("Bu parça hakkında sor…")}
            value={text}
            disabled={pending}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <button
            type="button"
            className="send"
            aria-label={t("Sor")}
            title={t("Sor (↵)")}
            disabled={pending || !text.trim() || !part}
            onClick={() => void send()}
          >
            <Icon name="send" />
          </button>
        </div>
        <p className="chat-note" data-local={!online || model === "Ollama"}>
          <Icon
            name={online && model !== "Ollama" ? "cloud" : "device"}
          />
          {online
            ? model === "Ollama"
              ? t("Parça, soru ve kaynak bu Mac’te Ollama’ya iletilir.")
              : t("Seçtiğin parça, sorun ve ders kaynağı {0} hizmetine gönderilir.", label(model))
            : remote.includes(model)
              ? t("{0} hazır değil. Yanıt ders kaynağındaki eşleşen cümlelerden gelir.", label(model))
              : t("Yanıt ders kaynağındaki eşleşen cümlelerden gelir. Veri bu Mac’ten çıkmaz.")}
        </p>
      </div>
    </div>
  );
}

export function RightPanel({
  s,
  n,
  independent,
  model,
  ready,
  tab,
  setTab,
  width,
  setWidth,
  pinned,
  canPin,
  toggleMode,
  close,
  map,
  mapError,
  guarded,
  openMap,
  openStage,
  passage,
  setPassage,
  fallback,
  messages,
  push,
  focusKey,
}: {
  s: Session;
  n: Topic;
  independent: boolean;
  model: string;
  ready: Record<string, boolean> | null;
  tab: "plan" | "side" | "tools";
  setTab: (t: "plan" | "side" | "tools") => void;
  width: number;
  setWidth: (w: number) => void;
  pinned: boolean;
  canPin: boolean;
  toggleMode: () => void;
  close: () => void;
  map: SessionMapData | null;
  mapError: string;
  guarded: boolean;
  openMap: (id?: string) => void;
  openStage: (name: string) => boolean;
  passage: string;
  setPassage: (v: string) => void;
  fallback: string;
  messages: Message[];
  push: (m: Message) => void;
  focusKey: number;
}) {
  const shown = independent && tab === "side" ? "plan" : tab;
  const drag = useRef<{ x: number; w: number } | null>(null);
  const uid = useId();
  const tabs = [
    ["plan", t("Plan"), "list-checks"],
    ["side", t("Yan soru"), "ask"],
    ["tools", t("Araçlar"), "tools"],
  ] as const;
  return (
    <aside
      className="right-panel"
      data-mode={pinned ? "pinned" : "floating"}
      style={{ width }}
      aria-label={t("Yan panel")}
    >
      <div
        className="panel-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label={t("Panel genişliği")}
        aria-valuemin={280}
        aria-valuemax={560}
        aria-valuenow={width}
        tabIndex={0}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, w: width };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          setWidth(drag.current.w + drag.current.x - e.clientX);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onLostPointerCapture={() => (drag.current = null)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 48 : 16;
          const next =
            e.key === "ArrowLeft"
              ? width + step
              : e.key === "ArrowRight"
                ? width - step
                : e.key === "Home"
                  ? 280
                  : e.key === "End"
                    ? 560
                    : null;
          if (next === null) return;
          e.preventDefault();
          setWidth(next);
        }}
      />
      <div className="panel-head">
        <div
          className="panel-tabs view-tabs underline"
          role="tablist"
          aria-label={t("Panel bölümleri")}
          onKeyDown={(e) => {
            const open = tabs.filter(([id]) => !(id === "side" && independent));
            const i = open.findIndex(([id]) => id === shown);
            const next =
              e.key === "ArrowRight"
                ? open[(i + 1) % open.length]
                : e.key === "ArrowLeft"
                  ? open[(i - 1 + open.length) % open.length]
                  : e.key === "Home"
                    ? open[0]
                    : e.key === "End"
                      ? open[open.length - 1]
                      : null;
            if (!next) return;
            e.preventDefault();
            setTab(next[0]);
            e.currentTarget
              .querySelector<HTMLButtonElement>('[data-tab="' + next[0] + '"]')
              ?.focus();
          }}
        >
          {tabs.map(([id, name, icon]) => (
            <button
              key={id}
              role="tab"
              id={uid + "-tab-" + id}
              data-tab={id}
              aria-controls={uid + "-panel"}
              tabIndex={shown === id ? 0 : -1}
              aria-selected={shown === id}
              disabled={id === "side" && independent}
              title={
                id === "side" && independent
                  ? t("Bağımsız çalışmada kapalı")
                  : undefined
              }
              onClick={() => setTab(id)}
            >
              <Icon name={icon} />
              {name}
            </button>
          ))}
        </div>
        {canPin && (
          <button
            className="icon-button small"
            onClick={toggleMode}
            aria-label={pinned ? t("Paneli yüzdür") : t("Paneli sabitle")}
            title={pinned ? t("Paneli yüzdür") : t("Paneli sabitle")}
          >
            <Icon name={pinned ? "pin-off" : "pin"} />
          </button>
        )}
        <button
          className="icon-button small"
          onClick={close}
          aria-label={t("Paneli kapat")}
          title={t("Paneli kapat (⌘J)")}
        >
          <Icon name="close" />
        </button>
      </div>
      <div
        className="panel-body"
        role="tabpanel"
        id={uid + "-panel"}
      >
        {independent && (
          <p className="panel-note">
            <Icon name="lock" />
            <span>
              {t("Yan soru")} · {t("Bağımsız çalışmada kapalı")}
            </span>
          </p>
        )}
        {shown === "plan" && (
          <SessionPlan
            map={map}
            error={mapError}
            adaptive={!!s.adaptive}
            guarded={guarded}
            pending={!!s.adaptive?.pending}
            openMap={openMap}
            openStage={openStage}
          >
            {independent && !s.adaptive && s.phase === "practice" && (
              <div className="practice-rail">
                <small className="tiny-label">
                  <Icon name="lock" />
                  {t("Bağımsız çalışma")}
                </small>
                <h2>{t("Sıra sende")}</h2>
                <p>
                  {t("Önce kendi yöntemini dene. Konu adlarını ve kaynakları çözümden sonra görebilirsin.")}
                </p>
                <ol>
                  {s.nodes.map((node, i) => {
                    if (s.singlePractice && i !== s.index) return null;
                    const prev = s.attempts.findLast(
                      (a) => a.id === node.id && a.phase === "practice",
                    );
                    const result =
                      i === s.index
                        ? "now"
                        : prev?.correct
                          ? prev.mastered
                            ? "purple"
                            : prev.help || node.recall ? "green" : "yellow"
                          : "gray";
                    return (
                      <li
                        key={node.id}
                        aria-current={i === s.index ? "step" : undefined}
                      >
                        <StateIcon state={result} />
                        <span>
                          {s.singlePractice ? t("Yeni soru") : t("Soru ") + (i + 1)}
                        </span>
                        <em>
                          {i === s.index
                            ? t("Şimdi")
                            : prev?.correct
                              ? prev.mastered
                                ? t("Bağımsız")
                                : prev.help ? t("Yardımla") : node.recall ? t("Hatırlandı") : t("Kontrol bekliyor")
                              : t("Bekliyor")}
                        </em>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </SessionPlan>
        )}
        {shown === "side" && (
          <SideChat
            s={s}
            model={model}
            ready={ready}
            passage={passage}
            setPassage={setPassage}
            fallback={fallback}
            messages={messages}
            push={push}
            focusKey={focusKey}
          />
        )}
        {shown === "tools" && (
          <div className="tools">
            {!independent && (
              <section aria-label={t("Kaynak metin")}>
                <small className="tiny-label">{t("Kaynak metin")}</small>
                {s.generatedSource && <p>{languageLabel(getUILanguage(), "generated")}</p>}
                <div className="tool-source" lang={s.detectedSourceLanguage ?? undefined} tabIndex={0}>
                  {s.source}
                </div>
              </section>
            )}
            <section aria-label={t("Kısayollar")}>
              <small className="tiny-label">{t("Kısayollar")}</small>
              <dl className="shortcuts">
                {[
                  ["⌘K", t("Hızlı erişim")],
                  ["⌘B", t("Kenar çubuğu")],
                  ["⌘J", t("Yan panel")],
                  ["⌘,", t("Ayarlar")],
                  ["↵", t("Yanıtı gönder")],
                  ["⌘↵", t("Gerekçeden gönder")],
                  ["←  →", t("Eminlik basamağı")],
                  ["1–4", t("Örnekte seçim")],
                  ["esc", t("Üstteki katmanı kapat")],
                ].map(([k, d]) => (
                  <div key={k}>
                    <dt>
                      <kbd>{k}</kbd>
                    </dt>
                    <dd>{d}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-label={t("Oturum bilgisi")}>
              <small className="tiny-label">{t("Oturum")}</small>
              <dl className="facts props bare">
                <div className="prop">
                  <dt>{t("Model")}</dt>
                  <dd>{label(model)}</dd>
                </div>
                <div className="prop">
                  <dt>{t("Konu")}</dt>
                  <dd>{s.nodes.length}</dd>
                </div>
                <div className="prop">
                  <dt>{t("Kayıt")}</dt>
                  <dd>{s.attempts.length}</dd>
                </div>
                <div className="prop">
                  <dt>{t("Ders")}</dt>
                  <dd>{s.history.length + 1}</dd>
                </div>
              </dl>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}
