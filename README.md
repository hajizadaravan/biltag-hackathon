# Learning · Mac üçün ilk sınaq

Apple Silicon üçün Electron, Next.js və TypeScript. Learning müvəqqəti addır. Bu layihə əvvəlki MVP-dən ayrıdır.

## İşə salma

Hazır tətbiq üçün `open dist/v1/mac-arm64/Learning.app` işlət. Mənbədən başlamaq üçün Node 26 ilə `npm ci`, Electron binary-si quraşdırılmayıbsa `node node_modules/electron/install.js`, sonra `npm run build` və `npm start` işlət. `npm test` məntiqi, `node smoke.cjs` müvəqqəti qovluqda real Electron pəncərəsini yoxlayır.

## Pəncərə və qısayollar

İlk açılışda tətbiq tünd kömür temasında başlayır. Ayarlar → Görünüş bölməsində on bir hazır tema, rəngləri əl ilə dəyişmək, temanı JSON kimi köçürmək və geri yükləmək, bir də “macOS’u izle” seçimi var. Okuma bölməsində dərs mətninin şrifti, ölçüsü (12–24), sütunun eni, başlıqlarda serif, sıx tarixçə və kodda liqaturalar dəyişir.

Sol panel ana ekranı, yeni dərsi, yeni məşqi, axtarışı və dərsləri göstərir. Dərslər “Devam eden”, “Tamamlanan” və “Eski kayıtlar” qruplarına düşür. Ana ekranda bilik qrafı, altda yeni dərs kartı durur. Qrafı gizlədəndə yalnız saylar qalır.

Dərsdə keçmiş suallar və cavablar yuxarıdan aşağı axır, cari sual aşağıdakı kartdadır. Mətni seçəndə “Sor” və “Alıntıla” çıxır. “Alıntıla” seçilən hissəni əsaslandırmaya əlavə edir. “Sor” sağ paneldə yan sual açır. Claude, Codex, OpenAI, OpenRouter və ya Ollama seçilibsə cavabı həmin model verir. Bulud modelində seçilən parça və sual həmin xidmətə gedir, panel bunu yazır. Yerel, Formül və Apple rejimlərində dərs mənbəyindən uyğun cümlələr göstərilir. Sərbəst məşqdə yan sual bağlıdır, yalnız “Alıntıla” qalır.

Sağ paneldə Plan, Yan soru və Araçlar var. Eni kənarından çəkərək və ya ox düymələri ilə dəyişir, en yadda qalır. Geniş pəncərədə paneli sabitləmək və ya üzən etmək olar, dar pəncərədə panel dərsin üstündə açılır.

⌘K keçid siyahısını, ⌘B sol paneli, ⌘J sağ paneli, ⌘, ayarları açır. Esc ən üstdəki təbəqəni bağlayır, xəritədə isə dərsə qaytarır. Nümunədəki seçimlərdə rəqəm düymələri variantı seçir, oxlar variantlar arasında gəzir.

`node workspace-smoke.cjs` temaları, qısayolları, yan sualı, seçim menyusunu və 760 piksel endə sığmanı yoxlayır. `LEARNING_SCREENSHOTS=<qovluq>` əlavə etsən hər ekranın şəkli həmin qovluğa yazılır.

Source Sans 3, JetBrains Mono və CMU Serif şriftləri tətbiqin içindədir. SIL OFL lisenziyaları `app/fonts` qovluğundadır.

## Demo

**Yerel** rejimində ilk seçim **Python listelerini okumak · Uyarlanabilir** dərsidir. [Demo addımları](DEMO.md) iki fərqli əsaslandırmanı və sərbəst yoxlamanı göstərir. Dərs oflayn işləyir. Əsaslandırma yazıb dəstəklənən modeli seçəndə yalnız həmin cavab üçün “Bu yanıtı modelle incele” seçimini işarələyə bilərsən. Model əlçatan deyilsə saxlanmış cavabı təkrar yoxlat və ya “Yerel devam et” seç. Məşqdə “İpucu al” seçəndən sonra “Ön koşulu çalış · İlk konum” ilə təkrara keçə bilərsən. Düzgün cavabla qaralamana qayıdırsan.

