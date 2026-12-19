"use strict";

const languages = ["en", "az", "tr"];
const valid = (value) => languages.includes(value);
const systemLanguage = (locale) => {
  const code = String(locale).toLowerCase().split(/[-_]/)[0];
  return valid(code) ? code : "en";
};
const words = {
  en: "calculate rectangle area perimeter width length multiply subtract divide result formula an the in on at of by for from and with to into or if can have has as this these that those between about than how is are was were it which its their me my your does do what why first learn study explain give teach show want prepare means requires depends using when please total income sales revenue cost profit image number example answer right wrong money data list learning text language source information computer lesson lecture chapter",
  az: "azərbaycan movzunu oyrenmek isteyirem haqqında üçün olunur ibarətdir edir etmə etmək isə necə nə deyil edirəm izah danış mövzu məlumat kompüter dərs sual cavab təsvir qrafika fayl qrafikası riyaziyyat öyrən öyrət hazırlaşmaq qiymət gəlir təyin istifadə mətn şəkil siyahı birləşir məlumatı qayda",
  tr: "sonuç şeklinde uzunluk alanı formül türkçe kısa küçük ile çarpım çevre ısı sıcaklık çünkü hangi bulunan ben bana senin anlat açıkla öğret öğren öğrenmek istiyorum konu konuyu nasıl nedir için ve veya ancak olarak göre değil oluşur yüzden verilen onunla bunların yapılan olanların kullanılır kullanım yapılır bilgi bilgisayar görüntü dosya örnek bugün hazırlık sınav soru cevap doğru listedeki öğe öğrenme eleman değer işlem hesapla hesaplamak fiyat adet gider gelir satıştan kâr toplam hazırla çalışmak anlamak veri grafik metin yazılım",
};
// Function words and inflections carry more information than international
// academic terms. Do not decide between Turkish and Azerbaijani on ü/ş/ğ.
const lexicon = new Map();
for (const lang of languages)
  for (const word of words[lang].split(" "))
    lexicon.set(word, lexicon.has(word) ? null : lang);
function scoreToken(token) {
  const w = token.toLowerCase().replaceAll("i\u0307", "i");
  if (/[ə]/u.test(w)) return "az";
  if (
    /^(?:xüsus|mühaz|məlum|öyrən|istəy|düzbucaq|azər|proqram|hesabla|rəqəm|siyah|kompüter|xətt|qrafik|qayda|olun|saxla|fənn)|(?:maq|mışdır|muşdur|acağam|yırıq|yirik|ırıq|irik|urlar|dıqda|dığına|acaqdır)$/u.test(
      w,
    )
  )
    return "az";
  if (
    /^(?:öğr|öğe|anlat|yapı|dikdörtgen|çarpım|açıkla|derece|birim|küçük|güneş|çevre|farklı|üret|teknolojiye|hesapla|bilgisayar|görüntü|sınav|oluş|listenin|listeler|kullan|çalış|konu|düşün|yanıt|örne|soru|çöz)|(?:mısınız|misiniz|musunuz|müsünüz|mak|mek|yor|yorum|yoruz|yorsun|acaktır|ecek|malı|malıydı|meli|miştir|mektedir|maktadır|mıştır|muştur|malıyım)$/u.test(
      w,
    )
  )
    return "tr";
  if (/^[a-z]+(?:tion|ness|ments|ing|ally|ous|ies|ized|sion|able)$/u.test(w))
    return "en";
  return lexicon.get(w);
}
function detectLanguage(input) {
  const scores = { az: 0, tr: 0, en: 0 };
  const text = String(input ?? "")
    .normalize("NFC")
    .replace(/```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|\b\S+@\S+\.\S+/gu, " ");
  // Avoid overweighting dense concentrations of distinctive characters.
  // Compare the shares within paragraphs, weighted by paragraph length.
  for (const line of text.split(/[\n\f]+|(?<=[.!?])\s*/u)) {
    const tokens = line.match(/\p{L}+/gu);
    if (!tokens) continue;
    const hits = { az: 0, tr: 0, en: 0 };
    let count = 0;
    for (const token of tokens) {
      const code = scoreToken(token);
      if (code) {
        hits[code]++;
        count++;
      }
    }
    if (count)
      for (const lang of languages)
        scores[lang] += hits[lang] * Math.min(2, tokens.length / count);
  }
  const [first, second] = [...languages].sort((a, b) => scores[b] - scores[a]);
  const uncertain =
    scores[first] < 1.5 || scores[second] >= scores[first] * 0.75;
  return { language: scores[first] ? first : null, uncertain };
}
function resolveLanguage(preference, text, goal, fallback = "en") {
  const material = typeof text === "string" && !!text.trim();
  const { language, uncertain } = detectLanguage(material ? text : goal);
  return {
    sessionLearningLanguage: valid(preference)
      ? preference
      : (language ?? systemLanguage(fallback)),
    detectedSourceLanguage: material ? language : null,
    needsConfirmation: !valid(preference) && uncertain,
  };
}
module.exports = {
  languages,
  valid,
  systemLanguage,
  detectLanguage,
  resolveLanguage,
};
