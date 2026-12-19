import { displayGoal, counted, t, getUILanguage, percent } from "./ui-i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { label as languageLabel } from "./Languages";
import { DependencyMap, Legend, type Place } from "./DependencyMap";
import { graph, identity, similarityCandidates } from "./graph.mjs";
import {
  aids,
  clustersOf,
  labels,
  matches,
  questionFor,
  sortedCourses,
  states,
  type Concept,
  type Course,
  type Session,
  type SimilarityMatch,
  type Topic,
} from "./model";
import { StateIcon } from "./Plan";
import { Icon } from "./workspace";

export function Segmented({
  value,
  set,
  label,
}: {
  value: "graph" | "list";
  set: (v: "graph" | "list") => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {(
        [
          ["graph", t("Graf"), "graph"],
          ["list", t("Liste"), "list"],
        ] as const
      ).map(([id, name, icon]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => set(id)}
        >
          <Icon name={icon} size={14} />
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
}

export function RelationList({
  concepts,
  courses,
  current,
  select,
  visible,
}: {
  concepts: Concept[];
  courses: Course[];
  current?: Concept;
  select: (t: Topic) => void;
  visible?: (c: Concept) => boolean;
}) {
  return (
    <div className="relation-list" aria-label={t("Kavram listesi")}>
      {courses.map((course, ci) => {
        const rows = concepts
          .map((c, i) => ({ c, i }))
          .filter(
            ({ c }) =>
              c.entries.some((e) => e.courseIndex === ci) &&
              (!visible || visible(c)),
          );
        if (!rows.length) return null;
        return (
          <details className="folder" key={ci} open>
            <summary>
              <Icon name="chevron-right" className="folder-chevron" />
              <span className="folder-name">
                {ci + 1} · {displayGoal(course)}
              </span>
              <em>{counted(rows.length, "kavram")}</em>
            </summary>
            <ul>
              {rows.map(({ c, i }) => (
                <li key={i} data-current={c === current || undefined}>
                  <details className="relation-row">
                    <summary>
                      <StateIcon state={c.topic.status} />
                      <span className="relation-title">{c.topic.title}</span>
                      <span className="relation-marks">
                        <span title={t("Ön koşul")}>
                          <Icon name="arrow-left" size={12} />
                          <span className="visually-hidden">{t("Ön koşul")} </span>
                          {c.incoming.length}
                        </span>
                        <span title={t("Sonraki konu")}>
                          <Icon name="arrow-right" size={12} />
                          <span className="visually-hidden">{t("Sonraki konu")} </span>
                          {c.outgoing.length}
                        </span>
                      </span>
                    </summary>
                    <div className="relation-body">
                      {c.incoming.length > 0 && (
                        <p>
                          <small>{t("Ön koşullar")}</small>
                          {c.incoming.map((j) => (
                            <button
                              key={j}
                              onClick={() => select(concepts[j].topic)}
                            >
                              <Icon name="arrow-left" size={12} />
                              {concepts[j].topic.title}
                            </button>
                          ))}
                        </p>
                      )}
                      {c.outgoing.length > 0 && (
                        <p>
                          <small>{t("Sonraki konular")}</small>
                          {c.outgoing.map((j) => (
                            <button
                              key={j}
                              onClick={() => select(concepts[j].topic)}
                            >
                              <Icon name="arrow-right" size={12} />
                              {concepts[j].topic.title}
                            </button>
                          ))}
                        </p>
                      )}
                      {!c.incoming.length && !c.outgoing.length && (
                        <p className="empty-note">{t("Bağlantı yok")}</p>
                      )}
                      <button
                        className="row-open quiet"
                        onClick={() => select(c.topic)}
                      >
                        {t("Ayrıntıları göster")}
                      </button>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

const cardWidth = 380;

export function KnowledgeMap({
  session,
  focus,
  select,
  lead,
  view,
  setView,
  wide,
}: {
  session: Session;
  focus: Topic;
  select: (x: Topic | null) => void;
  lead: React.ReactNode;
  view: "graph" | "list";
  setView: (v: "graph" | "list") => void;
  wide: boolean;
}) {
  const [query, search] = useState("");
  const courses = useMemo(() => sortedCourses(session), [session]);
  const concepts: Concept[] = useMemo(() => graph(courses), [courses]);
  const clusters = useMemo(
    () => clustersOf(concepts, courses),
    [concepts, courses, getUILanguage()],
  );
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
  const similar =
    suggestions?.candidates === candidates ? suggestions.matches : undefined;
  const filtered = concepts.filter((c) => matches(c, courses, query));
  const muted = useMemo(
    () =>
      new Set(
        concepts.flatMap((c, i) => (matches(c, courses, query) ? [] : [i])),
      ),
    [concepts, courses, query, getUILanguage()],
  );
  const lessons = new Set(current.entries.map((e) => e.courseIndex)).size;
  const records = current.entries.reduce(
    (sum, e) => sum + e.attempts.length,
    0,
  );

  const canvas = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0, card: 0 });
  const onPlace = useCallback((p: Place | null) => setPlace(p), []);
  useEffect(() => {
    if (!canvas.current) return;
    const measure = () =>
      setBox({
        w: canvas.current?.clientWidth ?? 0,
        h: canvas.current?.clientHeight ?? 0,
        card: card.current?.offsetHeight ?? 0,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas.current);
    if (card.current) observer.observe(card.current);
    return () => observer.disconnect();
  }, [wide, view]);
  const centre = place ? place.y + place.height / 2 : 0;
  const top =
    wide && view === "graph" && place
      ? Math.max(12, Math.min(centre - 40, box.h - box.card - 12))
      : 12;
  const link =
    wide &&
    view === "graph" &&
    place &&
    centre > top + 16 &&
    centre < top + box.card - 16 &&
    place.x + place.width < box.w - cardWidth - 24
      ? {
          left: place.x + place.width,
          top: centre,
          width: box.w - cardWidth - 12 - (place.x + place.width),
        }
      : null;

  function neighbors(ids: number[], label: string) {
    return (
      <div className="relations">
        <small>{label}</small>
        {ids.length ? (
          ids.map((i) => (
            <button key={i} onClick={() => select(concepts[i].topic)}>
              <StateIcon state={concepts[i].topic.status} size={14} />
              {concepts[i].topic.title}
            </button>
          ))
        ) : (
          <em>{t("Bağlantı yok")}</em>
        )}
      </div>
    );
  }

  return (
    <main className="view map" data-wide={wide}>
      <header className="view-bar">
        {lead}
        <button className="back-button" onClick={() => select(null)}>
          <Icon name="arrow-left" />
          {t("Oturuma dön")}
        </button>
        <div className="view-title">
          <h1>{t("Bilgi haritam")}</h1>
          <p>
            {counted(courses.length, "ders")} · {counted(concepts.length, "kavram")}
          </p>
        </div>
        <Segmented value={view} set={setView} label={t("Harita görünümü")} />
      </header>
      <div className="map-body">
        <div className="map-concepts float-card">
          <label className="field-search">
            <Icon name="search" size={14} />
            <input
              type="search"
              aria-label={t("Kavram veya hedef ara")}
              placeholder={t("Kavram veya hedef ara")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <nav aria-label={t("Kavramlar")}>
            {filtered.map((c) => (
              <button
                key={identity(c.topic)}
                aria-pressed={c === current}
                onClick={() => select(c.topic)}
              >
                <StateIcon state={c.topic.status} />
                <span>
                  {c.topic.title}
                  <em>
                    {counted(new Set(c.entries.map((e) => e.courseIndex)).size, "ders")} ·{" "}
                    {counted(c.entries.reduce((sum, e) => sum + e.attempts.length, 0), "kayıt")}
                    {c.topic.recall ? t(" · Hatırlama") : ""}
                  </em>
                </span>
              </button>
            ))}
          </nav>
          {!filtered.length && (
            <p className="empty-note">{t("Eşleşen kavram yok.")}</p>
          )}
        </div>
        <div className="map-canvas" ref={canvas} data-view={view}>
          {view === "graph" ? (
            <>
              <DependencyMap
                concepts={concepts}
                current={current}
                select={(topic: Topic) => select(topic)}
                clusters={clusters}
                muted={muted}
                onPlace={onPlace}
              />
              <Legend />
            </>
          ) : (
            <RelationList
              concepts={concepts}
              courses={courses}
              current={current}
              select={(t) => select(t)}
              visible={(c) => matches(c, courses, query)}
            />
          )}
          {link && (
            <span
              className="map-link-line"
              aria-hidden="true"
              style={{ left: link.left, top: link.top, width: link.width }}
            />
          )}
          <div
            className="map-inspector float-card"
            ref={card}
            style={wide ? { top } : undefined}
          >
            <div className="inspector-head">
              <h2 className="selected-topic" aria-live="polite">
                {focus.title}
              </h2>
              <p>
                <span className="evidence-status">
                  <StateIcon state={current.topic.status} size={14} />
                  {states[current.topic.status]}
                </span>
                {counted(lessons, "ders")} · {counted(records, "kayıt")}
              </p>
            </div>
            {(current.incoming.length > 0 || current.outgoing.length > 0) && (
              <details className="topic-links">
                <summary>
                  {t("Doğrudan bağlantılar (")}
                  {current.incoming.length + current.outgoing.length})
                </summary>
                {neighbors(current.incoming, t("Ön koşullar"))}
                {neighbors(current.outgoing, t("Sonraki konular"))}
              </details>
            )}
            <div className="inspector-quote">
              <small>{t("Kaynak alıntısı")}</small>
              <blockquote>{focus.quote}</blockquote>
            </div>
            {similar !== undefined && (
              <div className="relations" aria-label={t("Benzer kavram önerileri")}>
                <small>{t("Benzer kavram önerileri")}</small>
                {similar === null ? (
                  <em>{t("Öneriler yüklenemedi.")}</em>
                ) : similar.length ? (
                  similar.map(({ index, method }) => (
                    <button
                      key={index}
                      onClick={() => select(candidates[index])}
                    >
                      <StateIcon state={candidates[index].status} size={14} />
                      {candidates[index].title}
                      {" · "}
                      {method === "lexical"
                        ? t("Sözcük örtüşmesi")
                        : t("Anlam benzerliği")}
                    </button>
                  ))
                ) : (
                  <em>{t("Benzer kavram bulunamadı.")}</em>
                )}
              </div>
            )}
            {[...current.entries]
              .reverse()
              .map(({ topic, courseIndex, attempts }) => {
                const course = courses[courseIndex],
                  pos = course.source.indexOf(topic.quote);
                return (
                  <article key={courseIndex + ":" + topic.id}>
                    <header>
                      <h3>
                        {courseIndex + 1} · {displayGoal(course)}
                      </h3>
                      <div className="evidence-status">
                        <StateIcon state={topic.status} size={14} />
                        {states[topic.status]}
                      </div>
                    </header>
                    <details>
                      <summary>{t("Kaynağın tamamı")}</summary>
                      {course.generatedSource && <p>{languageLabel(getUILanguage(), "generated")}</p>}
                      <div className="source-text" lang={course.detectedSourceLanguage ?? undefined}>
                        {pos < 0 ? (
                          course.source
                        ) : (
                          <>
                            {course.source.slice(0, pos)}
                            <mark>{topic.quote}</mark>
                            {course.source.slice(pos + topic.quote.length)}
                          </>
                        )}
                      </div>
                    </details>
                    {!attempts.length && (
                      <p className="empty-note">{t("Henüz yanıt yok.")}</p>
                    )}
                    {attempts.map((a, j) => (
                      <div
                        className="evidence"
                        key={j}
                        data-result={
                          a.correct === null ? "none" : a.correct ? "yes" : "no"
                        }
                        data-help={a.help}
                      >
                        <small>
                          {labels[a.phase]} ·{" "}
                          {a.help
                            ? aids[a.support || ""] || t("Yardımlı")
                            : t("Yardımsız")}{" "}
                          · {percent(a.confidence)}
                        </small>
                        <p>
                          {a.prompt ??
                            (a.phase === "review"
                              ? undefined
                              : questionFor(topic, a.phase))}
                        </p>
                        <div className="evidence-answer">
                          {a.correct !== null && (
                            <span
                              className="pill"
                              data-tone={a.correct ? "green" : "red"}
                            >
                              <Icon
                                name={a.correct ? "circle-check" : "circle-x"}
                                size={12}
                              />
                              {a.correct ? t("Doğru") : t("Yanlış")}
                            </span>
                          )}
                          <strong>{a.answer}</strong>
                        </div>
                        {a.reason && (
                          <p className="evidence-reason">“{a.reason}”</p>
                        )}
                        <time>{new Date(a.time).toLocaleString(getUILanguage())}</time>
                      </div>
                    ))}
                  </article>
                );
              })}
          </div>
        </div>
      </div>
    </main>
  );
}