`npm run build` ardınca `node adaptive-smoke.cjs` işlət. Paket üçün `node adaptive-smoke.cjs dist/demo-v1/mac-arm64/Learning.app/Contents/MacOS/Learning` işlət. Şəkillər `dist/adaptive/screenshots` qovluğuna yazılır. `node map-smoke.cjs` Plan panelini və sessiya xəritəsini geniş və dar pəncərədə yoxlayır, şəkillərini də həmin qovluğa yazır.

Klassik demo üçün **Python listelerini okumak** seç (sonuncu seçim). İlk suala 0, ikinciyə 8 yaz. Proqnozdan sonra 12 yaz, nümunə görünəndə tətbiqi bağlayıb aç. Eyni suala 36 cavabını ver. Ayrıca məşqdə 0 və 32 yaz. Başlıqdakı mövzu nöqtəsinə basıb sitatı və cəhdləri aç. Plan panelindəki mövzu həmin mövzunu sessiya xəritəsində seçir.

## Məhdudiyyətlər

Şəxsi məlumatlar ~/Documents/Learning/Mac altında açıq JSON formatındadır. Documents buludla sinxronlaşdırıla bilər. Hədəf dəyişəndə cari sual, qaralama, əminlik, əsaslandırma və kömək vəziyyəti saxlanılır. Əvvəlki dərsin adını açıb “Kaldığım yerden devam et” seç. Pəncərəni normal bağlayanda qaralama diskə yazılır. Məcburi bağlanmada son dəyişikliklər itə bilər. Əvvəlki versiyalarda dayanma nöqtəsi saxlanmamış arxivlər yalnız oxunur. Eyni başlıq və eyni sitat olan dərslər birlikdə göstərilir. Oxşar anlayışlar üçün Mac-in dil modelindən və ya söz uyğunluğundan istifadə olunur. Təkliflər bilik sübutlarını avtomatik birləşdirmir.

Claude və Ollama üçün yerli quraşdırma tələb olunur. Tətbiq Claude hesabının açıq olub-olmadığını və Ollama-da lokal modelin mövcudluğunu yoxlayır. Hesaba giriş istifadəyə qalan limiti göstərmir. Claude limitə çatanda xidmətin verdiyi yenilənmə saatı göstərilir. Codex üçün uyğun CLI və aktiv giriş lazımdır. Model seçimi növbəti dərsin yaradılmasına təsir edir. Cari dərs sabitdir. Cavab açarı ilə dəqiq müqayisə aparılır. Aşağı əminlik və ya təxmin bildirilən düzgün cavab da planda təkrar yoxlanır.

## İkinci hədəf

Python məşqini köməksiz bitirdikdən sonra “+ Yeni hedef” → “Yerel” → “Satış verilerini okumak” seç. İlk sual əvvəlki dərsin adını göstərir. 20 yazıb növbəti suala 0 cavabını ver. Plan yalnız satış fərqi mövzusuna qayıdır. İlk mövzuya basanda hər iki dərsin sübutları görünür. Eyni başlıq və sitat üzrə başqa hədəfdəki sərbəst düzgün məşq yeni sualla yoxlanır. Əvvəl cavablandırılmış sual təkrar düşəndə tətbiq varsa istifadə edilməmiş ehtiyat sualı seçir. Ehtiyat yoxdursa, tanış sualı düzgün cavablandıran tələbə də tətbiq mərhələsinə keçir.

## Məşqdə kömək

“İpucu al” əvvəl ipucu, ikinci klikdə həll edilmiş nümunə açır. Kömək istəyi ayrıca cavab sayılmır. Köməkdən sonra düzgün həll yaşıl, sərbəst həll bənövşəyi görünür.

İlk səhvdə əminlik 35% və ya aşağıdırsa, yaxud əsaslandırmada “emin değilim” kimi tərəddüd ifadəsi varsa, nümunə göstərilir. Əminlik ən azı 75% olduqda və əsaslandırma yazıldıqda tələbə öz fikrini mənbə ilə müqayisə edir. Digər hallarda əvvəl ipucu verilir. İkinci səhvdə eyni sual üçün nümunə açılır. Bu hədlər ilkin dizayn seçimidir. Sistem mətnin mənasını qiymətləndirmir.

## Apple Intelligence ilə yerli mətn məşqi

