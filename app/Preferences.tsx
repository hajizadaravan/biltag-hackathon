import { useEffect, useRef, useState } from "react";
import "./preferences.css";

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
export function Preferences({
  model,
  ready,
  refresh,
  choose,
  close,
}: {
  model: string;
  ready: Record<string, boolean> | null;
  refresh: () => Promise<void>;
  choose: (id: string) => Promise<void>;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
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
    d.showModal();
    return () => d.close();
  }, []);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(String(e));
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
  return (
    <dialog
      className="preferences"
      ref={ref}
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="pref-bar">
        <h2 id="settings-title">Model ayarları</h2>
        <button disabled={busy} onClick={close} aria-label="Ayarları kapat">
          Kapat ×
        </button>
      </div>
      <div className="pref-body">
        <nav aria-label="Model bağlantıları">
          {providers.map((x) => (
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
              <span>
                {x.label}
                {x.id === model && <strong> · Seçili</strong>}
              </span>
              <em data-ready={available(x)}>{status(x)}</em>
            </button>
          ))}
        </nav>
        <div className="pref-detail">
          <small>
            {p.mode} · {status(p)}
          </small>
          <h2>{p.label}</h2>
          <p>{p.detail}</p>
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
                    ready?.[id] ? "Yeni anahtarı gir" : "API anahtarını gir"
                  }
                />
              </label>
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
              <em>
                macOS Anahtar Zinciri’nde saklanır. Bağlantı ilk istekte
                sınanır.
              </em>
            </div>
          )}
          <div className="pref-bottom">
            {error && <p role="alert">{error}</p>}
            <p>
              Modeli değiştirdiğinde açık soru ve önceki yanıtların korunur.
            </p>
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
            <button disabled={busy || !ready} onClick={() => run(refresh)}>
              Yeniden kontrol et
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
