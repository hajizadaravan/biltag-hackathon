# BİLTAG Hackathon

BİLTAG Hackathon 2026 (19–20 dekabr) layihəsi.

## EŞİT · Fərdi öyrənmə

Node 24 ilə `npm ci`, sonra `npm run dev`. Brauzerdə http://127.0.0.1:3000 açılır. Bu, şəxsi kompüterdə işləyən tətbiqdir. Təxəllüs profilləri şifrəsizdir və həmin serverə çatan hər kəs onları aça bilər. Serveri internetə açmayın.

- Öz hesabınızla Codex və ya Claude Code-a daxil olub tətbiqdə mənbəni seçin. OpenAI-uyğun Chat Completions serveri üçün `.env.local` faylında `MODEL_URL`, `MODEL_NAME` və `MODEL_KEY` təyin edin.
- Abunəsiz istifadə üçün serverdə `OPENROUTER_API_KEY` təyin edib serveri yenidən başladın. [OpenRouter Free](https://openrouter.ai/docs/guides/routing/routers/free-router) yalnız pulsuz modelləri seçir. Açarın kvotası bütün profillər arasında bölünür. Açar olmadan da “Günlük hayatta yüzdeler” dərsinin 10 mövzusu işləyir.
- Hədəf üzrə xəritə və ilk dərs birlikdə yaranır. Yeni mövzu açanda seçilmiş model hədəfi, xəritəni və aidiyyəti dərs tarixçəsini alır. Model cavabları eyni sxemlə yoxlanır. Uyğunsuz cavab üçün 75 saniyəlik ümumi vaxt daxilində bir əlavə cəhd edilir.
- Yeni dərslərin cavab açarı serverdə saxlanır. Səhv cavabdan sonra izah və ayrı həll nümunəsi görünür. Düzgün cavab xəritədə mövzunu yaşıllaşdırır. Hazır testləri yenidən yoxlamaq üçün model tələb olunmur. Köhnə açıq sualların yazılı cavablarını seçilmiş model qiymətləndirir.
- Qaralama brauzerdə, dərslər və cəhdlər SQLite-da saxlanır. Standart baza `.data/esit.sqlite`, dəyişən `ESIT_DB_PATH`. Əminlik faizi və şəxsi qeydlər modelə ötürülmür.

Yoxlama üçün `npm test`, `npm run typecheck` və `npm run build` işlədin. Canlı sınaqda hər iki API marşrutunun eyni bazanı görməsi üçün ayrıca SQLite faylı seçin.
