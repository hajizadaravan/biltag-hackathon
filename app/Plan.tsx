import { useState } from "react";
import { planOrder, stages } from "./session-map.mjs";
import type { SessionMapData } from "./SessionMap";
import { Icon } from "./workspace";

export function StagePath({
  stage,
  open,
}: {
  stage: number;
  open: (name: string) => boolean;
}) {
  const [note, setNote] = useState("");
  return (
    <>
      <ol className="lesson-path" aria-label="Ders aşamaları">
        {stages.map((name: string, i: number) => {
          const state = i < stage ? "done" : i === stage ? "now" : "next";
          const said =
            state === "done" ? "tamamlandı" : state === "now" ? "şu an" : "sırada";
          return (
            <li
              key={name}
              data-state={state}
              aria-current={state === "now" ? "step" : undefined}
              className={state === "done" ? "passed" : ""}
            >
              <button
                type="button"
                aria-label={`${name} · ${said}`}
                aria-disabled={state === "next" || undefined}
                title={
                  state === "done"
                    ? "Bu bölümü oku"
                    : state === "next"
                      ? "Bu aşama henüz açılmadı"
                      : undefined
                }
                onClick={() => {
                  // A later stage never closes the question or moves ahead.
                  if (state === "next") return setNote("");
                  if (state === "done")
                    setNote(
                      open(name)
                        ? ""
                        : "Bu bölümde gösterilecek bir yanıt yok ya da bağımsız çalışmada gizli.",
                    );
                }}
              >
                <span aria-hidden="true">{state === "done" ? "✓" : i + 1}</span>
                {name}
              </button>
            </li>
          );
        })}
      </ol>
      {note && (
        <p className="plan-note" role="status">
          {note}
        </p>
      )}
    </>
  );
}

export function SessionPlan({
  map,
  error,
  adaptive,
  guarded,
  pending,
  openMap,
  openStage,
  children,
}: {
  map: SessionMapData | null;
  error: string;
  adaptive: boolean;
  guarded: boolean;
  pending: boolean;
  openMap: (id?: string) => void;
  openStage: (name: string) => boolean;
  children?: React.ReactNode;
}) {
  const reason =
    map?.detour?.reason ??
    (pending ? "Yanıtın kaydedildi, değerlendirme bekliyor." : null);
  const title = (id: string) => map?.nodes.find((n) => n.id === id)?.title ?? id;
  return (
    <div className={"plan" + (adaptive ? " adaptive-plan" : "")}>
      <small className="tiny-label">Öğrenme yolu</small>
      <StagePath stage={map?.stage ?? 1} open={openStage} />
      <button
        type="button"
        className="map-link"
        data-help={guarded || undefined}
        aria-describedby={guarded ? "map-help-note" : undefined}
        onClick={() => openMap()}
      >
        <Icon name="graph" size={15} />
        Bilgi haritam ↗
      </button>
      {guarded && (
        <p className="plan-note" id="map-help-note">
          Haritayı şimdi açarsan bu soru yardımlı kaydedilir.
        </p>
      )}
      {children}
      {!children && error && (
        <p className="plan-note" role="alert">
          Konular yüklenemedi. {error}
        </p>
      )}
      {!children && map && (
        <>
          {map.nodes.length ? (
            <ul className="path" aria-label="Oturumdaki konular">
              {planOrder(map).map((n) => {
                const waiting = map.detour && n.target && !n.active;
                const sub = waiting
                  ? `${n.label} · ${title(map.activeId ?? "")}`
                  : n.active && map.detour
                    ? map.detour.tag
                    : n.label;
                const body = (
                  <>
                    <b className={n.dot} aria-hidden="true" />
                    <span>
                      {n.title}
                      <em>{sub}</em>
                      {n.active && reason && (
                        <small className="plan-reason">{reason}</small>
                      )}
                    </span>
                  </>
                );
                const cls = "plan-topic" + (n.active ? " current" : "");
                return (
                  <li key={n.id} data-topic={n.id}>
                    {guarded ? (
                      <div
                        className={cls}
                        aria-current={n.active ? "step" : undefined}
                      >
                        {body}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={cls}
                        aria-current={n.active ? "step" : undefined}
                        aria-label={`${n.title} · ${sub}${n.active ? " · şu anki konu" : ""} · haritada aç`}
                        onClick={() => openMap(n.id)}
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="plan-note">Bu oturumda henüz konu yok.</p>
          )}
          <p className="plan-count">
            {map.counts.topics} konu · {map.counts.lessons} ders ·{" "}
            {map.counts.records} kayıt
          </p>
        </>
      )}
    </div>
  );
}
