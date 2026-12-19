import { getUILanguage, tIn } from "./ui-strings.mjs";
export { displayGoal, getUILanguage, setUILanguage, t, tIn } from "./ui-strings.mjs";

// In Turkish and Azerbaijani a numeral takes the same noun form at every count.
const singular = {
  kavram: "concept",
  ders: "lesson",
  konu: "topic",
  kayıt: "record",
  bölüm: "section",
  "ön koşul": "prerequisite",
  "sayfadan ayrı bir kavram çıkarılmadı": "page yielded no distinct concepts",
  "konuda tekrar gerekiyor.": "topic needs review.",
};

export function countLabel(key: keyof typeof singular, count: number, language = getUILanguage()) {
  return count === 1 && language === "en" ? singular[key] : tIn(language, key);
}

export function counted(count: number, key: keyof typeof singular, language = getUILanguage()) {
  return count + " " + countLabel(key, count, language);
}

// Turkish writes % before the number. English and Azerbaijani put it after.
export function percent(value: number) {
  return getUILanguage() === "tr" ? "%" + value : value + "%";
}

// A search may span a Turkish menu, an Azerbaijani title and an English quote.
// Fold for comparison only. Never change stored labels or concept identities.
export function searchKey(text: string) {
  return text.trim().toLowerCase().replaceAll("ı", "i").replaceAll("ə", "e")
    .normalize("NFD").replace(/\p{M}/gu, "");
}

// A title page may use capitals throughout. Keep acronyms and mixed case intact.
export function courseTitle(title: string, language = getUILanguage()) {
  const text = title.trim();
  if (text !== text.toLocaleUpperCase(language)) return text;
  return text.replace(/\p{L}{5,}/gu, (word, offset) =>
    offset ? word.toLocaleLowerCase(language) : word[0] + word.slice(1).toLocaleLowerCase(language),
  );
}


export function pageReference(pages: number[], language = getUILanguage()) {
  const unit = pages.length > 1 ? tIn(language, "ss.") : tIn(language, "s.");
  return unit + " " + pages.join(", ");
}
