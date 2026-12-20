# Zehin nədir

Zehin Mac üçün öyrənmə tətbiqidir. Tələbə hər sualda cavabdan əlavə necə düşündüyünü də yazır. Zehin bu izaha baxır və növbəti sualı ona görə seçir. Tətbiq internetsiz işləyir, bütün məlumat tələbənin öz kompüterində qalır.

Müsabiqədə BİLTAG-ın 2-ci alt mövzusu ilə çıxırıq: "Her Öğrenciye Kendi Yolu".

## Hansı problemi həll edir

Testdə yalnız cavab görünür. Bir sual götürək: `[12, 24, 36, 48][2]` hansı ədədi verir? Düzgün cavab 36-dır. İki tələbə 3 yazır və kağızda hər ikisi eyni səhvi alır.

Amma səhvin səbəbi fərqlidir. A tələbəsi indeksin sıfırdan başladığını bilir. Sadəcə dəyərin yerinə sıra nömrəsini yazıb. B tələbəsi [2]-ni "ikinci" kimi oxuyur, indeksin sıfırdan başladığını hələ mənimsəməyib. A-ya sıra ilə dəyərin fərqini göstərmək kifayətdir. B isə bir addım geri qayıdıb əvvəl ilk indeksi öyrənməlidir.

Yalnız cavaba baxan sistem ikisinə eyni izahı verir. Zehin hər birinə ayrı yol açır.

## Niyə vacibdir

Fərq edilməyən kiçik boşluğun üstünə yeni mövzu gəlir. Tələbə növbəti mövzunu da tuta bilmir və getdikcə geri qalır. Alt mövzunun sualı da elə budur: tələbə necə uğur qazanır və sistemdən qopmur? Bizim yanaşmamız boşluğu ilk səhvdə görmək və tələbəni dərsi yenidən başlatmadan oradan çıxarmaqdır.

## Necə işləyir

Dərs iki yerdən gəlir. Tətbiqlə birlikdə iki hazır dərs var: Python siyahıları və satış məlumatları. Bunları biz yazmışıq və tam oflayn işləyirlər. Tələbə öz konspektini də (PDF və ya mətn) yükləyə bilər. Zehin mətndən anlayışları çıxarır və hər anlayışı mənbədəki sitata və səhifəyə bağlayır.

Hər sualda tələbə cavabını yazır, nə qədər əmin olduğunu seçir və necə düşündüyünü qısaca yazır. Cavabın düz və ya səhv olduğunu cavab açarı ilə dəqiq müqayisə müəyyən edir. Növbəti addımı isə izah seçir. Yerel rejimdə bunu qaydalar edir: izahda "ikinci", "sıfırdan" kimi ifadələr axtarılır. Tətbiq mətnin mənasını anlamır.

Kömək də əminliyə görə dəyişir. İlk səhvdə əminlik aşağıdırsa və ya tələbə "emin değilim" kimi bir şey yazıbsa, nümunə göstərilir. Əminlik yüksəkdirsə və izah yazılıbsa, tələbə öz fikrini mənbə ilə müqayisə edir. Qalan hallarda əvvəl ipucu gəlir. Bu hədləri ilkin seçim kimi qoymuşuq, hələ sınaqla yoxlanmayıb.

Tələbə bir mövzuda ilişəndə Zehin onu ondan əvvəlki mövzuya aparır ("Ön koşulu çalış"). Orada düz cavab verəndə əsas suala qayıdır. Əvvəl yazdığı cavab, izah və əminlik yerində qalır, cavabını özü düzəldir. "Asıl soruya dön" düyməsi ilə istənilən an geri qayıtmaq olar.

Düz cavabın necə gəldiyi də yadda saxlanır. Tələbə mənbəni açıb düz cavab tapanda mövzu yaşıl olur ("Uygulandı"). Mövzu bənövşəyi ("Bağımsız") yalnız yeni bir sual köməksiz həll ediləndə olur. Səhv və ya əminsiz cavabdan sonra mövzu sarıdır ("Tekrar gerekli"), hələ yoxlanmamış mövzu boz qalır. Düz cavab verib izahı ona uyğun gəlməyəndə, ya da əminliyi aşağı olanda, Zehin eyni bacarığı başqa nümunədə yenidən soruşur.

Bütün bunlar bilik xəritəsində görünür. Hər anlayış bir nöqtədir, oxlar ilkin mövzudan ondan asılı mövzuya gedir. Nöqtəyə basanda mənbədən sitat və hər dərsdəki cəhdlər açılır. Eyni xəritədən yeddi günlük imtahan planı da çıxır. Əvvəl təməl anlayışlar gəlir, sonra onlara dayananlar, son gün isə ipucusuz sınaq imtahanıdır.

Tətbiq türkcə, azərbaycanca və ingiliscə işləyir. "Otomatik" seçimi mənbənin və ya istəyin dilini götürür.

Model qoşmaq məcburi deyil. Yerel rejimdə heç bir süni intellekt modeli işləmir. İstəyən Claude, Codex, OpenAI, OpenRouter, Ollama və ya Apple Intelligence seçə bilər. Ollama və Apple Intelligence Mac-in özündə işləyir. Bulud xidməti seçiləndə mətn kompüterdən çıxır və tətbiq bunu ekranda yazır. Uyğunlaşan Python dərsindən kənar dərslərdə model seçilibsə, səhv cavabdan sonra "Gerekçemi incele" düyməsi çıxır. Model izahı oxuyub bir kateqoriya verir. Bu kateqoriya köməyi dəyişir, qiyməti dəyişmir.

