import { getUILanguage, t } from "./ui-i18n";
import { LanguageSettings } from "./Languages";
import { useEffect, useRef, useState } from "react";
import "./preferences.css";
import {
  colorNames,
  exportTheme,
  importTheme,
  presets,
  resolvePreset,
  type Appearance,
  type Colors,
} from "./theme";
import { Icon, errorText } from "./workspace";

export const providers = [
  {
    id: "Yerel",
    get label() { return t("Yerel"); },
    mode: "Bu Mac",
    get detail() { return t("Python ve satış örnekleri hazır. İnternet bağlantısı gerekmez."); },
  },
  {
    id: "Formula",
    get label() { return t("Formül atölyesi"); },
    mode: "Bu Mac",
    get detail() { return t("Yazdığın formüllerden sayısal sorular oluşturur. Hesaplamalar bu Mac’te yapılır."); },
  },
  {
    id: "Apple",
    label: "Apple Intelligence",
    mode: "Bu Mac",
    get detail() { return t("Metinden iki kısa hatırlama alıştırması hazırlar."); },
    get setup() { return t("Sistem Ayarları’nda Apple Intelligence’ın açık ve modelin indirilmiş olduğunu kontrol et."); },
  },
  {
    id: "Ollama",
    label: "Ollama",
    mode: "Bu Mac",
    get detail() { return t("Hedefi ve kaynağı yerel modelle işler. Ders oluştururken taslak konu başlıklarını görebilirsin."); },
    get setup() { return t("Ollama’yı aç ve yerel bir model yükle."); },
  },
  {
    id: "Claude",
    label: "Claude Code",
    mode: "Abonelik",
    get detail() { return t("Hedef ve kaynak Claude’a gönderilir. Hesap kotan kullanılır."); },
    get setup() { return t("Terminalde claude auth login ile giriş yap."); },
  },
  {
    id: "Codex",
    label: "Codex",
    mode: "Abonelik",
    get detail() { return t("Hedef ve kaynak OpenAI’a gönderilir. Hesap kotan kullanılır."); },
    get setup() { return t("Terminalde codex login ile giriş yap."); },
  },
  {
    id: "OpenAI",
    label: "OpenAI API",
    mode: "API",
    get detail() { return t("Hedef ve kaynak OpenAI API’ye gönderilir. Kullanım ücretli olabilir."); },
  },
  {
    id: "OpenRouter",
    label: "OpenRouter Free",
    mode: "API",
    get detail() { return t("Hedef ve kaynak OpenRouter’a ve seçilen ücretsiz modelin sağlayıcısına gönderilir."); },
  },
];
export type Section = "models" | "appearance" | "reading";
const sections: [Section, string, string][] = [
  ["models", "Modeller", "cpu"],
  ["appearance", "Görünüm", "palette"],
  ["reading", "Okuma", "type"],
];

function Switch({
  on,
  set,
  children,
}: {
  on: boolean;
  set: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="switch pref-row"
      onClick={() => set(!on)}
    >
      <span className="switch-text">{children}</span>
      <i aria-hidden="true" />
    </button>
  );
}

// A small picture of a theme: sidebar color on top, page color below with
// a line of text and a line of secondary text.
function Face({ colors }: { colors: Colors }) {
  return (
    <span className="swatch-face" style={{ background: colors.bg }}>
      <i style={{ background: colors.card }} />
      <b style={{ background: colors.text }} />
      <em style={{ background: colors.muted }} />
    </span>
  );
}

