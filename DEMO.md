# Learning · Hakaton demosu

**Əsas fikir** — tələbə bir dərsdə öyrəndiyini başqa sahədə tətbiq edir. Xəritə nəticəni hansı sualların və cəhdlərin əsaslandırdığını göstərir.

## Başlamazdan əvvəl

Mac-də [Demo.command](Demo.command) faylını aç. Hər açılışda dərslər üçün ayrıca müvəqqəti qovluq yaranır. Qovluğun yolu Terminalda görünür. Demo faylını yenidən açmaq təmiz sessiya başladır. Mac-dəki əvvəlki Learning dərsləri dəyişmir. Model hesabları və Keychain ortaq qalır. Səhnədə **Yerel** seçimini saxla.

Mənbə kodundan qurursansa, əvvəlcə `npm run demo:build` işlət. Demo faylı tətbiqi `dist/demo-v1/mac-arm64/Learning.app` yolundan açır.

## Uyğunlaşan Python dərsi

**Yerel → Python listelerini okumak · Uyarlanabilir → Derse başla →** seç. Təmiz sessiyada ilk suala `0`, əsaslandırmaya `İndeks sıfırdan başlar` yaz. Eminliyi 70 seç. `[12, 24, 36, 48][2]` üçün iki fərqli düşüncə yolunu ayrı sessiyalarda göstər.

- `3` və `Sıfırdan sayıram` yaz. Üçüncü elementin dəyəri soruşulanda `36` yaz. Sıra, indeks və dəyərin fərqini göstər.
- `3` və `İkinci yerdədir` və ya `İkinci sıradaki sayı` yaz. İlk indeks sualına qəsdən `1`, təkrar sualına `8` yaz. Əvvəlki qaralama qayıdır. Cavabı `36` ilə əvəz et.

**Yeni sorularla çalış →** seç. Satış sualına `32`, əsaslandırmaya `Sıfırdan üç adım ilerledim` yaz. İkinci yolda ilk indeks yenidən soruşulanda `0` və `İlk indeks sıfır` yaz. Xülasədə kömək tarixçəsi və sərbəst uğurlar ayrıdır. Təkrar sessiyalarda rəqəmlər dəyişə bilər.

### Plan və bilgi haritası

Təmiz sessiyada ilk suala `0` yaz. Sağdakı Plan aktiv mərhələni **Ders**, aktiv mövzunu **Verilen indeksteki değeri bul** kimi göstərir. Cavab sahəsinə `3`, düşüncəyə `Sıfırdan sayıram` yaz, göndərmə. **Bilgi haritam ↗** düyməsinə bas. Xəritədə üç mövzu var, aktiv mövzu seçilib gəlir. **İlk konum** düyününü seç və **Ön koşulu çalış** düyməsinə bas. Plan aktiv mövzunu İlk konum kimi göstərir. `8` yazanda əsas suala qayıdırsan, `3` və düşüncə mətni yerindədir.

## Klassik dərslə 3 dəqiqəlik təqdimat

### 1. Tələbə nəyi bilir?

Siyahıdan **Python listelerini okumak** seç (sonuncu seçim). **Derse başla →** düyməsinə bas. İlk suala `0`, ikinciyə qəsdən `8` yaz. İlk mövzu yaşıl olur. Dərs ikinci mövzudan davam edir.

### 2. Tələbə harada çətinlik çəkir?

Proqnoza `son`, tətbiq sualına `12` yaz. Başqa nümunə göstərilir, sual eyni qalır. Cavab sahəsinə `3`, düşüncə sahəsinə `Sıfırdan sayıyorum` yaz. Göndərmədən **Ön koşulu çalış · İlk konum** seç. Əvvəlki mövzunun sualına `8` cavabını ver. Əsas suala qayıdanda qaralamanı göstər və `3` əvəzinə `36` yaz.

### 3. Köməklə həll və sərbəst həll

**Yeni sorularla çalış →** seç. İlk sualda **Kaynağı aç · Yardımlı çözüm** düyməsinə bas və `0` yaz. İkinci suala köməksiz `32` cavabını ver. Xülasədə birinci nəticə yaşıl, ikinci bənövşəyidir.

### 4. Bilik başqa sahəyə keçirmi?

**+ Yeni hedef** → **Satış verilerini okumak** → **Derse başla →** seç. Tətbiq əvvəlki dərsi xatırladır. Yeni sualda `[35, 20, 44][1]` üçün `20`, satış fərqinə qəsdən `0` yaz. Plan yalnız satış fərqinə qayıdır. Başlıqdakı birinci mövzu nöqtəsinə (**Değeri bulma**) bas. Hər iki dərsin cəhdlərini və **Kaynağın tamamı** bölməsində sitatı göstər.

**Təqdimatda dəqiq ifadə et** — bu iki dərs əvvəlcədən hazırlanıb və oflayn işləyir. Canlı modelin sənəddən dərs yaratması ayrıca funksiyadır.