## Real nümunə

İmtahan üçün oxunan 96 səhifəlik "Multimediya texnologiyaları" konspektini (azərbaycanca) yerel rejimdə, internetsiz yüklədik. Zehin oradan 17 mühazirə, 166 anlayış və 116 ilkin şərt əlaqəsi çıxardı, yeddi günlük planı da azərbaycanca qurdu.

Burada bir şeyi bilmək lazımdır. Bu kurs üçün tətbiqdə əl ilə hazırlanmış terminlər siyahısı var və 166 anlayışın 142-si o siyahıdan tapılıb. Başqa konspektdə yerel rejim yalnız başlıqlara və tərif qəliblərinə baxır, nəticə daha sadə olur. Model qoşulanda anlayışları model çıxarır. Tətbiq sitatların həqiqətən mətndə olduğunu yoxlayır, amma modelin yazdığı izahın, sualın və əlaqələrin düzgünlüyünə zəmanət vermir.

## Digər öyrənmə tətbiqlərindən fərqi

Adi testdə cavab düz və ya səhv olur, vəssalam. Zehin izahı da soruşur və növbəti sualı ona görə seçir. Mənbəyə baxaraq tapılan düz cavabı ustalıq saymır, bunun üçün yeni sualın köməksiz həllini gözləyir. Xəritədəki hər rəngin arxasında açıb baxmaq mümkün olan bir cəhd durur. Dərsi tələbənin öz konspektindən qurur və hər anlayışı səhifəsinə bağlayır. Hesab açmaq, internet və bulud tələb etmir.

## Alt mövzuya necə uyğundur

Alt mövzunun açar sözləri fərdiləşdirilmiş təhsil, görünməyən istedadlar, hər kəsə bir mentor, məktəbi atmağın qarşısını almaq və ömürboyu öyrənmədir.

Fərdiləşdirilmiş təhsil bizdə eyni səhvə iki ayrı dərs deməkdir, yolu tələbənin öz izahı seçir. Görünməyən istedad A tələbəsinin səhv cavabında gizlənən düz bilikdir: o, sıfırdan saymağı bilirdi. Mentor rolunda Zehin hər sualda "Nasıl düşündün?" deyə soruşur, tələbə ilişəndə əvvəlki mövzuya aparıb geri gətirir. Məktəbi atmaq məsələsində boşluğu ilk səhvdə tutmağa çalışırıq. Bunun real təsirini isə hələ ölçməmişik. Ömürboyu öyrənmə üçün konspekt, yapışdırılmış mətn və ya düstur siyahısı kifayətdir.

## Bu gün nə işləyir

Təqdimatda göstərdiyimiz hər şey tətbiqdə var və işləyir:

- cavaba və izaha görə budaqlanan suallar (uyğunlaşan Python dərsi, oflayn)
- əvvəlki mövzuya gedib əsas suala qayıtmaq, yazılan cavab itmir
- köməkli və köməksiz həllin ayrılması və bunu göstərən bilik xəritəsi
- PDF və ya mətndən dərs, səhifə sitatları ilə
- bilik xəritəsi və Plan panelində yol xəritəsi
- yeddi günlük imtahan planı
- yerel, internetsiz iş, model isə istəyə bağlıdır
- türkcə, azərbaycanca və ingiliscə, mənbə dilini avtomatik tanıma
- tətbiqin məntiqini yoxlayan 300-dən çox avtomatik test

## Hələ nə yoxdur

- Səslə izah (diktə), cavaba şəkil və ya fayl əlavə etmək yoxdur.
- Dərsin içində yaradılan diaqramlar və interaktiv nümunələr yoxdur.
- Tələbə kənar qeydlərini xəritəyə köçürə bilmir.
- Plaginlər, prompt redaktəsi və xərc hesablaması yoxdur.
- Tətbiqin öz bulud sinxronizasiyası yoxdur. Məlumat ~/Documents/Learning/Mac altında açıq JSON fayllarıdır, Documents qovluğu iCloud ilə sinxronlaşırsa onlar da sinxronlaşır.
- Müəllim ekranı yoxdur, tətbiq hələlik bir tələbə üçündür.
- Yalnız Apple Silicon prosessorlu Mac-də işləyir. Windows, telefon və veb versiyası yoxdur.
- İzaha görə budaqlanan qaydalar hələlik yalnız Python dərsi üçün yazılıb. Başqa dərslərdə yerel rejim izahdan yalnız "emin değilim" kimi tərəddüd ifadələrini götürür, daha dərin təhlili seçilmiş model edir.
- Modelin sənəddən dərs yaratması var, amma sınaqdan keçmiş demo yolunun bir hissəsi deyil. Səhnədə Yerel rejimi saxlayırıq.
- Real istifadəçi nəticəsi yoxdur: rəy, istifadə sayı və ya ölçmə yoxdur. Zehinin tələbənin məktəbdə qalmasına təsiri sübut olunmayıb.
