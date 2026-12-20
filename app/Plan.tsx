import { counted, t } from "./ui-i18n";
import { useState } from "react";
import { planOrder, stages } from "./session-map.mjs";
import type { SessionMapData } from "./SessionMap";
import { Icon } from "./workspace";
import { mastery, type Mastery } from "./mastery";

// Plan and map data name states by color. Icon and tone come from the shared map.
const byDot: Record<string, Mastery> = {
  gray: "untested",
  blue: "active",
  now: "active",
  yellow: "review",
  green: "assisted",
  purple: "independent",
  red: "wrong",
  recalled: "recalled",
};
export const dotState = (dot: string): Mastery => byDot[dot] ?? "untested";
const stateIcons: Record<string, [string, string]> = Object.fromEntries(
  Object.entries(byDot).map(([dot, key]) => [dot, [mastery[key].icon, mastery[key].tone]]),
);
export const stateTone = (state: string) =>
  (stateIcons[state] ?? stateIcons.gray)[1];
export function StateIcon({
  state,
  size = 16,
}: {
  state: string;
  size?: number;
}) {
  const [icon, tone] = stateIcons[state] ?? stateIcons.gray;
  return (
    <span className="state-icon" data-tone={tone} aria-hidden="true">
      <Icon name={icon} size={size} />
    </span>
  );
}
export function StatePill({
  state,
  children,
}: {
  state: string;
  children: React.ReactNode;
}) {
  const [icon, tone] = stateIcons[state] ?? stateIcons.gray;
  return (
    <span className="pill" data-tone={tone}>
      <Icon name={icon} />
      {children}
    </span>
  );
}

export function StagePath({
  stage,
  open,
}: {
  stage: number;
  open: (name: string) => boolean;
}) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <>
      <ol className="lesson-path" aria-label={t("Ders aşamaları")}>
        {stages.map((key: string, i: number) => {
          const name = t(key);
          const state = i < stage ? "done" : i === stage ? "now" : "next";
          const said =
            state === "done" ? t("tamamlandı") : state === "now" ? t("şu an") : t("sırada");
          return (
            <li
              key={key}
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
                    ? t("Bu bölümü oku")
                    : state === "next"
                      ? t("Bu aşama henüz açılmadı")
                      : undefined
                }
                onClick={() => {
                  // A later stage never closes the question or moves ahead.
                  if (state === "next") return setUnavailable(false);
                  if (state === "done")
                    setUnavailable(!open(name));
                }}
              >
                <span className="step-mark" aria-hidden="true">
                  {state === "done" ? (
                    <Icon name="circle-check" size={16} />
                  ) : (
                    i + 1
                  )}
                </span>
                {name}
              </button>
            </li>
          );
        })}
      </ol>
      {unavailable && (
        <p className="plan-note" role="status">
          {t("Bu bölümde gösterilecek bir yanıt yok ya da bağımsız çalışmada gizli.")}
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
    (pending ? t("Yanıtın kaydedildi, değerlendirme bekliyor.") : null);
  const title = (id: string) => map?.nodes.find((n) => n.id === id)?.title ?? id;
  return (
    <div className={"plan" + (adaptive ? " adaptive-plan" : "")}>
      <small className="tiny-label">{t("Öğrenme yolu")}</small>
      <StagePath stage={map?.stage ?? 1} open={openStage} />
      <button
        type="button"
        className="map-link quiet"
        data-help={guarded || undefined}
        aria-describedby={guarded ? "map-help-note" : undefined}
        onClick={() => openMap()}
      >
        <Icon name="graph" />
        {t("Bilgi haritam")}
        <Icon name="arrow-up-right" className="trail" />
      </button>
      {guarded && (
        <p className="plan-note" id="map-help-note">
          <Icon name="circle-alert" />
          {t("Haritayı şimdi açarsan bu soru yardımlı kaydedilir.")}
        </p>
      )}
      {children}
      {!children && error && (
        <p className="plan-note" role="alert">
          {t("Konular yüklenemedi.")} {error}
        </p>
      )}
      {!children && map && (
        <>
          {map.nodes.length ? (
            <ul className="path" aria-label={t("Oturumdaki konular")}>
              {planOrder(map).map((n) => {
                const waiting = map.detour && n.target && !n.active;
                const sub = waiting
                  ? `${n.label} · ${title(map.activeId ?? "")}`
                  : n.active && map.detour
                    ? map.detour.tag
                    : n.label;
                const body = (
                  <>
                    <StateIcon state={n.dot} />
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
                        aria-label={t("{0} · {1}{2} · haritada aç", n.title, sub, n.active ? t(" · şu anki konu") : "")}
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
            <p className="plan-note">{t("Bu oturumda henüz konu yok.")}</p>
          )}
          <p className="plan-count">
            {counted(map.counts.topics, "konu")} · {counted(map.counts.lessons, "ders")} ·{" "}
            {counted(map.counts.records, "kayıt")}
          </p>
        </>
      )}
    </div>
  );
}
