"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  layoutDependencies,
  nodeHeight,
  nodeWidth,
} from "./dependency-layout.mjs";
import "./dependency.css";

type MapTopic = { title: string; status: string };
type MapConcept<Topic> = {
  topic: Topic;
  incoming: number[];
  outgoing: number[];
};

const statuses = {
  gray: "Bekliyor",
  recalled: "Hatırlandı",
  blue: "Öğreniliyor",
  yellow: "Tekrar gerekli",
  green: "Uygulandı",
  purple: "Bağımsız çözüldü",
};
type Status = keyof typeof statuses;

const minZoom = 50;
const maxZoom = 200;
const zoomStep = 25;

export function DependencyMap<Topic extends MapTopic>({
  concepts,
  current,
  select,
}: {
  concepts: MapConcept<Topic>[];
  current: MapConcept<Topic>;
  select: (topic: Topic) => void;
}) {
  const layout = useMemo(() => layoutDependencies(concepts), [concepts]);
  const selected = concepts.indexOf(current);
  const [zoom, setZoom] = useState(100);
  const viewport = useRef<HTMLDivElement>(null);
  const id = useId();
  const scale = zoom / 100;

  useEffect(() => {
    const area = viewport.current;
    const position = layout.nodes[selected];
    if (!area || !position) return;
    const left = position.x * scale;
    const top = position.y * scale;
    const right = left + nodeWidth * scale;
    const bottom = top + nodeHeight * scale;
    if (left < area.scrollLeft || right > area.scrollLeft + area.clientWidth) {
      area.scrollLeft = (left + right - area.clientWidth) / 2;
    }
    if (top < area.scrollTop || bottom > area.scrollTop + area.clientHeight) {
      area.scrollTop = (top + bottom - area.clientHeight) / 2;
    }
  }, [layout, scale, selected]);

  return (
    <section className="dependency-map" aria-labelledby={`${id}-title`}>
      <header className="dependency-heading">
        <div>
          <h3 id={`${id}-title`}>Kavram ağı</h3>
          <p>
            {concepts.length} kavram · {layout.edges.length} ön koşul bağlantısı
          </p>
        </div>
        <div
          className="dependency-zoom"
          role="group"
          aria-label="Harita yakınlaştırma"
        >
          <button
            type="button"
            disabled={zoom <= minZoom}
            onClick={() =>
              setZoom((value) => Math.max(minZoom, value - zoomStep))
            }
            aria-label="Uzaklaştır"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setZoom(100)}
            aria-label={`Yakınlaştırma yüzde ${zoom}. Yüzde 100'e dön`}
          >
            %{zoom}
          </button>
          <button
            type="button"
            disabled={zoom >= maxZoom}
            onClick={() =>
              setZoom((value) => Math.min(maxZoom, value + zoomStep))
            }
            aria-label="Yakınlaştır"
          >
            +
          </button>
        </div>
      </header>
      <div
        ref={viewport}
        className="dependency-viewport"
        role="region"
        aria-label="Kaydırılabilir kavram ağı"
        tabIndex={0}
      >
        <div
          className="dependency-surface"
          style={{ width: layout.width * scale, height: layout.height * scale }}
        >
          <div
            className="dependency-plane"
            style={{
              width: layout.width,
              height: layout.height,
              transform: `scale(${scale})`,
            }}
          >
            <svg
              className="dependency-edges"
              width={layout.width}
              height={layout.height}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id={`${id}-arrow`}
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3.5"
                  orient="auto"
                  markerUnits="userSpaceOnUse"
                >
                  <path d="M0 0 L7 3.5 L0 7 Z" fill="context-stroke" />
                </marker>
              </defs>
              {layout.edges.map(({ from, to, path }) => (
                <path
                  key={`${from}-${to}`}
                  d={path}
                  className={
                    from === selected || to === selected
                      ? "dependency-edge is-related"
                      : "dependency-edge"
                  }
                  markerEnd={`url(#${id}-arrow)`}
                />
              ))}
            </svg>
            {concepts.map(({ topic }, i) => {
              const status: Status = Object.hasOwn(statuses, topic.status)
                ? (topic.status as Status)
                : "gray";
              return (
                <button
                  key={i}
                  type="button"
                  className="dependency-node"
                  aria-pressed={i === selected}
                  aria-label={`${topic.title} · ${statuses[status]}`}
                  title={topic.title}
                  onClick={() => select(topic)}
                  style={{
                    left: layout.nodes[i].x,
                    top: layout.nodes[i].y,
                    width: nodeWidth,
                    height: nodeHeight,
                  }}
                >
                  <span
                    className="dependency-dot"
                    data-status={status}
                    aria-hidden="true"
                  />
                  <span>{topic.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <ul className="dependency-legend" aria-label="Kavram durumları">
        {Object.entries(statuses).map(([status, label]) => (
          <li key={status}>
            <span
              className="dependency-dot"
              data-status={status}
              aria-hidden="true"
            />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