function AppearanceSection({
  a,
  set,
  dark,
}: {
  a: Appearance;
  set: (a: Appearance) => void;
  dark: boolean;
}) {
  const [edited, setEdited] = useState<string | null>(null);
  const json = edited ?? exportTheme(a, dark);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(
    null,
  );
  useEffect(() => setEdited(null), [a, dark]);
  useEffect(() => setNote(null), [getUILanguage()]);
  const base = resolvePreset(a.theme, dark);
  const colors = { ...base.colors, ...a.overrides };
  function load(text: string) {
    try {
      set(importTheme(text, a));
      setNote({ text: t("Tema uygulandı.") });
    } catch (e) {
      setNote({ text: errorText(e), error: true });
    }
  }
  return (
    <div className="pref-page">
      <LanguageSettings />
      <section className="pref-block">
        <h3 className="pref-title">{t("Tema")}</h3>
        <div className="theme-grid">
          <button
            type="button"
            className="theme-swatch system"
            data-theme="system"
            aria-pressed={a.theme === "system"}
            onClick={() => set({ ...a, theme: "system", overrides: {} })}
          >
            <span className="swatch" aria-hidden="true">
              <Face colors={presets[1].colors} />
              <Face colors={presets[0].colors} />
            </span>
            <span className="swatch-name">{t("macOS’u izle")}</span>
          </button>
          {presets.map((p) => (
            <button
              type="button"
              key={p.id}
              className="theme-swatch"
              data-theme={p.id}
              aria-pressed={a.theme === p.id}
              onClick={() => set({ ...a, theme: p.id, overrides: {} })}
            >
              <span className="swatch" aria-hidden="true">
                <Face colors={p.colors} />
              </span>
              <span className="swatch-name">{p.name}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="pref-block">
        <h3 className="pref-title">{t("Renkler")}</h3>
        <div className="color-grid">
          {(Object.keys(colorNames) as (keyof Colors)[]).map((name) => (
            <label key={name} className="color-field pref-row">
              <span className="pref-label">{colorNames[name]}</span>
              <span className="color-value">
                <input
                  type="color"
                  value={colors[name]}
                  onChange={(e) =>
                    set({
                      ...a,
                      overrides: { ...a.overrides, [name]: e.target.value },
                    })
                  }
                />
                <code>{colors[name]}</code>
              </span>
            </label>
          ))}
        </div>
        {Object.keys(a.overrides).length > 0 && (
          <button
            type="button"
            className="link-button"
            onClick={() => set({ ...a, overrides: {} })}
          >
            {t("{0} renklerine dön", base.name)}
          </button>
        )}
      </section>
      <section className="pref-block">
        <h3 className="pref-title">{t("Tema dosyası")}</h3>
        <details className="toggle theme-file">
          <summary>
            <Icon name="chevron-right" />
            {t("Tema JSON")}
          </summary>
          <div className="toggle-body">
            <textarea
              className="theme-json"
              aria-label={t("Tema JSON")}
              spellCheck={false}
              rows={6}
              value={json}
              onChange={(e) => setEdited(e.target.value)}
            />
          </div>
        </details>
        <div className="pref-buttons">
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(exportTheme(a, dark))
                .then(() => setNote({ text: t("Tema panoya kopyalandı.") }))
                .catch(() =>
                  setNote({ text: t("Panoya kopyalanamadı."), error: true }),
                )
            }
          >
            <Icon name="copy" />
            {t("Kopyala")}
          </button>
          <button type="button" onClick={() => load(json)}>
            <Icon name="check" />
            {t("Uygula")}
          </button>
          <label className="file-button">
            <Icon name="upload" />
            {t("Dosyadan aç")}
            <input
              type="file"
              className="visually-hidden"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.size > 16000)
                  return setNote({
                    text: t("Tema dosyası en çok 16 KB olabilir."),
                    error: true,
                  });
                void file.text().then(load);
              }}
            />
          </label>
        </div>
        {note && (
          <p className="pref-note" role={note.error ? "alert" : "status"}>
            {note.text}
          </p>
        )}
      </section>
    </div>
  );
}

const fontChoices: [Appearance["font"], string, string][] = [
  ["sans", "Inter", "Inter"],
  ["serif", "CMU Serif", '"CMU Serif"'],
  ["mono", "JetBrains Mono", '"JetBrains Mono"'],
  ["system", "Sistem", "-apple-system"],
];

