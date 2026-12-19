import { counted, t, getUILanguage, percent } from "./ui-i18n";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { rounded } from "./DependencyMap";
import { Segmented } from "./KnowledgeMap";
import { aids, labels } from "./model";
import { StateIcon, StatePill } from "./Plan";
import {
  box,
  describeProblem,
  layoutMap,
  legend,
  planOrder,
  stages,
  statusInfo,
} from "./session-map.mjs";
import { Icon } from "./workspace";
import "./session-map.css";

export type MapNode = {
  id: string;
  title: string;
  summary: string | null;
  explanation: string | null;
  requires: string[];
  dependents: string[];
  status: string;
  dot: string;
  label: string;
  mark: string;
  reason: string;
  decision: string | null;
  attempts: number;
  last: {
    phase: string;
    prompt?: string;
    answer: string;
    correct: boolean | null;
    help: boolean;
    support?: string;
    time: number;
  } | null;
  active: boolean;
  target: boolean;
  onPath: boolean;
};
export type SessionMapData = {
  goal: string;
  stage: number;
  nodes: MapNode[];
  edges: { from: string; to: string; onPath: boolean; active: boolean }[];
  problems: { type: string; id?: string; missing?: string; path?: string[] }[];
  activeId: string | null;
  targetId: string | null;
  detour: {
    kind: string;
    chosen: boolean;
    reason: string;
    tag: string;
    returns: boolean;
  } | null;
  canReturn: boolean;
  counts: { topics: number; lessons: number; records: number };
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const minZoom = 0.5,
  maxZoom = 2;

type Spot = { x: number; y: number };
// Orthogonal connector with rounded corners, left to right. Neighbouring
// columns meet in the gap before the target; longer links run along a lane
// above the nodes so they never cross a pill.
function connector(a: Spot, b: Spot) {
  const sx = a.x + box.width,
    sy = a.y + box.height / 2,
    ex = b.x,
    ey = b.y + box.height / 2,
    half = box.gapX / 2;
  const span = Math.round((b.x - a.x) / (box.width + box.gapX));
  if (span <= 1)
    return rounded([
      [sx, sy],
      [ex - half, sy],
      [ex - half, ey],
      [ex, ey],
    ]);
  const lane = box.pad / 2;
  return rounded([
    [sx, sy],
    [sx + half, sy],
    [sx + half, lane],
    [ex - half, lane],
    [ex - half, ey],
    [ex, ey],
  ]);
}

function Graph({
  map,
  selected,
  select,
}: {
  map: SessionMapData;
  selected: string;
  select: (id: string) => void;
}) {
  const layout = useMemo(() => layoutMap(map.nodes), [map.nodes]);
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(
    null,
  );
  const touched = useRef(false);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const id = useId();

  const fit = useCallback(
    (ids?: string[]) => {
      const { w, h } = size;
      if (!w || !h) return;
      const chosen = (ids ?? []).filter((x) => layout.place[x]);
      const list = chosen.length ? chosen : Object.keys(layout.place);
      if (!list.length) return;
      const xs = list.map((x) => layout.place[x].x);
      const ys = list.map((x) => layout.place[x].y);
      // Extra room on top for the current-topic tag above a pill.
      const x0 = Math.min(...xs) - 16,
        y0 = Math.min(...ys) - 40,
        x1 = Math.max(...xs) + box.width + 16,
        y1 = Math.max(...ys) + box.height + 16;
      const k = clamp(
        Math.min((w - 32) / (x1 - x0), (h - 32) / (y1 - y0)),
        minZoom,
        1,
      );
      setView({
        k,
        x: (w - (x1 - x0) * k) / 2 - x0 * k,
        y: (h - (y1 - y0) * k) / 2 - y0 * k,
      });
    },
    [layout, size],
  );
  const goal = useMemo(
    () => map.nodes.filter((n) => n.onPath).map((n) => n.id),
    [map.nodes],
  );

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Open on the concepts of the current goal; keep the user's view afterwards.
  useEffect(() => {
    if (!touched.current) fit(goal);
  }, [fit, goal]);

  function zoomAt(factor: number, cx = size.w / 2, cy = size.h / 2) {
    touched.current = true;
    setView((v) => {
      const k = clamp(v.k * factor, minZoom, maxZoom);
      return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
    });
  }
  function pan(dx: number, dy: number) {
    touched.current = true;
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  }
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const r = el!.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey)
        zoomAt(Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top);
      else pan(-e.deltaX, -e.deltaY);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });

  return (
    <div className="smap-canvas">
      <div
        className="smap-zoom toolbar-float"
        role="group"
        aria-label={t("Harita yakınlaştırma")}
      >
        <button
          type="button"
          className="icon-button"
          aria-label={t("Uzaklaştır")}
          title={t("Uzaklaştır (−)")}
          disabled={view.k <= minZoom}
          onClick={() => zoomAt(1 / 1.25)}
        >
          <Icon name="minus" />
        </button>
        <output aria-live="polite" aria-label={t("Yakınlaştırma")}>
          {percent(Math.round(view.k * 100))}
        </output>
        <button
          type="button"
          className="icon-button"
          aria-label={t("Yakınlaştır")}
          title={t("Yakınlaştır (+)")}
          disabled={view.k >= maxZoom}
          onClick={() => zoomAt(1.25)}
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          className="smap-fit"
          title={t("Sahaya sığdır (0)")}
          onClick={() => {
            touched.current = false;
            fit(goal);
          }}
        >
          <Icon name="scan" />
          {t("Sahaya sığdır")}
        </button>
      </div>
      <div
        ref={area}
        className="smap-viewport"
        data-dragging={dragging || undefined}
        tabIndex={0}
        role="group"
        aria-label={t("Ön koşul grafı. Sürükleyerek kaydır, ok tuşlarıyla gez, artı ve eksiyle yakınlaştır, sıfırla sığdır.")}
        aria-describedby={`${id}-arrow`}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest(".smap-node")) return;
          drag.current = { x: e.clientX, y: e.clientY, ox: view.x, oy: view.y };
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          touched.current = true;
          setView((v) => ({
            ...v,
            x: d.ox + e.clientX - d.x,
            y: d.oy + e.clientY - d.y,
          }));
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const step = e.shiftKey ? 120 : 48;
          const keys: Record<string, () => void> = {
            ArrowLeft: () => pan(step, 0),
            ArrowRight: () => pan(-step, 0),
            ArrowUp: () => pan(0, step),
            ArrowDown: () => pan(0, -step),
            "+": () => zoomAt(1.25),
            "=": () => zoomAt(1.25),
            "-": () => zoomAt(1 / 1.25),
            "0": () => {
              touched.current = false;
              fit(goal);
            },
          };
          const run = keys[e.key];
          if (!run) return;
          e.preventDefault();
          run();
        }}
      >
        <div
          className="smap-plane"
          data-testid="smap-plane"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          }}
        >
          <svg
            className="smap-edges"
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            {layout.edges.map((edge: { from: string; to: string }) => {
              const meta = map.edges.find(
                (x) => x.from === edge.from && x.to === edge.to,
              );
              return (
                <path
                  key={edge.from + ">" + edge.to}
                  d={connector(layout.place[edge.from], layout.place[edge.to])}
                  className="smap-edge"
                  data-edge={edge.from + ">" + edge.to}
                  data-path={meta?.onPath || undefined}
                  data-active={meta?.active || undefined}
                  data-related={
                    edge.from === selected || edge.to === selected || undefined
                  }
                />
              );
            })}
          </svg>
          {map.nodes.map((n) => {
            const p = layout.place[n.id];
            return (
              <button
                key={n.id}
                type="button"
                className="smap-node"
                data-node={n.id}
                data-status={n.status}
                data-active={n.active || undefined}
                data-path={n.onPath || undefined}
                aria-pressed={n.id === selected}
                aria-label={`${n.title} · ${n.label}${n.active ? t(" · şu anki konu") : ""}`}
                style={{
                  left: p.x,
                  top: p.y,
                  width: box.width,
                  height: box.height,
                }}
                title={`${n.title} · ${n.label}`}
                onClick={() => select(n.id)}
              >
                <StateIcon state={n.dot} />
                <span className="smap-node-title">{n.title}</span>
                {n.active && (
                  <span className="smap-now pill" data-tone="blue">
                    <Icon name="circle-dot" size={12} />
                    {t("Şu an")}
                  </span>
                )}
                {!n.active && n.target && map.detour?.returns && (
                  <span className="smap-now pill" data-kind="target" data-tone="gray">
                    <Icon name="target" size={12} />
                    {t("Asıl soru")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <p className="smap-caption" id={`${id}-arrow`}>
        {t("Ok, ön koşuldan ona dayanan beceriye gider.")}
      </p>
    </div>
  );
}

function List({
  map,
  selected,
  select,
}: {
  map: SessionMapData;
  selected: string;
  select: (id: string) => void;
}) {
  const title = (id: string) => map.nodes.find((n) => n.id === id)?.title ?? id;
  return (
    <ol
      className="smap-list"
      aria-label={t("Konular ve ön koşullar")}
      onKeyDown={(e) => {
        if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
        const all = [
          ...e.currentTarget.querySelectorAll<HTMLButtonElement>(".smap-row"),
        ];
        const i = all.indexOf(document.activeElement as HTMLButtonElement);
        if (i < 0) return;
        e.preventDefault();
        all[clamp(i + (e.key === "ArrowDown" ? 1 : -1), 0, all.length - 1)].focus();
      }}
    >
      {planOrder(map).map((n: MapNode) => (
        <li key={n.id} data-node={n.id} data-active={n.active || undefined}>
          <button
            type="button"
            className="smap-row"
            aria-pressed={n.id === selected}
            onClick={() => select(n.id)}
          >
            <StateIcon state={n.dot} />
            <span className="smap-row-title">{n.title}</span>
            {n.active && (
              <span className="pill" data-tone="blue">
                <Icon name="circle-dot" size={12} />
                {t("Şu an")}
              </span>
            )}
            <em>{n.label}</em>
          </button>
          <p>
            <small>{t("Ön koşul")}</small>
            {n.requires.length ? (
              n.requires.map((r) => (
                <button
                  key={r}
                  type="button"
                  className="smap-rel"
                  aria-label={`${title(r)} → ${n.title}`}
                  onClick={() => select(r)}
                >
                  {title(r)}
                  <Icon name="arrow-right" size={14} />
                  {n.title}
                </button>
              ))
            ) : (
              <span className="smap-none">{t("Yok")}</span>
            )}
          </p>
          {n.dependents.length > 0 && (
            <p>
              <small>{t("Buna dayanan")}</small>
              {n.dependents.map((d) => (
                <button
                  key={d}
                  type="button"
                  className="smap-rel"
                  aria-label={`${n.title} → ${title(d)}`}
                  onClick={() => select(d)}
                >
                  {n.title}
                  <Icon name="arrow-right" size={14} />
                  {title(d)}
                </button>
              ))}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

function Detail({
  map,
  node,
  restricted,
  busy,
  canReview,
  select,
  review,
  back,
}: {
  map: SessionMapData;
  node: MapNode;
  restricted: boolean;
  busy: boolean;
  canReview: (id: string) => boolean;
  select: (id: string) => void;
  review: (id: string) => void;
  back: () => void;
}) {
  const byId = (id: string) => map.nodes.find((n) => n.id === id);
  const last = node.last;
  const reviewable = canReview(node.id);
  const prerequisiteOfGoal =
    !!map.targetId && node.dependents.includes(map.targetId);
  const text = node.summary ?? (restricted ? null : node.explanation);
  return (
    <aside className="smap-detail peek" aria-label={t("Konu ayrıntısı")}>
      <div className="smap-detail-head peek-bar">
        <span className="smap-detail-kind">
          {node.active ? t("Şu anki konu") : node.target ? t("Asıl soru") : t("Konu")}
        </span>
      </div>
      <div className="smap-detail-body peek-body">
        <h3 className="peek-title" aria-live="polite">
          {node.title}
        </h3>
        <p className="smap-status" data-status={node.status}>
          <StatePill state={node.dot}>{node.label}</StatePill>
        </p>
        {text && <p className="smap-text">{text}</p>}
        {!restricted && node.summary && node.explanation && (
          <p className="smap-explain callout">{node.explanation}</p>
        )}
        {restricted && (node.explanation || last) && (
          <p className="smap-hidden">
            <Icon name="lock" size={14} />
            {t("Soru açıkken açıklama ve yanıt metinleri gizli.")}
          </p>
        )}
        <section>
          <h4>{t("Ön koşullar")}</h4>
          {node.requires.length ? (
            <ul className="smap-links">
              {node.requires.map((r) => {
                const p = byId(r);
                return (
                  <li key={r}>
                    <button type="button" onClick={() => select(r)}>
                      <StateIcon state={p?.dot ?? "gray"} />
                      <span>{p?.title ?? r}</span>
                      <em>{p?.label}</em>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="smap-quiet">{t("Ön koşulu yok.")}</p>
          )}
          {node.dependents.length > 0 && (
            <p className="smap-quiet">
              {t("Buna dayanan:")}{" "}
              {node.dependents.map((d) => byId(d)?.title ?? d).join(", ")}
            </p>
          )}
        </section>
        <section>
          <h4>{t("Son uygun cevap")}</h4>
          {last ? (
            <div
              className="smap-attempt"
              data-result={
                last.correct === null ? "none" : last.correct ? "yes" : "no"
              }
            >
              <p className="smap-answer">
                <span
                  className="pill"
                  data-tone={
                    last.correct === null
                      ? "gray"
                      : last.correct
                        ? "green"
                        : "red"
                  }
                >
                  <Icon
                    name={
                      last.correct === null
                        ? "circle-dashed"
                        : last.correct
                          ? "circle-check"
                          : "circle-x"
                    }
                    size={12}
                  />
                  {last.correct === null
                    ? t("Puanlanmadı")
                    : last.correct
                      ? t("Doğru")
                      : t("Yanlış")}
                </span>
                {!restricted && <strong>{last.answer}</strong>}
              </p>
              {!restricted && last.prompt && (
                <p className="smap-prompt">{last.prompt}</p>
              )}
              <small>
                {labels[last.phase] ?? last.phase} ·{" "}
                {last.help ? aids[last.support || ""] || t("Yardımlı") : t("Yardımsız")}{" "}
                · {counted(node.attempts, "kayıt")}
              </small>
              <time>{new Date(last.time).toLocaleString(getUILanguage())}</time>
            </div>
          ) : (
            <p className="smap-quiet">{t("Henüz değerlendirilmedi")}</p>
          )}
        </section>
        <section>
          <h4>{t("Neden bu durumda")}</h4>
          <p className="smap-reason">{node.reason}</p>
          {node.active && map.detour && (
            <p className="smap-reason">{map.detour.reason}</p>
          )}
          {!restricted && node.decision && (
            <p className="smap-quiet">{t("Son karar ·")} {node.decision}</p>
          )}
        </section>
        {(reviewable ||
          (node.target && map.canReturn) ||
          (prerequisiteOfGoal && !node.active)) && (
          <div className="smap-actions">
            {reviewable && (
              <>
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  aria-label={t("Ön koşulu çalış · {0}", node.title)}
                  onClick={() => review(node.id)}
                >
                  <Icon name="corner-up-left" />
                  {t("Ön koşulu çalış")}
                </button>
                <p className="smap-quiet">
                  {t("Yazdığın yanıt saklanır. Bitince asıl soruya dönersin ve o yanıt yardımlı kaydedilir.")}
                </p>
              </>
            )}
            {!reviewable && prerequisiteOfGoal && !node.active && (
              <p className="smap-quiet">
                {node.id === "py.value"
                  ? t("Bu ayrım, bir yanıt sıra numarası gibi okunduğunda aynı listeyle ayrıca kontrol edilir.")
                  : t("Ön koşul çalışması, asıl soru açıkken ve bekleyen yanıt yokken başlatılabilir.")}
              </p>
            )}
            {node.target && map.canReturn && (
              <button
                type="button"
                className="go"
                disabled={busy}
                onClick={back}
              >
                <Icon name="corner-down-right" />
                {t("Asıl soruya dön")}
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

export function SessionMap({
  map,
  error,
  initial,
  restricted,
  busy,
  view,
  setView,
  canReview,
  review,
  back,
  close,
  openGlobal,
}: {
  map: SessionMapData | null;
  error: string;
  initial: string | null;
  restricted: boolean;
  busy: boolean;
  view: "graph" | "list";
  setView: (v: "graph" | "list") => void;
  canReview: (id: string) => boolean;
  review: (id: string) => void;
  back: () => void;
  close: () => void;
  openGlobal: ((id: string) => void) | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const fallback = map?.activeId ?? map?.targetId ?? map?.nodes[0]?.id ?? "";
  const [selected, setSelected] = useState(
    initial && map?.nodes.some((n) => n.id === initial) ? initial : fallback,
  );
  const node =
    map?.nodes.find((n) => n.id === selected) ??
    map?.nodes.find((n) => n.id === fallback);
  const failed = !!error || !!map?.problems.length;

  useEffect(() => {
    const element = dialog.current!;
    const opener = document.activeElement as HTMLElement | null;
    element.showModal();
    element.querySelector<HTMLElement>(".smap-close")?.focus();
    return () => {
      element.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const title = (id: string) => map?.nodes.find((n) => n.id === id)?.title ?? id;
  const ready = !failed && !!map?.nodes.length && !!node;
  return (
    <dialog
      ref={dialog}
      className="session-map"
      aria-labelledby={heading}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header className="smap-head">
        <p className="smap-crumb">
          {t("Bilgi haritam ·")} <span>{t(stages[map?.stage ?? 1])}</span>
        </p>
        <div className="smap-head-actions">
          {openGlobal && node && !failed && (
            <button
              type="button"
              className="quiet smap-global"
              onClick={() => openGlobal(node.id)}
            >
              <Icon name="arrow-up-right" size={14} />
              {t("Tüm dersler")}
            </button>
          )}
          <button
            type="button"
            className="icon-button smap-close"
            aria-label={t("Haritayı kapat")}
            title={t("Haritayı kapat (esc)")}
            onClick={close}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="smap-title">
          <h2 id={heading}>{map?.goal || t("Oturum")}</h2>
        </div>
      </header>
      {ready && (
        <div className="smap-bar">
          <Segmented value={view} set={setView} label={t("Harita görünümü")} />
          {map.detour && (
            <span className="smap-detour pill" data-tone="yellow">
              <Icon name="git-branch" size={12} />
              {map.detour.tag}
            </span>
          )}
          <ul className="smap-key" aria-label={t("Durum açıklaması")}>
            {legend.map((key: string) => (
              <li key={key}>
                <StateIcon state={statusInfo[key].dot} size={12} />
                {statusInfo[key].label}
              </li>
            ))}
            <li>
              <span className="smap-key-now" aria-hidden="true" />
              {t("Şu anki konu")}
            </li>
          </ul>
        </div>
      )}
      {failed ? (
        <div className="smap-state" data-state="error" role="alert">
          <h3>
            <Icon name="circle-x" size={18} />
            {t("Harita yüklenemedi")}
          </h3>
          {error && <p>{error}</p>}
          {map?.problems.map((p, i) => (
            <p key={i}>{describeProblem(p, title)}</p>
          ))}
          <p className="smap-quiet">
            {t("Dersin kendisi etkilenmedi. Derse dönüp devam edebilirsin.")}
          </p>
          <button type="button" className="primary" onClick={close}>
            {t("Derse dön")}
          </button>
        </div>
      ) : !ready || !map || !node ? (
        <div className="smap-state" data-state="empty" role="status">
          <h3>{t("Haritada henüz konu yok")}</h3>
          <p className="smap-quiet">
            {t("Bu oturumda gösterilecek bir kavram bulunmuyor. Ders konuları eklendiğinde burada görünür.")}
          </p>
          <button type="button" className="primary" onClick={close}>
            {t("Derse dön")}
          </button>
        </div>
      ) : (
        <div className="smap-body">
          <section className="smap-graph" aria-label={t("Ön koşul haritası")}>
            {view === "graph" ? (
              <Graph map={map} selected={node.id} select={setSelected} />
            ) : (
              <List map={map} selected={node.id} select={setSelected} />
            )}
          </section>
          <Detail
            map={map}
            node={node}
            restricted={restricted}
            busy={busy}
            canReview={canReview}
            select={setSelected}
            review={review}
            back={back}
          />
        </div>
      )}
    </dialog>
  );
}
