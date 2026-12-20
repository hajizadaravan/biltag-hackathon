import { counted, countLabel, courseTitle, getUILanguage, pageReference, percent, searchKey, t, tIn } from "./ui-i18n";
import type { Lang } from "./Languages";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "./workspace";
import { mastery, result } from "./mastery";
import { StateLegend } from "./StateLegend";
import { groupPath } from "./atlas-layout.mjs";
import GraphCanvas from "./AtlasCanvas";
import "./atlas.css";

const views = {
  get map() { return t("Bilgi haritası"); },
  get roadmap() { return t("Yol haritası"); },
  get tree() { return t("Konu ağacı"); },
  get days() { return t("7 günlük plan"); },
};
const viewIcons = {
  map: "waypoints",
  roadmap: "network",
  tree: "list-tree",
  days: "calendar-days",
};
export type AtlasView = keyof typeof views;
// Icon, label and tone for each learning state, from the shared map.
const entry = (m: (typeof mastery)[keyof typeof mastery], label: string) =>
  [m.icon, label, m.tone] as const;
export const states = {
  get untested() { return entry(mastery.untested, t("Kontrol edilmedi")); },
  get active() { return entry(mastery.active, t("Şu an")); },
  get mastered() { return entry(mastery.independent, t("Bağımsız")); },
  get assisted() { return entry(mastery.assisted, t("Yardımla")); },
  get review() { return entry(mastery.review, t("Tekrar")); },
  get misconception() { return entry(mastery.wrong, t("Kavram yanılgısı")); },
};
const legendOrder = ["untested", "active", "assisted", "mastered", "review", "misconception"] as const;
const legendKey = {
  untested: "untested",
  active: "active",
  assisted: "assisted",
  mastered: "independent",
  review: "review",
  misconception: "wrong",
} as const;
export function AtlasLegend({ className }: { className?: string }) {
  return (
    <StateLegend
      className={className}
      label={t("Kavram durumları")}
      items={legendOrder.map((k) => [legendKey[k], states[k][1]])}
    />
  );
}
type Status = Exclude<keyof typeof states, "active">;
type Group = {
  sourceTitle?: string;
  id: string;
  title: string;
  parentId?: string;
  sourcePages: number[];
};
type Concept = Group & {
  requires: string[];
  relatedTo: string[];
  applies: string[];
  description: string;
  sourceQuote: string;
  difficulty: string | number;
  learningObjectives: string[];
  misconceptions: string[];
};
type Attempt = {
  time: number;
  answer: string;
  correct: boolean | null;
  confidence: number;
  reason: string;
};
const actions = { get learn() { return t("Öğren"); }, get practice() { return t("Alıştırma yap"); }, get review() { return t("Tekrar et"); } };
const actionIcons = {
  learn: "book-open",
  practice: "pencil-line",
  review: "refresh",
};
type Action = keyof typeof actions;
type Props = {
  lessonLanguage?: Lang;
  graph: {
    title: string;
    sourceTitle?: string;
    groups: Group[];
    nodes: Concept[];
    edges: { from: string; to: string; type: string; reason: string }[];
  };
  roadmap: {
    path: string[];
    scope?: string[];
    days: { title: string; ids: string[]; description: string }[];
  };
  learner: Record<string, { status: Status; attempts: Attempt[] }>;
  activeId?: string | null;
  onAction: (id: string, action: Action) => void;
  onDay?: (index: number) => void;
  onClose: () => void;
  initialView?: AtlasView;
  initialId?: string;
};
export type Scope = Pick<
  Props,
  "graph" | "learner" | "activeId" | "roadmap"
> & {
  lessonLanguage: Lang;
  groups: Map<string, Group>;
  nodes: Map<string, Concept>;
  selected: Concept;
  inspecting: boolean;
  dismiss: () => void;
  linked: Set<string>;
  choose: (id: string, locate?: boolean) => void;
};
export function Mark({
  status,
  size = 16,
}: {
  status: keyof typeof states;
  size?: number;
}) {
  const [icon, label, tone] = states[status];
  return (
    <span
      className="atlas-mark"
      data-status={status}
      data-tone={tone}
      title={label}
      role="img"
      aria-label={label}
    >
      <Icon name={icon} size={size} />
    </span>
  );
}
function StatePill({ status }: { status: keyof typeof states }) {
  const [icon, label, tone] = states[status];
  return (
    <span className="pill" data-tone={tone}>
      <Icon name={icon} />
      {label}
    </span>
  );
}
export const showStatus = (scope: Scope, id: string) =>
  scope.activeId === id ? "active" : (scope.learner[id]?.status ?? "untested");

