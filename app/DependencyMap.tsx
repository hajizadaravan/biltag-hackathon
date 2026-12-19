"use client";
import { percent, t } from "./ui-i18n";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { atlasLayout, curve } from "./atlas-layout.mjs";
import { type Dot, placeLabels, radius } from "./atlas-labels";
import {
  layoutDependencies,
  nodeHeight,
  nodeWidth,
} from "./dependency-layout.mjs";
import { StateIcon } from "./Plan";
import { Icon } from "./workspace";
import "./dependency.css";

type MapTopic = { title: string; status: string };
type MapConcept<Topic> = {
  topic: Topic;
  incoming: number[];
  outgoing: number[];
};

export const statuses = {
  get gray() { return t("Bekliyor"); },
  get recalled() { return t("Hatırlandı"); },
  get blue() { return t("Öğreniliyor"); },
  get yellow() { return t("Tekrar gerekli"); },
  get green() { return t("Uygulandı"); },
  get purple() { return t("Bağımsız çözüldü"); },
};
type Status = keyof typeof statuses;

const minZoom = 50;
const maxZoom = 200;
const zoomStep = 25;
const hues = 8;

export type Place = { x: number; y: number; width: number; height: number };
type Point = [number, number];

// An orthogonal line through the points, with rounded corners.
export function rounded(points: Point[], radius = 8) {
  const pts = points.filter(
    (p, i) => !i || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1],
  );
  let out = "M " + pts[0][0] + " " + pts[0][1];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i],
      [cx, cy] = pts[i + 1];
    const r = Math.min(
      radius,
      Math.hypot(bx - ax, by - ay) / 2,
      Math.hypot(cx - bx, cy - by) / 2,
    );
    const ux = Math.sign(bx - ax),
      uy = Math.sign(by - ay),
      vx = Math.sign(cx - bx),
      vy = Math.sign(cy - by);
    out +=
      " L " + (bx - ux * r) + " " + (by - uy * r) +
      " Q " + bx + " " + by + " " + (bx + vx * r) + " " + (by + vy * r);
  }
  const last = pts[pts.length - 1];
  return out + " L " + last[0] + " " + last[1];
}

type Box = { x: number; y: number; top: number };
function flowPath(a: Box, b: Box, long: boolean) {
  const sx = a.x + nodeWidth,
    sy = a.y + nodeHeight / 2,
    ey = b.y + nodeHeight / 2;
  if (a.x === b.x) {
    const bend = sx + (sy < ey ? 20 : 32);
    return rounded([
      [sx, sy],
      [bend, sy],
      [bend, ey],
      [sx + 2, ey],
    ]);
  }
  const ex = b.x - 2;
  if (long) {
    const lane = a.top - 12;
    return rounded([
      [sx, sy],
      [sx + 26, sy],
      [sx + 26, lane],
      [ex - 26, lane],
      [ex - 26, ey],
      [ex, ey],
    ]);
  }
  const mid = (sx + ex) / 2;
  return rounded([
    [sx, sy],
    [mid, sy],
    [mid, ey],
    [ex, ey],
  ]);
}

const statusOf = (s: string): Status =>
  Object.hasOwn(statuses, s) ? (s as Status) : "gray";
// Room around the network for names near its edge.
const margin = 64;

