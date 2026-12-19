import { useEffect, useState } from "react";

const paths: Record<string, React.ReactNode> = {
  sidebar: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M9.5 4.5v15" />
    </>
  ),
  panel: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M14.5 4.5v15" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.6-4.6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  home: (
    <>
      <path d="M4.5 10.5 12 4.5l7.5 6" />
      <path d="M6.5 9v10.5h11V9" />
    </>
  ),
  pencil: (
    <>
      <path d="M5 19l1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L9 18z" />
      <path d="M13.5 7.5l3 3" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
    </>
  ),
  sliders: (
    <>
      <path d="M5 7h9M18 7h1M5 17h1M10 17h9" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  graph: (
    <>
      <circle cx="6" cy="7" r="2.2" />
      <circle cx="6" cy="17" r="2.2" />
      <circle cx="18" cy="12" r="2.2" />
      <path d="M8.1 7.8 15.9 11M8.1 16.2l7.8-3.2" />
    </>
  ),
  list: (
    <>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <path d="M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M4 4l16 16" />
      <path d="M9.9 6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.4 7.6A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9" />
    </>
  ),
  file: (
    <>
      <path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5z" />
      <path d="M13.5 3.5v5h5M12 17v-5M9.5 14.5 12 12l2.5 2.5" />
    </>
  ),
  book: (
    <>
      <path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v13H6.5A1.5 1.5 0 0 0 5 18.5z" />
      <path d="M5 18.5A1.5 1.5 0 0 0 6.5 20H19" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  device: (
    <>
      <rect x="3.5" y="5" width="17" height="11" rx="1.5" />
      <path d="M2 19h20" />
    </>
  ),
  cloud: (
    <path d="M7.5 18.5h9.25a3.75 3.75 0 0 0 .5-7.47A5.5 5.5 0 0 0 6.6 9.6 4.5 4.5 0 0 0 7.5 18.5z" />
  ),
  ask: (
    <>
      <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z" />
      <path d="M10 9.6a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1v.2M12 14.6v.1" />
    </>
  ),
  quote: (
    <>
      <path d="M9.5 7.5H6.5A1.5 1.5 0 0 0 5 9v3h4.5v-3M9.5 12c0 2.5-1.2 4-3.5 4.5" />
      <path d="M19 7.5h-3A1.5 1.5 0 0 0 14.5 9v3H19V9M19 12c0 2.5-1.2 4-3.5 4.5" />
    </>
  ),
  send: <path d="M12 19V5M6 11l6-6 6 6" />,
  tools: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <path d="M16.75 13.5v6.5M13.5 16.75H20" />
    </>
  ),
  pin: (
    <>
      <path d="M9 4.5h6l-1 5 3 3H7l3-3z" />
      <path d="M12 12.5v7" />
    </>
  ),
  float: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <rect x="12" y="8" width="5.5" height="8" rx="1" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  up: <path d="m6 15 6-6 6 6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  lesson: (
    <>
      <path d="M4 6.5h16M4 12h10M4 17.5h7" />
    </>
  ),
  refresh: (
    <>
      <path d="M19 12a7 7 0 1 1-2.05-4.95" />
      <path d="M19 4.5V8h-3.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 21 19.5H3z" />
      <path d="M12 10v4M12 16.8v.2" />
    </>
  ),
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
};

// IPC errors arrive wrapped as "Error invoking remote method 'x': Error: ...".
export function errorText(error: unknown) {
  return String(error)
    .replace(/^Error: /u, "")
    .replace(/^Error invoking remote method '[^']*': (?:\w*Error: )?/u, "");
}

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

export function LessonPath({ phase }: { phase: string }) {
  const current =
    phase === "measure"
      ? 0
      : phase === "done"
        ? 3
        : phase === "practice" || phase === "ready"
          ? 2
          : 1;
  return (
    <ol className="lesson-path" aria-label="Ders aşamaları">
      {["Ön değerlendirme", "Ders", "Alıştırma", "Özet"].map((name, index) => (
        <li
          key={name}
          aria-current={index === current ? "step" : undefined}
          className={index < current ? "passed" : ""}
        >
          <span>{index < current ? "✓" : index + 1}</span>
          {name}
        </li>
      ))}
    </ol>
  );
}

// Window layout choices (panel width, open views) live in the app's browser
// storage; lesson data stays in the lesson store.
const layoutKey = "learning.layout";
export type Layout = {
  sidebar: boolean;
  panelOpen: boolean;
  panelWidth: number;
  panelMode: "pinned" | "floating";
  panelTab: "plan" | "side" | "tools";
  graph: boolean;
  homeView: "graph" | "list";
  mapView: "graph" | "list";
  lessonModel: string;
};
export const layoutDefaults: Layout = {
  sidebar: true,
  panelOpen: true,
  panelWidth: 320,
  panelMode: "pinned",
  panelTab: "plan",
  graph: true,
  homeView: "graph",
  mapView: "graph",
  lessonModel: "Yerel",
};
const choices: Partial<Record<keyof Layout, string[]>> = {
  panelMode: ["pinned", "floating"],
  panelTab: ["plan", "side", "tools"],
  homeView: ["graph", "list"],
  mapView: ["graph", "list"],
};
export function loadLayout(): Layout {
  try {
    const v = JSON.parse(localStorage.getItem(layoutKey) || "{}");
    const out: Record<string, unknown> = { ...layoutDefaults };
    for (const k of Object.keys(layoutDefaults) as (keyof Layout)[]) {
      if (typeof v?.[k] !== typeof layoutDefaults[k]) continue;
      if (choices[k] && !choices[k].includes(v[k])) continue;
      out[k] = v[k];
    }
    out.panelWidth = Math.min(560, Math.max(280, out.panelWidth as number));
    return out as Layout;
  } catch {
    return layoutDefaults;
  }
}
export function saveLayout(l: Layout) {
  try {
    localStorage.setItem(layoutKey, JSON.stringify(l));
  } catch {}
}

export function useWidth() {
  const [width, setWidth] = useState(1210);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return width;
}

export function useDark() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const q = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDark(q.matches);
    update();
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return dark;
}
