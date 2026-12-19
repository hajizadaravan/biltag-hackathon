import { t } from "./ui-i18n";
export type Colors = {
  bg: string;
  card: string;
  hover: string;
  line: string;
  text: string;
  muted: string;
};
export type Preset = { id: string; name: string; kind: "dark" | "light" } & {
  colors: Colors;
};
export type Appearance = {
  theme: string;
  overrides: Partial<Colors>;
  font: "sans" | "serif" | "mono" | "system";
  size: number;
  width: number;
  serifTitles: boolean;
  compact: boolean;
  ligatures: boolean;
};

export const presets: Preset[] = [
  // The first two are what "follow macOS" picks for dark and light.
  {
    id: "komur",
    get name() { return t("Koyu"); },
    kind: "dark",
    colors: {
      bg: "#191919",
      card: "#202020",
      hover: "#2c2c2c",
      line: "#2f2f2f",
      text: "#d4d4d4",
      muted: "#9b9b9b",
    },
  },
  {
    id: "kagit",
    get name() { return t("Açık tema"); },
    kind: "light",
    colors: {
      bg: "#ffffff",
      card: "#f7f6f3",
      hover: "#efefed",
      line: "#e9e9e7",
      text: "#37352f",
      muted: "#6f6e69",
    },
  },
  {
    id: "gece",
    get name() { return t("Gece"); },
    kind: "dark",
    colors: {
      bg: "#10141b",
      card: "#161c25",
      hover: "#222b37",
      line: "#3a4554",
      text: "#e3e8ef",
      muted: "#8893a2",
    },
  },
  {
    id: "grafit",
    get name() { return t("Grafit"); },
    kind: "dark",
    colors: {
      bg: "#1e1f22",
      card: "#26272b",
      hover: "#323439",
      line: "#4a4c52",
      text: "#e8e8ea",
      muted: "#94969c",
    },
  },
  {
    id: "oled",
    name: "OLED",
    kind: "dark",
    colors: {
      bg: "#000000",
      card: "#0d0d0d",
      hover: "#1c1c1c",
      line: "#343434",
      text: "#e6e6e6",
      muted: "#8a8a8a",
    },
  },
  {
    id: "orman",
    get name() { return t("Orman"); },
    kind: "dark",
    colors: {
      bg: "#121714",
      card: "#19201b",
      hover: "#243026",
      line: "#3d4a40",
      text: "#e2e9e3",
      muted: "#8a978d",
    },
  },
  {
    id: "bordo",
    get name() { return t("Bordo"); },
    kind: "dark",
    colors: {
      bg: "#1a1214",
      card: "#22181b",
      hover: "#2f2226",
      line: "#4c3940",
      text: "#ede3e5",
      muted: "#9c8a8f",
    },
  },
  {
    id: "toprak",
    get name() { return t("Toprak"); },
    kind: "dark",
    colors: {
      bg: "#1a1612",
      card: "#221d18",
      hover: "#2f2822",
      line: "#4a4138",
      text: "#ece4da",
      muted: "#9a8f82",
    },
  },
  {
    id: "kar",
    get name() { return t("Kar"); },
    kind: "light",
    colors: {
      bg: "#f3f5f8",
      card: "#ffffff",
      hover: "#e5e9ee",
      line: "#cbd2da",
      text: "#1a1f26",
      muted: "#636d79",
    },
  },
  {
    id: "parsomen",
    get name() { return t("Parşömen"); },
    kind: "light",
    colors: {
      bg: "#f2ebdc",
      card: "#faf5ea",
      hover: "#e8dfcb",
      line: "#d2c5a9",
      text: "#2b2418",
      muted: "#75695a",
    },
  },
  {
    id: "karsitlik",
    get name() { return t("Yüksek karşıtlık"); },
    kind: "dark",
    colors: {
      bg: "#000000",
      card: "#0b0b0b",
      hover: "#222222",
      line: "#9a9a9a",
      text: "#ffffff",
      muted: "#cfcfcf",
    },
  },
];

export const colorNames: Record<keyof Colors, string> = {
  get bg() { return t("Arka plan"); },
  get card() { return t("Kart"); },
  get hover() { return t("Üzerine gelme"); },
  get line() { return t("Çizgi"); },
  get text() { return t("Metin"); },
  get muted() { return t("İkincil metin"); },
};

export const defaults: Appearance = {
  theme: "system",
  overrides: {},
  font: "sans",
  size: 16,
  width: 720,
  serifTitles: false,
  compact: false,
  ligatures: false,
};

const key = "learning.appearance";
const hex = /^#[0-9a-f]{6}$/iu;
// Saved appearance carries a version. Older saves without one that still
// hold the old default (komur) move to following macOS.
const version = 2;
const storedTheme = (v: Record<string, unknown>) =>
  !v.v && v.theme === "komur" ? "system" : v.theme;

