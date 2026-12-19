# EŞİT üçün sadələşdirmə təklifi

Rəvanla müzakirə üçün. Bu təklif [iş planını](superpowers/plans/2026-12-19-esit.md) və [dizayn spesifikasiyasını](superpowers/specs/2026-12-19-esit-design.md) dəyişmir.

> İki öğrenci aynı yanlış cevabı verdiğinde, neden ikisine de aynı şeyi tekrar anlatıyoruz?

**Tanı → Uyğunlaşdır → Sübut et.** EŞİT şagirdin cavabına görə növbəti məşqi seçir. Şagirdin öyrəndiyini yeni məsələni köməksiz həll etməsi ilə yoxlayırıq.

## Səhnədə bir mövzu, iki şagird

İki təzə profil açırıq. İlk iki sualda ipucu almırıq ki, müstəqil cəhdləri müqayisə edə bilək.

| Addım | Deniz | Ece |
| --- | --- | --- |
| 25% endirimdən sonra qiymət 180 TL-dir. İlkin qiymət neçədir? | 225 TL, səhv | 225 TL, səhv |
| Daha sadə mətnlə ikinci sual. 20% endirimdən sonra 160 TL ödənib. | 200 TL, doğru | 190 TL, səhv |
| Sistem hansı addımı seçir? | Bənövşəyi status. Diaqramla yeni sual açılır. | Qırmızı status. Birbaşa interaktiv mağaza məşqi açılır. |
| Səhnədə nə göstəririk? | Xəritədə nəticənin dəyişməsini göstərib burada dayanırıq. | Mağazada məşqi tamamlayıb yeni yoxlamaya keçirik. |

Münsif Ece üçün endirimi 10%-dən 40%-ə dəyişir. Son qiymət 180 TL qalır. Ece yeni sualda ipucu almadan **300 TL** yazır. Yaşıl nəticəni və müəllim panelində onu əsaslandıran cəhdi göstəririk.

İpucunu ayrıca, məsələn, Deniz profilinə qayıdanda göstərək. Beləliklə, Ecenin müstəqil yoxlamasına kömək qarışmır. Nümunədə həm mətn, həm rəqəmlər dəyişir. İki cəhddən şagirdin daimi öyrənmə tərzi barədə hökm vermirik.

## Şagird ekranda nə görür?

- **Xəritə** cari mövzunu, son nəticəni və növbəti addımı göstərir. Tam xəritəni istəyə görə açmaq olar. Ece üçün qısa görünüş belə ola bilər — Endirim → Mağazada məşq → Müstəqil yoxlama.
- **Mentor** şagird “İpucu” düyməsini basanda istiqamətləndirici sual seçir. Məsələn, “İndirim hangi fiyat üzerinden yapıldı?” Düzgün cavabı və irəliləyişi tətbiq hesablayır.
- **Müəllim paneli** hansı cəhddə kömək alındığını və hansı yeni sualın müstəqil həll edildiyini göstərir.

## Abunəlik və internet

Təklif edirəm ki, Rəvanın hazırladığı mənbə seçimini ayarlarda saxlayaq. Şagird dərsə başlayanda hesab və model seçməsin. Canlı mentor üçün əvvəlcədən qurulmuş API və ya uyğun hesaba bağlı Claude Code və Codex istifadə oluna bilər. Şəxsi abunəliyin bütün məktəbi əhatə etdiyini vəd etmirik.

İnternet kəsiləndə əvvəlcədən qurulmuş Mac-də lokal server işləyirsə, suallar, qiymətləndirmə, tarixçə və hazır ipucları işləməyə davam edir. Canlı model üçün bağlantı lazımdır. “Hazır ipucu” etiketi mənbəni aydın göstərməlidir.

Dağ kəndində ilk quraşdırma üçün proqram və dərslər əvvəlcədən kompüterə çatdırılmalıdır. Müəllimin noutbukundan lokal Wi-Fi ilə telefonlara dərs paylaşmağı ayrıca sınamaq lazımdır. Məktəb şəbəkəsindən kənarda evdə ilk dəfə saytı internetsiz açmağı demoda vəd etmirik.

## Rəvanla razılaşdırılacaq qərarlar

1. Əsas demonu endirim mövzusunda saxlayaq? Python və elektrik laboratoriyalarını əsas çıxışdan kənarda saxlayaq, səs funksiyalarını bu mərhələyə əlavə etməyək.
2. Şagirdin ilk ekranında qısa yol və bir “İpucu” düyməsi göstərək? Tam xəritə və mənbə seçimi ayrıca açılsın.
3. [Təqdimatdakı](https://github.com/hajizadaravan/biltag-hackathon/pull/10) çıxışla [demo məşqini](https://github.com/hajizadaravan/biltag-hackathon/pull/15) eyni üç dəqiqədə birləşdirək? Canlı mentorun artıq işlədiyini və bağlantı olmayanda hansı hissənin lokal qaldığını eyni nümunədə göstərək.