Bu Mac-də Apple Intelligence seç, türkcə hədəf və iki ayrı hissəsi olan mətn daxil et. Hədəf 200, mətn 4000 simvolla məhdudlaşır. Model iki sitat seçir. Tətbiq sitatların mətndə olduğunu yoxlayır və üç fərqli sözü çıxararaq suallarla cavab açarlarını qurur. Hər hissədə üç uyğun söz olmalıdır. Uyğunluq, izah və proqnoz sualı modelin mülahizəsidir. “Hatırlandı” statusu sərbəst tətbiq sübutu sayılmır.

Swift və FoundationModels tələb olunur. Apple Intelligence aktiv olmalıdır. `node apple-smoke.cjs` canlı yerli model sınağıdır. Mətnin emalı cihazda gedir. Adi sessiyalar kimi mətn də Documents altında saxlanır və istifadəçinin bulud sinxronizasiya ayarlarına tabedir.

## Dərslərarası bilik xəritəsi

Plan panelindəki “Bilgi haritam ↗” bu sessiyanın xəritəsini dərsin üstündə açır. Sadə anlayışlar solda, onlara dayanan bacarıqlar sağdadır. Ox ön şərtdən ona dayanan bacarığa gedir. Qrafı sürükləyib sürüşdürmək, düymələrlə və ya ⌘ basılı saxlayıb təkərlə yaxınlaşdırmaq, “Sahaya sığdır” ilə əvvəlki görünüşə qaytarmaq olur. “Liste” eyni düyünləri və əlaqələri klaviatura ilə gəzmək üçündür. Düyün seçiləndə qısa izah, ön şərtlər, son uyğun cavab və vəziyyətin səbəbi görünür. Ön şərt düyünündə “Ön koşulu çalış” mövcud ön şərt axınını başladır. Yazdığın cavab saxlanır, ön şərt bitəndə əsas suala qayıdırsan və həmin cavab yardımlı sayılır. Sual açıq ikən xəritə izahları və cavab mətnlərini gizlədir. Bağımsız alıştırmada xəritəni açmaq həmin həlli yardımlı kimi qeyd edir, Plan bunu düymənin altında yazır.

Bütün dərslərin ümumi qrafı xəritədəki “Tüm dersler”, başlıqdakı mövzu nöqtələri və ⌘K siyahısındakı “Bilgi haritam” ilə açılır. Anlayış və ya hədəf adı ilə axtar. Seçilən anlayışın ilkin şərtlərinə və ondan asılı mövzulara keçmək üçün əlaqəli düymələrə bas. Dərsin adının altında həmin sessiyanın vəziyyəti, tam mənbədə işarələnmiş sitat və cəhdlər görünür. “Oturuma dön” yazdığın cavabı qoruyur.

Xəritə açılarkən yerli sessiyalardan qurulur. Eyni başlıq, eyni sitat və eyni məşq növü olan qeydlər bir anlayışda birləşir. Müxtəlif ifadələrlə yazılmış eyni fikir avtomatik tanınmır. Oxlar dərslərdə qeyd edilmiş ilkin şərtləri göstərir.

## Düstur məşqi

“Formül atölyesi” seç. Mənbədə hər sətirdə bir düstur yaz. Məsələn,

```
Gelir = fiyat × adet
Kâr = Gelir - gider
```

Tətbiq ilkin şərtləri müəyyənləşdirir. İlkin yoxlama və dərsdə bir addımlı, məşqdə isə əlaqəli düsturlar üçün çoxaddımlı suallar yaradır. Hədəf dərsin adıdır. Suallar yalnız daxil edilmiş düsturlar əsasında bu Mac-də hazırlanır. Model sorğusu və API açarı tələb olunmur.

1–6 düstur, hər sətirdə bir toplama, çıxma və ya vurma əməliyyatı qəbul edilir. Dəyişən adları yalnız hərflərdən ibarətdir. Sabitlər, mötərizələr və bölmə dəstəklənmir. Rəqəmlər təsadüfi seçilir, cavablar tam ədəddir. Düsturun fənn baxımından düzgünlüyünü istifadəçi müəyyən edir.

## Köməkdən sonra sərbəst yoxlama