export function DependencyMap<Topic extends MapTopic>({
  concepts,
  current,
  select,
  clusters,
  muted,
  initialZoom = 100,
  title = t("Kavram ağı"),
  onPlace,
  look = "flow",
}: {
  concepts: MapConcept<Topic>[];
  current?: MapConcept<Topic>;
  select: (topic: Topic) => void;
  clusters?: { of: number[]; labels: string[] };
  muted?: Set<number>;
  initialZoom?: number;
  title?: string;
  onPlace?: (place: Place | null) => void;
  look?: "flow" | "network";
}) {
  const network = look === "network";
  const layout = useMemo(() => layoutDependencies(concepts), [concepts]);
  const selected = current ? concepts.indexOf(current) : -1;
  const [zoom, setZoom] = useState(initialZoom);
  const [hover, setHover] = useState(-1);
  const [aspect, setAspect] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const id = useId();
  const scale = zoom / 100;
  const level = zoom <= 75 ? "far" : "near";

  useEffect(() => {
    if (!network) return;
    const el = viewport.current;
    if (!el) return;
    const measure = () => {
      const a = el.clientWidth / (el.clientHeight || 1);
      setAspect(Math.round(Math.max(0.6, Math.min(2.4, a)) * 4) / 4);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    Promise.all(
      ["400 12px Inter", "600 13px Inter"].map((font) =>
        document.fonts.load(font, "aəİıöüğşç"),
      ),
    )
      .catch(() => undefined)
      .then(() => setFontsReady(true));
    return () => observer.disconnect();
  }, [network]);

  const web = useMemo(() => {
    if (!network || !aspect) return null;
    const groups = new Map<
      string,
      { id: string; title: string; parentId: null }
    >();
    const nodes = concepts.map((c, i) => {
      const g = clusters?.of[i] ?? 0;
      const parentId = "c" + g;
      if (!groups.has(parentId))
        groups.set(parentId, {
          id: parentId,
          title: clusters?.labels[g] ?? title,
          parentId: null,
        });
      return {
        id: "n" + i,
        parentId,
        title: c.topic.title,
        requires: c.incoming
          .filter((j) => j !== i && concepts[j])
          .map((j) => "n" + j),
      };
    });
    const result = atlasLayout(nodes, groups, false, new Set(), aspect, []);
    const hubs = result.clusters.map(
      (c: { id: string; label: string; x: number; y: number; r: number }) => ({
        ...c,
        x: c.x + margin,
        y: c.y + margin,
        hue: Number(c.id.slice(1)) % hues,
      }),
    );
    const place = new Map<string, { x: number; y: number; r: number }>();
    for (const [key, p] of result.positions as Map<
      string,
      { x: number; y: number; r: number }
    >)
      place.set(key, { x: p.x + margin, y: p.y + margin, r: p.r });
    for (const h of hubs) place.set(h.id, h);
    const links = (
      result.arrows as { from: string; to: string; type: string }[]
    ).filter((a) => place.has(a.from) && place.has(a.to));
    return {
      width: result.width + margin * 2,
      height: result.height + margin * 2,
      hubs,
      place,
      links,
    };
  }, [network, aspect, concepts, clusters, title]);

  const anchor = hover >= 0 ? hover : selected;
  const near = useMemo(() => {
    const ids = new Set<number>();
    if (anchor < 0 || !concepts[anchor]) return ids;
    ids.add(anchor);
    for (const j of concepts[anchor].incoming) ids.add(j);
    for (const j of concepts[anchor].outgoing) ids.add(j);
    return ids;
  }, [anchor, concepts]);

  const labels = useMemo(() => {
    if (!web) return new Map<string, { x: number; y: number; w: number; text: string }>();
    const dots: Dot[] = [
      ...web.hubs.map((h: { id: string; x: number; y: number; r: number; label: string }) => ({
        id: h.id,
        x: h.x,
        y: h.y,
        r: h.r,
        groupId: h.id,
        title: h.label,
        hub: true,
      })),
      ...concepts.map((c, i) => {
        const p = web.place.get("n" + i)!;
        return {
          id: "n" + i,
          x: p.x,
          y: p.y,
          r: p.r,
          groupId: "c" + (clusters?.of[i] ?? 0),
          title: c.topic.title,
          mark: statusOf(c.topic.status) !== "gray",
        };
      }),
    ];
    return placeLabels(
      dots,
      scale,
      selected >= 0 ? "n" + selected : "",
      new Set(),
      false,
      false,
    );
  }, [web, concepts, clusters, scale, selected, fontsReady]);

  const hulls = useMemo(() => {
    if (!clusters || network) return [];
    const boxes = new Map<number, number[]>();
    concepts.forEach((_, i) => {
      const c = clusters.of[i];
      const n = layout.nodes[i];
      if (c === undefined || !n) return;
      const b = boxes.get(c);
      if (!b) boxes.set(c, [n.x, n.y, n.x + nodeWidth, n.y + nodeHeight]);
      else {
        b[0] = Math.min(b[0], n.x);
        b[1] = Math.min(b[1], n.y);
        b[2] = Math.max(b[2], n.x + nodeWidth);
        b[3] = Math.max(b[3], n.y + nodeHeight);
      }
    });
    return [...boxes].map(([c, [x1, y1, x2, y2]]) => ({
      c,
      x: x1 - 12,
      y: y1 - 12,
      width: x2 - x1 + 24,
      height: y2 - y1 + 24,
    }));
  }, [clusters, concepts, layout, network]);

  const edges = useMemo(() => {
    if (!web)
      return layout.edges.map(
        ({ from, to, path }: { from: number; to: number; path: string }) => ({
          key: from + "-" + to,
          from,
          to,
          d: flowPath(layout.nodes[from], layout.nodes[to], path.includes(" Q ")),
          contains: false,
        }),
      );
    // Screen radii are fixed, so trim each curve by the drawn size.
    const at = (key: string) => {
      const p = web.place.get(key)!;
      const hub = key[0] === "c";
      const r = radius({ hub, r: p.r } as Dot, scale) + (hub ? 2 : 1.5);
      return { x: p.x, y: p.y, r: r / scale };
    };
    return web.links.map((a) => ({
      key: a.from + "-" + a.to + "-" + a.type,
      from: a.type === "contains" ? -1 : Number(a.from.slice(1)),
      to: Number(a.to.slice(1)),
      d: curve(at(a.from), at(a.to), 2 / scale),
      contains: a.type === "contains",
    }));
  }, [web, layout, scale]);

  useEffect(() => {
    const area = viewport.current;
    const node = area?.querySelector<HTMLElement>(
      '.dependency-node[aria-pressed="true"]',
    );
    if (!area || !node) return;
    const a = area.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    const style = getComputedStyle(area);
    const left = a.left + parseFloat(style.paddingLeft);
    const right = a.right - parseFloat(style.paddingRight);
    if (r.left < left || r.right > right)
      area.scrollLeft += (r.left + r.right) / 2 - (left + right) / 2;
    if (r.top < a.top || r.bottom > a.bottom)
      area.scrollTop += (r.top + r.bottom) / 2 - (a.top + a.bottom) / 2;
  }, [layout, web, scale, selected]);

  useEffect(() => {
    const area = viewport.current;
    if (!onPlace || !area) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const node = area.querySelector<HTMLElement>(
          '.dependency-node[aria-pressed="true"]',
        );
        if (!node) return onPlace(null);
        const a = area.getBoundingClientRect();
        const r = node.getBoundingClientRect();
        onPlace({
          x: r.left - a.left,
          y: r.top - a.top,
          width: r.width,
          height: r.height,
        });
      });
    };
    measure();
    area.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [onPlace, layout, web, scale, selected]);

  const width = web ? web.width : layout.width;
  const height = web ? web.height : layout.height;
  const related = (from: number, to: number) =>
    anchor >= 0 && (from === anchor || to === anchor);

  return (
    <section
      className="dependency-map"
      data-level={level}
      data-look={look}
      data-hover={hover >= 0 || undefined}
      aria-labelledby={`${id}-title`}
    >
      <h3 id={`${id}-title`} className="visually-hidden">
        {title}
      </h3>
      <div
        className="dependency-zoom toolbar-float"
        role="group"
        aria-label={t("Harita yakınlaştırma")}
      >
        <button
          type="button"
          className="icon-button"
          disabled={zoom <= minZoom}
          onClick={() =>
            setZoom((value) => Math.max(minZoom, value - zoomStep))
          }
          aria-label={t("Uzaklaştır")}
          title={t("Uzaklaştır")}
        >
          <Icon name="minus" size={16} />
        </button>
        <button
          type="button"
          className="zoom-value"
          onClick={() => setZoom(100)}
          aria-label={t("Yakınlaştırma yüzde {0}. Yüzde 100'e dön", zoom)}
        >
          {percent(zoom)}
        </button>
        <button
          type="button"
          className="icon-button"
          disabled={zoom >= maxZoom}
          onClick={() =>
            setZoom((value) => Math.min(maxZoom, value + zoomStep))
          }
          aria-label={t("Yakınlaştır")}
          title={t("Yakınlaştır")}
        >
          <Icon name="plus" size={16} />
        </button>
      </div>
      <div
        ref={viewport}
        className="dependency-viewport"
        role="region"
        aria-label={t("Kaydırılabilir kavram ağı")}
        tabIndex={0}
      >
        <div
          className="dependency-surface"
          style={{ width: width * scale, height: height * scale }}
        >
          <div
            className="dependency-plane"
            style={
              {
                width,
                height,
                transform: `scale(${scale})`,
                "--inverse": 1 / scale,
              } as React.CSSProperties
            }
          >
            {hulls.map((h) => (
              <div
                key={h.c}
                className="dependency-cluster"
                data-hue={h.c % hues}
                style={{
                  left: h.x,
                  top: h.y,
                  width: h.width,
                  height: h.height,
                }}
                aria-hidden="true"
              >
                <span style={{ fontSize: 12 / scale }}>
                  {clusters!.labels[h.c]}
                </span>
              </div>
            ))}
            <svg
              className="dependency-edges"
              width={width}
              height={height}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id={`${id}-arrow`}
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                  markerUnits="userSpaceOnUse"
                >
                  <path d="M0 0 L6 3 L0 6 Z" fill="context-stroke" />
                </marker>
              </defs>
              {edges.map((e) => {
                const near = !e.contains && related(e.from, e.to);
                return (
                  <path
                    key={e.key}
                    d={e.d}
                    className={
                      near ? "dependency-edge is-related" : "dependency-edge"
                    }
                    data-kind={e.contains ? "contains" : undefined}
                    data-fade={
                      (anchor >= 0 && !near && network) || undefined
                    }
                    markerEnd={network && near ? `url(#${id}-arrow)` : undefined}
                  />
                );
              })}
            </svg>
            {web?.hubs.map(
              (h: { id: string; x: number; y: number; r: number; hue: number }) => {
                const label = labels.get(h.id);
                const r = radius({ hub: true, r: h.r } as Dot, scale);
                return (
                  <span
                    key={h.id}
                    className="dependency-hub"
                    data-hue={h.hue}
                    aria-hidden="true"
                    style={{ left: h.x, top: h.y, width: r * 2, height: r * 2 }}
                  >
                    {label && (
                      <span
                        className="dependency-label"
                        style={{
                          left: "calc(50% + " + label.x + "px)",
                          top: "calc(50% + " + label.y + "px)",
                          width: label.w,
                        }}
                      >
                        {label.text}
                      </span>
                    )}
                  </span>
                );
              },
            )}
            {concepts.map(({ topic }, i) => {
              const status = statusOf(topic.status);
              const dim = !!muted?.has(i);
              const hue =
                clusters?.of[i] !== undefined ? clusters.of[i] % hues : undefined;
              if (web) {
                const p = web.place.get("n" + i)!;
                const r = radius({ r: p.r } as Dot, scale);
                const label = labels.get("n" + i);
                return (
                  <button
                    key={i}
                    type="button"
                    className="dependency-node"
                    aria-pressed={i === selected}
                    aria-label={`${topic.title} · ${statuses[status]}`}
                    data-dim={dim || undefined}
                    data-hue={hue}
                    data-status={status}
                    data-label={label ? true : undefined}
                    data-fade={(anchor >= 0 && !near.has(i)) || undefined}
                    onClick={() => select(topic)}
                    onPointerEnter={() => setHover(i)}
                    onPointerLeave={() => setHover(-1)}
                    style={{
                      left: p.x,
                      top: p.y,
                      width: r * 2 + 12,
                      height: r * 2 + 12,
                    }}
                  >
                    <span
                      className="dependency-dot"
                      style={{ width: r * 2, height: r * 2 }}
                      aria-hidden="true"
                    />
                    <span
                      className="dependency-label"
                      aria-hidden="true"
                      style={
                        label
                          ? {
                              left: "calc(50% + " + label.x + "px)",
                              top: "calc(50% + " + label.y + "px)",
                              width: label.w,
                            }
                          : undefined
                      }
                    >
                      {status !== "gray" && (
                        <StateIcon state={status} size={12} />
                      )}
                      {label?.text ?? topic.title}
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={i}
                  type="button"
                  className="dependency-node"
                  aria-pressed={i === selected}
                  aria-label={`${topic.title} · ${statuses[status]}`}
                  title={`${topic.title} · ${statuses[status]}`}
                  data-dim={dim || undefined}
                  data-hue={hue}
                  data-status={status}
                  onClick={() => select(topic)}
                  style={{
                    left: layout.nodes[i].x,
                    top: layout.nodes[i].y,
                    width: nodeWidth,
                    height: nodeHeight,
                  }}
                >
                  <StateIcon state={status} />
                  <span className="dependency-text">
                    <span className="dependency-title">{topic.title}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Legend() {
  return (
    <ul className="dependency-legend" aria-label={t("Kavram durumları")}>
      {Object.entries(statuses).map(([status, label]) => (
        <li key={status}>
          <StateIcon state={status} size={12} />
          {label}
        </li>
      ))}
    </ul>
  );
}