function pageRange(pages: number[]) {
  if (!pages.length) return "";
  const lo = Math.min(...pages),
    hi = Math.max(...pages);
  return lo === hi ? String(lo) : lo + "–" + hi;
}

function Row({ scope, id }: { scope: Scope; id: string }) {
  const n = scope.nodes.get(id);
  if (!n) return null;
  const status = showStatus(scope, id);
  return (
    <button
      className="atlas-row"
      data-node={id}
      aria-pressed={scope.inspecting && scope.selected.id === id}
      onClick={() => scope.choose(id, false)}
    >
      <Icon name="file-text" className="atlas-row-icon" />
      <span className="atlas-row-title">{n.title}</span>
      {status !== "untested" && <Mark status={status} />}
      {n.sourcePages?.length > 0 && (
        <small className="num">{pageReference(n.sourcePages)}</small>
      )}
    </button>
  );
}

function Outline({
  scope,
  days,
  onDay,
  locate,
}: {
  scope: Scope;
  days: boolean;
  onDay?: Props["onDay"];
  locate: number;
}) {
  const { graph, groups, roadmap, selected, nodes, learner, activeId } = scope;
  const [closed, setClosed] = useState(new Set<string>());
  const [openDays, setOpenDays] = useState(new Set<number>());
  const list = useRef<HTMLDivElement>(null);
  const plan = useRef<HTMLDivElement>(null);
  const previousLocate = useRef(locate);
  const sections = useMemo(() => {
    const result = new Map<
      string,
      { children: Set<string>; concepts: string[]; total: number }
    >();
    function ensure(id: string) {
      if (!result.has(id))
        result.set(id, { children: new Set(), concepts: [], total: 0 });
      return result.get(id)!;
    }
    for (const node of graph.nodes) {
      let key = "";
      for (const group of groupPath(groups, node.parentId)) {
        ensure(key).children.add(group.id);
        ensure(group.id).total++;
        key = group.id;
      }
      ensure(key).concepts.push(node.id);
    }
    return result;
  }, [graph, groups]);
  const lectureOrder = useMemo(
    () =>
      new Map(
        graph.groups.filter((g) => !g.parentId).map((g, i) => [g.id, i + 1]),
      ),
    [graph],
  );
  useLayoutEffect(() => {
    const navigated = previousLocate.current !== locate;
    previousLocate.current = locate;
    if (!scope.inspecting) return;
    if (days) {
      if (!navigated) return;
      const day = roadmap.days.findIndex((d) => d.ids.includes(selected.id));
      if (day >= 0 && !openDays.has(day))
        setOpenDays((prev) => new Set(prev).add(day));
      const frame = requestAnimationFrame(() =>
        plan.current
          ?.querySelector('[aria-pressed="true"]')
          ?.scrollIntoView({ block: "nearest" }),
      );
      return () => cancelAnimationFrame(frame);
    }
    setClosed((prev) => {
      const next = new Set(prev);
      for (const group of groupPath(groups, selected.parentId))
        next.delete(group.id);
      return next;
    });
    const frame = requestAnimationFrame(() =>
      list.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ block: "nearest" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [locate, days, groups, scope.inspecting, selected.parentId, selected.id]);
  function tree(key: string, trail: string[] = []) {
    const section = sections.get(key);
    if (!section) return null;
    return (
      <ul>
        {Array.from(section.children, (id) =>
          trail.includes(id) ? null : (
            <li key={id}>
              <button
                className="atlas-branch"
                data-depth={trail.length}
                aria-expanded={!closed.has(id)}
                onClick={() => {
                  const next = new Set(closed);
                  if (!next.delete(id)) next.add(id);
                  setClosed(next);
                }}
              >
                <Icon name="chevron-right" className="atlas-toggle" />
                <Icon
                  name={trail.length ? "folder" : "book-open"}
                  className="atlas-row-icon"
                />
                <span className="atlas-row-title">{groups.get(id)?.title}</span>
                <small className="num">{sections.get(id)?.total}</small>
              </button>
              {!closed.has(id) && tree(id, [...trail, id])}
            </li>
          ),
        )}
        {section.concepts.map((id) => (
          <li key={id}>
            <Row scope={scope} id={id} />
          </li>
        ))}
      </ul>
    );
  }
  if (days) {
    const current = roadmap.days.findIndex((d) => d.ids.includes(activeId));
    // One primary start: the current day, or the first day with open concepts.
    const next =
      current >= 0
        ? current
        : roadmap.days.findIndex(
            (d) => d.ids.length && d.ids.some((id) => learner[id]?.status !== "mastered"),
          );
    const columns = onDay ? 6 : 5;
    return (
      <div ref={plan} className="atlas-days">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>
                  <Icon name="hash" />
                  {t("Gün")}
                </th>
                <th>
                  <Icon name="book-open" />
                  {t("Bölümler")}
                </th>
                <th>
                  <Icon name="file-text" />
                  {t("Sayfalar")}
                </th>
                <th>
                  <Icon name="list-checks" />
                  {t("Kavramlar")}
                </th>
                <th>
                  <Icon name="circle-dashed" />
                  {t("Durum")}
                </th>
                {onDay && (
                  <th>
                    <span className="visually-hidden">{t("Başla")}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {roadmap.days.map(({ ids, title, description }, i) => {
                const text =
                  i === 4 && ids.length
                    ? description.replace(
                        /\s*(?:Bu hissədə açıq mövzu qalmayıb|Bu bölümde çalışılacak konu kalmadı|You have completed this section)\.$/u,
                        "",
                      )
                    : description;
                // The lecture list moves into its own column.
                const parsed = /^(?:Bölmələr|Sections|Bölümler) · ([\d, ]+)\.\s*/u.exec(text);
                const lectures = parsed
                  ? parsed[1]
                  : [
                      ...new Set(
                        ids
                          .map((id) =>
                            lectureOrder.get(
                              groupPath(groups, nodes.get(id)?.parentId)[0]?.id,
                            ),
                          )
                          .filter(Boolean),
                      ),
                    ]
                      .sort((a, b) => a - b)
                      .join(", ");
                const pages = pageRange(
                  ids.flatMap((id) => nodes.get(id)?.sourcePages ?? []),
                );
                const done = ids.filter(
                  (id) => learner[id]?.status === "mastered",
                ).length;
                const open = openDays.has(i);
                return (
                  <Fragment key={i}>
                    <tr
                      data-day={i + 1}
                      aria-current={i === current ? "true" : undefined}
                    >
                      <td className="atlas-day-name">
                        <span className="atlas-day-label">{t("{0}. gün", i + 1)}</span>
                        <b>
                          {title}
                          {i === 5 && (
                            <span className="pill" data-tone="blue">
                              {t("Alıştırma")}
                            </span>
                          )}
                          {i === 6 && (
                            <span className="pill" data-tone="purple">
                              {t("Deneme")}
                            </span>
                          )}
                        </b>
                        <p lang={scope.lessonLanguage}>{parsed ? text.slice(parsed[0].length) : text}</p>
                      </td>
                      <td className="atlas-day-lectures">{lectures}</td>
                      <td className="num">{pages}</td>
                      <td>
                        {ids.length > 0 && (
                          <button
                            className="quiet atlas-day-toggle"
                            aria-expanded={open}
                            onClick={() => {
                              const next = new Set(openDays);
                              if (!next.delete(i)) next.add(i);
                              setOpenDays(next);
                            }}
                          >
                            <Icon name="chevron-right" className="atlas-toggle" />
                            {counted(ids.length, "kavram")}
                          </button>
                        )}
                      </td>
                      <td>
                        <span className="atlas-day-progress">
                          <span
                            className="atlas-mark"
                            data-tone={
                              ids.length && done === ids.length
                                ? mastery.independent.tone
                                : done
                                  ? "blue"
                                  : mastery.untested.tone
                            }
                          >
                            <Icon
                              name={
                                ids.length && done === ids.length
                                  ? mastery.independent.icon
                                  : done
                                    ? "circle-dashed"
                                    : mastery.untested.icon
                              }
                            />
                          </span>
                          <span className="num">
                            {done}/{ids.length}
                          </span>{" "}
                          {t("bağımsız")}
                        </span>
                      </td>
                      {onDay && (
                        <td className="atlas-day-start">
                          <button
                            data-day-start={i}
                            className={i === next ? "primary" : undefined}
                            disabled={!ids.length}
                            onClick={() => onDay(i)}
                          >
                            {t("Başla")}
                            <Icon name="arrow-right" />
                          </button>
                        </td>
                      )}
                    </tr>
                    {open && (
                      <tr className="atlas-day-concepts">
                        <td colSpan={columns}>
                          <div>
                            {ids.map((id) => (
                              <Row key={id} id={id} scope={scope} />
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  return (
    <div className="atlas-tree" ref={list}>
      <div className="atlas-outline">
        <button
          className="quiet"
          data-tool="collapse"
          onClick={() =>
            setClosed(closed.size ? new Set() : new Set(groups.keys()))
          }
        >
          <Icon name={closed.size ? "chevrons-up-down" : "chevrons-down-up"} />
          {closed.size ? t("Tümünü aç") : t("Tümünü daralt")}
        </button>
        <AtlasLegend className="atlas-tree-legend" />
        {tree("")}
      </div>
    </div>
  );
}

function Detail({
  scope,
  onAction,
}: {
  scope: Scope;
  onAction: Props["onAction"];
}) {
  const { selected: n, learner, groups, graph, nodes, choose, lessonLanguage } = scope;
  const path = groupPath(groups, n.parentId);
  const evidence = learner[n.id],
    status = evidence?.status ?? "untested";
  const attempts = evidence?.attempts ?? [];
  const next = graph.nodes
    .filter((o) => o.requires.includes(n.id))
    .map((o) => o.id);
  const unready = n.requires.find(
    (id) => nodes.has(id) && learner[id]?.status !== "mastered",
  );
  const advice = {
    mastered: tIn(lessonLanguage, "Öğrendiğini yeni bir görevde uygula."),
    untested: tIn(lessonLanguage, "Açıklamayı oku, sonra kendi sözlerinle anlat."),
    assisted: tIn(lessonLanguage, "Aynı kavramı bu kez ipucu olmadan dene."),
    review: tIn(lessonLanguage, "Son yanıtını gözden geçir ve tekrar dene."),
    misconception: tIn(lessonLanguage, "Yanıtını kaynakla karşılaştır ve farkı açıkla."),
  }[status];
  function links(label: string, ids: string[]) {
    const known = ids?.filter((id) => nodes.has(id)) ?? [];
    return (
      known.length > 0 && (
        <section className="atlas-links">
          <h4>{label}</h4>
          <div>
            {known.map((id) => (
              <button
                key={id}
                className="chip atlas-link"
                onClick={() => choose(id)}
              >
                <Mark status={showStatus(scope, id)} />
                <span>{nodes.get(id).title}</span>
              </button>
            ))}
          </div>
        </section>
      )
    );
  }
  const primary: Action =
    status === "untested"
      ? "learn"
      : status === "review" || status === "misconception"
        ? "review"
        : "practice";
  const requirements = n.requires.filter((id) => nodes.has(id)).length;
  return (
    <aside className="atlas-detail peek" aria-label={t("Kavram hakkında")}>
      <div className="atlas-detail-head peek-bar">
        <button
          className="icon-button"
          aria-label={t("Ayrıntıları kapat")}
          onClick={scope.dismiss}
        >
          <Icon name="chevrons-right" />
        </button>
        <span
          className="atlas-crumb"
          title={path.map((g) => g.title).join(" › ")}
        >
          {path.at(-1)?.title || t("Kavram")}
        </span>
      </div>
      <div className="atlas-scroll peek-body" key={n.id}>
        <h3 className="peek-title" title={n.sourceTitle} lang={lessonLanguage} aria-live="polite">
          {n.title}
        </h3>
        <dl className="props atlas-props">
          {path[0] && (
            <div className="prop">
              <dt>
                <Icon name="book-open" />
                {t("Bölüm")}
              </dt>
              <dd title={path[0].sourceTitle}>{path[0].title}</dd>
            </div>
          )}
          {n.sourcePages?.length > 0 && (
            <div className="prop">
              <dt>
                <Icon name="file-text" />
                {t("Sayfalar")}
              </dt>
              <dd className="num">{pageReference(n.sourcePages)}</dd>
            </div>
          )}
          <div className="prop">
            <dt>
              <Icon name="circle-dashed" />
              {t("Durum")}
            </dt>
            <dd>
              <StatePill status={status} />
              {scope.activeId === n.id && <StatePill status="active" />}
            </dd>
          </div>
          <div className="prop">
            <dt>
              <Icon name="git-branch" />
              {t("Ön koşullar")}
            </dt>
            <dd className="num">{requirements}</dd>
          </div>
        </dl>
        <p className="atlas-desc" lang={lessonLanguage}>{n.description || n.sourceQuote}</p>
        {n.sourceQuote && n.description && n.sourceQuote !== n.description && (
          <figure className="callout atlas-quote">
            <Icon name="quote" size={18} />
            <div>
              <b className="callout-title">{t("Kaynak alıntısı")}</b>
              <blockquote>{n.sourceQuote}</blockquote>
            </div>
          </figure>
        )}
        {links(t("Ön koşullar"), n.requires)}
        {links(t("Buna dayanan kavramlar"), next)}
        {links(t("İlgili kavramlar"), n.relatedTo)}
        {links(t("Kullanım alanları"), n.applies)}
        <section className="atlas-attempts">
          <h4>{t("Son denemeler")}</h4>
          {attempts.length ? (
            <ul>
              {attempts
                .slice(-3)
                .reverse()
                .map((a, i) => (
                  <li key={i} className="atlas-attempt">
                    <div>
                      <span
                        className="pill"
                        data-tone={result(a.correct).tone}
                      >
                        <Icon name={result(a.correct).icon} />
                        {a.correct == null
                          ? t("Değerlendirilmedi")
                          : a.correct
                            ? t("Doğru")
                            : t("Yanlış")}
                      </span>
                      <span className="atlas-answer">{a.answer}</span>
                    </div>
                    <small>
                      <time>
                        {new Date(a.time).toLocaleString(getUILanguage(), {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </time>
                      {a.confidence != null &&
                        t(" · Eminlik ") + percent(a.confidence)}
                    </small>
                    {a.reason && <p>{a.reason}</p>}
                  </li>
                ))}
            </ul>
          ) : (
            <p className="atlas-empty">{t("Henüz yanıt vermedin.")}</p>
          )}
        </section>
        <div className="callout atlas-advice" data-tone="blue">
          <Icon name="corner-down-right" size={18} />
          <div>
            <b className="callout-title">{t("Sonraki adım")}</b>
            {unready && status !== "mastered" ? (
              <p lang={lessonLanguage}>
                {tIn(lessonLanguage, "Önce")}{" "}
                <button
                  className="link-button"
                  onClick={() => choose(unready)}
                >
                  {nodes.get(unready).title}
                </button>{" "}
                {tIn(lessonLanguage, "konusunu kontrol et.")}
              </p>
            ) : (
              <p lang={lessonLanguage}>{advice}</p>
            )}
          </div>
        </div>
      </div>
      <div className="atlas-actions peek-footer">
        {[
          primary,
          ...(Object.keys(actions) as Action[]).filter((a) => a !== primary),
        ].map((a) => (
          <button
            key={a}
            data-action={a}
            className={primary === a ? "primary ts-button" : ""}
            onClick={() => onAction(n.id, a)}
          >
            <Icon name={actionIcons[a]} />
            {actions[a]}
          </button>
        ))}
      </div>
    </aside>
  );
}

export function Atlas({
  graph,
  roadmap,
  learner,
  activeId,
  onAction,
  onDay,
  onClose,
  lessonLanguage = getUILanguage(),
  initialView = "map",
  initialId,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const label = useId();
  const results = useId();
  const search = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [inspecting, setInspecting] = useState(!!initialId);
  const [highlight, setHighlight] = useState(0);
  const [view, setView] = useState<AtlasView>(initialView);
  const [query, setQuery] = useState("");
  const route = roadmap.scope ?? roadmap.path;
  const [id, setId] = useState(
    initialId ?? activeId ?? roadmap.path[0] ?? route[0],
  );
  const [locate, setLocate] = useState(0);
  const nodes = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph],
  );
  const groups = useMemo(
    () => new Map(graph.groups.map((g) => [g.id, g])),
    [graph],
  );
  const facts = useMemo(() => {
    const links = new Set<string>();
    for (const e of graph.edges)
      if (e.type === "requires" && nodes.has(e.from) && nodes.has(e.to))
        links.add(e.from + ">" + e.to);
    for (const n of graph.nodes)
      for (const r of n.requires) if (nodes.has(r)) links.add(r + ">" + n.id);
    return {
      lectures: graph.groups.filter((g) => !g.parentId).length,
      links: links.size,
    };
  }, [graph, nodes]);
  const mastered = route.filter(
    (key) => learner[key]?.status === "mastered",
  ).length;
  const inRoute = (key: string) => key === activeId || route.includes(key);
  const selected =
    (view === "roadmap" && !inRoute(id)
      ? (nodes.get(activeId) ?? nodes.get(roadmap.path[0] ?? route[0]))
      : nodes.get(id)) ?? graph.nodes[0];
  const linked = useMemo(() => {
    const set = new Set<string>();
    if (selected) {
      set.add(selected.id);
      for (const e of graph.edges) {
        if (e.from === selected.id) set.add(e.to);
        if (e.to === selected.id) set.add(e.from);
      }
    }
    return set;
  }, [selected, graph]);
  const matches = useMemo(() => {
    const term = searchKey(query.trim());
    if (!term) return [];
    const found = graph.nodes.filter((n) =>
      searchKey(
        [n.title, ...groupPath(groups, n.parentId).map((g) => g.title)].join(
          " ",
        ),
      ).includes(term),
    );
    const exact = found.findIndex((n) => searchKey(n.title) === term);
    if (exact > 0) found.unshift(...found.splice(exact, 1));
    return found;
  }, [query, graph, groups]);
  useLayoutEffect(() => {
    if (matches[highlight]) {
      document
        .getElementById(results + "-" + highlight)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [highlight, matches, results]);
  function dismiss() {
    setInspecting(false);
    if (
      dialog.current
        ?.querySelector(".atlas-detail")
        ?.contains(document.activeElement)
    ) {
      const target = returnFocus.current;
      (target?.isConnected ? target : search.current)?.focus({
        preventScroll: true,
      });
    }
  }
  function choose(id: string, locate = true) {
    const source = document.activeElement as HTMLElement | null;
    if (!source?.closest(".atlas-detail")) {
      returnFocus.current = source?.closest(".atlas-search")
        ? search.current
        : source;
    }
    setQuery("");
    setInspecting(true);
    if (locate || source?.matches(":focus-visible")) {
      requestAnimationFrame(() =>
        dialog.current
          ?.querySelector<HTMLButtonElement>(".atlas-detail-head button")
          ?.focus({ preventScroll: true }),
      );
    }
    if (view === "roadmap" && !inRoute(id)) setView("map");
    setId(id);
    if (locate) setLocate((v) => v + 1);
  }
  useEffect(() => {
    const el = dialog.current!;
    const opener = document.activeElement as HTMLElement | null;
    el.showModal();
    el.querySelector<HTMLElement>(".atlas-close")?.focus();
    return () => {
      el.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const scope = {
    lessonLanguage,
    graph,
    roadmap,
    learner,
    activeId,
    selected,
    inspecting,
    dismiss,
    groups,
    nodes,
    linked,
    choose,
  };
  const title = courseTitle(graph.title, lessonLanguage) || views.map;
  return (
    <dialog
      className="atlas"
      ref={dialog}
      aria-labelledby={label}
      data-view={view}
      onCancel={(e) => {
        e.preventDefault();
        if (query) setQuery("");
        else if (inspecting) dismiss();
        else onClose();
      }}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "f") {
          e.preventDefault();
          search.current?.focus();
          search.current?.select();
        }
      }}
    >
      <header className="atlas-head">
        <p className="atlas-crumbs">
          <span title={graph.sourceTitle ?? graph.title}>{title}</span>
          <span>{views[view]}</span>
        </p>
        <button
          className="atlas-close icon-button"
          aria-label={t("Haritayı kapat")}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </header>
      <div className="atlas-intro">
        <h2 className="atlas-title" title={graph.sourceTitle ?? graph.title} id={label}>
          {title}
        </h2>
        <ul className="atlas-facts">
          <li>
            <Icon name="book-open" />
            <span className="num">{facts.lectures}</span> {countLabel("bölüm", facts.lectures)}
          </li>
          <li>
            <Icon name="file-text" />
            <span className="num">{graph.nodes.length}</span> {countLabel("kavram", graph.nodes.length)}
          </li>
          <li>
            <Icon name="git-branch" />
            <span className="num">{facts.links}</span> {countLabel("ön koşul", facts.links)}
          </li>
          <li>
            <Icon name="badge-check" />
            <span className="num">
              {mastered}/{route.length}
            </span>{" "}
            {t("bağımsız")}
          </li>
        </ul>
      </div>
      <div className="atlas-views">
        <nav className="view-tabs" aria-label={t("Harita görünümü")}>
          {(Object.keys(views) as AtlasView[]).map((v) => (
            <button
              key={v}
              data-view={v}
              aria-pressed={view === v}
              onClick={() => {
                if (selected) setId(selected.id);
                if (v === "roadmap" && selected && !inRoute(selected.id))
                  dismiss();
                setView(v);
                setQuery("");
              }}
            >
              <Icon name={viewIcons[v]} />
              {views[v]}
            </button>
          ))}
        </nav>
        <div
          className="atlas-search field-search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node))
              setQuery("");
          }}
        >
          <Icon name="search" />
          <input
            ref={search}
            role="combobox"
            aria-label={t("Kavram ara")}
            aria-autocomplete="list"
            aria-expanded={!!query.trim()}
            aria-controls={query.trim() ? results : undefined}
            aria-activedescendant={
              matches[highlight] ? results + "-" + highlight : undefined
            }
            placeholder={t("Kavram ara")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlight(0);
            }}
            onKeyDown={(e) => {
              if (!matches.length || e.nativeEvent.isComposing) return;
              if (e.key === "Enter") choose(matches[highlight].id);
              else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const delta = e.key === "ArrowDown" ? 1 : -1;
                setHighlight(
                  (highlight + delta + matches.length) % matches.length,
                );
              }
            }}
          />
          {!query && <kbd aria-hidden="true">⌘F</kbd>}
          {query.trim() && (
            <div
              id={results}
              className="atlas-results menu"
              role="listbox"
              aria-label={t("Arama sonuçları")}
            >
              {matches.length ? (
                matches.map((n, i) => (
                  <button
                    key={n.id}
                    id={results + "-" + i}
                    className="menu-item"
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === highlight}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(n.id)}
                  >
                    <Icon name="file-text" />
                    <span>
                      {n.title}
                      <small>{groups.get(n.parentId)?.title}</small>
                    </span>
                  </button>
                ))
              ) : (
                <p role="option" aria-disabled="true">
                  {t("Sonuç bulunamadı")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      {!selected ? (
        <p role="status" className="atlas-status">
          {t("Haritada henüz kavram yok.")}
        </p>
      ) : view === "roadmap" && !route.length && !nodes.has(activeId) ? (
        <div className="atlas-done" role="status">
          <Icon name="badge-check" size={20} />
          <h3>{t("Öğrenme yolu tamamlandı")}</h3>
          <button onClick={() => setView("map")}>
            <Icon name="waypoints" />
            {t("Bilgi haritasına bak")}
          </button>
        </div>
      ) : (
        <div className="atlas-body">
          <div className="atlas-work">
            {view === "map" || view === "roadmap" ? (
              <GraphCanvas
                key={view}
                scope={scope}
                road={view === "roadmap"}
                locate={locate}
              />
            ) : (
              <Outline
                scope={scope}
                days={view === "days"}
                onDay={onDay}
                locate={locate}
              />
            )}
          </div>
          {inspecting && <Detail scope={scope} onAction={onAction} />}
        </div>
      )}
    </dialog>
  );
}
