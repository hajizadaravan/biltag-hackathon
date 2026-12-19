import { useEffect, useMemo, useRef, useState } from "react";
import { DependencyMap } from "./DependencyMap";
import { RelationList, Segmented } from "./KnowledgeMap";
import {
  clustersOf,
  matches,
  states,
  type Concept,
  type Course,
  type Topic,
} from "./model";
import { providers } from "./Preferences";
import { Icon } from "./workspace";

export const onDevice = (id: string) =>
  providers.find((p) => p.id === id)?.mode === "Bu Mac";

export function ModelMeta({
  model,
  busy,
  choose,
  settings,
  children,
}: {
  model: string;
  busy: boolean;
  choose: (id: string) => void;
  settings: () => void;
  children?: React.ReactNode;
}) {
  const local = onDevice(model);
  const mode = providers.find((p) => p.id === model)?.mode;
  return (
    <div className="meta-strip">
      <span
        className="meta-model"
        title={
          local
            ? "Hedef ve metin bu Mac’te işlenir"
            : "Hedef ve metin seçilen hizmete gönderilir"
        }
      >
        <Icon name={local ? "device" : "cloud"} size={14} />
        <select
          aria-label="Model"
          disabled={busy}
          value={model}
          onChange={(e) => choose(e.target.value)}
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <Icon name="down" size={12} />
      </span>
      <span className="meta-where" data-local={local}>
        {local ? "Bu Mac" : mode === "API" ? "Bulut · API" : "Bulut · Abonelik"}
      </span>
      <button
        type="button"
        className="meta-button"
        disabled={busy}
        onClick={settings}
        title="Model ayarları (⌘,)"
      >
        <Icon name="sliders" size={14} />
        <span>Model ayarları</span>
      </button>
      {children}
    </div>
  );
}

export type HomeProps = {
  hasSession: boolean;
  concepts: Concept[];
  courses: Course[];
  model: string;
  busy: boolean;
  demo: number;
  setDemo: (i: number) => void;
  demos: { name: string; text: string; nodes: Topic[] }[];
  goal: string;
  setGoal: (v: string) => void;
  source: string;
  setSource: (v: string) => void;
  formulaGoal: string;
  setFormulaGoal: (v: string) => void;
  formulaText: string;
  setFormulaText: (v: string) => void;
  reference?: string;
  ready: Record<string, boolean> | null;
  refresh: () => void;
  progress: string[] | null;
  start: () => void;
  choose: (id: string) => void;
  setMode: (practice: boolean) => void;
  settings: () => void;
  openTopic: (t: Topic) => void;
  importFile: (file: File) => void;
  graphOn: boolean;
  setGraphOn: (v: boolean) => void;
  view: "graph" | "list";
  setView: (v: "graph" | "list") => void;
  lead: React.ReactNode;
};

