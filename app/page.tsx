"use client";
import { DependencyMap } from "./DependencyMap";
import { ExampleLab } from "./ExampleLab";
import { Preferences, providers } from "./Preferences";
import { CourseIllustration, LessonPath } from "./workspace";
import { graph, identity, similarityCandidates } from "./graph.mjs";
import { useState, useEffect, useMemo } from "react";
import {
  lesson,
  material,
  start,
  submit,
  resume,
  requestHelp,
  openEvidence,
  reviewPrerequisite,
  returnToQuestion,
  canRetry,
  retry,
} from "./flow.mjs";
import { analysisLesson, analysisMaterial } from "./analysis.mjs";
const demos = [
  { name: "Python listelerini okumak", text: material, nodes: lesson },
  {
    name: "Satış verilerini okumak",
    text: analysisMaterial,
    nodes: analysisLesson,
  },
];
type Topic = (typeof lesson)[number] & {
  status: string;
  recall?: boolean;
  priorGoal?: string;
  repeatedMeasure?: boolean;
};
type Attempt = {
  id: string;
  phase: string;
  prompt?: string;
  answer: string;
  reason: string;
  confidence: number;
  help: boolean;
  support?: string;
  feedback?: string;
  correct: boolean | null;
  time: number;
};
type Course = {
  ordinal?: number;
  phase?: string;
  index?: number;
  draft?: { answer: string; reason: string; confidence: number };
  goal: string;
  source: string;
  nodes: Topic[];
  attempts: Attempt[];
};
type Session = Course & {
  singlePractice?: boolean;
  returnPoint?: { index: number };
  model: string;
  phase: string;
  index: number;
  help: boolean;
  support?: string;
  feedback?: string;
  history: Course[];
};
declare global {
  interface Window {
    learning: {
      feedback(model: string, data: Record<string, string>): Promise<string>;
      readiness(): Promise<Record<string, boolean>>;
      setKey(model: string, value: string): Promise<boolean>;
      load(): Promise<Session | null>;
      draft(draft: Course["draft"]): void;
      save(s: Session): Promise<void>;
      onLessonProgress(callback: (titles: string[]) => void): () => void;
      generate(m: string, g: string, t: string): Promise<Topic[]>;
      similarity(
        items: { title: string; quote: string }[],
      ): Promise<SimilarityMatch[]>;
    };
  }
}
const advice: Record<string, string> = {
  calculation:
    "Yöntemin doğru olabilir. Ara sonuçları ayrı ayrı hesaplayıp son adımı kontrol et.",
  concept:
    "Gerekçendeki kuralı aşağıdaki alıntıyla karşılaştır. Hangi koşulu farklı yorumladın?",
  uncertain:
    "Tahminini bir kenara bırak. Örneğin ilk adımını kendi soruna uygula.",
  unclear:
    "Hangi adımın zor geldiğini ayıramadım. Önce verilenleri ve aradığını yaz.",
};
const aids: Record<string, string> = {
  source: "Kaynak",
  hint: "İpucu",
  example: "Çözümlü örnek",
  reflect: "Gerekçeyi gözden geçirme",
};
const labels: Record<string, string> = {
  review: "Ön koşul tekrarı",
  measure: "Ön değerlendirme",
  predict: "Tahmin",
  teach: "Uygulama",
  ready: "Ders tamamlandı",
  practice: "Bağımsız çalışma",
  done: "Oturum özeti",
};
const states: Record<string, string> = {
  gray: "Bekliyor",
  recalled: "Hatırlandı",
  blue: "Öğreniliyor",
  yellow: "Tekrar gerekli",
  green: "Uygulandı",
  purple: "Bağımsız çözüldü",
};
type Concept = {
  topic: Topic;
  incoming: number[];
  outgoing: number[];
  entries: { topic: Topic; courseIndex: number; attempts: Attempt[] }[];
};
type SimilarityMatch = {
  index: number;
  method: "nl-sentence" | "nl-word" | "lexical";
};
function KnowledgeMap({
  session,
  focus,
  select,
}: {
  session: Session;
  focus: Topic;
  select: (x: Topic | null) => void;
}) {
  const [query, search] = useState("");
  const courses = useMemo(
    () =>
      [...session.history, session].sort(
        (a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0),
      ),
    [session],
  );
  const concepts: Concept[] = useMemo(() => graph(courses), [courses]);
  const current = concepts.find((x) => identity(x.topic) === identity(focus))!;
  const candidates: Topic[] = useMemo(
    () => similarityCandidates(concepts, current),
    [concepts, current],
  );
  const [suggestions, setSuggestions] = useState<{
    candidates: Topic[];
    matches: SimilarityMatch[] | null;
  }>();
  useEffect(() => {
    if (candidates.length < 2 || !window.learning?.similarity) return;
    let active = true;
    window.learning
      .similarity(candidates.map(({ title, quote }) => ({ title, quote })))
      .then((matches) => {
        if (active) setSuggestions({ candidates, matches });
      })
      .catch(() => {
        if (active) setSuggestions({ candidates, matches: null });
      });
    return () => {
      active = false;
    };
  }, [candidates]);
  const matches =
    suggestions?.candidates === candidates ? suggestions.matches : undefined;
  const filtered = concepts.filter((c) =>
    [c.topic.title, ...c.entries.map((e) => courses[e.courseIndex].goal)].some(
      (v) =>
        v
          .toLocaleLowerCase("tr")
          .includes(query.trim().toLocaleLowerCase("tr")),
    ),
  );
  function neighbors(ids: number[], label: string) {
    return (
      <div className="relations">
        <small>{label}</small>
        {ids.length ? (
          ids.map((i) => (
            <button key={i} onClick={() => select(concepts[i].topic)}>
              {concepts[i].topic.title}
            </button>
          ))
        ) : (
          <em>Bağlantı yok</em>
        )}
      </div>
    );
  }
  return (
    <main className="map">
      <aside>
        <button onClick={() => select(null)}>← Oturuma dön</button>
        <h2>Bilgi haritam</h2>
        <p>
          {courses.length} ders · {concepts.length} kavram
        </p>
        <input
          type="search"
          aria-label="Kavram veya hedef ara"
          placeholder="Kavram veya hedef ara"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <nav aria-label="Kavramlar">
          {filtered.map((c) => (
            <button
              key={identity(c.topic)}
              aria-pressed={c === current}
              onClick={() => select(c.topic)}
            >
              {c.topic.title}
              <em>
                {new Set(c.entries.map((e) => e.courseIndex)).size} ders ·{" "}
                {c.entries.reduce((sum, e) => sum + e.attempts.length, 0)} kayıt
                {c.topic.recall ? " · Hatırlama" : ""}
              </em>
            </button>
          ))}
        </nav>
        {!filtered.length && <p>Eşleşen kavram yok.</p>}
      </aside>
      <section aria-label="Kavram ayrıntıları">
        <DependencyMap
          concepts={concepts}
          current={current}
          select={(topic: Topic) => select(topic)}
        />
        <h2 className="selected-topic" aria-live="polite">
          {focus.title}
        </h2>
        {(current.incoming.length > 0 || current.outgoing.length > 0) && (
          <details className="topic-links">
            <summary>
              Doğrudan bağlantılar (
              {current.incoming.length + current.outgoing.length})
            </summary>
            {neighbors(current.incoming, "Ön koşullar")}
            {neighbors(current.outgoing, "Sonraki konular")}
          </details>
        )}
        <small>Kaynak alıntısı</small>
        <blockquote>{focus.quote}</blockquote>
        {matches !== undefined && (
          <div className="relations" aria-label="Benzer kavram önerileri">
            <small>Benzer kavram önerileri</small>
            {matches === null ? (
              <em>Öneriler yüklenemedi.</em>
            ) : matches.length ? (
              matches.map(({ index, method }) => (
                <button key={index} onClick={() => select(candidates[index])}>
                  {candidates[index].title}
                  {" · "}
                  {method === "lexical"
                    ? "Sözcük örtüşmesi"
                    : "Anlam benzerliği"}
                </button>
              ))
            ) : (
              <em>Benzer kavram bulunamadı.</em>
            )}
          </div>
        )}
        {[...current.entries]
          .reverse()
          .map(({ topic, courseIndex, attempts }) => {
            const course = courses[courseIndex],
              pos = course.source.indexOf(topic.quote);
            const questions: Record<string, string> = {
              measure: topic.measure,
              teach: topic.question,
              practice: topic.practice,
              predict: topic.predict,
            };
            return (
              <article key={courseIndex + ":" + topic.id}>
                <h3>
                  {courseIndex + 1} · {course.goal}
                </h3>
                <div className="evidence-status">
                  <b className={topic.status} />
                  {states[topic.status]}
                </div>
                <details>
                  <summary>Kaynağın tamamı</summary>
                  {pos < 0 ? (
                    course.source
                  ) : (
                    <>
                      {course.source.slice(0, pos)}
                      <mark>{topic.quote}</mark>
                      {course.source.slice(pos + topic.quote.length)}
                    </>
                  )}
                </details>
                {!attempts.length && <p>Henüz yanıt yok.</p>}
                {attempts.map((a, j) => (
                  <div className="evidence" key={j}>
                    <small>
                      {labels[a.phase]} ·{" "}
                      {a.help
                        ? aids[a.support || ""] || "Yardımlı"
                        : "Yardımsız"}{" "}
                      · %{a.confidence}
                    </small>
                    <p>{a.prompt ?? questions[a.phase]}</p>
                    <strong>{a.answer}</strong>{" "}
                    {a.correct === null
                      ? ""
                      : a.correct
                        ? "✓ Doğru"
                        : "× Yanlış"}
                    {a.reason && <p>“{a.reason}”</p>}
                    <time>{new Date(a.time).toLocaleString("tr-TR")}</time>
                  </div>
                ))}
              </article>
            );
          })}
      </section>
    </main>
  );
}

