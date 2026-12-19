import { useEffect, useRef, useState } from "react";
import { providers } from "./Preferences";
import { related } from "./related.mjs";
import { type AdaptiveSkill, states, type Session, type Topic } from "./model";
import { Icon, LessonPath, errorText } from "./workspace";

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
            ? "Kaynakta bununla ilgili şu cümleler var:"
            : "Kaynakta bu soruyla eşleşen bir cümle bulamadım. Soruyu başka sözcüklerle dene.",
          lines,
          via: "Ders kaynağı",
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
              Dersteki bir parçayı seç ve <strong>Sor</strong>’a bas. Ana ders
              olduğu yerde kalır.
            </p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div className="bubble" key={i}>
              {m.passage && <span className="bubble-passage">{m.passage}</span>}
              <p>{m.text}</p>
            </div>
          ) : (
            <div className="reply" key={i} data-error={m.error || undefined}>
              {m.via && <small className="tiny-label">{m.via}</small>}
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
            <small className="tiny-label">{label(model)}</small>
            <p>Yanıt hazırlanıyor…</p>
          </div>
        )}
      </div>
      <div className="chat-compose">
        <div className="chat-passage">
          <small className="tiny-label">
            {passage ? "Seçili parça" : "Şu anki soru"}
          </small>
          <span>{part || "Parça seçilmedi"}</span>
          {passage && (
            <button
              type="button"
              className="edge-button"
              aria-label="Seçili parçayı kaldır"
              title="Kaldır"
              onClick={() => setPassage("")}
            >
              <Icon name="close" size={12} />
            </button>
          )}
        </div>
        <div className="chat-field">
          <textarea
            ref={input}
            rows={2}
            aria-label="Yan soru"
            placeholder="Bu parça hakkında sor…"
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
            aria-label="Sor"
            title="Sor (↵)"
            disabled={pending || !text.trim() || !part}
            onClick={() => void send()}
          >
            <Icon name="send" size={15} />
          </button>
        </div>
        <p className="chat-note" data-local={!online || model === "Ollama"}>
          <Icon
            name={online && model !== "Ollama" ? "cloud" : "device"}
            size={13}
          />
          {online
            ? model === "Ollama"
              ? "Parça, soru ve kaynak bu Mac’te Ollama’ya iletilir."
              : "Seçtiğin parça, sorun ve ders kaynağı " +
                label(model) +
                " hizmetine gönderilir."
            : remote.includes(model)
              ? label(model) +
                " hazır değil. Yanıt ders kaynağındaki eşleşen cümlelerden gelir."
              : "Yanıt ders kaynağındaki eşleşen cümlelerden gelir. Veri bu Mac’ten çıkmaz."}
        </p>
      </div>
    </div>
  );
}

