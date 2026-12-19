import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Segmented } from "./KnowledgeMap";
import { aids, labels } from "./model";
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
      const x0 = Math.min(...xs) - 16,
        y0 = Math.min(...ys) - 16,
        x1 = Math.max(...xs) + box.width + 16,
        y1 = Math.max(...ys) + box.height + 16;
      const k = clamp(
        Math.min((w - 32) / (x1 - x0), (h - 32) / (y1 - y0)),
        minZoom,
        1.2,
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
      <div className="smap-zoom" role="group" aria-label="Harita yakınlaştırma">
        <button
          type="button"
          aria-label="Uzaklaştır"
          title="Uzaklaştır (−)"
          disabled={view.k <= minZoom}
          onClick={() => zoomAt(1 / 1.25)}
        >
          <Icon name="minus" size={14} />
        </button>
        <output aria-live="polite" aria-label="Yakınlaştırma">
          %{Math.round(view.k * 100)}
        </output>
        <button
          type="button"
          aria-label="Yakınlaştır"
          title="Yakınlaştır (+)"
          disabled={view.k >= maxZoom}
          onClick={() => zoomAt(1.25)}
        >
          <Icon name="plus" size={14} />
        </button>
        <button
          type="button"
          className="smap-fit"
          title="Sahaya sığdır (0)"
          onClick={() => {
            touched.current = false;
            fit(goal);
          }}
        >
          Sahaya sığdır
        </button>
      </div>
      <div
        ref={area}
        className="smap-viewport"
        data-dragging={dragging || undefined}
        tabIndex={0}
        role="group"
        aria-label="Ön koşul grafı. Sürükleyerek kaydır, ok tuşlarıyla gez, artı ve eksiyle yakınlaştır, sıfırla sığdır."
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
            <defs>
              <marker
                id={`${id}-head`}
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" />
              </marker>
            </defs>
            {layout.edges.map((edge: { from: string; to: string; path: string }) => {
              const meta = map.edges.find(
                (x) => x.from === edge.from && x.to === edge.to,
              );
              return (
                <path
                  key={edge.from + ">" + edge.to}
                  d={edge.path}
                  className="smap-edge"
                  data-edge={edge.from + ">" + edge.to}
                  data-path={meta?.onPath || undefined}
                  data-active={meta?.active || undefined}
                  data-related={
                    edge.from === selected || edge.to === selected || undefined
                  }
                  markerEnd={`url(#${id}-head)`}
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
                aria-label={`${n.title} · ${n.label}${n.active ? " · şu anki konu" : ""}`}
                style={{
                  left: p.x,
                  top: p.y,
                  width: box.width,
                  height: box.height,
                }}
                onClick={() => select(n.id)}
              >
                <span className="smap-node-title">{n.title}</span>
                <span className="smap-node-status">
                  <b className={n.dot} aria-hidden="true" />
                  {n.label}
                </span>
                {n.active && <span className="smap-now">Şu an</span>}
                {!n.active && n.target && map.detour?.returns && (
                  <span className="smap-now" data-kind="target">
                    Asıl soru
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <p className="smap-caption" id={`${id}-arrow`}>
        Ok, ön koşuldan ona dayanan beceriye gider.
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
      aria-label="Konular ve ön koşullar"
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
            <b className={n.dot} aria-hidden="true" />
            <span>
              {n.title}
              <em>
                {n.label}
                {n.active ? " · şu an" : ""}
              </em>
            </span>
          </button>
          <p>
            <small>Ön koşul</small>
            {n.requires.length
              ? n.requires.map((r) => (
                  <button key={r} type="button" onClick={() => select(r)}>
                    {title(r)} → {n.title}
                  </button>
                ))
              : "Yok"}
          </p>
          {n.dependents.length > 0 && (
            <p>
              <small>Buna dayanan</small>
              {n.dependents.map((d) => (
                <button key={d} type="button" onClick={() => select(d)}>
                  {n.title} → {title(d)}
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
    <aside className="smap-detail" aria-label="Konu ayrıntısı">
      <div className="smap-detail-head">
        <small className="tiny-label">
          {node.active ? "Şu anki konu" : node.target ? "Asıl soru" : "Konu"}
        </small>
        <h3 aria-live="polite">{node.title}</h3>
        <p className="smap-status" data-status={node.status}>
          <b className={node.dot} aria-hidden="true" />
          {node.label}
        </p>
      </div>
      {text && <p className="smap-text">{text}</p>}
      {!restricted && node.summary && node.explanation && (
        <p className="smap-explain">{node.explanation}</p>
      )}
      {restricted && (node.explanation || last) && (
        <p className="smap-hidden">
          <Icon name="lock" size={13} />
          Soru açıkken açıklama ve yanıt metinleri gizli.
        </p>
      )}
      <section>
        <small className="tiny-label">Ön koşullar</small>
        {node.requires.length ? (
          <ul className="smap-links">
            {node.requires.map((r) => {
              const p = byId(r);
              return (
                <li key={r}>
                  <button type="button" onClick={() => select(r)}>
                    <b className={p?.dot ?? "gray"} aria-hidden="true" />
                    <span>
                      {p?.title ?? r}
                      <em>{p?.label}</em>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="smap-quiet">Ön koşulu yok.</p>
        )}
        {node.dependents.length > 0 && (
          <p className="smap-quiet">
            Buna dayanan:{" "}
            {node.dependents.map((d) => byId(d)?.title ?? d).join(", ")}
          </p>
        )}
      </section>
      <section>
        <small className="tiny-label">Son uygun cevap</small>
        {last ? (
          <div
            className="smap-attempt"
            data-result={
              last.correct === null ? "none" : last.correct ? "yes" : "no"
            }
          >
            <small>
              {labels[last.phase] ?? last.phase} ·{" "}
              {last.help ? aids[last.support || ""] || "Yardımlı" : "Yardımsız"}{" "}
              · {node.attempts} kayıt
            </small>
            {!restricted && last.prompt && <p>{last.prompt}</p>}
            <p className="smap-answer">
              {!restricted && <strong>{last.answer} </strong>}
              <span>
                {last.correct === null
                  ? "Puanlanmadı"
                  : last.correct
                    ? "✓ Doğru"
                    : "× Yanlış"}
              </span>
            </p>
            <time>{new Date(last.time).toLocaleString("tr-TR")}</time>
          </div>
        ) : (
          <p className="smap-quiet">Henüz değerlendirilmedi</p>
        )}
      </section>
      <section>
        <small className="tiny-label">Neden bu durumda</small>
        <p className="smap-reason">{node.reason}</p>
        {node.active && map.detour && (
          <p className="smap-reason">{map.detour.reason}</p>
        )}
        {!restricted && node.decision && (
          <p className="smap-quiet">Son karar · {node.decision}</p>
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
                aria-label={`Ön koşulu çalış · ${node.title}`}
                onClick={() => review(node.id)}
              >
                Ön koşulu çalış
              </button>
              <p className="smap-quiet">
                Yazdığın yanıt saklanır. Bitince asıl soruya dönersin ve o
                yanıt yardımlı kaydedilir.
              </p>
            </>
          )}
          {!reviewable && prerequisiteOfGoal && !node.active && (
            <p className="smap-quiet">
              {node.id === "py.value"
                ? "Bu ayrım, bir yanıt sıra numarası gibi okunduğunda aynı listeyle ayrıca kontrol edilir."
                : "Ön koşul çalışması, asıl soru açıkken ve bekleyen yanıt yokken başlatılabilir."}
            </p>
          )}
          {node.target && map.canReturn && (
            <button
              type="button"
              className="go"
              disabled={busy}
              onClick={back}
            >
              Asıl soruya dön
            </button>
          )}
        </div>
      )}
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
        <div className="smap-title">
          <small className="tiny-label">
            Bilgi haritam · {stages[map?.stage ?? 1]}
          </small>
          <h2 id={heading}>{map?.goal || "Oturum"}</h2>
        </div>
        <ul className="smap-key" aria-label="Durum açıklaması">
          {legend.map((key: string) => (
            <li key={key}>
              <b className={statusInfo[key].dot} aria-hidden="true" />
              {statusInfo[key].label}
            </li>
          ))}
          <li>
            <span className="smap-key-now" aria-hidden="true" />
            Şu anki konu
          </li>
        </ul>
        <div className="smap-head-actions">
          {openGlobal && node && !failed && (
            <button
              type="button"
              className="smap-global"
              onClick={() => openGlobal(node.id)}
            >
              Tüm dersler
            </button>
          )}
          <button
            type="button"
            className="icon-button small smap-close"
            aria-label="Haritayı kapat"
            title="Haritayı kapat (esc)"
            onClick={close}
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      </header>
      {failed ? (
        <div className="smap-state" data-state="error" role="alert">
          <h3>Harita yüklenemedi</h3>
          {error && <p>{error}</p>}
          {map?.problems.map((p, i) => (
            <p key={i}>{describeProblem(p, title)}</p>
          ))}
          <p className="smap-quiet">
            Dersin kendisi etkilenmedi. Derse dönüp devam edebilirsin.
          </p>
          <button type="button" className="primary" onClick={close}>
            Derse dön
          </button>
        </div>
      ) : !map?.nodes.length || !node ? (
        <div className="smap-state" data-state="empty" role="status">
          <h3>Haritada henüz konu yok</h3>
          <p className="smap-quiet">
            Bu oturumda gösterilecek bir kavram bulunmuyor. Ders konuları
            eklendiğinde burada görünür.
          </p>
          <button type="button" className="primary" onClick={close}>
            Derse dön
          </button>
        </div>
      ) : (
        <div className="smap-body">
          <section className="smap-graph" aria-label="Ön koşul haritası">
            <div className="smap-bar">
              <Segmented value={view} set={setView} label="Harita görünümü" />
              {map.detour && (
                <p className="smap-detour">
                  <b className="yellow" aria-hidden="true" />
                  {map.detour.tag}
                </p>
              )}
            </div>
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
