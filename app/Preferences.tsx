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
    label: "Yerel",
    mode: "Bu Mac",
    detail: "Python ve satış örnekleri hazır. İnternet bağlantısı gerekmez.",
  },
  {
    id: "Formula",
    label: "Formül atölyesi",
    mode: "Bu Mac",
    detail:
      "Yazdığın formüllerden sayısal sorular oluşturur. Hesaplamalar bu Mac’te yapılır.",
  },
  {
    id: "Apple",
    label: "Apple Intelligence",
    mode: "Bu Mac",
    detail: "Metinden iki kısa hatırlama alıştırması hazırlar.",
    setup:
      "Sistem Ayarları’nda Apple Intelligence’ın açık ve modelin indirilmiş olduğunu kontrol et.",
  },
  {
    id: "Ollama",
    label: "Ollama",
    mode: "Bu Mac",
    detail:
      "Hedefi ve kaynağı yerel modelle işler. Ders oluştururken taslak konu başlıklarını görebilirsin.",
    setup: "Ollama’yı aç ve yerel bir model yükle.",
  },
  {
    id: "Claude",
    label: "Claude Code",
    mode: "Abonelik",
    detail: "Hedef ve kaynak Claude’a gönderilir. Hesap kotan kullanılır.",
    setup: "Terminalde claude auth login ile giriş yap.",
  },
  {
    id: "Codex",
    label: "Codex",
    mode: "Abonelik",
    detail: "Hedef ve kaynak OpenAI’a gönderilir. Hesap kotan kullanılır.",
    setup: "Terminalde codex login ile giriş yap.",
  },
  {
    id: "OpenAI",
    label: "OpenAI API",
    mode: "API",
    detail:
      "Hedef ve kaynak OpenAI API’ye gönderilir. Kullanım ücretli olabilir.",
  },
  {
    id: "OpenRouter",
    label: "OpenRouter Free",
    mode: "API",
    detail:
      "Hedef ve kaynak OpenRouter’a ve seçilen ücretsiz modelin sağlayıcısına gönderilir.",
  },
];
export type Section = "models" | "appearance" | "reading";
const sections: [Section, string, string][] = [
  ["models", "Modeller", "sliders"],
  ["appearance", "Görünüm", "eye"],
  ["reading", "Okuma", "book"],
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
      className="switch"
      onClick={() => set(!on)}
    >
      <span className="switch-text">{children}</span>
      <i aria-hidden="true" />
    </button>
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
  const [json, setJson] = useState(() => exportTheme(a, dark));
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(
    null,
  );
  useEffect(() => setJson(exportTheme(a, dark)), [a, dark]);
  const base = resolvePreset(a.theme, dark);
  const colors = { ...base.colors, ...a.overrides };
  function load(text: string) {
    try {
      set(importTheme(text, a));
      setNote({ text: "Tema uygulandı." });
    } catch (e) {
      setNote({ text: errorText(e), error: true });
    }
  }
  return (
    <div className="pref-section">
      <div className="pref-block">
        <h3>Tema</h3>
        <div className="theme-grid">
          <button
            type="button"
            className="theme-swatch system"
            aria-pressed={a.theme === "system"}
            onClick={() => set({ ...a, theme: "system", overrides: {} })}
          >
            <span className="swatch" aria-hidden="true">
              <i style={{ background: presets[0].colors.bg }} />
              <i style={{ background: presets[1].colors.bg }} />
            </span>
            <span>macOS’u izle</span>
          </button>
          {presets.map((p) => (
            <button
              type="button"
              key={p.id}
              className="theme-swatch"
              aria-pressed={a.theme === p.id}
              onClick={() => set({ ...a, theme: p.id, overrides: {} })}
            >
              <span
                className="swatch"
                aria-hidden="true"
                style={{ background: p.colors.bg, borderColor: p.colors.line }}
              >
                <b style={{ background: p.colors.card, color: p.colors.text }}>
                  Aa
                </b>
                <em style={{ background: p.colors.muted }} />
              </span>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="pref-block">
        <h3>Renkler</h3>
        <div className="color-grid">
          {(Object.keys(colorNames) as (keyof Colors)[]).map((name) => (
            <label key={name} className="color-field">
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
              <span>
                {colorNames[name]}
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
            {base.name} renklerine dön
          </button>
        )}
      </div>
      <div className="pref-block">
        <h3>Tema dosyası</h3>
        <textarea
          className="theme-json"
          aria-label="Tema JSON"
          spellCheck={false}
          rows={6}
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
        <div className="pref-row">
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(exportTheme(a, dark))
                .then(() => setNote({ text: "Tema panoya kopyalandı." }))
                .catch(() =>
                  setNote({ text: "Panoya kopyalanamadı.", error: true }),
                )
            }
          >
            Kopyala
          </button>
          <button type="button" onClick={() => load(json)}>
            Uygula
          </button>
          <label className="file-button">
            Dosyadan aç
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
                    text: "Tema dosyası en çok 16 KB olabilir.",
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
      </div>
    </div>
  );
}

const fontChoices: [Appearance["font"], string, string][] = [
  ["sans", "Source Sans 3", '"Source Sans 3"'],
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
    <div className="pref-section">
      <div className="pref-block">
        <h3>Okuma yazı tipi</h3>
        <div className="font-grid">
          {fontChoices.map(([id, name, family]) => (
            <button
              type="button"
              key={id}
              aria-pressed={a.font === id}
              onClick={() => set({ ...a, font: id })}
            >
              <span style={{ fontFamily: family }}>Ağaç İğne</span>
              <small>{name}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="pref-block">
        <label className="range-field">
          <span>
            Yazı boyutu <output>{a.size} px</output>
          </span>
          <input
            type="range"
            min={12}
            max={24}
            value={a.size}
            onChange={(e) => set({ ...a, size: +e.target.value })}
          />
        </label>
        <label className="range-field">
          <span>
            Ders sütunu en çok <output>{a.width} px</output>
          </span>
          <input
            type="range"
            min={560}
            max={1040}
            step={40}
            value={a.width}
            onChange={(e) => set({ ...a, width: +e.target.value })}
          />
        </label>
      </div>
      <div className="pref-block switches">
        <Switch on={a.serifTitles} set={(v) => set({ ...a, serifTitles: v })}>
          Oturum başlıklarında serif
        </Switch>
        <Switch on={a.compact} set={(v) => set({ ...a, compact: v })}>
          Sıkı geçmiş listesi
        </Switch>
        <Switch on={a.ligatures} set={(v) => set({ ...a, ligatures: v })}>
          Kodda bağlı harfler
        </Switch>
      </div>
      <div className="reading-sample">
        <small className="tiny-label">Önizleme</small>
        <h4>Listede ikinci öğe</h4>
        <p>
          Köşeli parantezdeki sayı, baştan kaç adım ilerleyeceğini söyler.
          İkinci konum 1’dir; önce konumu bul, sonra oradaki değeri oku.
        </p>
        <code>{"puanlar[1] -> 84  !=  puanlar[0]"}</code>
      </div>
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
  const api = p.mode === "API";
  const available = (x: typeof p) =>
    (!x.setup && x.mode !== "API") || !!ready?.[x.id];
  const status = (x: typeof p) =>
    available(x)
      ? x.mode === "API"
        ? "Anahtar kayıtlı"
        : x.mode === "Abonelik"
          ? "Oturum açık"
          : "Hazır"
      : !ready
        ? "Kontrol ediliyor…"
        : x.mode === "API"
          ? "Anahtar gerekli"
          : "Kurulum gerekli";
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
      !window.confirm(p.label + " anahtarı bu Mac’ten silinsin mi?")
    )
      return;
    void run(async () => {
      await window.learning.setKey(id, value);
      setKey("");
      await refresh();
    });
  }
  const groups = ["Bu Mac", "Abonelik", "API"];
  const local = p.mode === "Bu Mac";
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
      <div className="pref-bar">
        <h2 id="settings-title">Ayarlar</h2>
        <button
          className="icon-button"
          disabled={busy}
          onClick={close}
          aria-label="Ayarları kapat"
          title="Kapat (esc)"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
      <div className="pref-shell">
        <div
          className="pref-sections"
          role="tablist"
          aria-label="Ayar bölümleri"
        >
          {sections.map(([sid, name, icon]) => (
            <button
              key={sid}
              role="tab"
              aria-selected={section === sid}
              disabled={busy}
              onClick={() => setSection(sid)}
            >
              <Icon name={icon} size={15} />
              {name}
            </button>
          ))}
        </div>
        <div className="pref-content" role="tabpanel">
          {section === "appearance" ? (
            <AppearanceSection a={appearance} set={setAppearance} dark={dark} />
          ) : section === "reading" ? (
            <ReadingSection a={appearance} set={setAppearance} />
          ) : (
            <div className="pref-body">
              <nav aria-label="Model bağlantıları">
                {groups.map((group) => (
                  <div className="pref-group" key={group}>
                    <small>{group}</small>
                    {providers
                      .filter((x) => x.mode === group)
                      .map((x) => (
                        <button
                          disabled={busy}
                          key={x.id}
                          aria-pressed={x.id === id}
                          onClick={() => {
                            setKey("");
                            setError("");
                            setId(x.id);
                          }}
                        >
                          <i data-ready={available(x)} aria-hidden="true" />
                          <span>
                            {x.label}
                            {x.id === model && <strong> · Seçili</strong>}
                          </span>
                          <em data-ready={available(x)}>{status(x)}</em>
                        </button>
                      ))}
                  </div>
                ))}
              </nav>
              <div className="pref-detail">
                <div className="pref-head">
                  <small>{p.mode}</small>
                  <h3>{p.label}</h3>
                  <p>{p.detail}</p>
                </div>
                <dl className="pref-facts">
                  <div data-local={local}>
                    <dt>
                      <Icon name={local ? "device" : "cloud"} size={15} />
                      Veri
                    </dt>
                    <dd>
                      {local
                        ? "Bu Mac’ten çıkmaz"
                        : "Hedef ve kaynak bu Mac’ten çıkar"}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <i data-ready={available(p)} aria-hidden="true" />
                      Durum
                    </dt>
                    <dd data-ready={available(p)}>{status(p)}</dd>
                  </div>
                </dl>
                {p.setup && !available(p) && ready && (
                  <p className="pref-tip">{p.setup}</p>
                )}
                {api && (
                  <div className="pref-key">
                    <label>
                      {p.label} anahtarı
                      <input
                        key={id}
                        type="password"
                        autoComplete="off"
                        value={key}
                        disabled={busy}
                        onChange={(e) => setKey(e.target.value)}
                        placeholder={
                          ready?.[id]
                            ? "Yeni anahtarı gir"
                            : "API anahtarını gir"
                        }
                      />
                    </label>
                    <div className="pref-key-actions">
                      <button
                        disabled={busy || !key.trim()}
                        onClick={() => changeKey(key.trim())}
                      >
                        Anahtarı kaydet
                      </button>
                      {ready?.[id] && (
                        <button disabled={busy} onClick={() => changeKey("")}>
                          Anahtarı sil
                        </button>
                      )}
                    </div>
                    <em>
                      <Icon name="lock" size={13} />
                      macOS Anahtar Zinciri’nde saklanır. Bağlantı ilk istekte
                      sınanır.
                    </em>
                  </div>
                )}
                <div className="pref-bottom">
                  {error && <p role="alert">{error}</p>}
                  <p>
                    Modeli değiştirdiğinde açık soru ve önceki yanıtların
                    korunur.
                  </p>
                  <div className="pref-actions">
                    <button
                      disabled={busy || !ready}
                      onClick={() => run(refresh)}
                    >
                      <Icon name="refresh" size={14} />
                      Yeniden kontrol et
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
                      {id === model ? "Tamam" : "Bu modeli kullan"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