function AdaptivePlan({ s }: { s: Session }) {
  const a = s.adaptive!;
  const skill = a.question?.skill;
  const why = a.pending
    ? "Yanıtın kaydedildi, değerlendirme bekliyor."
    : s.phase === "done"
      ? "Sonuçlarını beceriye göre inceleyebilirsin."
      : s.phase === "ready"
        ? "Yeni bir listeyle bağımsız çözümü kontrol edeceğiz."
        : a.question?.kind === "zero"
          ? "İlk konumu nasıl saydığını kontrol ediyoruz."
          : a.question?.kind === "review"
            ? "İlk konum karıştığı için önce bu adımı çalışıyoruz."
            : a.question?.kind === "value"
              ? "Sırayı ve değeri ayırt etmek için aynı listeyi kullanıyoruz."
              : s.help
                ? "Yardımdan sonra aynı beceriyi yeniden kontrol edeceğiz."
                : a.question?.kind === "check"
                  ? "Önceki yanıtını farklı bir örnekle doğruluyoruz."
                  : s.phase === "measure"
                    ? "İlk konumu nasıl bulduğunu görmekle başlıyoruz."
                    : s.phase === "practice"
                      ? "Bu beceriyi yeni bir soruda yardımsız kontrol ediyoruz."
                      : "İlk konumu buldun, şimdi listedeki değeri okuyacağız.";
  return (
    <div className="plan adaptive-plan">
      <LessonPath phase={a.original?.phase ?? s.phase} />
      <h3>
        {skill
          ? s.nodes[s.index].title
          : s.phase === "ready"
            ? "Alıştırmaya geç"
            : "Özet"}
      </h3>
      <p>{why}</p>
      <div className="path">
        {s.nodes.map((n) => {
          const evidence = a.evidence[n.id as AdaptiveSkill];
          return (
            <div
              key={n.id}
              className={"plan-topic" + (n.id === skill ? " current" : "")}
              aria-current={n.id === skill ? "step" : undefined}
            >
              <b className={n.status} />
              <span>
                {n.title}
                <em>
                  {
                    {
                      untested: "Henüz ölçülmedi",
                      independent: "Bağımsız çözüldü",
                      helped: "Yardımla çözüldü",
                      recheck: "Yeniden kontrol gerekli",
                    }[evidence.state]
                  }
                </em>
              </span>
            </div>
          );
        })}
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
  openTopic,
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
  openTopic: (t: Topic) => void;
  passage: string;
  setPassage: (v: string) => void;
  fallback: string;
  messages: Message[];
  push: (m: Message) => void;
  focusKey: number;
}) {
  const shown = independent && tab === "side" ? "plan" : tab;
  const drag = useRef<{ x: number; w: number } | null>(null);
  const tabs = [
    ["plan", "Plan", "lesson"],
    ["side", "Yan soru", "ask"],
    ["tools", "Araçlar", "tools"],
  ] as const;
  return (
    <aside
      className="right-panel"
      data-mode={pinned ? "pinned" : "floating"}
      style={{ width }}
      aria-label="Yan panel"
    >
      <div
        className="panel-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label="Panel genişliği"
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
        <div className="panel-tabs" role="tablist" aria-label="Panel bölümleri">
          {tabs.map(([id, name, icon]) => (
            <button
              key={id}
              role="tab"
              aria-selected={shown === id}
              disabled={id === "side" && independent}
              title={
                id === "side" && independent
                  ? "Bağımsız çalışmada kapalı"
                  : undefined
              }
              onClick={() => setTab(id)}
            >
              <Icon name={icon} size={14} />
              {name}
            </button>
          ))}
        </div>
        {canPin && (
          <button
            className="icon-button small"
            onClick={toggleMode}
            aria-label={pinned ? "Paneli yüzdür" : "Paneli sabitle"}
            title={pinned ? "Paneli yüzdür" : "Paneli sabitle"}
          >
            <Icon name={pinned ? "float" : "pin"} size={15} />
          </button>
        )}
        <button
          className="icon-button small"
          onClick={close}
          aria-label="Paneli kapat"
          title="Paneli kapat (⌘J)"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
      <div className="panel-body" role="tabpanel">
        {shown === "plan" &&
          (s.adaptive ? (
            <AdaptivePlan s={s} />
          ) : independent ? (
            <div className="practice-rail">
              <small className="tiny-label">
                <Icon name="lock" size={13} />
                Bağımsız çalışma
              </small>
              <h2>Sıra sende</h2>
              <p>
                Önce kendi yöntemini dene. Konu adlarını ve kaynakları çözümden
                sonra görebilirsin.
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
                        ? prev.help
                          ? "green"
                          : "purple"
                        : "gray";
                  return (
                    <li
                      key={node.id}
                      aria-current={i === s.index ? "step" : undefined}
                    >
                      <b className={result} />
                      <span>
                        {s.singlePractice ? "Yeni soru" : "Soru " + (i + 1)}
                      </span>
                      <em>
                        {i === s.index
                          ? "Şimdi"
                          : prev?.correct
                            ? prev.help
                              ? "Yardımla"
                              : "Bağımsız"
                            : "Bekliyor"}
                      </em>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <div className="plan">
              <small className="tiny-label">
                {n.recall ? "Metin hatırlama" : "Öğrenme yolu"}
              </small>
              <LessonPath phase={s.phase} />
              <button className="map-link" onClick={() => openTopic(n)}>
                <Icon name="graph" size={15} />
                Bilgi haritam ↗
              </button>
              <div className="path" role="list">
                {s.nodes.map((x, i) => (
                  <div role="listitem" key={x.id}>
                    <button
                      className={
                        "plan-topic" + (i === s.index ? " current" : "")
                      }
                      aria-current={i === s.index ? "step" : undefined}
                      onClick={() => openTopic(x)}
                    >
                      <b className={x.status} />
                      <span>
                        {x.title}
                        <em>
                          {states[x.status]}
                          {x.requires.length
                            ? " · " +
                              x.requires
                                .map(
                                  (id) =>
                                    s.nodes.find((y) => y.id === id)?.title,
                                )
                                .join(" + ")
                            : ""}
                        </em>
                      </span>
                    </button>
                  </div>
                ))}
              </div>
              <p className="plan-count">
                {s.attempts.length} kayıt · {s.history.length + 1} ders
              </p>
            </div>
          ))}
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
              <section aria-label="Kaynak metin">
                <small className="tiny-label">Kaynak metin</small>
                <div className="tool-source" tabIndex={0}>
                  {s.source}
                </div>
              </section>
            )}
            <section aria-label="Kısayollar">
              <small className="tiny-label">Kısayollar</small>
              <dl className="shortcuts">
                {[
                  ["⌘K", "Hızlı erişim"],
                  ["⌘B", "Kenar çubuğu"],
                  ["⌘J", "Yan panel"],
                  ["⌘,", "Ayarlar"],
                  ["↵", "Yanıtı gönder"],
                  ["⌘↵", "Gerekçeden gönder"],
                  ["←  →", "Eminlik basamağı"],
                  ["1–4", "Örnekte seçim"],
                  ["esc", "Üstteki katmanı kapat"],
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
            <section aria-label="Oturum bilgisi">
              <small className="tiny-label">Oturum</small>
              <dl className="facts">
                <div>
                  <dt>Model</dt>
                  <dd>{label(model)}</dd>
                </div>
                <div>
                  <dt>Konu</dt>
                  <dd>{s.nodes.length}</dd>
                </div>
                <div>
                  <dt>Kayıt</dt>
                  <dd>{s.attempts.length}</dd>
                </div>
                <div>
                  <dt>Ders</dt>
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
