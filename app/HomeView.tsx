import { counted, t, getUILanguage } from "./ui-i18n";
import languages from "../desktop/language.cjs";
import { SessionChoice, TopicNotice, useLanguages } from "./Languages";
import { useMemo, useState } from "react";
import {DocumentStart, type Analyze} from "./DocumentStart";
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
import { StateIcon } from "./Plan";
import { providers } from "./Preferences";
import { Icon } from "./workspace";

export const onDevice = (id: string) =>
  providers.find((p) => p.id === id)?.mode === "Bu Mac";

export function ModelMeta({
  model,
  busy,
  choose,
  settings,
  row,
  children,
}: {
  model: string;
  busy: boolean;
  choose: (id: string) => void;
  settings: () => void;
  row?: boolean;
  children?: React.ReactNode;
}) {
  const local = onDevice(model);
  const mode = providers.find((p) => p.id === model)?.mode;
  const picker = (
    <>
      <span
        className="meta-model"
        title={
          local
            ? t("Hedef ve metin bu Mac’te işlenir")
            : t("Hedef ve metin seçilen hizmete gönderilir")
        }
      >
        {!row && <Icon name={local ? "device" : "cloud"} />}
        <select
          aria-label={t("Model")}
          className="quiet"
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
      </span>
      <span
        className="meta-where pill"
        data-local={local}
        data-tone={local ? "gray" : "blue"}
      >
        <Icon name={local ? "device" : "cloud"} size={12} />
        {local ? t("Bu Mac") : mode === "API" ? t("Bulut · API") : t("Bulut · Abonelik")}
      </span>
      <button
        type="button"
        className="meta-button quiet"
        disabled={busy}
        onClick={settings}
        title={t("Model ayarları (⌘,)")}
      >
        <Icon name="sliders" />
        <span>{t("Model ayarları")}</span>
      </button>
      {children}
    </>
  );
  if (row)
    return (
      <div className="meta-strip prop" data-row="">
        <span className="prop-label">
          <Icon name={local ? "device" : "cloud"} />
          {t("Model")}
        </span>
        <span className="prop-value">{picker}</span>
      </div>
    );
  return <div className="meta-strip">{picker}</div>;
}

