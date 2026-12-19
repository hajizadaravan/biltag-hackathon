import { lesson } from "./flow.mjs";

export const analysisLesson = [
  {
    ...lesson[1],
    requires: [],
    explanation:
      "Her günün satışını listedeki konumundan okuyabilirsin. İlk gün 0, ikinci gün 1 indeksindedir.",
    example: "[35, 20, 44][1] → 20. İkinci günün satışını okuduk.",
    measure: "[35, 20, 44][1] kaçtır?",
    measureKey: "20",
    predict: "[41, 26, 53] listesindeki ilk gün hangi indekstedir?",
    question: "[41, 26, 53][0] kaçtır?",
    key: "41",
    practice: "Günlük satışlar [18, 47, 33]. Üçüncü gün kaç satış yapılmış?",
    practiceKey: "33",
    hint: "Üçüncü günün indeksini bulup listedeki sayıyı oku.",
  },
  {
    id: "sales.difference",
    title: "Satış farkını bulma",
    requires: ["py.lookup"],
    quote:
      "İki gün arasındaki satış farkı, yüksek satıştan düşük satış çıkarılarak bulunur.",
    explanation:
      "Önce iki günün satış sayılarını oku. Sonra küçük olanı büyük olandan çıkar; sonuç aradaki farktır.",
    example: "Pazartesi 62, salı 38 satış: 62 − 38 = 24 satış farkı.",
    measure: "Satışlar 62 ve 38 ise fark kaçtır?",
    measureKey: "24",
    predict:
      "Günlük satışlar [57, 29]. Farkı bulurken hangi sayıdan çıkarma yaparsın?",
    question: "Bir gün 57, diğer gün 29 satış yaptı. Aradaki fark kaçtır?",
    key: "28",
    practice: "Cuma 92, cumartesi 54 satış yapıldı. Satış farkı kaçtır?",
    practiceKey: "38",
    hint: "Büyük satış sayısından küçük satış sayısını çıkar.",
  },
];

export const analysisMaterial = analysisLesson.map((n) => n.quote).join("\n");