function ReadingSection({
  a,
  set,
}: {
  a: Appearance;
  set: (a: Appearance) => void;
}) {
  return (
    <div className="pref-page">
      <section className="pref-block">
        <h3 className="pref-title">{t("Okuma yazı tipi")}</h3>
        <div className="font-grid">
          {fontChoices.map(([id, name, family]) => (
            <button
              type="button"
              key={id}
              aria-pressed={a.font === id}
              onClick={() => set({ ...a, font: id })}
            >
              <span style={{ fontFamily: family }}>{t("Ağaç İğne")}</span>
              <small>{t(name)}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="pref-block">
        <label className="range-field pref-row">
          <span className="pref-label">{t("Yazı boyutu")}</span>
          <span className="pref-control">
            <span
              className="range"
              style={{ "--value": (a.size - 12) / 12 } as React.CSSProperties}
            >
              <input
                type="range"
                min={12}
                max={24}
                value={a.size}
                onChange={(e) => set({ ...a, size: +e.target.value })}
              />
            </span>
            <output>{a.size} px</output>
          </span>
        </label>
        <label className="range-field pref-row">
          <span className="pref-label">{t("Ders sütunu en çok")}</span>
          <span className="pref-control">
            <span
              className="range"
              style={
                { "--value": (a.width - 560) / 480 } as React.CSSProperties
              }
            >
              <input
                type="range"
                min={560}
                max={1040}
                step={40}
                value={a.width}
                onChange={(e) => set({ ...a, width: +e.target.value })}
              />
            </span>
            <output>{a.width} px</output>
          </span>
        </label>
        <Switch on={a.serifTitles} set={(v) => set({ ...a, serifTitles: v })}>
          {t("Oturum başlıklarında serif")}
        </Switch>
        <Switch on={a.compact} set={(v) => set({ ...a, compact: v })}>
          {t("Sıkı geçmiş listesi")}
        </Switch>
        <Switch on={a.ligatures} set={(v) => set({ ...a, ligatures: v })}>
          {t("Kodda bağlı harfler")}
        </Switch>
      </section>
      <section className="pref-block">
        <h3 className="pref-title">{t("Önizleme")}</h3>
        <div className="reading-sample">
          <h4>{t("Listede ikinci öğe")}</h4>
          <p>
            {t("Köşeli parantezdeki sayı, baştan kaç adım ilerleyeceğini söyler. İkinci konum 1’dir; önce konumu bul, sonra oradaki değeri oku.")}
          </p>
          <code>{t("puanlar[1] -> 84  !=  puanlar[0]")}</code>
        </div>
      </section>
    </div>
  );
}

export function Preferences({
  model,
  ready,
  refresh,
  choose,
  close,
  section: initial,
  appearance,
  setAppearance,
  dark,
}: {
  model: string;
  ready: Record<string, boolean> | null;
  refresh: () => Promise<void>;
  choose: (id: string) => Promise<void>;
  close: () => void;
  section: Section;
  appearance: Appearance;
  setAppearance: (a: Appearance) => void;
  dark: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<Section>(initial);
  const [id, setId] = useState(model),
    [key, setKey] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const p = providers.find((x) => x.id === id)!;
  useEffect(() => setError(""), [getUILanguage()]);
  const api = p.mode === "API";
  const available = (x: typeof p) =>
    (!x.setup && x.mode !== "API") || !!ready?.[x.id];
  const status = (x: typeof p) =>
    available(x)
      ? x.mode === "API"
        ? t("Anahtar kayıtlı")
        : x.mode === "Abonelik"
          ? t("Oturum açık")
          : t("Hazır")
      : !ready
        ? t("Kontrol ediliyor…")
        : x.mode === "API"
          ? t("Anahtar gerekli")
          : t("Kurulum gerekli");
  const tone = (x: typeof p) =>
    available(x) ? "green" : !ready ? "gray" : "yellow";
  useEffect(() => {
    const d = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    d.showModal();
    return () => {
      d.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  function changeKey(value: string) {
    if (
      !value &&
      !window.confirm(t("{0} anahtarı bu Mac’ten silinsin mi?", p.label))
    )
      return;
    void run(async () => {
      await window.learning.setKey(id, value);
      setKey("");
      await refresh();
    });
  }
  function moveTab(e: React.KeyboardEvent<HTMLDivElement>) {
    const step =
      e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step || busy) return;
    e.preventDefault();
    const i = sections.findIndex(([sid]) => sid === section);
    const next = (i + step + sections.length) % sections.length;
    setSection(sections[next][0]);
    e.currentTarget
      .querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [next]?.focus();
  }
  const groups = ["Bu Mac", "Abonelik", "API"];
  const local = p.mode === "Bu Mac";
  const current = sections.find(([sid]) => sid === section)!;
  return (
    <dialog
      className="preferences"
      ref={ref}
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <div className="pref-shell">
        <div className="pref-nav">
          <h2 id="settings-title">{t("Ayarlar")}</h2>
          <div
            className="pref-sections"
            role="tablist"
            aria-label={t("Ayar bölümleri")}
            aria-orientation="vertical"
            onKeyDown={moveTab}
          >
            {sections.map(([sid, name, icon]) => (
              <button
                key={sid}
                role="tab"
                data-section={sid}
                aria-selected={section === sid}
                tabIndex={section === sid ? 0 : -1}
                disabled={busy}
                onClick={() => setSection(sid)}
              >
                <Icon name={icon} />
                {t(name)}
              </button>
            ))}
          </div>
        </div>
        <div className="pref-main">
          <button
            className="icon-button pref-close"
            disabled={busy}
            onClick={close}
            aria-label={t("Ayarları kapat")}
            title={t("Kapat (esc)")}
          >
            <Icon name="close" size={18} />
          </button>
          <div className="pref-content" role="tabpanel" aria-label={t(current[1])}>
            {section === "appearance" ? (
              <AppearanceSection
                a={appearance}
                set={setAppearance}
                dark={dark}
              />
            ) : section === "reading" ? (
              <ReadingSection a={appearance} set={setAppearance} />
            ) : (
              <div className="pref-page pref-models">
                {groups.map((group) => (
                  <section className="pref-block" key={group}>
                    <h3 className="pref-title">{t(group)}</h3>
                    <div
                      className="provider-list"
                      role="group"
                      aria-label={t(group)}
                    >
                      {providers
                        .filter((x) => x.mode === group)
                        .map((x) => (
                          <div
                            className="provider"
                            key={x.id}
                            data-selected={x.id === id || undefined}
                          >
                            <button
                              className="provider-row"
                              disabled={busy}
                              aria-pressed={x.id === id}
                              aria-describedby={"provider-" + x.id}
                              onClick={() => {
                                setKey("");
                                setError("");
                                setId(x.id);
                              }}
                            >
                              <Icon
                                name={x.mode === "Bu Mac" ? "device" : "cloud"}
                              />
                              <span className="provider-text">
                                <span className="provider-name">
                                  {x.label}
                                  {x.id === model && <strong> {t("· Seçili")}</strong>}
                                </span>
                                <span
                                  className="provider-detail"
                                  id={"provider-" + x.id}
                                  aria-hidden="true"
                                >
                                  {x.detail}
                                </span>
                              </span>
                              <span className="pill" data-tone={tone(x)}>
                                {status(x)}
                              </span>
                            </button>
                            {x.id === id && (
                              <div className="provider-more">
                                <dl className="props bare pref-facts">
                                  <div className="prop">
                                    <dt>
                                      <Icon name={local ? "device" : "cloud"} />
                                      {t("Veri")}
                                    </dt>
                                    <dd>
                                      {local ? (
                                        t("Bu Mac’ten çıkmaz")
                                      ) : (
                                        <span className="pill" data-tone="orange">
                                          {t("Hedef ve kaynak bu Mac’ten çıkar")}
                                        </span>
                                      )}
                                    </dd>
                                  </div>
                                  <div className="prop">
                                    <dt>
                                      <Icon name="circle-dashed" />
                                      {t("Durum")}
                                    </dt>
                                    <dd>
                                      <span className="pill" data-tone={tone(p)}>
                                        {status(p)}
                                      </span>
                                    </dd>
                                  </div>
                                </dl>
                                {p.setup && !available(p) && ready && (
                                  <div
                                    className="callout pref-tip"
                                    data-tone="yellow"
                                  >
                                    <Icon name="info" />
                                    <p>{p.setup}</p>
                                  </div>
                                )}
                                {api && (
                                  <div className="pref-key">
                                    <label>
                                      {p.label} {t("anahtarı")}
                                      <input
                                        key={id}
                                        type="password"
                                        autoComplete="off"
                                        value={key}
                                        disabled={busy}
                                        onChange={(e) => setKey(e.target.value)}
                                        placeholder={
                                          ready?.[id]
                                            ? t("Yeni anahtarı gir")
                                            : t("API anahtarını gir")
                                        }
                                      />
                                    </label>
                                    <div className="pref-buttons">
                                      <button
                                        disabled={busy || !key.trim()}
                                        onClick={() => changeKey(key.trim())}
                                      >
                                        {t("Anahtarı kaydet")}
                                      </button>
                                      {ready?.[id] && (
                                        <button
                                          className="destructive"
                                          disabled={busy}
                                          onClick={() => changeKey("")}
                                        >
                                          {t("Anahtarı sil")}
                                        </button>
                                      )}
                                    </div>
                                    <em>
                                      <Icon name="lock" />
                                      {t("macOS Anahtar Zinciri’nde saklanır. Bağlantı ilk istekte sınanır.")}
                                    </em>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </section>
                ))}
                <div className="pref-footer">
                  {error && <p role="alert">{error}</p>}
                  <p>
                    {t("Modeli değiştirdiğinde açık soru ve önceki yanıtların korunur.")}
                  </p>
                  <div className="pref-buttons">
                    <button
                      disabled={busy || !ready}
                      onClick={() => run(refresh)}
                    >
                      <Icon name="refresh" />
                      {t("Yeniden kontrol et")}
                    </button>
                    <button
                      className="primary"
                      disabled={busy || !available(p)}
                      onClick={() =>
                        run(async () => {
                          await choose(id);
                          close();
                        })
                      }
                    >
                      {id === model ? t("Tamam") : t("Bu modeli kullan")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
