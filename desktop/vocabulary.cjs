// Azerbaijani multimedia terminology. Activate a term only with a matching source passage.
module.exports = [
  {
    title: "Multimediya",
    match: /multimediya .{0,40}kompüter sistemində mətn/iu,
    application: "Mətn, danışıq və videonu vahid dərsdə birləşdirirsən.",
    description:
      "Mətn, səs, video, qrafika və animasiyanı bir kompüter sistemində birləşdirən texnologiyadır.",
  },
  {
    title: "İnteraktivlik",
    match: /[İi]stifadəçi proqramla davamlı əlaqə/iu,
    application: "İzləyici materialın gedişinə öz seçimi ilə təsir edir.",
    description:
      "İstifadəçi proqramla qarşılıqlı əlaqə yaradır və materialın gedişinə təsir edir.",
  },
  {
    title: "Multimediya məhsulunun prinsipləri",
    match: /bir neçə hekayə xət/iu,
    requires: ["Multimediya"],
    reason: {
      Multimediya:
        "Məhsulu qiymətləndirmək üçün əvvəl birləşən media növlərini tanı.",
    },
    relatedTo: ["İnteraktivlik"],
    application:
      "Sərgidə bir neçə hekayə xətti və naviqasiyası olan təqdimat layihələndirirsən.",
    description:
      "Bir neçə media növünü birləşdir, fərqli hekayə xətləri qur və keçidləri aydın göstər.",
  },
  {
    title: "Multimediyanın təhsildə tətbiqi",
    match: /təhsil .tədris vəsaiti/iu,
    requires: ["Multimediya"],
    reason: {
      Multimediya: "Tədrisdə hansı mühitlərin birləşdirildiyini seç.",
    },
    relatedTo: ["İnteraktivlik"],
    aliases: ["Təhsil"],
  },
  {
    title: "Trenajorlar",
    match: /trenajorların yaradılması/iu,
    requires: ["İnteraktivlik"],
    reason: {
      İnteraktivlik:
        "Məşqin iştirakçının hərəkətlərinə necə cavab verdiyini izah et.",
    },
    relatedTo: ["Multimediya"],
    applies: ["İnteraktivlik"],
  },
  {
    title: "Multimediya sisteminin arxitekturası",
    match: /texniki, proqram, informasiya və riyazi/iu,
    application:
      "Bir sistemin avadanlığını, proqramlarını, məlumatını və hesablama üsullarını ayırırsan.",
  },
  {
    title: "Avtomatlaşdırılmış işçi yeri",
    match: /avtomatlaşdırılmış işçi yerlər təşkil/iu,
    requires: ["Multimediya sisteminin arxitekturası"],
    reason: {
      "Multimediya sisteminin arxitekturası":
        "İş yerində hansı sistem hissələrinin birləşdiyini ayırd et.",
    },
  },
  {
    title: "Verilənlər bazası",
    match: /verilənlər bazası mətn/iu,
    application: "Mətn və təsvirləri strukturlaşdırıb bir yerdə saxlayırsan.",
  },
  {
    title: "Biliklər bazası",
    match: /biliklər bazası verilənlər/iu,
    requires: ["Verilənlər bazası"],
    reason: {
      "Verilənlər bazası":
        "Məntiqi əlaqələrin hansı verilənlər üzərində qurulduğunu anla.",
    },
    application:
      "Verilənlər arasında məntiqi əlaqələr və implikasiyalar saxlanır.",
    misconceptions: [
      "Verilənlərin saxlanmasını məntiqi əlaqələrin qurulması ilə eyniləşdirmək.",
    ],
  },
  {
    title: "Sorğu şərtləri",
    match: /sorğunun əsasını/iu,
    requires: ["Verilənlər bazası"],
    reason: {
      "Verilənlər bazası":
        "Seçim meyarlarını verilənlərin sahələrinə uyğunlaşdır.",
    },
    application:
      "Spesifikasiyadan yalnız müəyyən ölçüdə və materialda olan hissələri seçirsən.",
  },
  {
    title: "Mikroprosessor",
    match: /mikroprosessor sistemi/iu,
    relatedTo: ["Avtomatlaşdırılmış işçi yeri"],
    description:
      "Mikroprosessor kompüterdə əmrləri yerinə yetirən hesablama elementidir.",
  },
  {
    title: "Plotter",
    match: /plotter qurğusu .{0,48}iri/iu,
    application: "İri vərəqdə mühəndis cizgisi çap edirsən.",
  },
  {
    title: "Planşet tipli plotter",
    match: /planşet tipli plotter/iu,
    requires: ["Plotter"],
    reason: {
      Plotter: "Ümumi çap funksiyasından qələmin hərəkət mexanizminə keç.",
    },
  },
  {
    title: "Əməliyyat sistemi",
    match: /ümumi təyinatlı əməliyyat sistemi/iu,
    application: "Tətbiqlər üçün ümumi proqram mühiti seçirsən.",
  },
  {
    title: "Faylların təşkili",
    match: /faylın sistemli şəkildə/iu,
    requires: ["Əməliyyat sistemi"],
    reason: {
      "Əməliyyat sistemi":
        "Faylların idarəsini təmin edən sistemin rolunu müəyyən et.",
    },
  },
  {
    title: "Xüsusi proqram təminatı",
    match: /xüsusi proqramları öz funksiyalarını/iu,
    requires: ["Əməliyyat sistemi"],
    reason: {
      "Əməliyyat sistemi": "Xüsusi tətbiqin işlədiyi ümumi mühiti ayırd et.",
    },
  },
  {
    title: "Fotobank",
    match: /fotobanklar .{0,12}rəqəmsal/iu,
    application:
      "Layihə üçün hazır rəqəmsal və analoq təsvirlər toplusu axtarırsan.",
  },
  {
    title: "Rəqəmsal kamera",
    match: /rəqəmsal kamera.{0,8}anlayışına/iu,
    application: "Eyni qurğu ilə statik foto və səsli video çəkirsən.",
  },
  {
    title: "Skaner",
    match: /skaner obyekti/iu,
    application: "Kağız sənədi kompüterə rəqəmsal surət kimi köçürürsən.",
    misconceptions: [
      "Kağız nüsxənin rəqəmsallaşdırılmasını çapla qarışdırmaq.",
    ],
  },
  {
    title: "CCD matrisi",
    match: /CCD .{0,48}əsaslı işığa/iu,
    requires: ["Skaner"],
    reason: {
      Skaner:
        "Təsvirin hansı mərhələdə işıqdan rəqəmsal siqnala çevrildiyini anla.",
    },
    relatedTo: ["CIS matrisi"],
  },
  {
    title: "CIS matrisi",
    match: /C[İI]S matrisi skan/iu,
    requires: ["Skaner"],
    reason: {
      Skaner: "Skan zamanı orijinalın necə işıqlandırıldığını anla.",
    },
    relatedTo: ["CCD matrisi"],
  },
  {
    title: "Əl skaneri",
    match: /əl skaneri bu cihaz/iu,
    requires: ["Skaner"],
    reason: {
      Skaner:
        "Oxuyucu başlığın hərəkətini istifadəçinin necə idarə etdiyini müqayisə et.",
    },
  },
  {
    title: "Barabanlı skaner",
    match: /tamburun üzərinə/iu,
    requires: ["Skaner"],
    reason: {
      Skaner: "Orijinalın hərəkətini oxu prosesi ilə əlaqələndir.",
    },
  },
  {
    title: "Proyeksiyalı skaner",
    match: /proyeksiyalı skanerlərin aşağıdakı/iu,
    requires: ["Skaner"],
    reason: {
      Skaner: "Skan üsullarının üstünlüklərini eyni meyarlarla müqayisə et.",
    },
  },
  {
    title: "3D skaner",
    match: /üçölçülü skaner mürəkkəb/iu,
    requires: ["Skaner"],
    reason: {
      Skaner:
        "Müstəvi təsvirlə həcmli obyektin rəqəmsallaşdırılmasını fərqləndir.",
    },
    application: "Mürəkkəb məkan formasının rəqəmsal modelini alırsan.",
  },
  {
    title: "Diqitayzer",
    match: /diqitayzer .rəqəmsallaşdırıcı/iu,
    relatedTo: ["3D skaner"],
  },
  {
    title: "Ekran görüntüsü",
    match: /klaviaturada ekranın şəklini/iu,
    application:
      "Açıq proqramda yaranan xətanın ekrandakı görünüşünü saxlamaq istəyirsən.",
    aliases: ["Screenşhot-lar", "Screenshot"],
  },
  {
    title: "Təsvirin bərpası",
    match: /təhrif kompensasiyası/iu,
    application:
      "Şəklin təhrif modeli məlumdur və onun təsirini aradan qaldırırsan.",
  },
  {
    title: "Təsvirin seqmentasiyası",
    match: /təsvirin seqmentasiyası/iu,
    relatedTo: ["Təsvirin bərpası"],
  },
  {
    title: "Səs kartı",
    match: /səs kartı və ya audio adapter/iu,
    application:
      "Kompüterdə səsin qəbulu və səsləndirilməsi üçün aparat seçirsən.",
  },
  {
    title: "Dalğa cədvəli ilə sintez",
    match: /WT.{0,14}nümunələrin/iu,
    requires: ["Səs kartı"],
    reason: {
      "Səs kartı": "Sintezin səs altsistemindəki yerini anla.",
    },
    relatedTo: ["FM sintezi"],
    application: "Real alətlərdən yazılmış nümunələrlə notları səsləndirirsən.",
  },
  {
    title: "FM sintezi",
    match: /modulyasiyalı .FM. sintezatorlar/iu,
    requires: ["Səs kartı"],
    reason: {
      "Səs kartı": "Sintez funksiyasını səs yazısından ayır.",
    },
    relatedTo: ["Dalğa cədvəli ilə sintez"],
  },
  {
    title: "Məlumat daşıyıcısı",
    match: /daşıyıcılar məlumatı yazmaq/iu,
    application:
      "Məlumatı saxlayan və sonradan oxumağa imkan verən vasitə seçirsən.",
  },
  {
    title: "CD-R",
    match: /CD-R .Compact Disc-Recordable/iu,
    requires: ["Məlumat daşıyıcısı"],
    reason: {
      "Məlumat daşıyıcısı": "Daşıyıcıları yazılma imkanına görə müqayisə et.",
    },
  },
  {
    title: "Sərt disk",
    match: /sərt disk. məlumatlar ferromaqnit/iu,
    requires: ["Məlumat daşıyıcısı"],
    reason: {
      "Məlumat daşıyıcısı":
        "Yazı üsuluna görə maqnit və optik daşıyıcıları ayır.",
    },
  },
  {
    title: "Coystik",
    match: /joystick təkcə/iu,
    application: "Oyun simulyatorunda qolla istiqaməti idarə edirsən.",
  },
  {
    title: "Virtual reallıq",
    match: /virtual reallıqda .VR. sərbəst/iu,
    requires: ["İnteraktivlik"],
    reason: {
      İnteraktivlik:
        "İştirakçının hərəkətinə virtual mühitin reaksiyasını izah et.",
    },
    relatedTo: ["Trenajorlar"],
  },
  {
    title: "Pleyer",
    match: /pleerlər kompüterdəki səs/iu,
    application: "Hazır audiofaylı dəyişmədən səsləndirirsən.",
  },
  {
    title: "Səsin kodlaşdırılması",
    match: /kodlaşdırma proqramları sıxılmamış/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs":
        "Yazının hansı rəqəmsal təqdimatının çevrildiyini müəyyən et.",
    },
    relatedTo: ["Səsin sıxılması"],
  },
  {
    title: "Səs redaktoru",
    match: /səs redaktorları səs faylının/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs": "Fayldakı səs məlumatının nəyi ifadə etdiyini anla.",
    },
    relatedTo: ["Pleyer"],
    application: "Yazının məzmununa müdaxilə edib lazımsız hissəni çıxarırsan.",
    applies: ["Rəqəmsal səs"],
    misconceptions: [
      "Faylı səsləndirən hər proqramın onun məzmununu dəyişə bildiyini düşünmək.",
    ],
  },
  {
    title: "MIDI sekvenser",
    match: /MIDI sequencerlər musiqi/iu,
    relatedTo: ["Səs redaktoru"],
    application: "Ayrı-ayrı alət partiyalarını musiqi ardıcıllığına düzürsən.",
  },
  {
    title: "Kompüter qrafikası",
    match: /kompüter qrafikası - kompüterdən/iu,
    application:
      "Obyektin təsvirini kompüter vasitəsilə yaradır və emal edirsən.",
  },
  {
    title: "İnteraktiv qrafika",
    match: /[İi]nteraktiv kompüter qrafikası/iu,
    requires: ["Kompüter qrafikası", "İnteraktivlik"],
    reason: {
      "Kompüter qrafikası": "İdarə edilən qrafik obyekti tanı.",
      İnteraktivlik:
        "İstifadəçi əməliyyatı ilə təsvirin dəyişməsi arasındakı əlaqəni anla.",
    },
  },
  {
    title: "Üçölçülü qrafika",
    match: /üçölçülü qrafika elmi/iu,
    requires: ["Kompüter qrafikası"],
    reason: {
      "Kompüter qrafikası":
        "Obyektin müstəvidəki təsviri ilə məkan modelini müqayisə et.",
    },
    relatedTo: ["3D skaner"],
  },
  {
    title: "Piksel",
    match: /piksel .pixel. - rastr/iu,
    application: "Şəklin bir nöqtəsinin rəngini dəyişirsən.",
    description:
      "Rastr təsvirinin ən kiçik elementi pikseldir. Hər pikselin öz rəngi var.",
  },
  {
    title: "Rastr qrafikası",
    match: /rastr təsviri düzbucaqlı/iu,
    requires: ["Piksel"],
    reason: {
      Piksel: "Matrisin hər xanasında saxlanan rəngli nöqtəni tanı.",
    },
    relatedTo: ["Vektor qrafikası"],
    application:
      "Fotoşəkli düzbucaqlı rəngli nöqtələr şəbəkəsi kimi saxlayırsan.",
    aliases: ["Rastr", "Rastr görüntüsü", "Rastr təqdimatı"],
    description:
      "Rastr təsviri sətir və sütunlarda düzülmüş rəngli nöqtələrdən ibarətdir.",
  },
  {
    title: "Ayırdetmə qabiliyyəti",
    match: /qətnamə ilə müəyyən edilən piksellərin/iu,
    requires: ["Piksel"],
    reason: {
      Piksel: "Sıxlığı ölçülən elementin nə olduğunu bil.",
    },
    relatedTo: ["Rəng dərinliyi"],
    application: "Çapda bir düymə neçə nöqtə düşdüyünü müqayisə edirsən.",
    misconceptions: ["Nöqtə sıxlığını mövcud rənglərin sayı ilə qarışdırmaq."],
    description:
      "Təsvirin detal səviyyəsi nöqtələrin sıxlığı ilə bağlıdır. Məsələn, dpi bir düymə düşən nöqtələrin sayını göstərir.",
  },
  {
    title: "Rəng dərinliyi",
    match: /rənglərin sayı və ya rəng dərinliyi/iu,
    requires: ["Piksel"],
    reason: {
      Piksel: "Hər nöqtənin rəngini neçə bitlə göstərdiyini anla.",
    },
    relatedTo: ["Ayırdetmə qabiliyyəti"],
    application:
      "Hər nöqtəyə ayrılan bitlərin rəng sayına təsirini hesablayırsan.",
    misconceptions: ["Rəng dərinliyini piksel sayı ilə qarışdırmaq."],
    description:
      "Bir pikselin rəngini kodlamağa ayrılan bitlərin sayı mümkün rənglərin sayını müəyyən edir.",
  },
  {
    title: "İkili rəng rejimi",
    match: /bir bit iki vəziyyəti/iu,
    requires: ["Rəng dərinliyi"],
    reason: {
      "Rəng dərinliyi":
        "Bir bitin neçə mümkün qiymət aldığını rənglərlə əlaqələndir.",
    },
    application: "Şəkildə yalnız ağ və qara rəngi bir bitlə kodlayırsan.",
    aliases: ["Xətli şəkil"],
  },
  {
    title: "İndekslənmiş rənglər",
    match: /[İi]lk rəngli monitorlar məhdud/iu,
    requires: ["Rəng dərinliyi"],
    reason: {
      "Rəng dərinliyi":
        "Palitrada neçə rəngə istinad edilə bildiyini bit sayı ilə əlaqələndir.",
    },
    description:
      "Pikselin rəngi məhdud palitradan seçilir. 4 bitlə 16, 8 bitlə 256 fərqli qiymət göstərmək olar.",
  },
  {
    title: "Həndəsi primitivlər",
    match: /qrafik primitiv .graphic/iu,
    requires: ["Kompüter qrafikası"],
    reason: {
      "Kompüter qrafikası":
        "Mürəkkəb təsviri təşkil edən elementar obyektləri fərqləndir.",
    },
  },
  {
    title: "Vektor qrafikası",
    match: /vektor qrafikası kompüter qrafikasında/iu,
    requires: ["Həndəsi primitivlər"],
    reason: {
      "Həndəsi primitivlər":
        "Xətt və çoxbucaqlıların təsviri necə qurduğunu bil.",
    },
    relatedTo: ["Rastr qrafikası"],
    application: "Loqonu düyünlər, xətlər və çoxbucaqlılar kimi saxlayırsan.",
    misconceptions: [
      "Vektor şəklinin sabit sayda piksellərdən qurulduğunu düşünmək.",
    ],
  },
  {
    title: "Bezie əyriləri",
    match: /hər hərf Bezier/iu,
    requires: ["Həndəsi primitivlər"],
    reason: {
      "Həndəsi primitivlər":
        "Şriftin konturunu yaradan əyrini elementar obyekt kimi tanı.",
    },
    relatedTo: ["Vektor qrafikası"],
    applies: ["Həndəsi primitivlər"],
  },
  {
    title: "Vektor təsvirinin miqyaslandırılması",
    match: /riyazi düsturlardakı müvafiq əmsalları/iu,
    requires: ["Vektor qrafikası"],
    reason: {
      "Vektor qrafikası":
        "Ölçü dəyişikliyinin hansı həndəsi təsvirə tətbiq edildiyini bil.",
    },
    application: "Faylın ölçüsünü dəyişmədən əmsallarla loqonu böyüdürsən.",
  },
  {
    title: "Fraktal qrafika",
    match: /fraktal, hər bir parçası/iu,
    requires: ["Kompüter qrafikası"],
    reason: {
      "Kompüter qrafikası":
        "Təsvirin qurulma prinsipini digər qrafika növləri ilə müqayisə et.",
    },
  },
  {
    title: "Özünəbənzərlik",
    match: /fraktalların əsas xüsusiyyətlərindən/iu,
    requires: ["Fraktal qrafika"],
    reason: {
      "Fraktal qrafika":
        "Hissə ilə bütöv arasındakı quruluş oxşarlığını fraktal nümunəsində yoxla.",
    },
    application:
      "Ağacın bir budağını böyüdəndə bütöv ağaca bənzədiyini görürsən.",
  },
  {
    title: "Analoq səs",
    match: /səs analoq bir fenomendir/iu,
    application: "Fasiləsiz dəyişən səs siqnalının təbiətini müəyyən edirsən.",
  },
  {
    title: "Rəqəmsal səs",
    match: /səs yazısı etmək üçün, onu rəqəmsallaşdırırlar/iu,
    requires: ["Analoq səs"],
    reason: {
      "Analoq səs":
        "Kəsilməz siqnalın hansı formada kompüterə ötürüldüyünü izah et.",
    },
    application: "Kompüterdə emal üçün səs siqnalını ədədlərlə ifadə edirsən.",
  },
  {
    title: "Seçmə tezliyi",
    match: /seçmə .diskretləşmə. tezliyi/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs": "Saniyədə götürülən ölçülərin nəyi təmsil etdiyini anla.",
    },
    relatedTo: ["Səsin bit dərinliyi"],
    application: "Saniyədə götürülən ölçülərin sayını dəyişirsən.",
    misconceptions: [
      "Saniyədə ölçü sayı ilə hər ölçünün bit sayını eyniləşdirmək.",
    ],
    description:
      "Səs siqnalından bir saniyədə götürülən ölçülərin sayıdır. Herslə ölçülür.",
  },
  {
    title: "Səsin bit dərinliyi",
    match: /ikili rəqəmlərin sayı yazının bit/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs": "Ölçülmüş intensivliyin ədədə çevrilməsini izah et.",
    },
    relatedTo: ["Seçmə tezliyi"],
    application:
      "Bir səs ölçüsünü kodlamaq üçün ayrılan ikili rəqəmlərin sayını seçirsən.",
    misconceptions: ["Bit dərinliyini herslə ölçmək."],
    description:
      "Bir ölçünün qiymətini yazmaq üçün ayrılan ikili rəqəmlərin sayıdır.",
  },
  {
    title: "CD keyfiyyətli səs",
    match: /44100 Hz seçmə tezliyi/iu,
    requires: ["Seçmə tezliyi", "Səsin bit dərinliyi"],
    reason: {
      "Seçmə tezliyi": "Saniyədə ölçü sayını oxu.",
      "Səsin bit dərinliyi": "Hər ölçüyə ayrılan bitləri müəyyən et.",
    },
    application:
      "Stereo yazının 44 100 Hz və 16 bit göstəricilərini birlikdə şərh edirsən.",
  },
  {
    title: "Səsin sıxılması",
    match: /səs məlumatlarının geri dönməz sıxılması/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs": "Həcmi azaldılan məlumatın rəqəmsal təqdimatını tanı.",
    },
  },
  {
    title: "MP3 formatı",
    match: /MP3 .MPEG Layer 3/iu,
    requires: ["Səsin sıxılması"],
    reason: {
      "Səsin sıxılması":
        "Audiofaylın həcmi ilə sıxılma üsulu arasındakı əlaqəni müəyyən et.",
    },
  },
  {
    title: "WAV formatı",
    match: /wave . fayllar real/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs": "Fayldakı rəqəmsal yazının təqdimatını anla.",
    },
    relatedTo: ["MP3 formatı"],
    aliases: ["Wave"],
  },
  {
    title: "Video",
    match: /video informasiya hər hansı/iu,
    application:
      "Kamera vasitəsilə real hadisənin görüntülərini qeydə alırsan.",
  },
  {
    title: "Animasiya",
    match: /animasiya hər bir təsvirin/iu,
    relatedTo: ["Video"],
    application:
      "Ayrı çəkilmiş şəkilləri ardıcıl nümayiş etdirərək hərəkət yaradırsan.",
  },
  {
    title: "Kadr-kadr animasiyası",
    match: /kadr-kadr animasiyası ayrı/iu,
    requires: ["Animasiya"],
    reason: {
      Animasiya: "Hərəkətin ayrı təsvirlərdən necə yarandığını anla.",
    },
    relatedTo: ["Transformasiya animasiyası"],
    application: "Hərəkətin hər anını ayrıca şəkil kimi saxlayırsan.",
  },
  {
    title: "Transformasiya animasiyası",
    match: /transformasiya animasiyası dərhal/iu,
    requires: ["Animasiya", "Həndəsi primitivlər"],
    reason: {
      Animasiya: "Hərəkətin ilkin və son kadrını ayır.",
      "Həndəsi primitivlər": "Dəyişdirilən obyektin parametrlərini tanı.",
    },
    relatedTo: ["Vektor qrafikası"],
    application:
      "Obyektin yalnız başlanğıc və son vəziyyətlərini verib aralıq kadrları hesablatdırırsan.",
  },
  {
    title: "3D animasiya",
    match: /kadrların sayını və obyektlərin hərəkət/iu,
    requires: ["Animasiya", "Üçölçülü qrafika"],
    reason: {
      Animasiya: "Zaman ardıcıllığını kadrlarla ifadə et.",
      "Üçölçülü qrafika": "Trayektoriyası verilən məkan modelini təsvir et.",
    },
    applies: ["Üçölçülü qrafika"],
  },
  {
    title: "Videokart",
    match: /videokart yaddaşdan/iu,
    application: "Monitor üçün görüntü hazırlayan aparat hissəsini seçirsən.",
  },
  {
    title: "Videokontroller",
    match: /video kontroller . onun/iu,
    requires: ["Videokart"],
    reason: {
      Videokart: "İdarəetmə hissəsini adapterin digər bloklarından ayır.",
    },
  },
  {
    title: "RAMDAC",
    match: /RAMDAC .Random/iu,
    requires: ["Videokart"],
    reason: {
      Videokart: "Çeviricinin videoadapterdəki yerini tap.",
    },
  },
  {
    title: "Video yaddaşı",
    match: /video yaddaş - şəkilləri/iu,
    requires: ["Videokart", "Rəng dərinliyi"],
    reason: {
      Videokart:
        "Yaddaşın hansı qurğunun imkanlarına təsir etdiyini müəyyən et.",
      "Rəng dərinliyi": "Bir pikselin yaddaş tələbini hesabla.",
    },
    aliases: ["Video yaddaş"],
    description:
      "Videokartda təsvirlər üçün ayrılmış yaddaşın həcmi göstərilə bilən təsvirin ölçüsünə təsir edir.",
  },
  {
    title: "Rəqəmsal video",
    match: /rəqəmsal video əvvəlcə/iu,
    requires: ["Video"],
    reason: {
      Video: "Rəqəmsallaşdırılan görüntü ardıcıllığını tanı.",
    },
  },
  {
    title: "AVI formatı",
    match: /AVI .Audio-Visual/iu,
    requires: ["Rəqəmsal video"],
    reason: {
      "Rəqəmsal video": "Video faylının tətbiq sahəsini müəyyən et.",
    },
    relatedTo: ["WMV formatı"],
  },
  {
    title: "WMV formatı",
    match: /WMV .Windows Media/iu,
    requires: ["Rəqəmsal video"],
    reason: {
      "Rəqəmsal video": "Formatın saxladığı məlumatın növünü tanı.",
    },
    relatedTo: ["AVI formatı"],
  },
  {
    title: "Videonun emalı",
    match: /rəqəmsallaşdırılmış kadrlar daha/iu,
    requires: ["Rəqəmsal video"],
    reason: {
      "Rəqəmsal video": "Redaktə olunan kadrların necə alındığını bil.",
    },
    relatedTo: ["Təsvirin bərpası"],
    application: "Kadrlardan lazımsız detalları silir, rəngləri dəyişirsən.",
  },
  {
    title: "Hiperkeçid",
    match: /hiperlink, sənədin/iu,
    application:
      "Başlıqdan sənədin başqa hissəsinə keçmək üçün aktiv istinad qurursan.",
    misconceptions: ["Keçidin yalnız başqa sənədə aparacağını düşünmək."],
  },
  {
    title: "Hipermətn",
    match: /məlumatın hipermətn təsviri/iu,
    requires: ["Hiperkeçid"],
    reason: {
      Hiperkeçid: "Qeyri-xətti oxumağa imkan verən keçidləri tanı.",
    },
    application: "Oxucu mətn fraqmentləri arasındakı yolu özü seçir.",
  },
  {
    title: "Hipermediya",
    match: /hipermediya .hipermühit/iu,
    requires: ["Hipermətn", "Multimediya"],
    reason: {
      Hipermətn: "Keçidlərlə qurulan mətn şəbəkəsini tanı.",
      Multimediya: "Şəbəkəyə əlavə edilən müxtəlif media növlərini tanı.",
    },
    application:
      "İstinadlar mətn, video və səs yazılarını bir-birinə bağlayır.",
  },
  {
    title: "Adaptiv hipermediya",
    match: /adaptiv hipermediya sistemləri/iu,
    requires: ["Hipermediya"],
    reason: {
      Hipermediya: "Fərdiləşdirilən media şəbəkəsinin quruluşunu izah et.",
    },
    application:
      "Sistem istifadəçinin biliyi və məqsədinə görə təqdimatı dəyişir.",
    applies: ["Hipermediya"],
  },
  {
    title: "Adobe Photoshop",
    match: /adobe photoshop . adobe systems/iu,
    relatedTo: ["Rastr qrafikası"],
    aliases: ["Photoshop"],
  },
  {
    title: "Photoshop menyusu",
    match: /menyu vasitəsilə fayllarla/iu,
    requires: ["Adobe Photoshop"],
    reason: {
      "Adobe Photoshop": "Əmrləri redaktorun interfeysində tap.",
    },
  },
  {
    title: "Nəzarət paneli",
    match: /nəzarət paneli.{0,30}alət/iu,
    requires: ["Adobe Photoshop"],
    reason: {
      "Adobe Photoshop": "Parametrlər panelini alət seçimindən ayır.",
    },
  },
  {
    title: "Qradient",
    match: /qradient rəng keçidləri/iu,
    requires: ["Adobe Photoshop"],
    reason: {
      "Adobe Photoshop": "Rəng keçidini redaktorun uyğun aləti ilə qur.",
    },
    application: "Fonda bir rəngdən digərinə tədricən keçid yaradırsan.",
  },
  {
    title: "Ön və arxa fon rəngləri",
    match: /ön və arxa/iu,
    requires: ["Adobe Photoshop"],
    reason: {
      "Adobe Photoshop": "Alətlər panelində rəng xanalarını tap.",
    },
    relatedTo: ["Qradient"],
  },
  {
    title: "Qradient redaktoru",
    match: /gradient editor, yəni/iu,
    requires: ["Qradient"],
    reason: {
      Qradient: "Rəng keçidinin başlanğıcını və sonunu seç.",
    },
    applies: ["Qradient"],
  },
  {
    title: "Slayd təqdimatı",
    match: /təqdimat slaydlar ardıcıllığından/iu,
    application: "Mühazirəni ekranda ardıcıl səhifələrlə nümayiş etdirirsən.",
    aliases: ["Prezentasiya"],
  },
  {
    title: "Struktur rejimi",
    match: /struktur rejimi .Outline/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı": "Slaydın mətn hissəsini vizual hissədən ayır.",
    },
  },
  {
    title: "Slaydların nizamlanması",
    match: /slide sorter/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı": "Sırasını dəyişəcəyin təqdimat vahidini tanı.",
    },
    application:
      "Bütün slaydların kiçik görünüşlərini yan-yana görmək istəyirsən.",
  },
  {
    title: "Slayd nümayişi",
    match: /slide show.-hazır/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı": "Redaktədən hazır təqdimatın göstərilməsinə keç.",
    },
  },
  {
    title: "Slayda səs əlavə etmək",
    match: /kolleksiyadan səs/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı": "Səsin hansı slaydda səslənəcəyini seç.",
    },
    relatedTo: ["WAV formatı"],
    applies: ["WAV formatı"],
  },
  {
    title: "MS Visio",
    match: /MS Visio hesab olunur/iu,
    relatedTo: ["Kompüter qrafikası"],
  },
  {
    title: "Visio idarəetmə paneli",
    match: /visio sisteminin idarəetmə paneli/iu,
    requires: ["MS Visio"],
    reason: {
      "MS Visio": "Proqramın qrafik və sistem əmrlərini ayır.",
    },
  },
  {
    title: "Visio işçi sahəsi",
    match: /işçi sahəsində layihələndirilən/iu,
    requires: ["MS Visio"],
    reason: {
      "MS Visio": "Obyektin çəkiləcəyi koordinat sahəsini müəyyən et.",
    },
  },
  {
    title: "Hazır təsvir formaları",
    match: /visio sisteminin böyük üstünlüklərindən/iu,
    requires: ["Visio işçi sahəsi"],
    reason: {
      "Visio işçi sahəsi": "Seçilən elementin yerləşəcəyi sahəni tanı.",
    },
    application: "Sxemi sıfırdan çəkmədən kitabxanadakı fiqurlarla yığırsan.",
  },
  {
    title: "Kulmanla layihələndirmə",
    match: /konstruktor layihələndirmə şöbəsinin avadanlıqları/iu,
    application: "İlkin layihələndirmə mərhələsində xətkeşlə cizgi çəkilir.",
  },
  {
    title: "Elektron layihələndirməyə keçid",
    match: /elektron hesablama maşınlarının köməyi/iu,
    requires: ["Kulmanla layihələndirmə"],
    reason: {
      "Kulmanla layihələndirmə":
        "Elektron üsulun dəyişdirdiyi əl əməyini tanı.",
    },
    application:
      "Cizgilərin hazırlanmasında əl əməyini hesablama maşını əvəz edir.",
  },
  {
    title: "Qrafikanın müstəqil sahəyə çevrilməsi",
    match: /mültimediya sərbəst sahə/iu,
    requires: ["Elektron layihələndirməyə keçid"],
    reason: {
      "Elektron layihələndirməyə keçid":
        "İnkişafın ikinci və üçüncü mərhələlərini fərqləndir.",
    },
    application: "Kompüter qrafikası artıq ayrıca istiqamət kimi inkişaf edir.",
  },
  {
    title: "Audio müşayiət",
    match: /fasiləsiz musiqi/iu,
    requires: ["Multimediya"],
    reason: {
      Multimediya: "Vizual və akustik kanalları ayır.",
    },
    application: "Statik görüntülərlə yanaşı fasiləsiz musiqi səslənir.",
  },
  {
    title: "Arxitekturanın birinci səviyyəsi",
    match: /multimediya sisteminin mərkəzi hesablama/iu,
    requires: ["Multimediya sisteminin arxitekturası"],
    reason: {
      "Multimediya sisteminin arxitekturası":
        "Əsas alətləri struktur səviyyəsinə görə ayır.",
    },
    application:
      "Mərkəzi hesablama kompleksi ilə əməliyyat sisteminin yerini müəyyən edirsən.",
  },
  {
    title: "Spesifikasiya cədvəli",
    match: /qrafik elementlərin spesifikasiya/iu,
    application:
      "Layihənin hissələrini adları, ölçüləri və materialları ilə siyahıya alırsan.",
  },
  {
    title: "Korporativ şəbəkə",
    match: /korporativ şəbəkə yaradır/iu,
    requires: ["Avtomatlaşdırılmış işçi yeri"],
    reason: {
      "Avtomatlaşdırılmış işçi yeri":
        "Şəbəkəyə birləşdirilən iş yerlərinin rolunu müəyyən et.",
    },
    application:
      "Müxtəlif istifadəçilərin iş yerlərini ümumi sistemə qoşursan.",
  },
  {
    title: "Dizaynerin iş yeri",
    match: /dizayner istifadəçilərinin işçi yeri/iu,
    requires: ["Avtomatlaşdırılmış işçi yeri"],
    reason: {
      "Avtomatlaşdırılmış işçi yeri":
        "Ümumi avadanlıqdan qrafik işlərə uyğun dəst seç.",
    },
    application:
      "Fərdi kompüter, skaner və iri formatlı printeri bir iş yerində toplayırsan.",
  },
  {
    title: "Aksonometrik təsvir",
    match: /robotun 3-ölçülü aksonometrik/iu,
    requires: ["Üçölçülü qrafika"],
    reason: {
      "Üçölçülü qrafika": "Məkan modelinin ölçülərini təsəvvür et.",
    },
    application: "Sənaye robotunun üçölçülü təsvirini hazırlayırsan.",
  },
  {
    title: "Müxtəlif tipli məlumatların emalı",
    match: /heterojen məlumatların birgə/iu,
    requires: ["Multimediya"],
    reason: {
      Multimediya: "Bir sistemdə birləşdirilən siqnal növlərini tanı.",
    },
    application: "Analoq və rəqəmsal məlumatları eyni sistemdə işləyirsən.",
  },
  {
    title: "Lazer skanı",
    match: /lazer skanı obyektin/iu,
    requires: ["3D skaner"],
    reason: {
      "3D skaner": "Üçölçülü modelin alınması ilə nöqtə buludunu əlaqələndir.",
    },
    application:
      "Məkan koordinatları məlum olan nöqtələrdən obyektin modelini qurursan.",
  },
  {
    title: "Fotoşəkildə qüsurların düzəldilməsi",
    match: /fotoçəkiliş zamanı yaranan texniki/iu,
    relatedTo: ["Təsvirin bərpası"],
    application:
      "Çəkiliş zamanı yaranmış texniki qüsuru proqramla düzəldirsən.",
    aliases: ["Şəkil qüsurlarının aradan qaldırılması"],
  },
  {
    title: "Kompüter siçanı",
    match: /siçandır .məlumatı/iu,
    application:
      "Kursoru idarə etmək üçün masa üzərində hərəkət edən giriş qurğusu seçirsən.",
  },
  {
    title: "Stereoskopik eynək",
    match: /eynəklər növbə ilə/iu,
    requires: ["Virtual reallıq"],
    reason: {
      "Virtual reallıq":
        "Həcm hissinin yaranmasını hər gözə verilən təsvirlə əlaqələndir.",
    },
    application: "Hər gözə növbə ilə fərqli görüntü göstərirsən.",
  },
  {
    title: "Virtual reallıq dəbilqəsi",
    match: /dəbilqənin içərisində/iu,
    requires: ["Virtual reallıq"],
    reason: {
      "Virtual reallıq":
        "İstifadəçinin görmə sahəsində virtual mühitin necə qurulduğunu anla.",
    },
    application:
      "Başda daşınan qurğunun iki ekranı ayrı-ayrı gözlərə görüntü verir.",
  },
  {
    title: "Məkan səsi",
    match: /VR-cihazlara 3D səs/iu,
    requires: ["Virtual reallıq"],
    reason: {
      "Virtual reallıq": "Səsin iştirak hissinə təsirini izah et.",
    },
    application: "Virtual aləmdə səsin hansı tərəfdən gəldiyini hiss edirsən.",
  },
  {
    title: "Vektor qrafikasında çap",
    match: /vektor qrafikası əla çap/iu,
    requires: ["Vektor qrafikası"],
    reason: {
      "Vektor qrafikası": "Həndəsi təsvirin çapda necə formalaşdığını anla.",
    },
    application: "Bir loqonu fərqli ölçülərdə aydın konturlarla çap etməlisən.",
  },
  {
    title: "Təbiətdə fraktallar",
    match: /fraktal cisimlər ağaclardır/iu,
    requires: ["Özünəbənzərlik"],
    reason: {
      Özünəbənzərlik: "Təkrarlanan formaları fərqli miqyaslarda müqayisə et.",
    },
    application: "Budaqların getdikcə kiçilən təkrarını müşahidə edirsən.",
  },
  {
    title: "Optik diskdən oxuma",
    match: /CD-ROM-dan məlumatları oxumaq/iu,
    requires: ["Məlumat daşıyıcısı"],
    reason: {
      "Məlumat daşıyıcısı": "Optik yazı ilə oxuma üsulu arasında əlaqə qur.",
    },
    application: "Diskdəki məlumatı fokuslama və izləmə sistemi ilə oxuyursan.",
  },
  {
    title: "Səs axınının ötürülməsi",
    match: /rəqəmsal səs axını kompüterə/iu,
    requires: ["Rəqəmsal səs"],
    reason: {
      "Rəqəmsal səs": "Səsin hansı məlumat formasında ötürüldüyünü izah et.",
    },
    application:
      "Şəbəkədən kompüterə daxil olan audio məlumatın yolunu izləyirsən.",
  },
  {
    title: "Məlumat şininin tezliyi",
    match: /qrafik prosessor arasında məlumat/iu,
    requires: ["Videokart"],
    reason: {
      Videokart: "Qrafik prosessorun məlumatı haradan aldığını müəyyən et.",
    },
    application:
      "İki prosessor arasında ötürmə sürətinə təsir edən göstəricini axtarırsan.",
  },
  {
    title: "Rəngin şəffaflığı",
    match: /oxlar rəngin şəffaflığını/iu,
    requires: ["Qradient redaktoru"],
    reason: {
      "Qradient redaktoru": "Şkalanın üst və alt idarəetmə nöqtələrini ayır.",
    },
    application:
      "Rəng şkalasının yuxarı oxları ilə görünmə dərəcəsini dəyişirsən.",
  },
  {
    title: "Yeni slaydın əlavə edilməsi",
    match: /yeni slayd .New Slide/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı":
        "Təqdimata yeni səhifənin hansı mövqedə daxil olduğunu bil.",
    },
    application: "Təqdimata yeni boş səhifə daxil edirsən.",
  },
  {
    title: "Avtofiqurlar",
    match: /avtofiqurlar .{0,3}fiqurlu oxlar/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı": "Fiqurun yerləşəcəyi slaydı seç.",
    },
    application: "Hazır həndəsi formalar arasından istiqamət oxunu seçirsən.",
  },
  {
    title: "Visio piktoqramları",
    match: /piktoqramlar bölməsi proqramda/iu,
    requires: ["MS Visio"],
    reason: {
      "MS Visio": "Çəkiliş əmrlərini idarəetmə elementləri ilə əlaqələndir.",
    },
    application: "Düz xətt və ya çevrə çəkmək üçün qrafik işarəyə basırsan.",
  },
  {
    title: "Boz rəngin dərəcələnməsi",
    match: /boz rəngin dərəcələnməsi/iu,
    requires: ["Rəng dərinliyi"],
    reason: {
      "Rəng dərinliyi": "Bozun mümkün çalarlarını bit sayı ilə əlaqələndir.",
    },
    application: "Fotonu qara ilə ağ arasındakı çalarlarla göstərirsən.",
  },
  {
    title: "Rəngli görüntü",
    match: /true color/iu,
    requires: ["Rəng dərinliyi"],
    reason: {
      "Rəng dərinliyi": "Rəng komponentlərinə ayrılan bitləri hesabla.",
    },
    application: "Tam rəngli təsvir üçün hər pikselə ən azı 24 bit ayırırsan.",
  },
  {
    title: "Rotoscoping",
    match: /rotoscoping - real/iu,
    requires: ["Animasiya"],
    reason: {
      Animasiya: "Hərəkətin hansı görüntü əsasında çəkildiyini fərqləndir.",
    },
    application:
      "Aktyorun lentə alınmış hərəkətlərini cizgi üçün əsas götürürsən.",
  },
  {
    title: "Plastilin animasiyası",
    match: /plastilin animasiyası -/iu,
    requires: ["Kadr-kadr animasiyası"],
    reason: {
      "Kadr-kadr animasiyası": "Hər çəkilişdə obyektin yeni vəziyyətini seç.",
    },
    application: "Hər foto arasında fiqurun formasını əllə dəyişirsən.",
  },
  {
    title: "Qum animasiyası",
    match: /qum animasiyası -/iu,
    requires: ["Animasiya"],
    reason: {
      Animasiya: "Ardıcıl təsvirlərin hərəkətə çevrilməsini izah et.",
    },
    application: "Səthə səpələnən dənəciklərdən hərəkətli təsvir düzəldirsən.",
  },
  {
    title: "Prosedur animasiyası",
    match: /prosedur animasiyası -/iu,
    requires: ["Animasiya"],
    reason: {
      Animasiya:
        "Kadrlar arasındakı dəyişikliyin necə hesablandığını ayırd et.",
    },
    application: "Hərəkəti kompüterin hesabladığı qaydalarla qurursan.",
  },
  {
    title: "Qeyri-xətti video montaj",
    match: /qeyri-xətti video montaj -/iu,
    requires: ["Videonun emalı"],
    reason: {
      "Videonun emalı": "Fraqmentlərə fərdi girişin montaja təsirini anla.",
    },
    application: "Son epizodu birinci epizoda toxunmadan redaktə edirsən.",
  },
  {
    title: "Flash yaddaş",
    match: /flash yaddaş - bərk/iu,
    requires: ["Məlumat daşıyıcısı"],
    reason: {
      "Məlumat daşıyıcısı": "Daşıyıcıların enerji tələblərini fərqləndir.",
    },
    application:
      "Enerji kəsiləndə məlumatı qoruyan yarımkeçirici yaddaş seçirsən.",
  },
  {
    title: "Disket",
    match: /disket .[İi]ngilis/iu,
    requires: ["Məlumat daşıyıcısı"],
    reason: {
      "Məlumat daşıyıcısı":
        "Yenidən yazıla bilən maqnit daşıyıcısını ayırd et.",
    },
    application: "Faylı çevik maqnit diskə yazırsan.",
  },
  {
    title: "MIDI faylı",
    match: /MİDİ . fayllar/iu,
    requires: ["MIDI sekvenser"],
    reason: {
      "MIDI sekvenser":
        "Musiqi ardıcıllığının hansı əmrlərlə saxlandığını başa düş.",
    },
    relatedTo: ["WAV formatı"],
    application:
      "Səsin özünü yazmaq əvəzinə sintezator üçün əmrlər saxlayırsan.",
    aliases: ["MİDİ"],
    misconceptions: ["Sintezator əmrlərini yazılmış səs dalğası hesab etmək."],
  },
  {
    title: "Ofis proqramlarında qrafika",
    match: /ofis sistemində, yüksək səviyyəli/iu,
    requires: ["Kompüter qrafikası"],
    reason: {
      "Kompüter qrafikası": "Qrafik elementin hansı işi gördüyünü müəyyən et.",
    },
    application: "Mətn sənədinə sadə təsvir əlavə edirsən.",
  },
  {
    title: "Köməkçi media qurğuları",
    match: /proyektor qurğusu, xüsusi/iu,
    requires: ["Avtomatlaşdırılmış işçi yeri"],
    reason: {
      "Avtomatlaşdırılmış işçi yeri":
        "Əsas qurğulara hansı əlavə vasitələrin qoşulduğunu bil.",
    },
    application: "İş yerini proyektor və təqdimat ekranı ilə tamamlayırsan.",
  },
  {
    title: "Multimediya proqramlarının xidmət səviyyəsi",
    match: /MM-nin xidmət proqramları əməliyyat/iu,
    requires: ["Əməliyyat sistemi"],
    reason: {
      "Əməliyyat sistemi": "Ümumi xidmətlərlə xüsusi tətbiqləri ayır.",
    },
    application:
      "Sistem və şəbəkə proqramlarını arxitekturanın ilk qatında qruplaşdırırsan.",
  },
  {
    title: "Görüntünün kompüterə köçürülməsi",
    match: /alınan görüntü birbaşa kompüterə/iu,
    requires: ["Rəqəmsal kamera"],
    reason: {
      "Rəqəmsal kamera": "Birbaşa köçürmənin nə zaman mümkün olduğunu izah et.",
    },
    relatedTo: ["Skaner"],
    application:
      "Fotoaparatda çəkilən şəkli əlavə skan etmədən redaktəyə verirsən.",
  },
  {
    title: "Kameranın fokuslanması",
    match: /kameranın tənzimlənməsi .fokuslanması/iu,
    requires: ["Proyeksiyalı skaner"],
    reason: {
      "Proyeksiyalı skaner":
        "Optik quruluşda obyektivin funksiyasını müəyyən et.",
    },
    application:
      "Proyeksiyalı skanerdə kəskin təsvir almaq üçün obyektivi hərəkət etdirirsən.",
  },
  {
    title: "Audio proqramların təsnifatı",
    match: /səs yazıları ilə işləmək üçün proqram kateqoriyaları/iu,
    relatedTo: ["Pleyer"],
    application:
      "Faylı oxumaq, redaktə etmək və kodlaşdırmaq üçün fərqli proqram növlərini müqayisə edirsən.",
  },
  {
    title: "Photoshop sənəd pəncərəsi",
    match: /sənəd pəncərəsi aktivləşmiş/iu,
    requires: ["Adobe Photoshop"],
    reason: {
      "Adobe Photoshop": "İşlənən təsvirlə alətlərin yerləşdiyi sahələri ayır.",
    },
    application: "Şəkli açanda təsvirin göründüyü pəncərəni tapırsan.",
  },
  {
    title: "Slayd nümunəsi",
    match: /Slide Master/iu,
    requires: ["Slayd təqdimatı"],
    reason: {
      "Slayd təqdimatı": "Ümumi tərtibatla fərdi slaydı fərqləndir.",
    },
    application: "Təqdimatın ümumi nümunəsinə şəkil yerləşdirirsən.",
  },
  {
    title: "Slaydlararası keçid",
    match: /slaydlara keçmək üçün hiperəlaqə/iu,
    requires: ["Slayd təqdimatı", "Hiperkeçid"],
    reason: {
      "Slayd təqdimatı": "Başlanğıc və hədəf slaydları seç.",
      Hiperkeçid: "İstinadın hədəfini müəyyən et.",
    },
    application: "Təqdimatdakı düymədən əvvəlki səhifəyə qayıdırsan.",
  },
  {
    title: "Paralel iş yeri quruluşu",
    match: /paralel quruluşu olan MM/iu,
    requires: ["Korporativ şəbəkə"],
    reason: {
      "Korporativ şəbəkə":
        "İş yerlərini birləşdirən ümumi şinin rolunu müəyyən et.",
    },
    relatedTo: ["Ulduzvari iş yeri quruluşu"],
    application:
      "Sxemdə yanaşı yerləşən iş yerləri eyni informasiya şininə qoşulub.",
    description:
      "İş yerləri ümumi informasiya şininə paralel qoşulur. Sxemdə şin mərkəzi hesablama kompleksi ilə iş yerləri arasındadır.",
  },
  {
    title: "Ulduzvari iş yeri quruluşu",
    match: /ulduzvari quruluşu əsasında MM/iu,
    requires: ["Korporativ şəbəkə"],
    reason: {
      "Korporativ şəbəkə":
        "Mərkəzdən ayrı-ayrı iş yerlərinə gedən əlaqələri izlə.",
    },
    relatedTo: ["Paralel iş yeri quruluşu"],
    application:
      "Sxemdə iş yerləri mərkəzi hesablama kompleksi ətrafında şüalar kimi düzülüb.",
    description:
      "Mərkəzi hesablama kompleksi sxemin ortasındadır. Hər iş yerinə ayrıca qol ayrılır.",
  },
];
