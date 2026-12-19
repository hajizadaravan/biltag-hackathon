# Learning · Mac üçün ilk sınaq

Apple Silicon üçün Electron, Next.js və TypeScript. Learning müvəqqəti addır. Bu layihə əvvəlki MVP-dən ayrıdır.

## İşə salma

Hazır tətbiq üçün `open dist/mac-arm64/Learning.app` işlət. Mənbədən başlamaq üçün Node 26 ilə `npm ci`, Electron binary-si quraşdırılmayıbsa `node node_modules/electron/install.js`, sonra `npm run build` və `npm start` işlət. `npm test` məntiqi, `node smoke.cjs` müvəqqəti qovluqda real Electron pəncərəsini yoxlayır.

## Demo

Yerel seçimi hazır türk dilində Python dərsidir. İlk suala 0, ikinciyə 8 yaz. Proqnozdan sonra 12 yaz, nümunə görünəndə tətbiqi bağlayıb aç. Eyni suala 36 cavabını ver. Ayrıca məşqdə 0 və 32 yaz. Solda mövzuya basıb sitatı və cəhdləri aç.

## Məhdudiyyətlər

Şəxsi məlumatlar ~/Documents/Learning/Mac altında açıq JSON formatındadır. Documents buludla sinxronlaşdırıla bilər. Hədəf dəyişəndə cari sual, qaralama, əminlik, əsaslandırma və kömək vəziyyəti saxlanılır. Əvvəlki dərsin adını açıb “Kaldığım yerden devam et” seç. Pəncərəni normal bağlayanda qaralama diskə yazılır. Məcburi bağlanmada son dəyişikliklər itə bilər. Əvvəlki versiyalarda dayanma nöqtəsi saxlanmamış arxivlər yalnız oxunur. Eyni başlıq və eyni sitat olan dərslər birlikdə göstərilir. Semantik uyğunluq yoxlanmır.

Claude və Ollama üçün yerli quraşdırma tələb olunur. Tətbiq Claude hesabının açıq olub-olmadığını və Ollama-da lokal modelin mövcudluğunu yoxlayır. Hesaba giriş istifadəyə qalan limiti göstərmir. Claude limitə çatanda xidmətin verdiyi yenilənmə saatı göstərilir. Codex bu CLI versiyasında deaktivdir. Model seçimi növbəti dərsin yaradılmasına təsir edir. Cari dərs sabitdir. Cavab açarı ilə dəqiq müqayisə aparılır. Əminlik və əsaslandırma saxlanılır, hələ çətinliyi dəyişmir.

## İkinci hədəf

Python məşqini köməksiz bitirdikdən sonra “+ Yeni hedef” → “Yerel” → “Satış verilerini okumak” seç. İlk sual əvvəlki dərsin adını göstərir. 20 yazıb növbəti suala 0 cavabını ver. Plan yalnız satış fərqi mövzusuna qayıdır. İlk mövzuya basanda hər iki dərsin sübutları görünür. Əvvəlki nəticə yalnız eyni başlıq, eyni sitat, fərqli yoxlama sualı və müstəqil düzgün məşq olduqda xatırladılır.

## Məşqdə kömək

“İpucu al” əvvəl ipucu, ikinci klikdə həll edilmiş nümunə açır. Kömək istəyi ayrıca cavab sayılmır. Köməkdən sonra düzgün həll yaşıl, sərbəst həll bənövşəyi görünür.

İlk səhvdə əminlik 35% və ya aşağıdırsa, yaxud əsaslandırmada “emin değilim” kimi tərəddüd ifadəsi varsa, nümunə göstərilir. Əminlik ən azı 75% olduqda və əsaslandırma yazıldıqda tələbə öz fikrini mənbə ilə müqayisə edir. Digər hallarda əvvəl ipucu verilir. İkinci səhvdə eyni sual üçün nümunə açılır. Bu hədlər ilkin dizayn seçimidir. Sistem mətnin mənasını qiymətləndirmir.

## Apple Intelligence ilə yerli mətn məşqi

Bu Mac-də Apple Intelligence seç, türkcə hədəf və iki ayrı hissəsi olan mətn daxil et. Hədəf 200, mətn 4000 simvolla məhdudlaşır. Model iki sitat seçir. Tətbiq sitatların mətndə olduğunu yoxlayır və üç fərqli sözü çıxararaq suallarla cavab açarlarını qurur. Hər hissədə üç uyğun söz olmalıdır. Uyğunluq, izah və proqnoz sualı modelin mülahizəsidir. “Hatırlandı” statusu sərbəst tətbiq sübutu sayılmır.

Yerli komponenti bu Mac-dəki Swift 6.4.2 və FoundationModels ilə yığmaq üçün paketləmədən əvvəl `npm run build:apple` işlət. Apple Intelligence aktiv olmalıdır. `node apple-smoke.cjs` canlı yerli model sınağıdır. Mətnin emalı cihazda gedir. Adi sessiyalar kimi mətn də Documents altında saxlanır və istifadəçinin bulud sinxronizasiya ayarlarına tabedir.

## Dərslərarası bilik xəritəsi

Dərsdə “Bilgi haritam” düyməsini seç. Anlayış və ya hədəf adı ilə axtar. Seçilən anlayışın ilkin şərtlərinə və ondan asılı mövzulara keçmək üçün əlaqəli düymələrə bas. Dərsin adının altında həmin sessiyanın vəziyyəti, tam mənbədə işarələnmiş sitat və cəhdlər görünür. “Oturuma dön” yazdığın cavabı qoruyur.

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

Yeni Python, satış və düstur dərslərində məşqi köməklə bitirəndən sonra “Oturum özeti” ekranında həmin mövzunun yanındakı “Yeni soruyla dene” düyməsini seç. Hər mövzu üçün iki əlavə sual var. Səhv cavab verdikdə cari sual qalır. Yeni sualı köməksiz həll etdikdə mövzu bənövşəyi olur. Xəritədə hər cəhd öz sualı ilə saxlanır.

Əlavə sualları olmayan köhnə sessiyalar, Apple yaddaş məşqləri və bulud modelinin yaratdığı dərslər bu seçimi göstərmir.