function clean(value: unknown): Appearance {
  const v = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >;
  const overrides: Partial<Colors> = {};
  const o = (v.overrides ?? {}) as Record<string, unknown>;
  for (const name of Object.keys(colorNames) as (keyof Colors)[])
    if (typeof o[name] === "string" && hex.test(o[name] as string))
      overrides[name] = (o[name] as string).toLowerCase();
  const number = (x: unknown, min: number, max: number, fallback: number) =>
    typeof x === "number" && Number.isFinite(x)
      ? Math.min(max, Math.max(min, Math.round(x)))
      : fallback;
  const theme = storedTheme(v);
  return {
    theme:
      theme === "system" || presets.some((p) => p.id === theme)
        ? (theme as string)
        : defaults.theme,
    overrides,
    font: ["sans", "serif", "mono", "system"].includes(v.font as string)
      ? (v.font as Appearance["font"])
      : defaults.font,
    size: number(v.size, 12, 24, defaults.size),
    width: number(v.width, 560, 1040, defaults.width),
    serifTitles:
      typeof v.serifTitles === "boolean" ? v.serifTitles : defaults.serifTitles,
    compact: typeof v.compact === "boolean" ? v.compact : defaults.compact,
    ligatures:
      typeof v.ligatures === "boolean" ? v.ligatures : defaults.ligatures,
  };
}

export function loadAppearance(): Appearance {
  try {
    return clean(JSON.parse(localStorage.getItem(key) || "{}"));
  } catch {
    return defaults;
  }
}

export function saveAppearance(a: Appearance) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...a, v: version }));
  } catch {}
}

export function resolvePreset(theme: string, dark: boolean): Preset {
  if (theme === "system") return presets[dark ? 0 : 1];
  return presets.find((p) => p.id === theme) ?? presets[0];
}

const fonts = {
  sans: 'Inter, -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  serif: '"CMU Serif", Georgia, serif',
  mono: '"JetBrains Mono", ui-monospace, Menlo, monospace',
  system: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif',
};

export function applyAppearance(a: Appearance, dark: boolean) {
  const preset = resolvePreset(a.theme, dark);
  const colors = { ...preset.colors, ...a.overrides };
  const root = document.documentElement;
  root.dataset.kind = preset.kind;
  for (const [name, value] of Object.entries(colors))
    root.style.setProperty("--" + name, value);
  root.style.setProperty("--read-font", fonts[a.font]);
  root.style.setProperty("--read-size", a.size + "px");
  root.style.setProperty("--read-line", Math.round(a.size * 1.6) + "px");
  root.style.setProperty("--lesson-width", a.width + "px");
  root.style.setProperty(
    "--title-font",
    a.serifTitles ? fonts.serif : fonts[a.font === "serif" ? "sans" : a.font],
  );
  root.dataset.compact = String(a.compact);
  root.dataset.ligatures = String(a.ligatures);
  root.style.colorScheme = preset.kind;
}

export function exportTheme(a: Appearance, dark: boolean) {
  const preset = resolvePreset(a.theme, dark);
  return JSON.stringify(
    {
      name: preset.name,
      kind: preset.kind,
      base: preset.id,
      colors: { ...preset.colors, ...a.overrides },
    },
    null,
    2,
  );
}

export function importTheme(text: string, a: Appearance): Appearance {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw Error(t("Tema JSON olarak okunamadı."));
  }
  const colors = (data?.colors ?? {}) as Record<string, unknown>;
  const overrides: Partial<Colors> = {};
  for (const name of Object.keys(colorNames) as (keyof Colors)[]) {
    const value = colors[name];
    if (typeof value !== "string" || !hex.test(value))
      throw Error(
        t("Temada altı renk de #RRGGBB biçiminde olmalı: ") +
          Object.keys(colorNames).join(", ") +
          ".",
      );
    overrides[name] = value.toLowerCase();
  }
  const base =
    presets.find((p) => p.id === data.base) ??
    presets.find((p) => p.kind === data.kind) ??
    presets[0];
  return { ...a, theme: base.id, overrides };
}

// Runs before the page paints so a saved theme never flashes.
export const themeScript = `(() => {
  try {
    const presets = ${JSON.stringify(presets)};
    const a = JSON.parse(localStorage.getItem(${JSON.stringify(key)}) || "{}") || {};
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = !a.v && a.theme === "komur" ? "system" : a.theme;
    const p = presets.find((x) => x.id === theme) || presets[dark ? 0 : 1];
    const c = Object.assign({}, p.colors, a.overrides || {});
    const r = document.documentElement;
    r.dataset.kind = p.kind;
    r.style.colorScheme = p.kind;
    for (const k in c) if (/^#[0-9a-f]{6}$/i.test(c[k])) r.style.setProperty("--" + k, c[k]);
  } catch {}
})();`;