export type HomeProps = {
  hasSession: boolean;
  hidePreview: boolean;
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
  analyze: Analyze;
  documentProgress:string;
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
  const [documentOpen, setDocumentOpen] = useState(false);
  const {choice}=useLanguages();
  const unsupported=useMemo(()=>{
    if(model!=="Apple" || !ready?.Apple || source.length>4000)return false;
    const policy=languages.resolveLanguage(choice,reference || source,goal);
    return !policy.needsConfirmation && ready["Apple:"+policy.sessionLearningLanguage]===false;
  },[choice,model,ready,reference,source,goal]);
  const longSource=!local && !formula && source.length>4000;
  const clusters = useMemo(
    () => clustersOf(concepts, courses),
    [concepts, courses, getUILanguage()],
  );
  const muted = useMemo(
    () =>
      new Set(
        concepts.flatMap((c, i) => (matches(c, courses, query) ? [] : [i])),
      ),
    [concepts, courses, query, getUILanguage()],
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
    ? t("Çevrimdışı")
    : onDevice(model)
      ? t("Bu Mac")
      : t(providers.find((x) => x.id === model)?.mode ?? "");

  return (
    <main className="view home">
      <header className="view-bar">{p.lead}</header>
      <div className="home-scroll">
        <div className="home-page page">
          <header className="home-head">
            <h1 className="page-title">{t("Bugün ne öğrenelim?")}</h1>
            {!has && (
              <>
                <p className="home-lead">
                  {t("Bir hedef seç. Öğrenme yolun, verdiğin yanıtlara göre şekillensin.")}
                </p>
                <ol className="home-steps" aria-label={t("Nasıl ilerleyeceksin?")}>
                  <li>
                    <span>1</span>{t("Bildiklerini kısa sorularla göster.")}
                  </li>
                  <li>
                    <span>2</span>{t("Eksiklerini örneklerle tamamla.")}
                  </li>
                  <li>
                    <span>3</span>{t("Yeni bir soruyu kendi başına çöz.")}
                  </li>
                </ol>
              </>
            )}
          </header>
          {documentOpen ? <DocumentStart busy={busy} analyze={p.analyze} initialSource={local||formula?"":source} initialGoal={local||formula?"":goal} close={()=>setDocumentOpen(false)} progress={p.documentProgress} ready={ready}/> : (
          <section className="composer-card" aria-label={t("Ders bilgileri")}>
            <div className="composer-tabs">
              <div
                className="mode-toggle view-tabs"
                role="group"
                aria-label={t("Çalışma türü")}
              >
                <button
                  type="button"
                  aria-pressed={!formula}
                  disabled={busy}
                  onClick={() => formula && p.setMode(false)}
                >
                  <Icon name="book" />
                  {t("Ders")}
                </button>
                <button
                  type="button"
                  aria-pressed={formula}
                  disabled={busy}
                  onClick={() => !formula && p.setMode(true)}
                >
                  <Icon name="pencil" />
                  {t("Alıştırma")}
                </button>
              </div>
              <div className="card-head">
                <small>
                  {formula ? t("Yeni alıştırma") : local ? t("Örnek ders") : t("Yeni ders")}
                </small>
                <span
                  className="where-chip pill"
                  data-local={onDevice(model)}
                  data-tone={onDevice(model) ? "gray" : "blue"}
                >
                  <Icon name={onDevice(model) ? "device" : "cloud"} size={12} />
                  {where}
                </span>
              </div>
            </div>
            <div className="card-fields">
              <label className="goal-field">
                <span className="field-label">{t("Hedef")}</span>
                {local ? (
                  <span className="select-wrap">
                    <select
                      aria-label={t("Örnek hedef")}
                      value={demo}
                      onChange={(e) => p.setDemo(Number(e.target.value))}
                    >
                      {demos.map((item, i) => (
                        <option key={i} value={i}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <Icon name="down" />
                  </span>
                ) : (
                  <input
                    value={formula ? formulaGoal : goal}
                    placeholder={
                      formula
                        ? t("Ne hesaplamak istiyorsun?")
                        : t("Ne öğrenmek istiyorsun?")
                    }
                    onChange={(e) =>
                      (formula ? p.setFormulaGoal : p.setGoal)(e.target.value)
                    }
                  />
                )}
                {model === "Apple" && (
                  <small className="counter">{goal.length}{t("/200 karakter")}</small>
                )}
              </label>
              {local && p.hidePreview ? (
                <p className="start-note">{t("Açık sorunun kaynağı gizli. Yardım almak için derse dönüp kaynağı açabilirsin.")}</p>
              ) : <label className="source-field">
                <span className="field-label">
                  {formula ? t("Formüller") : t("Kaynak metin")}
                </span>
                <textarea
                  rows={local ? 3 : formula ? 3 : 4}
                  value={
                    local ? demos[demo].text : formula ? formulaText : source
                  }
                  readOnly={local}
                  placeholder={
                    formula
                      ? t("Kâr = Gelir - gider")
                      : t("Çalışmak istediğin metni yapıştır")
                  }
                  onChange={(e) =>
                    (formula ? p.setFormulaText : p.setSource)(e.target.value)
                  }
                />
                {!local &&
                  !formula &&
                  !source.trim() &&
                  (reference ? (
                    <details className="toggle reference">
                      <summary>
                        <Icon name="chevron-right" />
                        {t("Yerleşik kaynak kullanılacak ·")} {goal}
                      </summary>
                      <div className="toggle-body">{reference}</div>
                    </details>
                  ) : <TopicNotice />)}
              </label>}
              {local && !p.hidePreview && (
                <div className="lesson-preview">
                  <small className="field-label">{t("Dersin konuları")}</small>
                  <ol>
                    {demos[demo].nodes.map((node, i) => (
                      <li key={node.id}>
                        <Icon name="file-text" />
                        <span className="preview-index">{i + 1}</span>
                        {node.title}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <SessionChoice material={local ? demos[demo].text : formula ? formulaText : reference || source} goal={local ? demos[demo].name : formula ? formulaGoal : goal} busy={busy} />
              <p className="start-note" data-local={onDevice(model)}>
                {longSource ? t("Uzun metin belge olarak analiz edilecek. Sonraki adımda analiz yöntemini seç.") : local
                  ? t("Kendi belgenle çalışmak için PDF ve metin seçeneğini aç.")
                  : formula
                    ? t("Her satıra bir formül yaz. Adlarda yalnızca harf kullan. Toplama (+), çıkarma (−) ve çarpma (×) desteklenir. İşlemler bu Mac’te yapılır.")
                    : model === "Apple"
                      ? t("Apple Intelligence metni bu Mac’te işler. İki bölümden boşluk doldurma çalışması hazırlar.")
                      : cloud
                        ? model === "OpenAI"
                          ? t("Başlatınca hedef ve kaynak OpenAI API’ye gönderilir. Kullanım ücretli olabilir.")
                          : t("Başlatınca hedef ve kaynak OpenRouter ile seçilen ücretsiz model sağlayıcısına gönderilir.")
                        : model === "Ollama"
                          ? t("Hedef ve metin bu Mac’te Ollama’ya iletilir.")
                          : t("Başlattığında hedef ve metin {0} hizmetine gönderilir. Hesap kotan kullanılabilir.", model)}
              </p>
              <div className="composer-actions">
                <button data-document-open disabled={busy} onClick={()=>setDocumentOpen(true)}><Icon name="file"/>{t("PDF ve metin")}</button>
                {!local && (
                  <label
                    className="file-button"
                    title={t("Metin dosyası aç (.txt, .md)")}
                    data-disabled={busy || undefined}
                  >
                    <Icon name="file-text" />
                    <span>{t("Metin dosyası aç")}</span>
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
              {!local && !formula && (
                <div
                  role="status"
                  className="readiness"
                  data-ready={ready === null ? "checking" : !!ready[model] && !unsupported}
                >
                  <Icon
                    name={
                      ready === null
                        ? "circle-dashed"
                        : ready[model] && !unsupported
                          ? "circle-check"
                          : "circle-alert"
                    }
                  />
                  <span className="readiness-text">
                    {ready === null
                      ? t("Bağlantı kontrol ediliyor…")
                      : unsupported
                        ? t("Apple Intelligence bu Mac’te seçilen ders dilini desteklemiyor. Başka bir model seç.")
                      : cloud
                        ? ready[model]
                          ? t("Anahtar kayıtlı. Bağlantı ilk istekte sınanır.")
                          : t("Başlamak için API anahtarını kaydet.")
                        : model === "Codex"
                          ? ready.Codex
                            ? t("Codex oturumu açık")
                            : t("Terminalde codex login ile giriş yap.")
                          : ready[model]
                            ? model === "Apple"
                              ? t("Apple Intelligence bu Mac'te kullanılabilir.")
                              : model === "Claude"
                                ? t("Claude oturumu açık")
                                : t("Yerel model bulundu")
                            : model === "Apple"
                              ? t("Apple Intelligence bu Mac'te kullanılamıyor.")
                              : model === "Claude"
                                ? t("Claude oturumu bulunamadı. Terminalde claude auth login komutuyla giriş yap.")
                                : t("Ollama’yı aç ve yerel bir model yükle.")}
                  </span>
                  {cloud && (
                    <button disabled={busy} onClick={p.settings}>
                      {ready?.[model] ? t("Anahtarı yönet") : t("API anahtarı ekle")}
                    </button>
                  )}
                  <button className="quiet" disabled={busy || !ready} onClick={p.refresh}>
                    <Icon name="refresh" />
                    {t("Yeniden kontrol et")}
                  </button>
                </div>
              )}
              {p.progress && (
                <div className="lesson-stream" aria-live="polite">
                  <strong>
                    {p.progress.length
                      ? t("Taslak konular")
                      : t("Ollama kaynağı inceliyor…")}
                  </strong>
                  <ol>
                    {p.progress.map((title, i) => (
                      <li key={i}>{title}</li>
                    ))}
                    <li className="pending" aria-hidden="true" />
                  </ol>
                  <em>
                    {t("Ders açılmadan önce alıntılar kaynak metinle karşılaştırılacak.")}
                  </em>
                </div>
              )}
              <ModelMeta
                model={model}
                busy={busy}
                choose={p.choose}
                settings={p.settings}
                row
              />
            </div>
            <div className="card-foot">
              <button
                className="primary"
                disabled={
                  busy ||
                  (formula && (!formulaGoal.trim() || !formulaText.trim())) ||
                  (!local &&
                    !formula &&
                    ((!longSource && (!ready?.[model] || unsupported)) ||
                      !goal.trim() ||
                      (model === "Apple" &&
                        goal.length > 200)))
                }
                onClick={longSource ? ()=>setDocumentOpen(true) : p.start}
              >
                {busy ? t("Hazırlanıyor…") : longSource?t("Belgeyle devam et"):<>{t("Derse başla")}<Icon name="arrow-right"/></>}
              </button>
            </div>
          </section>
          )}
          {has && (
            <section className="home-view" aria-labelledby="home-graph-title">
              <h2 className="home-view-title" id="home-graph-title">
                {t("Bilgi grafiğin")}
              </h2>
              <div className="home-view-bar">
                {p.graphOn && (
                  <Segmented value={p.view} set={p.setView} label={t("Harita görünümü")} />
                )}
                <div className="home-view-tools">
                  {p.graphOn && (
                    <label className="field-search">
                      <Icon name="search" />
                      <input
                        type="search"
                        aria-label={t("Kavram ara")}
                        placeholder={t("Kavram ara")}
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                  )}
                  <button
                    className="icon-button"
                    aria-pressed={!p.graphOn}
                    onClick={() => p.setGraphOn(!p.graphOn)}
                    aria-label={p.graphOn ? t("Grafiği gizle") : t("Grafiği göster")}
                    title={p.graphOn ? t("Grafiği gizle") : t("Grafiği göster")}
                  >
                    <Icon name={p.graphOn ? "eye-off" : "eye"} />
                  </button>
                </div>
              </div>
              <div
                className="home-canvas"
                data-graph={p.graphOn}
                data-view={p.graphOn ? p.view : "summary"}
              >
                {p.graphOn && p.view === "graph" ? (
                  <DependencyMap
                    concepts={concepts}
                    select={p.openTopic}
                    clusters={clusters}
                    muted={muted}
                    initialZoom={concepts.length > 7 ? 75 : 100}
                    title={t("Bilgi grafiğin")}
                  />
                ) : p.graphOn ? (
                  <div className="home-list">
                    <RelationList
                      concepts={concepts}
                      courses={courses}
                      select={p.openTopic}
                      visible={(c) => matches(c, courses, query)}
                    />
                  </div>
                ) : (
                  <div className="home-summary" role="status">
                    <strong>
                      {counted(courses.length, "ders")} · {counted(concepts.length, "kavram")} ·{" "}
                      {counted(records, "kayıt")}
                    </strong>
                    <ul>
                      {counts.map(([status, n]) => (
                        <li key={status}>
                          <StateIcon state={status} size={14} />
                          {n} {states[status]?.toLocaleLowerCase(getUILanguage())}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