export function HomeView(p: HomeProps) {
  const {
    model,
    busy,
    ready,
    concepts,
    courses,
    demo,
    demos,
    goal,
    source,
    reference,
    formulaGoal,
    formulaText,
  } = p;
  const local = model === "Yerel",
    formula = model === "Formula",
    cloud = model === "OpenAI" || model === "OpenRouter";
  const [query, search] = useState("");
  const dock = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      main.current?.style.setProperty("--dock-h", el.offsetHeight + "px"),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const clusters = useMemo(
    () => clustersOf(concepts, courses),
    [concepts, courses],
  );
  const muted = useMemo(
    () =>
      new Set(
        concepts.flatMap((c, i) => (matches(c, courses, query) ? [] : [i])),
      ),
    [concepts, courses, query],
  );
  const records = courses.reduce((n, c) => n + c.attempts.length, 0);
  const counts = Object.entries(
    concepts.reduce<Record<string, number>>((acc, c) => {
      acc[c.topic.status] = (acc[c.topic.status] ?? 0) + 1;
      return acc;
    }, {}),
  );
  const has = concepts.length > 0;
  const where = local
    ? "Çevrimdışı"
    : onDevice(model)
      ? "Bu Mac"
      : providers.find((x) => x.id === model)?.mode;

  return (
    <main className="view home" ref={main}>
      <div className="home-canvas" data-graph={has && p.graphOn}>
        {has && p.graphOn && p.view === "graph" ? (
          <DependencyMap
            concepts={concepts}
            select={p.openTopic}
            clusters={clusters}
            muted={muted}
            initialZoom={concepts.length > 7 ? 75 : 100}
            title="Bilgi grafiğin"
          />
        ) : has && p.graphOn ? (
          <div className="home-list">
            <RelationList
              concepts={concepts}
              courses={courses}
              select={p.openTopic}
              visible={(c) => matches(c, courses, query)}
            />
          </div>
        ) : has ? (
          <div className="home-summary" role="status">
            <strong>
              {courses.length} ders · {concepts.length} kavram · {records} kayıt
            </strong>
            <ul>
              {counts.map(([status, n]) => (
                <li key={status}>
                  <b className={status} />
                  {n} {states[status]?.toLocaleLowerCase("tr")}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="home-empty">
            <h1>Bugün ne öğrenelim?</h1>
            <p>
              Bir hedef seç. Öğrenme yolun, verdiğin yanıtlara göre şekillensin.
            </p>
            <ol aria-label="Nasıl ilerleyeceksin?">
              <li>
                <span>1</span>Bildiklerini kısa sorularla göster.
              </li>
              <li>
                <span>2</span>Eksiklerini örneklerle tamamla.
              </li>
              <li>
                <span>3</span>Yeni bir soruyu kendi başına çöz.
              </li>
            </ol>
          </div>
        )}
      </div>
      <div className="home-float start">
        {p.lead}
        {!local && (
          <label
            className="float-button"
            title="Metin dosyası aç (.txt, .md)"
            data-disabled={busy || undefined}
          >
            <Icon name="file" />
            <span>Metin dosyası aç</span>
            <input
              type="file"
              className="visually-hidden"
              accept=".txt,.md,text/plain,text/markdown"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) p.importFile(file);
              }}
            />
          </label>
        )}
      </div>
      {has && (
        <div className="home-float end">
          {p.graphOn && (
            <>
              <label className="field-search float-search">
                <Icon name="search" size={14} />
                <input
                  type="search"
                  aria-label="Kavram ara"
                  placeholder="Kavram ara"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <Segmented value={p.view} set={p.setView} label="Görünüm" />
            </>
          )}
          <button
            className="icon-button float-icon"
            aria-pressed={!p.graphOn}
            onClick={() => p.setGraphOn(!p.graphOn)}
            aria-label={p.graphOn ? "Grafiği gizle" : "Grafiği göster"}
            title={p.graphOn ? "Grafiği gizle" : "Grafiği göster"}
          >
            <Icon name={p.graphOn ? "eye-off" : "eye"} />
          </button>
        </div>
      )}
      <div className="home-dock" ref={dock}>
        <section className="composer-card" aria-label="Ders bilgileri">
          <div className="card-head">
            <small>
              {formula ? "Yeni alıştırma" : local ? "Örnek ders" : "Yeni ders"}
            </small>
            <span className="where-chip" data-local={onDevice(model)}>
              <Icon name={onDevice(model) ? "device" : "cloud"} size={13} />
              {where}
            </span>
          </div>
          <div className="card-fields">
            <label className="goal-field">
              <span className="field-label">Hedef</span>
              {local ? (
                <span className="select-wrap">
                  <select
                    aria-label="Örnek hedef"
                    value={demo}
                    onChange={(e) => p.setDemo(Number(e.target.value))}
                  >
                    {demos.map((item, i) => (
                      <option key={i} value={i}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <Icon name="down" size={14} />
                </span>
              ) : (
                <input
                  value={formula ? formulaGoal : goal}
                  placeholder={
                    formula
                      ? "Ne hesaplamak istiyorsun?"
                      : "Ne öğrenmek istiyorsun?"
                  }
                  onChange={(e) =>
                    (formula ? p.setFormulaGoal : p.setGoal)(e.target.value)
                  }
                />
              )}
              {model === "Apple" && (
                <small className="counter">{goal.length}/200 karakter</small>
              )}
            </label>
            <label className="source-field">
              <span className="field-label">
                {formula ? "Formüller" : "Kaynak metin"}
              </span>
              <textarea
                rows={local ? 3 : formula ? 3 : 4}
                value={
                  local ? demos[demo].text : formula ? formulaText : source
                }
                readOnly={local}
                placeholder={
                  formula
                    ? "Kâr = Gelir - gider"
                    : "Çalışmak istediğin metni yapıştır"
                }
                onChange={(e) =>
                  (formula ? p.setFormulaText : p.setSource)(e.target.value)
                }
              />
              {!local &&
                !formula &&
                !source.trim() &&
                (reference ? (
                  <details className="reference">
                    <summary>Yerleşik kaynak kullanılacak · {goal}</summary>
                    {reference}
                  </details>
                ) : (
                  <small>
                    Bu hedef için kayıtlı kaynak yok. İlgili metni ekle.
                  </small>
                ))}
              {model === "Apple" && (
                <small className="counter">{source.length}/4000 karakter</small>
              )}
            </label>
            {local && (
              <div className="lesson-preview">
                <small>Dersin konuları</small>
                <ol>
                  {demos[demo].nodes.map((node, i) => (
                    <li key={node.id}>
                      <span>{i + 1}</span>
                      {node.title}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <p className="start-note" data-local={onDevice(model)}>
              {local
                ? "Kendi metninle çalışmak için alttaki menüden bir model seç."
                : formula
                  ? "Her satıra bir formül yaz. Adlarda yalnızca harf kullan. Toplama (+), çıkarma (−) ve çarpma (×) desteklenir. En fazla 6 formül. İşlemler bu Mac’te yapılır."
                  : model === "Apple"
                    ? "Apple Intelligence metni bu Mac’te işler. İki bölümden boşluk doldurma çalışması hazırlar."
                    : cloud
                      ? model === "OpenAI"
                        ? "Başlatınca hedef ve kaynak OpenAI API’ye gönderilir. Kullanım ücretli olabilir."
                        : "Başlatınca hedef ve kaynak OpenRouter ile seçilen ücretsiz model sağlayıcısına gönderilir."
                      : model === "Ollama"
                        ? "Hedef ve metin bu Mac’te Ollama’ya iletilir."
                        : "Başlattığında hedef ve metin " +
                          model +
                          " hizmetine gönderilir. Hesap kotan kullanılabilir."}
            </p>
            {!local && !formula && (
              <div
                role="status"
                className="readiness"
                data-ready={ready === null ? "checking" : !!ready[model]}
              >
                <i aria-hidden="true" />
                <span className="readiness-text">
                  {ready === null
                    ? "Bağlantı kontrol ediliyor…"
                    : cloud
                      ? ready[model]
                        ? "Anahtar kayıtlı. Bağlantı ilk istekte sınanır."
                        : "Başlamak için API anahtarını kaydet."
                      : model === "Codex"
                        ? ready.Codex
                          ? "Codex oturumu açık"
                          : "Terminalde codex login ile giriş yap."
                        : ready[model]
                          ? model === "Apple"
                            ? "Apple Intelligence bu Mac'te kullanılabilir."
                            : model === "Claude"
                              ? "Claude oturumu açık"
                              : "Yerel model bulundu"
                          : model === "Apple"
                            ? "Apple Intelligence bu Mac'te kullanılamıyor."
                            : model === "Claude"
                              ? "Claude oturumu bulunamadı. Terminalde claude auth login komutuyla giriş yap."
                              : "Ollama’yı aç ve yerel bir model yükle."}
                </span>
                {cloud && (
                  <button disabled={busy} onClick={p.settings}>
                    {ready?.[model] ? "Anahtarı yönet" : "API anahtarı ekle"}
                  </button>
                )}
                <button disabled={busy || !ready} onClick={p.refresh}>
                  Yeniden kontrol et
                </button>
              </div>
            )}
            {p.progress && (
              <div className="lesson-stream" aria-live="polite">
                <strong>
                  {p.progress.length
                    ? "Taslak konular"
                    : "Ollama kaynağı inceliyor…"}
                </strong>
                <ol>
                  {p.progress.map((title, i) => (
                    <li key={i}>{title}</li>
                  ))}
                  <li className="pending" aria-hidden="true" />
                </ol>
                <em>
                  Ders açılmadan önce alıntılar kaynak metinle
                  karşılaştırılacak.
                </em>
              </div>
            )}
          </div>
          <div className="card-foot">
            <button
              className="primary"
              disabled={
                busy ||
                (formula && (!formulaGoal.trim() || !formulaText.trim())) ||
                (!local &&
                  !formula &&
                  (!ready?.[model] ||
                    !goal.trim() ||
                    (!source.trim() && !reference) ||
                    (model === "Apple" &&
                      (goal.length > 200 || source.length > 4000))))
              }
              onClick={p.start}
            >
              {busy ? "Hazırlanıyor…" : "Derse başla →"}
            </button>
          </div>
        </section>
        <div className="home-under">
          <div className="mode-toggle" role="group" aria-label="Çalışma türü">
            <button
              type="button"
              aria-pressed={!formula}
              disabled={busy}
              onClick={() => formula && p.setMode(false)}
            >
              <Icon name="book" size={14} />
              Ders
            </button>
            <button
              type="button"
              aria-pressed={formula}
              disabled={busy}
              onClick={() => !formula && p.setMode(true)}
            >
              <Icon name="pencil" size={14} />
              Alıştırma
            </button>
          </div>
          <ModelMeta
            model={model}
            busy={busy}
            choose={p.choose}
            settings={p.settings}
          />
        </div>
      </div>
    </main>
  );
}