Klassik Python, satış və düstur dərslərində məşqi köməklə bitirəndən sonra “Oturum özeti” ekranında həmin mövzunun yanındakı “Yeni soruyla dene” düyməsini seç. Hər mövzu üçün iki əlavə sual var. Səhv cavab verdikdə cari sual qalır. Yeni sualı köməksiz həll etdikdə mövzu bənövşəyi olur. Xəritədə hər cəhd öz sualı ilə saxlanır.

Əlavə sualları olmayan köhnə sessiyalar, Apple yaddaş məşqləri və bulud modelinin yaratdığı dərslər bu seçimi göstərmir.


## Mac V1

`npm run build` üç Swift köməkçisini də yığır. `npm run dist` imzasız Apple Silicon paketini və DMG-ni `dist/v1` qovluğuna yazır. `node smoke.cjs "$PWD/dist/v1/mac-arm64/Learning.app/Contents/MacOS/Learning"` paketlənmiş tətbiqi müvəqqəti yaddaşla yoxlayır.

OpenAI API və OpenRouter Free açarları Keychain-də saxlanır. OpenRouter pulsuz modellərlə məhdudlaşır. Buludda dərs yaradanda hədəf və mətn seçilmiş xidmətə gedir. Səhvdən sonra “Gerekçemi incele” ilə ayrıca sorğu göndərilir. Yalnız sual, sitat, cavab və əsaslandırma istifadə edilir. Modelin verdiyi kateqoriya köməyi dəyişir, qiyməti dəyişmir.

Mənbə yazmadan başlamaq üçün Yerel seç. Model rejimində də iki nümunə hədəfin tam adı yazıldıqda boş mənbə sahəsinin altında istifadə olunacaq daxili mətn göstərilir. Başqa hədəflər üçün mətn əlavə et. Proqram sitatın mətndə olduğunu yoxlayır. Modelin verdiyi izah, sual, asılılıq və cavabın düzgünlüyünə zəmanət yoxdur.

Ollama işləyəndə `OLLAMA_MODEL=qwen3:4b node ollama-smoke.cjs` yerli modelə düzbucaqlı haqqında mətn verir. Bu sınaq altı cavabı ayrıca hesablayır, səhvdən sonra əsaslandırmanı, yenidən açmağı, model dəyişməyi, sərbəst məşqi və qrafı yoxlayır. Model və versiyadan asılı olaraq nəticə dəyişə bilər.

## Çətin sualdan əvvəlki mövzuya qayıtmaq

Dərsdə səhv cavabdan və ya məşqdə kömək aldıqdan sonra “Ön koşulu çalış” ilə asılı mövzulardan birini seç. Həmin mövzunun tətbiq sualını düzgün cavablandıranda əvvəlki suala qayıdırsan. “Asıl soruya dön” ilə təkrarı yarımçıq saxlamaq da mümkündür. İlk sualdakı qaralama, əsaslandırma, əminlik və kömək vəziyyəti bərpa olunur. Təkrar cəhdləri xəritədə ayrıca görünür və sərbəst məşq nəticəsi sayılmır.

## Model ayarları və bilik xəritəsi

**Model ayarları** pəncərəsində yerli modellərin, CLI hesablarının və API açarlarının vəziyyətini yoxla. Model seçimi açıq suala və qaralamaya təsir etmir. Açarın Keychain-də olması sorğunun uğurlu olacağına zəmanət vermir.

Ollama ilə dərs yaradılarkən hazır olan mövzuların başlıqları qaralama kimi görünür. Dərs yalnız bütün cavab alındıqdan, struktur və sitatlar yoxlandıqdan sonra açılır. Digər modellər hazır cavabı birdəfəlik göstərir.

Klassik Python və satış nümunələrində dərs zamanı indekslərə basıb nəticəni dəyişmək və iki satış rəqəmi arasındakı fərqi vurğulamaq olur. Bilik xəritəsində oxlar ilkin mövzudan ondan asılı mövzuya gedir. Rəng həmin anlayışın son cəhdi olan dərsdəki vəziyyətini göstərir. Düyünü seçəndə yanında mənbə və hər dərsin cəhdləri olan kart açılır. Dar pəncərədə kart aşağıda görünür. “Liste” görünüşü anlayışları dərslər üzrə qovluqlarda, ox sayları ilə göstərir. Böyütmə düymələri görünüşü dəyişir. Klaviatura ilə keçid üçün Tab və Enter istifadə et.
