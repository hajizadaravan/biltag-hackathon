"use strict";
const text = {
  select: [
    "Choose a course document",
    "Dərs sənədini seç",
    "Ders belgesini seç",
  ],
  unsaved: [
    "Couldn’t save the draft.",
    "Qaralamanı saxlamaq mümkün olmadı.",
    "Taslak kaydedilemedi.",
  ],
  back: ["Return to lesson", "Dərsə qayıt", "Derse dön"],
  close: ["Close without saving", "Saxlamadan bağla", "Kaydetmeden kapat"],
  about: ["About Zehin", "Zehin haqqında", "Zehin hakkında"],
  hide: ["Hide Zehin", "Zehin-i gizlət", "Zehin’i gizle"],
  hideOthers: ["Hide Others", "Digərlərini gizlət", "Diğerlerini gizle"],
  unhide: ["Show All", "Hamısını göstər", "Tümünü göster"],
  quit: ["Quit Zehin", "Zehin-dən çıx", "Zehin’den çık"],
  file: ["File", "Fayl", "Dosya"],
  closeWindow: ["Close Window", "Pəncərəni bağla", "Pencereyi kapat"],
  edit: ["Edit", "Düzəliş", "Düzen"],
  undo: ["Undo", "Geri al", "Geri al"],
  redo: ["Redo", "Yenidən et", "Yinele"],
  cut: ["Cut", "Kəs", "Kes"],
  copy: ["Copy", "Köçür", "Kopyala"],
  paste: ["Paste", "Yapışdır", "Yapıştır"],
  selectAll: ["Select All", "Hamısını seç", "Tümünü seç"],
  view: ["View", "Görünüş", "Görünüm"],
  resetZoom: ["Actual Size", "Həqiqi ölçü", "Gerçek boyut"],
  zoomIn: ["Zoom In", "Böyüt", "Yakınlaştır"],
  zoomOut: ["Zoom Out", "Kiçilt", "Uzaklaştır"],
  togglefullscreen: [
    "Toggle Full Screen",
    "Tam ekran rejimini dəyiş",
    "Tam ekranı aç veya kapat",
  ],
  window: ["Window", "Pəncərə", "Pencere"],
  minimize: ["Minimize", "Kiçilt", "Simge durumuna küçült"],
  zoom: ["Zoom", "Ölçünü dəyiş", "Büyüt"],
  front: ["Bring All to Front", "Hamısını önə gətir", "Tümünü öne getir"],
  settings: ["Settings…", "Ayarlar…", "Ayarlar…"],
  load: [
    "Couldn’t open the saved lesson. Check the local backup.",
    "Saxlanmış dərs açılmadı. Yerli ehtiyat nüsxəni yoxla.",
    "Kayıtlı ders açılamadı. Yerel yedeği kontrol et.",
  ],
  save: [
    "Couldn’t save changes. Check free disk space and permissions.",
    "Dəyişikliklər saxlanmadı. Diskdə boş yeri və yazma icazəsini yoxla.",
    "Değişiklikler kaydedilemedi. Disk alanını ve izinleri kontrol et.",
  ],
  generic: [
    "Couldn’t complete this step. Check the material and model settings.",
    "Bu addım alınmadı. Materialı və model ayarlarını yoxla.",
    "Bu adım tamamlanamadı. Kaynağı ve model ayarlarını kontrol et.",
  ],
  read: [
    "Reading PDF pages",
    "PDF səhifələri oxunur",
    "PDF sayfaları okunuyor",
  ],
  scan: [
    "Finding headings, definitions and formulas",
    "Başlıqlar, təriflər və düsturlar axtarılır",
    "Başlıklar, tanımlar ve formüller taranıyor",
  ],
  concepts: [
    "Extracting concepts",
    "Anlayışlar müəyyən edilir",
    "Kavramlar çıkarılıyor",
  ],
  link: [
    "Linking concepts and prerequisites",
    "Anlayışlar və ilkin şərtlər əlaqələndirilir",
    "Kavramlar ve ön koşullar ilişkilendiriliyor",
  ],
  verify: [
    "Verifying quotes and coverage",
    "Sitatlar və əhatə dairəsi yoxlanılır",
    "Alıntılar ve kapsam doğrulanıyor",
  ],
  plan: [
    "Preparing the learning path",
    "Öyrənmə yolu hazırlanır",
    "Öğrenme yolu hazırlanıyor",
  ],
  resume: [
    "Restoring saved analysis",
    "Saxlanmış təhlil bərpa olunur",
    "Kayıtlı analiz sürdürülüyor",
  ],
};
const errors = [
  [
    /PDF.*64 MiB/,
    [
      "The PDF text exceeds 64 MiB.",
      "PDF mətni 64 MiB həddini aşır.",
      "PDF metni 64 MiB sınırını aşıyor.",
    ],
  ],
  [
    /Poppler|pdftotext/,
    [
      "Install Poppler to read PDFs, or paste the text.",
      "PDF üçün Poppler quraşdır və ya mətni yapışdır.",
      "PDF okumak için Poppler yükle veya metni yapıştır.",
    ],
  ],
  [
    /PDF okunamadı/,
    [
      "Check that the PDF is readable and has no password.",
      "PDF-in oxunaqlı və şifrəsiz olduğunu yoxla.",
      "PDF’nin okunabilir ve parolasız olduğunu kontrol et.",
    ],
  ],
  [
    /OCR|okunabilir metin/,
    [
      "No readable text found. Use OCR for scanned pages.",
      "Oxunaqlı mətn tapılmadı. Skan olunmuş səhifələr üçün OCR istifadə et.",
      "Okunabilir metin bulunamadı. Taranmış sayfalarda OCR kullan.",
    ],
  ],
  [
    /language mismatch|Unsupported learning|language unavailable/,
    [
      "The model couldn’t answer in this language. Choose another model or retry.",
      "Model bu dildə cavab verə bilmədi. Başqa model seç və ya yenidən cəhd et.",
      "Model bu dilde yanıt veremedi. Başka bir model seç veya yeniden dene.",
    ],
  ],
  [
    /anahtar|keychain|api key|401|403/i,
    [
      "Check the API key and Keychain access in Settings.",
      "Ayarlarda API açarını və açar dəstinə girişi yoxla.",
      "Ayarlardaki API anahtarını ve Anahtar Zinciri erişimini kontrol et.",
    ],
  ],
  [
    /429|quota|kota|limitine/,
    [
      "Request limit reached. Try again later.",
      "Sorğu limiti dolub. Bir az sonra yenidən cəhd et.",
      "İstek sınırına ulaşıldı. Daha sonra yeniden dene.",
    ],
  ],
  [
    /döngü|cycle/i,
    [
      "The prerequisites form a cycle. Check their order.",
      "İlkin şərtlər qapalı dövrə yaradır. Ardıcıllığı yoxla.",
      "Ön koşullar döngü oluşturuyor. Sıralamayı kontrol et.",
    ],
  ],
  [
    /fazla kez tanımlandı/,
    [
      "Each formula needs a unique name.",
      "Hər düstura fərqli ad ver.",
      "Her formüle farklı bir ad ver.",
    ],
  ],
  [
    /ormül|formül|formula/i,
    [
      "Check the formulas. Use one rule per line, such as A = B + C.",
      "Düsturları yoxla. Hər sətirdə bir düstur yaz, məsələn A = B + C.",
      "Formülleri kontrol et. Her satıra tek formül yaz, örneğin A = B + C.",
    ],
  ],
  [
    /Apple|FoundationModel/,
    [
      "Check Apple Intelligence availability and language settings.",
      "Apple Intelligence xidmətini və dil ayarlarını yoxla.",
      "Apple Intelligence erişimini ve dil ayarlarını kontrol et.",
    ],
  ],
  [
    /Ollama|ECONNREFUSED/i,
    [
      "Start Ollama and select an installed local model.",
      "Ollama-nı aç və quraşdırılmış yerli modeli seç.",
      "Ollama’yı aç ve yüklü bir yerel model seç.",
    ],
  ],
  [
    /timeout|timed out|zaman aşımı/i,
    [
      "The request timed out. Try again.",
      "Sorğunun vaxtı bitdi. Yenidən cəhd et.",
      "İstek zaman aşımına uğradı. Yeniden dene.",
    ],
  ],
  [
    /lesson|source|kavram|belge|alıntı|bağlantısı|öğren|metin|Belge|JSON/i,
    [
      "No verifiable lesson could be built. Add more relevant source text or change the goal.",
      "Mənbə ilə təsdiqlənən dərs qurulmadı. Əlavə mətn ver və ya məqsədi dəyiş.",
      "Kaynakla doğrulanabilen bir ders oluşturulamadı. İlgili metin ekle veya hedefi değiştir.",
    ],
  ],
  [
    /sınıflandır|yanıtlanamadı|Geçersiz adım/,
    [
      "The model could not evaluate this response. Try again.",
      "Model cavabı qiymətləndirə bilmədi. Yenidən cəhd et.",
      "Model yanıtı değerlendiremedi. Yeniden dene.",
    ],
  ],
];
const at = (lang, row) => row[{ en: 0, az: 1, tr: 2 }[lang] ?? 0];
const message = (lang, key) => at(lang, text[key]);
function desktopError(lang, error, channel) {
  const line = /^(\d+)\. satırda /.exec(error?.message ?? "")?.[1];
  if (line)
    return at(lang, [
      "Line " +
        line +
        " must contain one operation and names made up of letters. Example: A = B + C.",
      "Sətir " +
        line +
        ". Yalnız bir əməl işlət. Adları hərflərlə yaz. Məsələn, A = B + C.",
      line +
        ". satırda tek işlem ve harflerden oluşan adlar kullan. Örnek: A = B + C.",
    ]);
  const row = errors.find(([pattern]) =>
    pattern.test(String(error?.message ?? error)),
  );
  if (row) return at(lang, row[1]);
  return message(
    lang,
    channel === "load"
      ? "load"
      : channel === "save" || channel === "save-languages"
        ? "save"
        : "generic",
  );
}
function progress(lang, raw) {
  const step = /^([1-5])\/5/.exec(raw)?.[1];
  const key = /PDF/.test(raw)
    ? "read"
    : ({ 1: "scan", 2: "concepts", 3: "link", 4: "verify", 5: "plan" }[step] ??
      "resume");
  const fraction = String(raw).match(/ · (\d+\/\d+)/)?.[1];
  return [step && step + "/5", message(lang, key), fraction]
    .filter(Boolean)
    .join(" · ");
}
function installMenu(Menu, lang, settings) {
  const role = (role, key = role) => ({ role, label: message(lang, key) });
  const section = (key, roles) => ({
    label: message(lang, key),
    submenu: roles.map((r) => (typeof r === "string" ? role(r) : r)),
  });
  const sep = { type: "separator" };
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Zehin",
        submenu: [
          role("about"),
          sep,
          { label: message(lang, "settings"), click: settings },
          sep,
          role("hide"),
          role("hideOthers"),
          role("unhide"),
          sep,
          role("quit"),
        ],
      },
      section("file", [role("close", "closeWindow")]),
      section("edit", [
        "undo",
        "redo",
        sep,
        "cut",
        "copy",
        "paste",
        "selectAll",
      ]),
      section("view", [
        "resetZoom",
        "zoomIn",
        "zoomOut",
        sep,
        "togglefullscreen",
      ]),
      section("window", ["minimize", "zoom", sep, "front"]),
    ]),
  );
}
module.exports = { message, progress, installMenu, desktopError, text, errors };
