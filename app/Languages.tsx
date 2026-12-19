import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useEffect,
  useState,
} from "react";
import { tIn } from "./ui-i18n";
import language from "../desktop/language.cjs";
import "./languages.css";

export type Lang = "en" | "az" | "tr";
export type Choice = Lang | "auto";
export type Preferences = {
  interfaceLanguage: Lang;
  defaultLearningLanguage: Choice;
};
export type Detection = { language: Lang | null; uncertain: boolean };
type State = {
  prefs: Preferences;
  update: (patch: Partial<Preferences>) => void;
  choice: Choice;
  choose: (lang: Choice) => void;
  current?: Lang;
  change: (lang: Lang) => void;
  busy: boolean;
};
export const LanguageContext = createContext<State>(null!);
export const names = { en: "English", az: "Azərbaycan dili", tr: "Türkçe" };
const copy = {
  title: "Diller",
  ui: "Arayüz dili",
  standard: "Varsayılan ders dili",
  auto: "Otomatik",
  note: "Otomatik seçim, kaynağın veya isteğinin dilini kullanır.",
  active: "Geçerli ders",
  future: "Sonraki sorulara uygulanır. Önceki yanıtların olduğu gibi kalır.",
  teaching: "Ders dili",
  detected: "Algılanan dil",
  request: "İstek dili",
  unclear: "Dil kesin olarak belirlenemedi",
  confirm: "Ders dilini seç",
  confirmNote:
    "Metnin dili kesin olarak belirlenemedi. Ders hangi dilde olsun?",
  cancel: "İptal",
  continue: "Devam et",
  topic: "Bu hedef için kayıtlı kaynak yok. Model giriş metni hazırlayacak.",
  generated: "Modelin hazırladığı metin",
  pdf: "Bu PDF ile başla",
  remove: "PDF’yi kaldır",
  translate:
    "Ders metni çeviri için {0} hizmetine gönderilecek. Devam edilsin mi?",
} as const;
export const label = (lang: Lang, key: keyof typeof copy) =>
  tIn(lang, copy[key]);
export function useLanguages() {
  return useContext(LanguageContext);
}
export function TopicNotice() {
  return (
    <small>{label(useLanguages().prefs.interfaceLanguage, "topic")}</small>
  );
}
function Select({
  id,
  value,
  onChange,
  auto = false,
  disabled = false,
  title,
}: {
  id: string;
  value: Choice;
  onChange: (v: any) => void;
  auto?: boolean;
  disabled?: boolean;
  title: string;
}) {
  const { prefs } = useLanguages();
  return (
    <select
      data-language={id}
      className="language-picker quiet"
      value={value}
      disabled={disabled}
      aria-label={title}
      onChange={(e) => onChange(e.target.value)}
    >
      {auto && (
        <option value="auto">{label(prefs.interfaceLanguage, "auto")}</option>
      )}
      {(Object.keys(names) as Lang[]).map((key) => (
        <option key={key} lang={key} value={key}>
          {names[key]}
        </option>
      ))}
    </select>
  );
}
export function LanguageSettings() {
  const { prefs, update, current, change, busy } = useLanguages();
  const l = (key: keyof typeof copy) => label(prefs.interfaceLanguage, key);
  return (
    <section className="pref-block language-settings">
      <h3 className="pref-title">{l("title")}</h3>
      <label className="pref-row">
        <span className="pref-label">{l("ui")}</span>
        <Select
          id="interface"
          title={l("ui")}
          value={prefs.interfaceLanguage}
          onChange={(interfaceLanguage) => update({ interfaceLanguage })}
        />
      </label>
      <label className="pref-row">
        <span className="pref-label">
          {l("standard")}
          <span className="pref-desc">{l("note")}</span>
        </span>
        <Select
          id="default"
          title={l("standard")}
          value={prefs.defaultLearningLanguage}
          auto
          onChange={(defaultLearningLanguage) =>
            update({ defaultLearningLanguage })
          }
        />
      </label>
      {current && (
        <label className="pref-row">
          <span className="pref-label">
            {l("active")}
            <span className="pref-desc">{l("future")}</span>
          </span>
          <Select
            id="current"
            title={l("active")}
            value={current}
            disabled={busy}
            onChange={change}
          />
        </label>
      )}
    </section>
  );
}
export function SessionChoice({
  material,
  goal,
  busy,
  detection,
}: {
  material: string;
  goal: string;
  busy: boolean;
  detection?: Detection;
}) {
  const { prefs, choice, choose } = useLanguages();
  const l = (key: keyof typeof copy) => label(prefs.interfaceLanguage, key);
  const result = useMemo(
    () =>
      detection ??
      (language.detectLanguage(material.trim() ? material : goal) as Detection),
    [material, goal, detection],
  );
  return (
    <div className="language-row">
      <label>
        {l("teaching")}
        <Select
          id="session"
          auto
          title={l("teaching")}
          value={choice}
          onChange={choose}
          disabled={busy}
        />
      </label>
      {(material.trim() || goal.trim() || detection) && (
        <span
          className="detected-language"
          data-detected-language={result.language ?? ""}
          aria-live="polite"
        >
          {!result.language || result.uncertain
            ? l("unclear")
            : l(material.trim() || detection ? "detected" : "request") +
              " · " +
              names[result.language]}
        </span>
      )}
    </div>
  );
}
export function LanguageConfirmation({
  initial,
  finish,
}: {
  initial: Lang;
  finish: (result?: Lang) => void;
}) {
  const { prefs } = useLanguages();
  const l = (key: keyof typeof copy) => label(prefs.interfaceLanguage, key);
  const ref = useRef<HTMLDialogElement>(null);
  const [value, set] = useState(initial);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="language-confirm"
      aria-labelledby="language-question"
      onCancel={() => finish()}
    >
      <h3 id="language-question">{l("confirm")}</h3>
      <p>{l("confirmNote")}</p>
      <Select id="confirm" title={l("teaching")} value={value} onChange={set} />
      <div>
        <button onClick={() => finish()}>{l("cancel")}</button>
        <button
          className="primary"
          data-confirm-language
          onClick={() => finish(value)}
        >
          {l("continue")}
        </button>
      </div>
    </dialog>
  );
}
