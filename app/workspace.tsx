import { t } from "./ui-i18n";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDownUp,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleHelp,
  CircleX,
  Cloud,
  Copy,
  CornerDownLeft,
  CornerDownRight,
  CornerUpLeft,
  Cpu,
  Crosshair,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Focus,
  Folder,
  GitBranch,
  Hash,
  History,
  House,
  Info,
  KeyRound,
  Keyboard,
  Laptop,
  Layers,
  Lightbulb,
  Link,
  List,
  ListChecks,
  ListTree,
  Lock,
  Maximize,
  MessageCircleQuestion,
  Minus,
  Moon,
  Network,
  Palette,
  PanelLeft,
  PanelRight,
  PencilLine,
  PictureInPicture2,
  Pin,
  PinOff,
  Plus,
  Quote,
  RefreshCw,
  Route,
  Scan,
  Search,
  Settings,
  SlidersHorizontal,
  SquarePen,
  Sun,
  SunMoon,
  Table,
  Target,
  TextQuote,
  TriangleAlert,
  Type,
  Upload,
  Waypoints,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";

// Short names used across the app, then Lucide's own kebab-case names.
const icons: Record<string, LucideIcon> = {
  sidebar: PanelLeft,
  panel: PanelRight,
  search: Search,
  plus: Plus,
  minus: Minus,
  home: House,
  pencil: PencilLine,
  gear: Settings,
  sliders: SlidersHorizontal,
  graph: Waypoints,
  list: List,
  eye: Eye,
  "eye-off": EyeOff,
  file: FileUp,
  book: BookOpen,
  lock: Lock,
  device: Laptop,
  cloud: Cloud,
  ask: MessageCircleQuestion,
  quote: Quote,
  send: ArrowUp,
  tools: Wrench,
  pin: Pin,
  float: PictureInPicture2,
  check: Check,
  chevron: ChevronRight,
  down: ChevronDown,
  up: ChevronUp,
  back: ChevronLeft,
  lesson: FileText,
  refresh: RefreshCw,
  alert: CircleAlert,
  close: X,

  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  "arrow-up": ArrowUp,
  "arrow-up-right": ArrowUpRight,
  "badge-check": BadgeCheck,
  "book-open": BookOpen,
  "calendar-days": CalendarDays,
  "chart-no-axes-column": ChartNoAxesColumn,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "chevron-up": ChevronUp,
  "chevrons-down-up": ChevronsDownUp,
  "chevrons-left": ChevronsLeft,
  "chevrons-right": ChevronsRight,
  "chevrons-up-down": ChevronsUpDown,
  circle: Circle,
  "circle-alert": CircleAlert,
  "circle-check": CircleCheck,
  "circle-dashed": CircleDashed,
  "circle-dot": CircleDot,
  "circle-help": CircleHelp,
  "circle-x": CircleX,
  copy: Copy,
  "corner-down-left": CornerDownLeft,
  "corner-down-right": CornerDownRight,
  "corner-up-left": CornerUpLeft,
  cpu: Cpu,
  crosshair: Crosshair,
  download: Download,
  ellipsis: Ellipsis,
  "external-link": ExternalLink,
  "file-text": FileText,
  "file-up": FileUp,
  focus: Focus,
  folder: Folder,
  "git-branch": GitBranch,
  hash: Hash,
  history: History,
  house: House,
  info: Info,
  "key-round": KeyRound,
  keyboard: Keyboard,
  laptop: Laptop,
  layers: Layers,
  lightbulb: Lightbulb,
  link: Link,
  "list-checks": ListChecks,
  "list-tree": ListTree,
  maximize: Maximize,
  "message-circle-question": MessageCircleQuestion,
  moon: Moon,
  network: Network,
  palette: Palette,
  "panel-left": PanelLeft,
  "panel-right": PanelRight,
  "pencil-line": PencilLine,
  "pin-off": PinOff,
  route: Route,
  scan: Scan,
  settings: Settings,
  "sliders-horizontal": SlidersHorizontal,
  "square-pen": SquarePen,
  sun: Sun,
  "sun-moon": SunMoon,
  table: Table,
  target: Target,
  "text-quote": TextQuote,
  "triangle-alert": TriangleAlert,
  type: Type,
  upload: Upload,
  waypoints: Waypoints,
  wrench: Wrench,
  x: X,
};

// IPC errors arrive wrapped as "Error invoking remote method 'x': Error: ...".
export function errorText(error: unknown) {
  const message = String(error)
    .replace(/^Error: /u, "")
    .replace(/^Error invoking remote method '[^']*': (?:\w*Error: )?/u, "");
  return t(message);
}

export function Icon({
  name,
  size = 16,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Glyph = icons[name];
  const cls = className ? "icon " + className : "icon";
  // Icons never go below 16 px.
  size = Math.max(16, size);
  if (!Glyph)
    return (
      <svg className={cls} width={size} height={size} aria-hidden="true" />
    );
  return (
    <Glyph
      className={cls}
      size={size}
      strokeWidth={1.5}
      aria-hidden="true"
      focusable="false"
    />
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
    <ol className="lesson-path" aria-label={t("Ders aşamaları")}>
      {[t("Ön değerlendirme"), t("Ders"), t("Alıştırma"), t("Özet")].map((name, index) => (
        <li
          key={name}
          aria-current={index === current ? "step" : undefined}
          className={index < current ? "passed" : ""}
        >
          <span>
            {index < current ? <Icon name="check" /> : index + 1}
          </span>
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
  const [dark, setDark] = useState(
    () =>
      typeof window === "undefined" ||
      matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const q = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDark(q.matches);
    update();
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return dark;
}