export default function Home() {
  const [s, set] = useState<Session | null>(null),
    [model, M] = useState("Yerel"),
    [demo, D] = useState(0),
    [formulaGoal, FG] = useState("Satıştan kâr hesaplamak"),
    [formulaText, FT] = useState("Gelir = fiyat × adet\nKâr = Gelir - gider"),
    [settings, showSettings] = useState(false),
    [progress, setProgress] = useState<string[] | null>(null),
    [goal, G] = useState("Python listelerini okumak"),
    [source, S] = useState(material),
    [ready, setReady] = useState<Record<string, boolean> | null>(null),
    [setup, U] = useState(false),
    [busy, B] = useState(true),
    [error, E] = useState(""),
    [focus, F] = useState<Topic | null>(null),
    [answer, A] = useState(""),
    [reason, R] = useState(""),
    [confidence, C] = useState(50);
  function restoreDraft(x: Session | null) {
    A(x?.draft?.answer ?? "");
    R(x?.draft?.reason ?? "");
    C(x?.draft?.confidence ?? 50);
  }
  const current = s ? { ...s, draft: { answer, reason, confidence } } : null;
  async function refresh() {
    setReady(null);
    try {
      setReady(await window.learning.readiness());
    } catch {
      setReady({});
    }
  }
  useEffect(() => {
    void refresh();
    window.learning
      .load()
      .then((x) => {
        set(x);
        restoreDraft(x);
        M(x?.model || "Yerel");
      })
      .catch((e) => E(e.message))
      .finally(() => B(false));
  }, []);
  async function save(x: Session) {
    await window.learning.save(x);
    set(x);
  }
  async function chooseModel(id: string) {
    if (current && id !== model) await save({ ...current, model: id });
    M(id);
  }
  async function createLesson(goal: string, source: string) {
    if (model !== "Ollama")
      return window.learning.generate(model, goal, source);
    setProgress([]);
    const unsubscribe = window.learning.onLessonProgress(setProgress);
    try {
      return await window.learning.generate(model, goal, source);
    } finally {
      unsubscribe();
      setProgress(null);
    }
  }
  async function transition(next: Session) {
    await save(next);
    restoreDraft(next);
  }
  async function act(f: () => Promise<void>) {
    B(true);
    E("");
    try {
      await f();
    } catch (e) {
      E(String(e));
    } finally {
      B(false);
    }
  }
  const n = s?.nodes[s.index],
    phase = s?.phase || "",
    editing = setup || !s,
    cloud = model === "OpenAI" || model === "OpenRouter",
    local = model === "Yerel",
    formula = model === "Formula";
  const independent = phase === "practice" && !s?.help;
  const last = s?.attempts.at(-1);
  const reference =
    !local && !formula && !source.trim()
      ? demos.find(
          (d) =>
            d.name.toLocaleLowerCase("tr") ===
            goal.trim().toLocaleLowerCase("tr"),
        )?.text
      : undefined;
  const question =
    n &&
    (
      {
        measure: n.measure,
        predict: n.predict,
        teach: n.question,
        review: n.question,
        practice: n.practice,
      } as Record<string, string>
    )[phase];
  return (
    <>
      <header>
        <strong>
          <i>✳</i> Learning
        </strong>
        <span>Çalışma alanım</span>
        <select
          aria-label="Model"
          disabled={busy}
          value={model}
          onChange={(e) => {
            const id = e.target.value;
            void act(() => chooseModel(id));
          }}
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <button disabled={busy} onClick={() => showSettings(true)}>
          Model ayarları
        </button>
        {s && (
          <button
            disabled={busy}
            onClick={() => {
              U(!setup);
              F(null);
              E("");
            }}
          >
            {setup ? "Derse dön" : "+ Yeni hedef"}
          </button>
        )}
      </header>
      {settings && (
        <Preferences
          model={model}
          ready={ready}
          refresh={refresh}
          choose={chooseModel}
          close={() => showSettings(false)}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {editing ? (
        <main className="intro">
          <aside>
            <small>ÖĞRENME ATÖLYESİ</small>
            <h1>
              Bugün ne <br />
              öğrenelim?
            </h1>
            <p>
              Bir hedef seç. Öğrenme yolun, verdiğin yanıtlara göre şekillensin.
            </p>
            <CourseIllustration />
            <div className="intro-guide">
              <strong>Nasıl ilerleyeceksin?</strong>
              <ol>
                <li>Bildiklerini kısa sorularla göster.</li>
                <li>Eksiklerini örneklerle tamamla.</li>
                <li>Yeni bir soruyu kendi başına çöz.</li>
              </ol>
            </div>
          </aside>
          <section>
            <div className="intro-title">
              <h2>{local ? "Örnek ders" : "Yeni ders"}</h2>
              {local && <span>Çevrimdışı</span>}
            </div>
            <label>
              Hedef
              {local ? (
                <select
                  aria-label="Örnek hedef"
                  value={demo}
                  onChange={(e) => D(Number(e.target.value))}
                >
                  {demos.map((item, i) => (
                    <option key={i} value={i}>
                      {item.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={formula ? formulaGoal : goal}
                  readOnly={local}
                  onChange={(e) => (formula ? FG : G)(e.target.value)}
                />
              )}
              {model === "Apple" && <small>{goal.length}/200 karakter</small>}
            </label>
            <label>
              Kaynak metin
              <textarea
                rows={local ? 5 : 7}
                value={
                  local ? demos[demo].text : formula ? formulaText : source
                }
                readOnly={local}
                onChange={(e) => (formula ? FT : S)(e.target.value)}
              />
              {!local &&
                !formula &&
                !source.trim() &&
                (reference ? (
                  <details>
                    <summary>Yerleşik kaynak kullanılacak · {goal}</summary>
                    {reference}
                  </details>
                ) : (
                  <small>
                    Bu hedef için kayıtlı kaynak yok. İlgili metni ekle.
                  </small>
                ))}
              {model === "Apple" && (
                <small>{source.length}/4000 karakter</small>
              )}
            </label>
            {!local && (
              <div className="file-import">
                <label>
                  Metin dosyası aç (.txt, .md)
                  <input
                    type="file"
                    accept=".txt,.md,text/plain,text/markdown"
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file)
                        act(async () => {
                          if (
                            file.size > 96000 ||
                            !/[.](txt|md)$/i.test(file.name)
                          )
                            throw Error(
                              "En çok 96 KB boyutunda TXT veya Markdown dosyası seç.",
                            );
                          const text = await file.text();
                          if (!text.trim() || text.includes("\0"))
                            throw Error("Okunabilir bir metin seç.");
                          if (formula) FT(text);
                          else S(text);
                        });
                    }}
                  />
                </label>
              </div>
            )}
            <p>
              {local
                ? "Kendi metninle çalışmak için üst menüden bir model seç."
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
              <div role="status">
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
                {cloud && (
                  <button disabled={busy} onClick={() => showSettings(true)}>
                    {ready?.[model] ? "Anahtarı yönet" : "API anahtarı ekle"}
                  </button>
                )}
                <button disabled={busy || !ready} onClick={refresh}>
                  Yeniden kontrol et
                </button>
              </div>
            )}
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
            {progress && (
              <div className="lesson-stream" aria-live="polite">
                <strong>
                  {progress.length
                    ? "Taslak konular"
                    : "Ollama kaynağı inceliyor…"}
                </strong>
                <ol>
                  {progress.map((title, i) => (
                    <li key={i}>{title}</li>
                  ))}
                </ol>
                <em>
                  Ders açılmadan önce alıntılar kaynak metinle
                  karşılaştırılacak.
                </em>
              </div>
            )}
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
              onClick={() =>
                act(async () => {
                  const g = local
                      ? demos[demo].name
                      : formula
                        ? formulaGoal
                        : goal,
                    t = local
                      ? demos[demo].text
                      : formula
                        ? formulaText
                        : (reference ?? source);
                  const nodes = local
                    ? demos[demo].nodes
                    : await createLesson(g, t);
                  await save(start(g, t, nodes, model, current) as Session);

                  U(false);
                  F(null);
                  A("");
                  R("");
                  C(50);
                })
              }
            >
              {busy ? "Hazırlanıyor…" : "Derse başla →"}
            </button>
          </section>
        </main>
      ) : (
        s &&
        n &&
        (focus ? (
          <KnowledgeMap session={s} focus={focus} select={F} />
        ) : (
          <main className="lesson-view">
            <aside>
              {independent ? (
                <div className="practice-rail">
                  <small>BAĞIMSIZ ÇALIŞMA</small>
                  <h2>Sıra sende</h2>
                  <p>
                    Önce kendi yöntemini dene. Konu adlarını ve kaynakları
                    çözümden sonra görebilirsin.
                  </p>
                  <ol>
                    {s.nodes.map((node, i) => {
                      if (s.singlePractice && i !== s.index) return null;
                      const prev = s.attempts.findLast(
                        (a) => a.id === node.id && a.phase === "practice",
                      );
                      return (
                        <li
                          key={node.id}
                          aria-current={i === s.index ? "step" : undefined}
                        >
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
                <>
                  <small>{n.recall ? "METİN HATIRLAMA" : "ÖĞRENME YOLU"}</small>
                  <h2>{s.goal}</h2>
                  <button className="map-link" onClick={() => F(n)}>
                    Bilgi haritam ↗
                  </button>
                  {s.nodes.map((x, i) => (
                    <button
                      className={"node " + (i === s.index ? "current" : "")}
                      key={x.id}
                      onClick={() => F(x)}
                    >
                      <b className={x.status} />
                      <div>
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
                      </div>
                    </button>
                  ))}
                  <p>
                    {s.attempts.length} kayıt · {s.history.length + 1} ders
                  </p>
                </>
              )}
              {s.history.map((h, i) => (
                <details key={h.ordinal ?? i} className="previous">
                  <summary>
                    {(h.ordinal ?? i) + 1} · {h.goal}
                  </summary>
                  {h.phase && h.index !== undefined && h.nodes[h.index] ? (
                    <>
                      <p>
                        {labels[h.phase]}
                        {!independent &&
                          h.phase !== "practice" &&
                          " · " + h.nodes[h.index].title}
                      </p>
                      <button
                        className="resume"
                        disabled={busy}
                        onClick={() =>
                          act(async () => {
                            const next = resume(current, i) as Session;
                            await save(next);
                            restoreDraft(next);
                            F(null);
                          })
                        }
                      >
                        {h.phase === "done"
                          ? "Özeti aç"
                          : "Kaldığım yerden devam et"}
                      </button>
                    </>
                  ) : (
                    <p>Eski kayıt · Yalnızca geçmiş</p>
                  )}
                  {!independent &&
                    h.nodes.map((x) => (
                      <button key={x.id} onClick={() => F(x)}>
                        {x.title}
                      </button>
                    ))}
                </details>
              ))}
            </aside>
            <section>
              <LessonPath phase={phase} />
              <small>
                {s.singlePractice && phase !== "review"
                  ? "Yeni soru"
                  : n.recall && phase === "practice"
                    ? "Hatırlama çalışması"
                    : phase === "practice" && s.help
                      ? "Yardımlı çalışma"
                      : labels[phase]}
                {!s.singlePractice && question && (
                  <>
                    　 /　{1 + s.index} · {s.nodes.length}
                  </>
                )}
              </small>
              {question ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!answer.trim() || busy) return;
                    act(async () => {
                      await transition(submit(s, answer, confidence, reason));
                    });
                  }}
                >
                  {phase === "review" && s.returnPoint && (
                    <div>
                      <p>
                        “{s.nodes[s.returnPoint.index].title}” sorusuna dönmeden
                        önce {n.title} konusunu kontrol edelim.
                      </p>
                      <p>{n.explanation}</p>
                      <button
                        type="button"
                        className="aid"
                        disabled={busy}
                        onClick={() =>
                          act(() => transition(returnToQuestion(s)))
                        }
                      >
                        Asıl soruya dön
                      </button>
                    </div>
                  )}
                  {phase === "predict" && n.repeatedMeasure && (
                    <p>
                      Bu soruyu daha önce gördün. Şimdi konuyu uygulayarak
                      kontrol edelim.
                    </p>
                  )}
                  {phase === "predict" &&
                    !n.repeatedMeasure &&
                    s.attempts.some(
                      (a) =>
                        a.id === n.id && a.phase === "measure" && a.correct,
                    ) && (
                      <p>
                        İlk yanıtın doğruydu. Emin olmadığın bu adımı yeni bir
                        soruyla pekiştirelim.
                      </p>
                    )}
                  {phase === "teach" && (
                    <>
                      <p>{n.explanation}</p>
                      {demos.some(
                        (d) =>
                          d.text === s.source &&
                          d.nodes.some(
                            (x) => x.id === n.id && x.quote === n.quote,
                          ),
                      ) && (
                        <ExampleLab
                          id={
                            s.source === analysisMaterial &&
                            n.id === "py.lookup"
                              ? "sales.lookup"
                              : n.id
                          }
                        />
                      )}
                    </>
                  )}
                  {phase === "measure" && n.priorGoal && (
                    <p>
                      “{n.priorGoal}” dersinde bunu bağımsız çözdün. Yeni bir
                      örnekle kontrol edelim.
                    </p>
                  )}
                  <h2>{question}</h2>
                  {s.help && s.support !== "source" && (
                    <blockquote>
                      {s.support === "reflect" ? (
                        <>
                          “{s.attempts.at(-1)?.reason}”
                          <br />
                          Bu adımı kaynakla karşılaştır. Hangi varsayımını
                          değiştirirdin?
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
                  )}
                  {s.help &&
                    last?.id === n.id &&
                    last.phase === phase &&
                    last.correct === false &&
                    last.reason.trim() &&
                    (last.feedback ? (
                      <p>
                        {advice[last.feedback]}{" "}
                        {last.feedback === "concept" && <q>{n.quote}</q>}
                      </p>
                    ) : (
                      [
                        "Claude",
                        "Codex",
                        "OpenAI",
                        "OpenRouter",
                        "Ollama",
                      ].includes(model) &&
                      ready?.[model] && (
                        <div>
                          <small>
                            Son yanıt, gerekçe, soru ve alıntı{" "}
                            {model === "Ollama"
                              ? "bu Mac’te işlenir"
                              : model + " hizmetine gönderilir"}
                            .
                          </small>
                          <button
                            type="button"
                            className="aid"
                            disabled={busy}
                            onClick={() =>
                              act(async () => {
                                const feedback = await window.learning.feedback(
                                  model,
                                  {
                                    quote: n.quote,
                                    question,
                                    answer: last.answer,
                                    reason: last.reason,
                                  },
                                );
                                await save({
                                  ...current!,
                                  attempts: [
                                    ...s.attempts.slice(0, -1),
                                    { ...last, feedback },
                                  ],
                                });
                              })
                            }
                          >
                            Gerekçemi incele
                          </button>
                        </div>
                      )
                    ))}
                  <input
                    aria-label="Yanıt"
                    placeholder="Kısa yanıtın"
                    value={answer}
                    disabled={busy}
                    onChange={(e) => {
                      const answer = e.target.value;
                      A(answer);
                      window.learning.draft({ answer, reason, confidence });
                    }}
                  />
                  <label>
                    Nasıl düşündün?
                    <textarea
                      rows={2}
                      value={reason}
                      disabled={busy}
                      onChange={(e) => {
                        const reason = e.target.value;
                        R(reason);
                        window.learning.draft({ answer, reason, confidence });
                      }}
                      placeholder="Aklından geçenleri yaz…"
                    />
                  </label>
                  <label>
                    Eminlik · %{confidence}
                    <input
                      type="range"
                      value={confidence}
                      disabled={busy}
                      onChange={(e) => {
                        const confidence = +e.target.value;
                        C(confidence);
                        window.learning.draft({ answer, reason, confidence });
                      }}
                    />
                  </label>
                  <button disabled={busy || !answer.trim()} className="primary">
                    {phase === "predict" ? "Açıklamayı gör" : "Yanıtla →"}
                  </button>
                  {s.help &&
                    (phase === "teach" || phase === "practice") &&
                    s.nodes
                      .filter((x) => n.requires.includes(x.id) && !x.recall)
                      .map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          className="aid"
                          disabled={busy}
                          onClick={() =>
                            act(() =>
                              transition(reviewPrerequisite(current, x.id)),
                            )
                          }
                        >
                          Ön koşulu çalış · {x.title}
                        </button>
                      ))}
                  {phase === "practice" && s.support !== "example" && (
                    <button
                      type="button"
                      className="aid"
                      disabled={busy}
                      onClick={() => act(() => save(requestHelp(current)))}
                    >
                      {s.help && s.support !== "source"
                        ? "Çözümlü örneği göster"
                        : "İpucu al"}
                    </button>
                  )}
                  {phase === "practice" && !s.help && (
                    <p>
                      İpucu alırsan veya kaynağı açarsan çözümün yardımlı
                      kaydedilir.
                    </p>
                  )}
                  {independent ? (
                    <button
                      type="button"
                      className="show-source"
                      disabled={busy}
                      onClick={() => act(() => save(openEvidence(current)))}
                    >
                      Kaynağı aç · Yardımlı çözüm
                    </button>
                  ) : (
                    <details
                      open={s.support === "source"}
                      key={phase + s.index}
                    >
                      <summary>Kaynak bölümünü göster</summary>
                      {n.quote}
                    </details>
                  )}
                </form>
              ) : (
                <>
                  <h2>{labels[phase]}</h2>
                  {phase === "ready" ? (
                    <p>
                      Şimdi aynı konuları farklı sorularla dene. Önce kendi
                      başına çöz, ihtiyacın olursa ipucu iste.
                    </p>
                  ) : (
                    <p>
                      Yanıtlarını ve kaynaklarını görmek için öğrenme yolundan
                      bir konu seç.
                    </p>
                  )}
                  {phase === "done" && (
                    <ul className="results">
                      {s.nodes.map((node, i) => {
                        const last = s.attempts.findLast(
                          (a) => a.id === node.id && a.phase === "practice",
                        );
                        return (
                          <li key={node.id}>
                            <div>
                              <strong>{node.title}</strong>
                              <em>
                                {last?.help
                                  ? "Yardımla çözüldü"
                                  : states[node.status]}
                              </em>
                            </div>
                            {canRetry(s, i) && (
                              <button
                                disabled={busy}
                                onClick={() =>
                                  act(async () => {
                                    await save(retry(s, i));
                                    restoreDraft(null);
                                  })
                                }
                              >
                                Yeni soruyla dene
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {phase === "ready" ? (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => act(() => save(submit(s, "", 0, "")))}
                    >
                      Yeni sorularla çalış →
                    </button>
                  ) : (
                    <button className="primary" onClick={() => U(true)}>
                      Yeni hedef seç
                    </button>
                  )}
                </>
              )}
            </section>
          </main>
        ))
      )}
    </>
  );
}
