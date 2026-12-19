# BİLTAG Hackathon

BİLTAG Hackathon 2026 (19–20 dekabr) layihəsi.

## EŞİT · Fərdi öyrənmə

Node 24 ilə `npm ci`, sonra `npm run dev`. Brauzerdə http://127.0.0.1:3000 açılır. Bu, şəxsi kompüterdə işləyən tətbiqdir. Təxəllüs profilləri şifrəsizdir və həmin serverə çatan hər kəs onları aça bilər. Serveri internetə açmayın.

- Bu kompüterdə giriş edilmiş Codex və ya Claude Code seçin. Alternativ olaraq .env.example nümunəsindəki MODEL_URL, MODEL_NAME və MODEL_KEY ilə bir OpenAI-uyğun Chat Completions ünvanı qurun. Girişin mövcudluğu kvotaya zəmanət vermir.
- Hədəfi yazın. Seçilmiş model 8–14 mövzulu xəritə və ilk dərsi qurur. Başqa mövzuya ilk keçiddə ayrıca dərs yaradılır. Əvvəl açılan dərsləri modelsiz də oxumaq olar.
- Sual və ya çalışma göndərərkən model hədəfi, xəritəni, dərsi və mövzu üzrə son altı dialoqu alır. Yeni dərsə keçərkən əvvəlki mövzunun son dialoqu da ötürülür. Mənbə dəyişəndə növbəti sorğu yeni provayderə göndərilir. Məxfi məlumat daxil etməyin.
- Mətnə verilən rəy proqramda görülmüş işin təsdiqi sayılmır. Dərs sorğusuna 75 saniyə ayrılır. Xəta olanda mənbəni dəyişib yenidən göndərə bilərsiniz.
- Göndərilməyən qaralamalar brauzerdə, dərslər və cavablar SQLite-da saxlanır. Standart baza .data/esit.sqlite, dəyişən ESIT_DB_PATH. Köhnə faiz məşqləri və sinif görünüşü /practice ünvanındadır.

Yoxlama üçün `npm test`, `npm run typecheck` və `npm run build` işlədin. Canlı sınaqda ayrıca ESIT_DB_PATH seçin. İki fərqli hədəf yaradın, birinə qayıdıb sual yazın, modeli dəyişin və səhifəni yeniləyin.
