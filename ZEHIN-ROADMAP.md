# Zehin — inkişaf planı və müqayisə

20 dekabr 2026 · BİLTAG · “Her Öğrenciye Kendi Yolu”

Bu sənəd Zehin-in yerli iş nüsxəsini [LearnHarness-in 52fb77b versiyası](https://github.com/amosblomqvist/learnharness/tree/52fb77b) ilə müqayisə edən ilkin araşdırmanı saxlayır. Sonrakı dəyişikliklər üçün qərar jurnalından istifadə et. Araşdırma zamanı Zehin-in yerli nüsxəsində Git-ə daxil edilməmiş dəyişikliklər də vardı.

## Prioritetlər

**Hələ heç bir prioritet təsdiqlənməyib.** “İlkin bal” əvvəlki müzakirədə verilmiş subyektiv fayda qiymətidir. İşin müddətini və ya icra sırasını göstərmir. Qərar verdikcə yalnız uyğun sətri yenilə və səbəbi aşağıdakı jurnala yaz.

| ID | İş | İlkin bal | Prioritet | İcra vəziyyəti |
|---|---|---|---|---|
| Z01 | Mövzudan dərs və internet araşdırması | 10/10 | — | Açıq |
| Z02 | İnteraktiv simulyasiyalar | 10/10 | — | Açıq |
| Z03 | Vizual izahlar və PDF şəkilləri | 9/10 | — | Açıq |
| Z04 | Düşüncə tərzinə uyğun ilkin yoxlama | 10/10 | — | Açıq |
| Z05 | Dərs zamanı yeni anlayışların əlavə edilməsi | 9/10 | — | Açıq |
| Z06 | Dərslərarası bilik və öyrənmə yaddaşı | 9/10 | — | Açıq |
| Z07 | Təkrar kartları və FSRS-6 | 8/10 | — | Açıq |
| Z08 | Dərs qeydləri | 7/10 | — | Açıq |
| Z09 | Kod yazmaq və avtomatik testlər | 7/10 | — | Açıq |
| Z10 | Səsli cavab və rəsm lövhəsi | 7/10 | — | Açıq |

Təklif olunan işarələr — P0 təhvil üçün vacib, P1 vaxt qalarsa, P2 sonrakı mərhələ, — qərar gözləyir. Bir işi tamamlanmış sayanda sınağın nəticəsini və ya demo keçidini əlavə et.

## Təhvil öncəsi audit — 20 dekabr 2026

[Audit hesabatı](../AUDIT.md) · [Təkrar sınaq təlimatı](../Zehin-Audit-Evidence/README.md)

Aşağıdakı P0 qiymətləri auditə aiddir. Z01–Z10 üzrə seçimlər açıq qalır. Tapıntılar auditin yoxladığı paketdə təkrarlanıb. Düzəlişdən sonra yeni paketdə ayrıca yoxlanmalıdır.

- [ ] **A01 · İmtahanda cavabın variantlardan bilinməsi.** Yanlış cütlər eyni anlayışla bitir. Variantları qarışdırmaq kifayət etmir. Cavab strukturunu balanslaşdır və ya tək anlayışlı seçimlər ver. Tanıma sualı təkbaşına mənimsəmə statusu verməsin. [blind.cjs](../Zehin-Audit-Evidence/blind.cjs) ilə əvvəlki 9/9 strategiyasını yoxla, düzgün cavabın quruluşdan seçilmədiyini ayrıca sına.
- [ ] **A02 · Köməyin itməsi.** Ana xəritədən mənbəyə baxmaq və ya ipucundan sonra xəritə ilə eyni suala qayıtmaq kömək tarixçəsini silməsin. Sərbəst nəticə üçün yeni sual tələb et.
- [ ] **A03 · Təxminin başqa dərsə daşınması.** 0% əminliklə “tahmin ettim” yazıb 32 cavabını ver. Əlavə yoxlamadan əvvəl satış dərsinə keçəndə müstəqil uğur görünməsin. Klassik, adaptiv və sənəd axınlarında eyni sübut meyarını yoxla.
- [ ] **A04 · Cavabın itməsi.** “Sun is hot. Ice is cold.” mətnində Sun cavabını göndər. Növbəti sual alınmasa belə, cəhd yenidən açılışdan sonra bir dəfə saxlanmış olsun. Təkrar göndəriş dublikat yaratmasın.
- [ ] **A05 · Köhnə demo paketi.** Demo.command ilə təqdim ediləcək konkret paketi aç. PDF düyməsini, analyzeDocument körpüsünü, Poppler-i və real PDF importunu həmin Mac-də yoxla.

A02 və A03 üçün ortaq qayda tələb olunur. A01 ayrıca sual generatorunu, A04 yaddaşa yazma ardıcıllığını, A05 isə paketləməni əhatə edir. A01–A04 eyni fayllara toxuna bilər. Onların inteqrasiyasını bir agent idarə etsin.

**Təqdimat sınağı.** İki fərqli əsaslandırma ilə oflayn Python dərsini göstər. Sonra PDF-də ilkin mövzuya keçidi, tətbiqi yenidən açmağı və qaralamaya qayıtmağı yoxla. A01 həll olunana qədər imtahan balını mənimsəmə sübutu kimi təqdim etmə. Auditdə bulud modelləri və təmiz Mac-də quraşdırma yoxlanmayıb.

## Müqayisənin başlanğıc vəziyyəti

“Görünmədi” araşdırılan versiyada uyğun işlək axının tapılmadığını bildirir. “Qismən” imkanın bəzi ssenarilərlə məhdud olduğunu göstərir. Müqayisə kod və sənədlərə əsaslanır. Bütün funksiyalar canlı sınaqdan keçirilməyib.

| İmkan | LearnHarness | Zehin |
|---|---|---|
| PDF-dən dərs | Var | Var |
| Mətndən dərs | Var | Var |
| Yalnız mövzudan sərbəst dərs | Var | Hazır nümunələrlə məhdud |
| Avtomatik internet araşdırması | Axtarış xidməti ilə | Görünmədi |
| Arxa planda araşdırma agenti | Var | Görünmədi |
| Şəkil əlavə edib öyrənmək | Var | Görünmədi |
| PDF-dən fiqur çıxarmaq | Var | Görünmədi |
| AI ilə vizual izah və annotasiya | Var | Görünmədi |
| Dinamik interaktiv demo | Var | Ümumi generator görünmədi |
| İlkin bilik yoxlaması | Var | Var |
| Cavabın əsaslandırılması | Var | Var |
| Əminlik səviyyəsi | Var | Var |
| Adaptiv plan | Var | Var |
| Dərs zamanı yeni anlayış yaratmaq | Var | Qismən, mövcud qraf üzərində |
| Bilik xəritəsi | Var | Var |
| Öyrənmə yolu | Var | Var |
| Mövzu strukturu | Asılılıq xəritəsi | Ayrı ağac görünüşü |
| Dərslərarası bilik əlaqələri | Var | Qismən |
| Sərbəst məşq | Var | Var |
| Dərs daxilində əlavə sual | Var | Var |
| Kod redaktoru və AI testləri | Plagin | Görünmədi |
| Təkrar kartları | Plagin | Görünmədi |
| Aralıqlı təkrar | Var | Var |
| FSRS-6 | Plagin | Sabit intervallar |
| Şəxsi dərs qeydləri | Plagin | Görünmədi |
| Rəsm lövhəsi | Plagin | Görünmədi |
| Tətbiqdaxili diktə | Var | Görünmədi |
| Plagin infrastrukturu | Var | Görünmədi |
| Lokal AI | Var | Var |
| Windows və Linux | Var | Hazırkı hədəf Apple Silicon Mac |
| Xüsusi 7 günlük imtahan planı | Standart axında görünmədi | Var |

## İnkişaf istiqamətləri və qəbul sınaqları

### Z01 · Mövzudan dərs və internet araşdırması

Hazırda adi generasiya üçün mənbə tələb olunur. Bəzi daxili dərslər hazır mətn təqdim edir. Codex inteqrasiyasında veb axtarışı bağlıdır. [Generator](desktop/generate.cjs) · [Codex](desktop/codex.cjs) · [Araşdırma alətləri](https://github.com/amosblomqvist/learnharness/blob/52fb77b/src/agent/tools/web.ts)

- Məqsəd yazıldıqda ilkin planı modelin biliyi ilə qur. Qeyri-müəyyən və aktual məlumatları icazə verilən axtarış xidməti ilə yoxla. Mənbə səhifəsini oxu və istinadı saxla.
- “Yalnız mənim materialım” rejimini, sitat yoxlamasını və lokal işləmə imkanını qoru. Məxfi sənədi icazəsiz xaricə göndərmə.
- **Sınaq** — “Kvant fizikasını sıfırdan öyrət” ilə PDF olmadan başla. Axtarış xidməti bağlı olanda yoxlanmamış məlumatı açıq göstər. Uydurma istinad yaratma.

### Z02 · İnteraktiv simulyasiyalar

[ExampleLab](app/ExampleLab.tsx) mövcuddur. İstənilən mövzuya uyğun interaktiv demo hazırlayan ümumi mexanizm görünmədi. [Digər layihənin arxa plan işləri](https://github.com/amosblomqvist/learnharness/blob/52fb77b/docs/architecture.md)

- İlk variantda AI əvvəlcədən yoxlanmış komponent seçsin və parametrləri versin. Nümunələr parabola, sərbəst düşmə, Python siyahıları, ehtimal təcrübəsi və sadə elektrik dövrəsidir.
- **Sınaq** — tələbə əvvəlcə nəticəni təxmin edir, sonra a, b, c parametrlərini dəyişir. Qrafik yenilənir və müəllim müşahidəni izah etməsini istəyir.

### Z03 · Vizual izahlar və PDF şəkilləri

- SVG diaqramları hazırla, PDF-dən fiqurları səhifə istinadı ilə çıxar, ox və etiketlər əlavə et. Render edilmiş nəticədə kəsilən və üst-üstə düşən yazıları yoxla.
- **Sınaq** — multimediya dərsində rastr və vektor şəkillərini böyüdərək fərqi göstər. Ardınca həmin vizual üzərindən sual ver.

### Z04 · Düşüncə tərzinə uyğun ilkin yoxlama

Sənəd dərslərində hazırda şablonlar, cavab variantları və ilkin anlayış adlarının mətndə axtarışı rol oynayır. Klassik adaptiv dərsdə əlavə əsaslandırma analizi var. [Suallar](app/roadmap-questions.mjs) · [Diaqnostika](app/document-learning.mjs) · [Model rəyi](desktop/feedback.cjs) · [Prober](https://github.com/amosblomqvist/learnharness/blob/52fb77b/src/agent/prompts/prober/10-probe-doctrine.md)

- Məqsədi və əvvəlki biliyi ayır. Yalnız başlanğıca, izaha və ya plana təsir edən suallar ver. Əminlik təkbaşına yanlış anlayışın sübutu sayılmasın.
- Python öyrənmək istəyən JavaScript istifadəçisinin array biliyini qısa nümunə ilə yoxla.
- **Sınaq** — eyni səhv cavabı fərqli əsaslandıran iki tələbəyə fərqli ara suallar ver. Səbəb aydın deyilsə, əvvəl dəqiqləşdir. Növbəti addımın səbəbini tələbəyə göstər.

### Z05 · Dərs zamanı yeni anlayışlar

[Roadmap](app/roadmap.mjs) artıq initializePlan, revisePlan, insertPrerequisite, skipMasteredConcept, resumePreviousConcept və scheduleReview funksiyalarını saxlayır. revisePlan mövcud qraf üzərində yolu hesablayır. [Adaptiv planlaşdırma nümunəsi](https://github.com/amosblomqvist/learnharness/blob/52fb77b/src/agent/prompts/teacher/10-planning.md)

- Tələbənin cavabı yeni boşluq göstərərsə, dərs planına əlavə tədris addımı yarat. Mənbə qrafını və əvvəlki cəhdləri qoru. Yeni addımın mənşəyini saxla və dövrləri yoxla.
- **Sınaq** — Python siyahıları dərsində əvvəl olmayan “Sıfırdan sayma” və ya “İndeks və dəyər” addımını əlavə et. Yoxlamadan sonra saxlanmış qaralamaya qayıt.

### Z06 · Dərslərarası bilik və öyrənmə yaddaşı

[Zehin qrafı](app/graph.mjs) bəzi eyniləşdirmələrdə başlıq, sitat və recall göstəricisindən istifadə edir. [LearnHarness qrafı](https://github.com/amosblomqvist/learnharness/blob/52fb77b/docs/architecture.md) izahlardan müddəalar və məntiqi əlaqələr çıxarır, eyni fikirləri tutuşdurur. Bu qraf bacarıq qiyməti vermir.

- Öyrədilmiş fikirləri və tələbənin sərbəst tətbiq sübutlarını ayrı saxla. Oxşar adları avtomatik birləşdirmə.
- Nümunə zəncir — indeks sıfırdan başlayır, indeks mövqeyi göstərir, üçüncü elementin indeksi 2-dir.
- **Sınaq** — siyahı dərsindən satış məlumatlarına keç. Əvvəlki sübutu göstər, yeni nümunədə yenidən yoxla, köməklə həlli müstəqil uğur kimi köçürmə.

### Z07 · Təkrar kartları və FSRS-6

[Hazırkı təkrar mexanizmi](app/roadmap.mjs) müstəqil uğurlar üçün 1, 3, 7, 14 günlük intervallardan istifadə edir. [Flashcards](https://github.com/amosblomqvist/learnharness/tree/52fb77b/plugins/flashcards)

- PDF və qrafdan mənbəyə bağlı kartlar yarat, kolleksiyalara ayır, kart tarixçəsinə əsasən təkrarı planlaşdır.
- **Sınaq** — iki kartı fərqli qiymətləndir. Növbəti tarixləri yoxla, tətbiqi yenidən aç və tarixçənin qorunduğunu təsdiqlə.

### Z08 · Dərs qeydləri

- Sağ panelə “Notlar” bölməsi, sessiyaya bağlı Markdown redaktoru və seçilmiş müəllim mətnini qeydə əlavə etmək imkanı ver. [Session Notes](https://github.com/amosblomqvist/learnharness/tree/52fb77b/plugins/session-notes)
- **Sınaq** — izahdan sitat əlavə et, qeydi dəyiş, sessiyanı yenidən aç. Qeyd lokal qalsın və modelə avtomatik göndərilməsin.

### Z09 · Proqramlaşdırma tapşırıqları

- Sintaksis rəngləməsi, başlanğıc kodu, avtomatik testlər və həllin izahını dəstəklə. Təcrid olunmuş icra mühiti və resurs limitləri ayrıca texniki işdir. [Coding Questions](https://github.com/amosblomqvist/learnharness/tree/52fb77b/plugins/coding-questions)
- **Sınaq** — səhv Python həllində uğursuz testi göstər, düzəlişdən sonra yenidən yoxla. Sonsuz işləyən kod vaxt limitində dayansın.

### Z10 · Səsli cavab və rəsm lövhəsi

- Tələbə izahını diktə edə, göndərməzdən əvvəl mətni düzəldə və sualın üzərində çəkə bilsin. Lokal diktə ilə bulud diktəsi seçimini aydın göstər. [Drawing Pad](https://github.com/amosblomqvist/learnharness/tree/52fb77b/plugins/drawing-pad) · [Diktə](https://github.com/amosblomqvist/learnharness/blob/52fb77b/README.md)
- **Sınaq** — tələbə qrafikdə nöqtə işarələyir və səbəbi səslə izah edir. Mikrofon icazəsi olmadıqda yazılı cavab işləyir.

## Zehin-də qorunacaq üstünlüklər

- 7 günlük imtahan planı, bilik xəritəsi, öyrənmə yolu və mövzu ağacı.
- Köməklə, təkrarla və müstəqil verilmiş cavabların ayrılması. Anlayış üzrə vəziyyətin cəhdlərdən çıxarılması.
- Mühazirələr üzrə sənəd əhatəsi və sitatın mənbədə olduğu kimi mövcudluğunun proqramla yoxlanması. Sitatın mövcudluğu izahın doğruluğunu təkbaşına sübut etmir.
- İnternetsiz işləyən hazır adaptiv demo.

İlkin yoxlamada multimediya PDF-i üçün LEARNING_TEST_PDF təyin edilərək npm test çalışdırılıb. 178 test keçib, 0 uğursuz, 0 buraxılıb. Bu nəticə həmin iş nüsxəsinə aiddir. Canlı interfeys, bütün modellər və sonrakı dəyişikliklər ayrıca yoxlanmalıdır.

## Hakaton üçün demo ideyaları

**Eyni səhv, fərqli səbəblər.** İki tələbə eyni Python sualına eyni səhv cavabı verir. Biri mövqeyi dəyərlə qarışdırır, digəri saymağa 1-dən başlayır. Zehin ara sualla fərqi yoxlayır, iki ayrı yol göstərir və hər iki tələbəyə yeni nümunədə sərbəst tətbiq imkanı verir.

**Törəməni başa düşmək.** Tələbə funksiyanı və qrafiki necə oxuduğunu göstərir. Zehin koordinat sistemi yaradır. Tələbə əyri üzərində nöqtəni sürüşdürür, toxunanın meylini müşahidə edir, dəyişiklikləri öz sözləri ilə izah edir. Növbəti dərs həmin izaha uyğun dəyişir. Bu ssenari Z02, Z03 və Z04 üçün birgə qəbul sınağıdır.

## Əvvəlki agent bölgüsü təklifi

Aşağıdakı bölgü ilkin müzakirənin qeydidir. Agentlərə tapşırıq verilməyib. P0 və P1 işarələri ilkin təklifdir. Yuxarıdakı cədvəl təsdiqlənən qərarlar üçündür.

| Agent | Sahə | İlkin təklif |
|---|---|---|
| Astra 1 | Z01 — mənbəsiz dərs və araşdırma | P0 |
| Astra 2 | Z04 — diaqnostika və düşüncə analizi | P0 |
| Astra 3 | Z02 və Z03 — simulyasiya və vizual izahlar | P0 |
| Astra 4 | Z05 — dinamik anlayış və plan | P0 |
| Astra 5 | Z07 — təkrar kartları | P1 |
| Astra 6 | Z08 və Z10 — qeydlər və səsli cavab | P1 |
| Astra 7 | Real istifadəçi sınaqları və inteqrasiya auditi | P0 |
| Opus | Dizayn və vizual inteqrasiya | P0 |

Z06 və Z09 üçün agent təyin edilməyib. İlkin müzakirədə canlı demo üçün Z04, Z03 və Z02 birlikdə önə çıxıb. Z09-un təcrid olunmuş icra mühitinə görə hakatondan sonraya saxlanması təklif olunub.

Paralel işdə app/page.tsx, app/SessionView.tsx və app/HomeView.tsx üçün dəyişiklikləri bir inteqrasiya sahibində birləşdirmək məqsədəuyğundur.

## Qərar jurnalı

| Tarix | ID | Prioritet və ya qərar | Səbəb | Yoxlama nəticəsi |
|---|---|---|---|---|
