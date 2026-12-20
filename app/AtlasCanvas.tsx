import { counted, t, getUILanguage } from "./ui-i18n";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type Scope, AtlasLegend, Mark, showStatus, states } from "./Atlas";
import {
  atlasLayout,
  curve,
  nodeHeight,
  nodeWidth,
  routeFocus,
} from "./atlas-layout.mjs";
import { type Dot, placeLabels, radius } from "./atlas-labels";
import { Icon } from "./workspace";
import { ZoomBar } from "./ZoomBar";
import "./atlas-canvas.css";

// Lecture colors cycle through nine tokens defined in atlas-canvas.css.
const tones = 8;
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
type Camera = { x: number; y: number; k: number };
const origin = { x: 0, y: 0, k: 1 };
const empty = new Set<string>();
type Hub = Dot & { ids: string[]; label: string };
// A roadmap link carries its drawn route; the primary one forms the tree.
type Lane = { from: string; to: string; route?: string; primary?: boolean };

export default function GraphCanvas({
  scope,
  road,
  locate,
}: {
  scope: Scope;
  road: boolean;
  locate: number;
}) {
  const {
    graph,
    groups,
    nodes,
    roadmap,
    activeId,
    selected,
    inspecting,
    linked,
    learner,
  } = scope;
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    start: Camera;
    moved: boolean;
  } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0, aspect: 0 });
  const [camera, setCamera] = useState(origin);
  const [smooth, setSmooth] = useState(false);
  const [hover, setHover] = useState<string>();
  const [focused, setFocused] = useState(false);
  const [folded, setFolded] = useState(empty);
  const [fontsReady, setFontsReady] = useState(false);
  // One tab stop for the whole graph; arrow keys move between nodes.
  const [rover, setRover] = useState<string>();
  const marker = useId();

  useEffect(() => {
    // Labels are measured on a canvas, so both Inter subsets must be loaded.
    const sample = "aəİıöüğşç";
    Promise.all(
      ["400 12px Inter", "600 13px Inter"].map((font) =>
        document.fonts.load(font, sample),
      ),
    )
      .catch(() => undefined)
      .then(() => document.fonts.ready)
      .then(() => setFontsReady(true));
  }, []);
  useLayoutEffect(() => {
    const el = area.current!;
    // The outer dimensions stay constant while the inspector opens or closes.
    const body = el.closest(".atlas-body") ?? el;
    const measure = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      const aspect = clamp(
        body.clientWidth / (body.clientHeight || 1),
        0.6,
        2.2,
      );
      setSize((prev) =>
        prev.w === w && prev.h === h && prev.aspect === aspect
          ? prev
          : { w, h, aspect },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  const course = useMemo(() => {
    if (!road) return graph.nodes;
    const ids = new Set(roadmap.scope ?? roadmap.path);
    if (activeId) ids.add(activeId);
    return Array.from(ids, (id) => nodes.get(id)).filter(Boolean);
  }, [road, graph, roadmap, nodes, activeId]);
  const visible = useMemo(() => {
    if (!focused) return course;
    const keep = road ? routeFocus(course, selected.id) : linked;
    return course.filter((n) => keep.has(n.id));
  }, [course, focused, linked, road, selected.id]);

  const { aspect } = size;
  const layout = useMemo(
    () =>
      atlasLayout(
        aspect ? visible : [],
        groups,
        road,
        folded,
        aspect,
        graph.edges,
      ),
    [visible, groups, road, folded, aspect, graph],
  );
  const { width, height, positions, clusters, arrows } = layout;
  const picked =
    (inspecting || focused) && positions.has(selected.id)
      ? selected.id
      : undefined;
  const fitScale = Math.max(
    0.01,
    Math.min(
      focused ? 1.45 : road ? 1.1 : 1.35,
      (size.w - 64) / Math.max(1, width),
      (size.h - 85) / Math.max(1, height),
    ),
  );
  const maxZoom = road ? 2 : 3.5;
  const minZoom = Math.min(fitScale, 0.42);

  const frame = useCallback(
    (id?: string) => {
      const p = positions.get(id);
      let k = fitScale;
      let center = p;
      if (p && road) {
        // Center the concept together with its parent and children when
        // that family fits the view, so the first view shows its branch.
        const family = [p];
        for (const a of arrows as Lane[])
          if (a.primary && (a.from === id || a.to === id))
            family.push(positions.get(a.from === id ? a.to : a.from));
        const xs = family.map((q) => q.x),
          ys = family.map((q) => q.y);
        const [x0, x1, y0, y1] = [
          Math.min(...xs),
          Math.max(...xs),
          Math.min(...ys),
          Math.max(...ys),
        ];
        center = {
          ...p,
          x: x1 - x0 + nodeWidth <= size.w - 64 ? (x0 + x1) / 2 : p.x,
          y: y1 - y0 + nodeHeight <= size.h - 120 ? (y0 + y1) / 2 : p.y,
        };
      }
      if (p) {
        k = road ? 1 : 1.38;
        if (!road) {
          for (const arrow of arrows) {
            const q = positions.get(
              arrow.from === id
                ? arrow.to
                : arrow.to === id
                  ? arrow.from
                  : undefined,
            );
            if (q)
              k = Math.min(
                k,
                (size.w - 95) / (2 * Math.abs(q.x - p.x) || 1),
                (size.h - 125) / (2 * Math.abs(q.y - p.y) || 1),
              );
          }
          k = Math.max(0.94, k);
        }
      }
      function axis(center: number, extent: number, space: number) {
        if (p && !road) return space / 2 - center * k;
        if (extent * k <= space - 40) return (space - extent * k) / 2;
        return clamp(space / 2 - center * k, space - extent * k - 20, 20);
      }
      return {
        x: axis(center?.x ?? width / 2, width, size.w),
        y: axis(center?.y ?? height / 2, height, size.h - 36),
        k,
      };
    },
    [positions, width, height, size, fitScale, road, arrows],
  );
  const previous = useRef({ locate, layout, size });
  useLayoutEffect(() => {
    if (!size.w || !size.h) return;
    const prev = previous.current;
    const navigating = locate !== prev.locate;
    if (navigating && !positions.has(selected.id) && folded.size) {
      const group = clusters.find(
        (c) => c.closed && c.ids.includes(selected.id),
      );
      if (group) {
        const next = new Set(folded);
        next.delete(group.id);
        setFolded(next);
        return;
      }
    }
    previous.current = { locate, layout, size };
    const initial = !prev.size.w;
    if (!initial && !navigating && prev.layout === layout && size === prev.size)
      return;
    setSmooth(!initial && prev.layout === layout);
    if (
      !initial &&
      !navigating &&
      prev.layout === layout &&
      size !== prev.size
    ) {
      if (inspecting) setCamera(frame(selected.id));
      else
        setCamera((c) => ({
          ...c,
          x: c.x + (size.w - prev.size.w) / 2,
          y: c.y + (size.h - prev.size.h) / 2,
        }));
    } else {
      const target =
        navigating ||
        (inspecting && (initial || prev.size !== size)) ||
        (road && fitScale < 0.8);
      setCamera(frame(target ? selected.id : undefined));
    }
  }, [
    size,
    locate,
    selected.id,
    layout,
    frame,
    road,
    inspecting,
    clusters,
    positions,
    folded,
    fitScale,
  ]);

  const move = useCallback(
    (to: Camera | ((c: Camera) => Camera), animate = true) => {
      setHover(undefined);
      setSmooth(animate);
      setCamera(to);
    },
    [],
  );
  const zoom = useCallback(
    (factor: number, x = size.w / 2, y = size.h / 2, animate = true) => {
      move((c) => {
        const k = clamp(c.k * factor, minZoom, maxZoom);
        return {
          k,
          x: x - ((x - c.x) * k) / c.k,
          y: y - ((y - c.y) * k) / c.k,
        };
      }, animate);
    },
    [move, size, minZoom, maxZoom],
  );
  useEffect(() => {
    const el = area.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.deltaMode ||
        (Math.abs(e.deltaY) >= 80 && !e.deltaX)
      ) {
        const rect = el.getBoundingClientRect();
        const delta = e.deltaY * (e.deltaMode ? 22 : e.ctrlKey ? 4 : 1);
        zoom(
          Math.exp(-clamp(delta, -120, 120) / 340),
          e.clientX - rect.left,
          e.clientY - rect.top,
          false,
        );
      } else
        move((c) => ({ ...c, x: c.x - e.deltaX, y: c.y - e.deltaY }), false);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoom, move]);

  const groupById = useMemo(
    () => new Map<string, Hub>(clusters.map((c) => [c.id, c])),
    [clusters],
  );
  const dots = useMemo(() => {
    const list: Dot[] = [];
    for (const c of clusters)
      list.push({
        ...c,
        hub: true,
        groupId: c.id,
        title: c.label || c.title,
        caption: counted(c.ids.length, "kavram"),
      });
    for (const n of visible) {
      const p = positions.get(n.id);
      if (!p) continue;
      const count = n.requires.length;
      const status = showStatus(scope, n.id);
      list.push({
        ...p,
        id: n.id,
        title: n.title,
        section: n.parentId,
        mark: status !== "untested",
        caption:
          states[status][1] + (count ? " · " + counted(count, "ön koşul") : ""),
      });
    }
    return list;
  }, [clusters, positions, visible, activeId, learner, getUILanguage()]);
  const palette = useMemo(
    () =>
      new Map<string, string>(
        clusters.map((c, i) => [c.id, "var(--cl-" + (i % tones) + ")"]),
      ),
    [clusters],
  );
  const detail = camera.k >= 1.16;
  const anchor =
    hover != null && (positions.has(hover) || groupById.has(hover))
      ? hover
      : picked;
  const connections = useMemo(() => {
    if (!anchor) return empty;
    const ids = new Set([anchor]);
    for (const edge of arrows) {
      if (edge.from === anchor) ids.add(edge.to);
      if (edge.to === anchor) ids.add(edge.from);
    }
    return ids;
  }, [anchor, arrows]);
  const labels = useMemo(() => {
    if (road || !size.w) return new Map();
    const bounds =
      camera.k <= fitScale
        ? {
            x: (width * camera.k - size.w) / 2 + 8,
            y: (height * camera.k - size.h + 36) / 2 + 8,
            w: size.w - 16,
            h: size.h - 68,
          }
        : undefined;
    return placeLabels(
      dots,
      camera.k,
      picked ?? activeId,
      picked ? linked : empty,
      detail,
      visible.length > 30 && camera.k <= fitScale * 1.1,
      bounds,
    );
  }, [
    road,
    size.w,
    dots,
    camera.k,
    picked,
    activeId,
    detail,
    fontsReady,
    fitScale,
    visible.length,
    linked,
    width,
    height,
    size.h,
  ]);
  const path = useMemo(
    () =>
      road ? routeFocus(course, picked ?? activeId ?? selected.id) : empty,
    [road, course, picked, activeId, selected.id],
  );
  const shown = new Set(dots.map((d) => d.id));
  const roverId =
    [rover, picked, activeId].find((id) => id && shown.has(id)) ?? dots[0]?.id;
  const step = (from: (typeof dots)[number], key: string) => {
    const dir = (
      {
        ArrowRight: [1, 0],
        ArrowLeft: [-1, 0],
        ArrowDown: [0, 1],
        ArrowUp: [0, -1],
      } as Record<string, number[]>
    )[key];
    if (!dir) return false;
    let best: (typeof dots)[number] | undefined,
      score = Infinity;
    for (const d of dots) {
      if (d.id === from.id) continue;
      const dx = d.x - from.x,
        dy = d.y - from.y;
      const along = dx * dir[0] + dy * dir[1];
      if (along <= 0) continue;
      const value = along + 2 * Math.abs(dx * dir[1] - dy * dir[0]);
      if (value < score) {
        score = value;
        best = d;
      }
    }
    if (best) {
      setRover(best.id);
      const name = CSS.escape(best.id);
      area.current
        ?.querySelector<HTMLElement>(
          '[data-node="' + name + '"], [data-group="' + name + '"]',
        )
        ?.focus();
    }
    return true;
  };
  const tip = hover && (positions.get(hover) ?? groupById.get(hover));
  const group = groupById.get(hover);
  const item = nodes.get(hover);
  const tipX = tip && camera.x + camera.k * tip.x;
  const tipY = tip && camera.y + camera.k * tip.y;
  const tipGap =
    tip &&
    12 +
      (road
        ? (nodeHeight * camera.k) / 2
        : radius({ ...tip, hub: !!group }, camera.k));
  const toggle = (id: string) => {
    setHover(undefined);
    const next = new Set(folded);
    if (!next.delete(id)) {
      if (inspecting && groupById.get(id)?.ids.includes(selected.id))
        scope.dismiss();
      next.add(id);
    }
    setFolded(next);
  };

  // Geometry uses world units. Dot sizes are clamped in screen pixels, so
  // recompute the endpoints at zoom boundaries without running the simulation.
  const endpoints = useMemo(
    () =>
      road
        ? null
        : new Map(
            dots.map((p) => [
              p.id,
              { x: p.x, y: p.y, r: radius(p, camera.k) / camera.k },
            ]),
          ),
    [dots, road, camera.k],
  );
  const edges = useMemo(() => {
    const rest = [],
      lit = [];
    for (const edge of arrows) {
      const { from, to, type } = edge;
      const lane = road ? (edge as Lane) : undefined;
      const near = from === anchor || to === anchor;
      const route = path.has(from) && path.has(to);
      const directed = type === "requires" || type === "applies";
      const arrow = !road && directed && (near || focused);
      const a = positions.get(from)?.groupId,
        b = positions.get(to)?.groupId;
      const element = (
        <path
          key={JSON.stringify([from, to, type])}
          className="atlas-edge"
          d={
            lane
              ? lane.route
              : curve(
                  endpoints.get(from),
                  endpoints.get(to),
                  arrow ? 1.5 / camera.k : 0,
                )
          }
          data-edge={from + ">" + to}
          data-type={type}
          data-secondary={(lane && !lane.primary) || undefined}
          data-cross={(!!a && !!b && a !== b) || undefined}
          data-near={near || undefined}
          data-route={route || undefined}
          data-dim={(!!anchor && !near && !route) || undefined}
          markerEnd={arrow ? "url(#" + marker + ")" : undefined}
        />
      );
      (near || (road && route) ? lit : rest).push(element);
    }
    return [...rest, ...lit];
  }, [
    arrows,
    path,
    anchor,
    road,
    focused,
    marker,
    endpoints,
    camera.k,
    positions,
  ]);

  return (
    <div className="atlas-canvas" data-road={road || undefined}>
      <div
        className="atlas-viewport"
        role="group"
        tabIndex={0}
        ref={area}
        aria-label={t("Oklarla kaydır, + ve − ile yakınlaştır veya uzaklaştır, 0 ile sığdır")}
        onPointerDown={(e) => {
          if (e.button || (e.target as HTMLElement).closest("button")) return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            start: camera,
            moved: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = drag.current;
          if (!p) return;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          if (!p.moved && Math.hypot(dx, dy) < 3) return;
          p.moved = true;
          move({ ...p.start, x: p.start.x + dx, y: p.start.y + dy }, false);
        }}
        onPointerUp={() => {
          if (drag.current && !drag.current.moved && inspecting)
            scope.dismiss();
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          const delta: Record<string, number[]> = {
            ArrowUp: [0, 70],
            ArrowDown: [0, -70],
            ArrowLeft: [70, 0],
            ArrowRight: [-70, 0],
          };
          if (delta[e.key]) {
            const [dx, dy] = delta[e.key];
            move({ ...camera, x: camera.x + dx, y: camera.y + dy });
          } else if (e.key === "0") move(frame());
          else if (e.key === "+" || e.key === "=") zoom(1.3);
          else if (e.key === "-") zoom(1 / 1.3);
          else return;
          e.preventDefault();
        }}
      >
        <div
          className="atlas-plane"
          data-smooth={smooth || undefined}
          style={
            {
              width,
              height,
              transform:
                "translate(" +
                camera.x +
                "px," +
                camera.y +
                "px) scale(" +
                camera.k +
                ")",
              "--inverse": 1 / camera.k,
            } as CSSProperties
          }
        >
          <svg
            className="atlas-edges"
            width={width}
            height={height}
            aria-hidden
          >
            <defs>
              <marker
                id={marker}
                markerWidth="5"
                markerHeight="5"
                refX="4.5"
                refY="2.5"
                orient="auto"
              >
                <path d="M0 0 L5 2.5 L0 5 Z" fill="context-stroke" />
              </marker>
            </defs>
            {edges}
          </svg>
          {dots.map((p) => {
            const { id, hub } = p;
            const selectedNode = !hub && picked === id;
            const label = labels.get(id);
            const status = hub ? undefined : showStatus(scope, id);
            const dim =
              !!anchor &&
              !connections.has(id) &&
              !(road && !hover && path.has(id));
            const diameter = road ? 0 : 2 * radius(p, camera.k);
            const hit = road
              ? nodeWidth
              : Math.max(diameter + 4, Math.min(18, 40 * camera.k));
            return (
              <button
                key={id}
                className={hub ? "atlas-hub" : "atlas-node"}
                data-node={hub ? undefined : id}
                data-group={hub ? id : undefined}
                data-active={activeId === id || undefined}
                data-status={status}
                data-dim={dim || undefined}
                data-route={path.has(id) || undefined}
                aria-pressed={hub ? undefined : selectedNode}
                aria-expanded={hub ? !p.closed : undefined}
                aria-label={
                  hub
                    ? groupById.get(id).title
                    : p.title + " · " + states[status][1]
                }
                aria-describedby={hover === id ? marker + "-tip" : undefined}
                tabIndex={id === roverId ? 0 : -1}
                onKeyDown={(e) => {
                  if (step(p, e.key)) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
                style={
                  {
                    left: p.x,
                    top: p.y,
                    width: hit,
                    height: road ? nodeHeight : hit,
                    "--tone": hub || !road ? palette.get(p.groupId) : undefined,
                    "--diameter": diameter + "px",
                  } as CSSProperties
                }
                onPointerEnter={(e) => {
                  if (!drag.current && e.pointerType !== "touch") setHover(id);
                }}
                onPointerLeave={() => setHover(undefined)}
                onFocus={(e) => {
                  setRover(id);
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  const x = camera.x + p.x * camera.k,
                    y = camera.y + p.y * camera.k;
                  if (x < 16 || y < 16 || x > size.w - 16 || y > size.h - 60)
                    move({
                      k: camera.k,
                      x: size.w / 2 - p.x * camera.k,
                      y: size.h / 2 - p.y * camera.k,
                    });
                  setHover(id);
                }}
                onBlur={() => setHover(undefined)}
                onClick={() => {
                  if (hub) toggle(id);
                  else {
                    setHover(undefined);
                    scope.choose(id);
                  }
                }}
              >
                {road ? (
                  <>
                    <Mark status={status} />
                    <span className="atlas-road-title">{p.title}</span>
                  </>
                ) : (
                  <>
                    <span className="atlas-dot">
                      {p.closed && <Icon name="plus" />}
                    </span>
                    {label && (!dim || hub) && (
                      <span
                        className="atlas-label"
                        style={{
                          left: "calc(50% + " + label.x + "px)",
                          top: "calc(50% + " + label.y + "px)",
                          width: label.w,
                        }}
                      >
                        <span>
                          {p.mark && <Mark status={status} />}
                          {label.text}
                        </span>
                        {label.caption && <small>{label.caption}</small>}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
        {tip && (group || item) && (
          <div
            id={marker + "-tip"}
            role="tooltip"
            className="atlas-tooltip"
            style={{
              left: clamp(tipX, 118, size.w - 118),
              top: tipY < 150 ? tipY + tipGap : tipY - tipGap,
              transform:
                tipY < 150 ? "translateX(-50%)" : "translate(-50%,-100%)",
            }}
          >
            {group?.title ?? item.title}
            <small>
              {!group && <Mark status={showStatus(scope, item.id)} />}
              {group
                ? counted(group.ids.length, "kavram") + " · " +
                  (group.closed ? t("Aç") : t("Daralt"))
                : states[showStatus(scope, item.id)][1] +
                  (item.requires.length
                    ? " · " + counted(item.requires.length, "ön koşul")
                    : "")}
            </small>
          </div>
        )}
      </div>
      <AtlasLegend className="atlas-legend" />
      <div className="atlas-tools">
        <div className="toolbar-float">
          <button
            data-tool="focus"
            aria-pressed={focused}
            title={t("Seçilen kavramın bağlantılarını göster")}
            onClick={() => {
              setFocused(!focused);
              setFolded(empty);
            }}
          >
            <Icon name="focus" />
            {t("Odak")}
          </button>
          {!road && !!clusters.length && (
            <button
              data-tool="collapse"
              onClick={() => {
                if (!folded.size && inspecting) scope.dismiss();
                setFolded(
                  folded.size ? empty : new Set(clusters.map((c) => c.id)),
                );
              }}
            >
              <Icon
                name={folded.size ? "chevrons-up-down" : "chevrons-down-up"}
              />
              {folded.size ? t("Tümünü aç") : t("Tümünü daralt")}
            </button>
          )}
        </div>
        <ZoomBar
          level={Math.round(camera.k * 100)}
          zoomOut={() => zoom(1 / 1.3)}
          zoomIn={() => zoom(1.3)}
          fit={() => move(frame())}
          canOut={camera.k > minZoom}
          canIn={camera.k < maxZoom}
          keys
        />
      </div>
      {dots.length >= 20 &&
        size.w > 500 &&
        (width * camera.k > size.w * 1.25 ||
          height * camera.k > size.h * 1.25) && (
          <svg
            className="atlas-mini"
            viewBox={"0 0 " + width + " " + height}
            role="img"
            aria-label={t("Küçük harita")}
            onPointerDown={(e) => {
              const m = e.currentTarget.getScreenCTM();
              if (!m) return;
              const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                m.inverse(),
              );
              move({
                ...camera,
                x: size.w / 2 - clamp(p.x, 0, width) * camera.k,
                y: size.h / 2 - clamp(p.y, 0, height) * camera.k,
              });
            }}
          >
            {dots.map((p) =>
              road ? (
                <rect
                  key={p.id}
                  x={p.x - nodeWidth / 2}
                  y={p.y - nodeHeight / 2}
                  width={nodeWidth}
                  height={nodeHeight}
                  rx={6}
                  style={{
                    fill:
                      p.id === picked ? "var(--accent)" : "var(--line-strong)",
                  }}
                />
              ) : (
                <circle
                  key={p.id}
                  cx={p.x}
                  cy={p.y}
                  r={p.r * 1.35}
                  style={{ fill: palette.get(p.groupId) }}
                />
              ),
            )}
            <rect
              className="atlas-mini-frame"
              x={-camera.x / camera.k}
              y={-camera.y / camera.k}
              width={size.w / camera.k}
              height={size.h / camera.k}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
    </div>
  );
}
