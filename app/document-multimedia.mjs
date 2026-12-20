// Offline teaching copy keyed by the original course terms. The corresponding
// Azerbaijani examples and transfer situations are in vocabulary and roadmap-cases.
export const multimedia = new Map([
  ["Multimediya", {
    en: {"title":"Multimedia","description":"Text, sound, video, graphics and animation come together in one computer system.","application":"You combine text, narration and video in one lesson.","situation":"A museum guide combines maps, narration and historical footage."},
    tr: {"title":"Multimedya","description":"Metin, ses, video, grafik ve animasyon tek bir bilgisayar sisteminde birleşir.","application":"Tek bir derste metni, anlatımı ve videoyu birleştiriyorsun.","situation":"Bir müze rehberinde haritalar, anlatım ve tarihî görüntüler bir arada sunuluyor."}
  }],
  ["İnteraktivlik", {
    en: {"title":"Interactivity","description":"The user can influence how a program presents material.","application":"Viewers choose how the story unfolds.","situation":"Two students give different answers and move on to different exercises."},
    tr: {"title":"Etkileşim","description":"Kullanıcı, programın içeriği nasıl sunacağını etkileyebilir.","application":"İzleyiciler öykünün nasıl ilerleyeceğini seçiyor.","situation":"İki öğrenci farklı yanıtlar verip farklı alıştırmalara geçiyor."}
  }],
  ["Life video", {
    en: {"title":"Live video","description":"The system handles moving images in real time."},
    tr: {"title":"Canlı video","description":"Sistem hareketli görüntüleri gerçek zamanlı işler."}
  }],
  ["Kulmanla layihələndirmə", {
    en: {"title":"Drafting board design","description":"A designer produces technical drawings by hand using a ruler.","application":"You draw the first plan with a ruler."},
    tr: {"title":"Çizim masasında tasarım","description":"Tasarımcı teknik çizimleri cetvelle elle hazırlar.","application":"İlk planı cetvelle çiziyorsun."}
  }],
  ["Ofis proqramlarında qrafika", {
    en: {"title":"Graphics in office software","description":"Simple illustrations can be inserted into text documents.","application":"You add a simple illustration to a text document."},
    tr: {"title":"Ofis yazılımlarında grafik","description":"Metin belgelerine basit görseller eklenebilir.","application":"Bir metin belgesine basit bir görsel ekliyorsun."}
  }],
  ["Elektron layihələndirməyə keçid", {
    en: {"title":"Transition to digital drafting","description":"Computers take over drawing tasks previously done by hand.","application":"A computer now prepares drawings once made by hand."},
    tr: {"title":"Dijital çizime geçiş","description":"Elle yapılan çizimleri bilgisayarlar üstlenir.","application":"Eskiden elle hazırlanan çizimleri artık bilgisayar hazırlıyor."}
  }],
  ["Qrafikanın müstəqil sahəyə çevrilməsi", {
    en: {"title":"Graphics as a distinct field","description":"Computer-based drawing develops into a discipline of its own.","application":"Computer graphics becomes a discipline in its own right."},
    tr: {"title":"Grafiğin bağımsız bir alan olması","description":"Bilgisayarla çizim başlı başına bir uzmanlık alanına dönüşür.","application":"Bilgisayar grafiği ayrı bir uzmanlık alanına dönüşüyor."}
  }],
  ["Power Point", {
    en: {"title":"PowerPoint","description":"A program for creating presentations."},
    tr: {"title":"PowerPoint","description":"Sunum hazırlamaya yarayan bir programdır."}
  }],
  ["WORD", {
    en: {"title":"Word","description":"The course lists this office program as a tool for editing two-dimensional images."},
    tr: {"title":"Word","description":"Derste bu ofis programı iki boyutlu görselleri düzenleme araçları arasında sayılır."}
  }],
  ["3DSMAX", {
    en: {"title":"3ds Max","description":"A dedicated three-dimensional animation program."},
    tr: {"title":"3ds Max","description":"Üç boyutlu animasyon için özel bir programdır."}
  }],
  ["Multimediya məhsulu", {
    en: {"title":"Multimedia product","description":"A work combining different media for uses such as education, art or games."},
    tr: {"title":"Multimedya ürünü","description":"Eğitim, sanat veya oyun gibi alanlarda farklı medya türlerini bir araya getiren çalışmadır."}
  }],
  ["Multimediya məhsulunun prinsipləri", {
    en: {"title":"Multimedia design principles","description":"Combine media, offer different storylines and make navigation clear.","application":"You design an exhibition with several storylines and clear navigation.","situation":"An editor plans the storylines and navigation of an online exhibition."},
    tr: {"title":"Multimedya tasarım ilkeleri","description":"Farklı medya türlerini birleştir, alternatif öykü akışları sun ve geçişleri anlaşılır kıl.","application":"Sergide farklı öykü akışları ve anlaşılır geçişler tasarlıyorsun.","situation":"Editör çevrimiçi serginin öykü akışlarını ve geçişlerini planlıyor."}
  }],
  ["Multimediyanın təhsildə tətbiqi", {
    en: {"title":"Multimedia in education","description":"Lessons use several forms of media to explain the same subject.","situation":"A teacher combines narration, an animated diagram and a self-check to explain an experiment."},
    tr: {"title":"Eğitimde multimedya","description":"Derslerde aynı konuyu anlatmak için farklı medya türleri kullanılır.","situation":"Öğretmen bir deneyi anlatım, hareketli şema ve öz değerlendirmeyle açıklıyor."}
  }],
  ["Trenajorlar", {
    en: {"title":"Simulators","description":"Learners practise tasks in a system that reacts to their actions.","situation":"A driving instructor wants students to practise a dangerous bend before driving on the road."},
    tr: {"title":"Simülatörler","description":"Öğrenciler, yaptıkları hareketlere tepki veren bir sistemde alıştırma yapar.","situation":"Sürücü eğitmeni trafiğe çıkmadan önce tehlikeli bir virajda alıştırma yaptırmak istiyor."}
  }],
  ["Audio müşayiət", {
    en: {"title":"Audio accompaniment","description":"A soundtrack plays alongside visual material.","application":"Music plays continuously over still images."},
    tr: {"title":"Ses eşliği","description":"Görüntülerle birlikte müzik veya başka bir kayıt çalınır.","application":"Sabit görüntüler boyunca müzik kesintisiz çalıyor."}
  }],
  ["Avtomatlaşdırılmış işçi yeri", {
    en: {"title":"Automated workstation","description":"Hardware and software are brought together for a specialist’s daily tasks.","situation":"An engineer uses specialized equipment and software at one desk for daily tasks."},
    tr: {"title":"Otomatik iş istasyonu","description":"Bir uzmanın günlük görevlerine uygun donanım ve yazılımlar bir araya getirilir.","situation":"Mühendis günlük işleri için tek masada uzmanlığına uygun donanım ve yazılım kullanıyor."}
  }],
  ["Multimediya sisteminin arxitekturası", {
    en: {"title":"Multimedia system architecture","description":"The design connects hardware, software, data and mathematical methods.","application":"You identify a system’s hardware, programs, data and calculation methods.","situation":"A team diagrams the studio’s devices, control programs and processing methods together."},
    tr: {"title":"Multimedya sistem mimarisi","description":"Donanım, yazılım, veri ve matematiksel yöntemlerin nasıl bir arada çalışacağını gösterir.","application":"Sistemin donanımını, programlarını, verilerini ve hesaplama yöntemlerini ayırt ediyorsun.","situation":"Ekip stüdyodaki aygıtları, kontrol yazılımlarını ve işleme yöntemlerini aynı şemada gösteriyor."}
  }],
  ["Arxitekturanın birinci səviyyəsi", {
    en: {"title":"First layer of the architecture","description":"The central computing unit and operating system form the foundation.","application":"You locate the central computer and operating system in a diagram."},
    tr: {"title":"Mimarinin ilk katmanı","description":"Merkezi işlem sistemi ve işletim sistemi yapının temelini oluşturur.","application":"Şemada merkezi bilgisayarı ve işletim sistemini buluyorsun."}
  }],
  ["Spesifikasiya cədvəli", {
    en: {"title":"Specification table","description":"A list records each component’s name, dimensions and material.","application":"You list parts by name, dimensions and material."},
    tr: {"title":"Teknik özellikler tablosu","description":"Her parçanın adı, ölçüleri ve malzemesi bir listede gösterilir.","application":"Parçaları adlarına, ölçülerine ve malzemelerine göre listeliyorsun."}
  }],
  ["Verilənlər bazası", {
    en: {"title":"Database","description":"Records such as text and images are stored in a structured collection.","application":"You organize text and pictures in one structured collection.","situation":"A library records the author, cover and year of each book in the same structure."},
    tr: {"title":"Veri tabanı","description":"Metin ve görüntü gibi kayıtlar düzenli bir yapıda saklanır.","application":"Metin ve resimleri düzenli bir koleksiyonda saklıyorsun.","situation":"Kütüphane her kitabın yazarını, kapağını ve yılını aynı düzende kaydediyor."}
  }],
  ["Biliklər bazası", {
    en: {"title":"Knowledge base","description":"Facts are stored together with logical relationships and rules of inference.","application":"You store logical relationships and implications between facts.","situation":"An archive stores facts and rules for deriving new facts from them.","misconception":"Storing facts alone does not establish logical relationships between them."},
    tr: {"title":"Bilgi tabanı","description":"Olgular, mantıksal ilişkiler ve çıkarım kurallarıyla birlikte saklanır.","application":"Olgular arasındaki mantıksal ilişkileri ve çıkarımları saklıyorsun.","situation":"Arşivde olgularla birlikte bunlardan yeni sonuçlar çıkarma kuralları da saklanıyor.","misconception":"Olguları saklamak tek başına aralarında mantıksal ilişki kurmaz."}
  }],
  ["Sorğu şərtləri", {
    en: {"title":"Query criteria","description":"Conditions on fields determine which records are returned.","application":"You filter a parts list by size and material.","situation":"A catalog search returns only color photographs taken this year."},
    tr: {"title":"Sorgu koşulları","description":"Alanlara uygulanan ölçütler hangi kayıtların getirileceğini belirler.","application":"Parça listesini boyut ve malzemeye göre süzüyorsun.","situation":"Katalog aramasında yalnızca bu yıl çekilen renkli fotoğraflar kalıyor."}
  }],
  ["Korporativ şəbəkə", {
    en: {"title":"Corporate network","description":"The organization’s workstations are linked in a shared system.","application":"You connect several employees’ workstations to one system."},
    tr: {"title":"Kurumsal ağ","description":"Kurumdaki çalışma istasyonları ortak bir sisteme bağlanır.","application":"Çalışanların bilgisayarlarını ortak bir sisteme bağlıyorsun."}
  }],
  ["Paralel iş yeri quruluşu", {
    en: {"title":"Parallel workstation layout","description":"Several stations connect in parallel to the same data bus.","application":"Adjacent stations share the same data bus."},
    tr: {"title":"Paralel iş istasyonu düzeni","description":"Birden çok istasyon ortak veri yoluna paralel bağlanır.","application":"Yan yana duran istasyonlar aynı veri yolunu kullanıyor."}
  }],
  ["Ulduzvari iş yeri quruluşu", {
    en: {"title":"Star workstation layout","description":"A separate branch links each station to a central computer.","application":"Workstations radiate out from a central computer."},
    tr: {"title":"Yıldız biçimli iş istasyonu düzeni","description":"Her istasyon ayrı bir hatla merkezi bilgisayara bağlanır.","application":"İş istasyonları merkezdeki bilgisayardan ayrı kollara dağılıyor."}
  }],
  ["Dizaynerin iş yeri", {
    en: {"title":"Designer’s workstation","description":"A computer and image input and output devices are arranged for graphics work.","application":"You set up a computer, scanner and wide-format printer at one desk."},
    tr: {"title":"Tasarımcı iş istasyonu","description":"Bilgisayar ve görüntü giriş çıkış aygıtları grafik çalışmaları için bir araya getirilir.","application":"Bir masaya bilgisayar, tarayıcı ve geniş formatlı yazıcı kuruyorsun."}
  }],
  ["Mikroprosessor", {
    en: {"title":"Microprocessor","description":"An integrated circuit executes computer instructions.","situation":"A technician replaces the integrated circuit that executes instructions."},
    tr: {"title":"Mikroişlemci","description":"Bilgisayarın komutlarını yürüten tümleşik devredir.","situation":"Teknisyen komutları yürüten tümleşik devreyi değiştiriyor."}
  }],
  ["Plotter", {
    en: {"title":"Plotter","description":"An output device produces large technical drawings on paper.","application":"You print an engineering drawing on a large sheet.","situation":"An architect needs a large paper copy of a building plan."},
    tr: {"title":"Çizici","description":"Büyük boy teknik çizimleri kâğıda aktaran çıkış aygıtıdır.","application":"Büyük bir kâğıda teknik çizim basıyorsun.","situation":"Mimar bina planının büyük boy kâğıt kopyasını istiyor."}
  }],
  ["Planşet tipli plotter", {
    en: {"title":"Flatbed plotter","description":"Paper stays fixed on a flat surface while the pen moves along two axes.","situation":"The paper stays flat and still while a pen moves in two directions."},
    tr: {"title":"Düz yataklı çizici","description":"Kâğıt düz bir yüzeyde sabitken kalem iki eksende hareket eder.","situation":"Kâğıt düz yüzeyde sabit dururken kalem iki yönde hareket ediyor."}
  }],
  ["Köməkçi media qurğuları", {
    en: {"title":"Auxiliary media devices","description":"Equipment such as a projector and screen supplements the main setup.","application":"You add a projector and a screen to the setup."},
    tr: {"title":"Yardımcı medya aygıtları","description":"Projektör ve perde gibi donanımlar ana sistemi tamamlar.","application":"Kuruluma projektör ve perde ekliyorsun."}
  }],
  ["Multimediya proqramlarının xidmət səviyyəsi", {
    en: {"title":"Multimedia software service layer","description":"System and network programs provide the basic services.","application":"You put system and network programs in the first layer."},
    tr: {"title":"Multimedya yazılımının hizmet katmanı","description":"Sistem ve ağ programları temel hizmetleri sağlar.","application":"Sistem ve ağ programlarını ilk katmana yerleştiriyorsun."}
  }],
  ["Əməliyyat sistemi", {
    en: {"title":"Operating system","description":"The core software manages files, hardware and applications.","application":"You choose a common environment for running applications.","situation":"A computer needs an update to the software that manages files, devices and applications."},
    tr: {"title":"İşletim sistemi","description":"Dosyaları, donanımı ve uygulamaları yöneten temel yazılımdır.","application":"Uygulamaların çalışacağı ortak ortamı seçiyorsun.","situation":"Dosyaları, aygıtları ve uygulamaları yöneten ana yazılım güncelleniyor."}
  }],
  ["Faylların təşkili", {
    en: {"title":"File organization","description":"Consistent names and folders make project material easier to find.","situation":"You name recordings, edits and final copies consistently and sort them into folders."},
    tr: {"title":"Dosya düzeni","description":"Tutarlı adlandırma ve klasörler proje belgelerine erişimi kolaylaştırır.","situation":"İlk kayıtları, düzenlemeleri ve son kopyaları tutarlı biçimde adlandırıp klasörlere ayırıyorsun."}
  }],
  ["Xüsusi proqram təminatı", {
    en: {"title":"Specialized software","description":"A program performs a specific task such as editing audio.","situation":"A studio installs an application dedicated to sound editing."},
    tr: {"title":"Özel amaçlı yazılım","description":"Ses düzenleme gibi belirli bir görev için geliştirilen programdır.","situation":"Stüdyo yalnızca ses düzenleme için geliştirilmiş bir uygulama kuruyor."}
  }],
  ["Aksonometrik təsvir", {
    en: {"title":"Axonometric projection","description":"A drawing represents an object along three spatial axes.","application":"You draw an industrial robot along three axes."},
    tr: {"title":"Aksonometrik izdüşüm","description":"Bir nesne üç uzamsal eksen boyunca çizimde gösterilir.","application":"Bir sanayi robotunu üç eksen boyunca çiziyorsun."}
  }],
  ["Müxtəlif tipli məlumatların emalı", {
    en: {"title":"Processing mixed data types","description":"One system works with both analog and digital information.","application":"You process analog and digital signals on one system."},
    tr: {"title":"Farklı veri türlerini işleme","description":"Tek bir sistem hem analog hem de dijital verilerle çalışır.","application":"Aynı sistemde analog ve dijital sinyalleri işliyorsun."}
  }],
  ["Kompüterin çıxış qurğuları", {
    en: {"title":"Computer output devices","description":"Equipment such as monitors and speakers presents images and sound."},
    tr: {"title":"Bilgisayarın çıkış aygıtları","description":"Monitör ve hoparlör gibi donanımlar görüntü ve sesi kullanıcıya iletir."}
  }],
  ["Görüntünün kompüterə köçürülməsi", {
    en: {"title":"Image transfer to a computer","description":"A digital photograph can go straight from the camera to editing.","application":"You edit a camera photo without scanning a print."},
    tr: {"title":"Görüntüyü bilgisayara aktarma","description":"Dijital fotoğraf doğrudan kameradan düzenleme ortamına alınabilir.","application":"Kameradaki fotoğrafı baskısını taramadan düzenliyorsun."}
  }],
  ["Fotofilmlər və slaydlar", {
    en: {"title":"Film and slides","description":"Transparent photographic originals can be edited after scanning."},
    tr: {"title":"Film ve diapozitifler","description":"Saydam fotoğraf malzemeleri tarandıktan sonra düzenlenebilir."}
  }],
  ["Çap edilmiş orijinallar", {
    en: {"title":"Printed originals","description":"Paper photographs and print reproductions need digitizing before computer editing."},
    tr: {"title":"Basılı asıllar","description":"Kâğıt fotoğraflar ve baskılar bilgisayarda düzenlenmeden önce sayısallaştırılır."}
  }],
  ["Fotobank", {
    en: {"title":"Image library","description":"A collection provides ready-made pictures for reuse.","application":"You look for a collection of ready-made images.","situation":"An editor finds a suitable illustration in a collection without commissioning a shoot."},
    tr: {"title":"Görsel arşivi","description":"Hazır görsellerin yeniden kullanılabildiği bir koleksiyondur.","application":"Hazır görsellerden oluşan bir koleksiyon arıyorsun.","situation":"Editör yeni bir çekim yaptırmadan koleksiyondan uygun bir görsel buluyor."}
  }],
  ["Rəqəmsal kamera", {
    en: {"title":"Digital camera","description":"A device captures still photographs and video with sound.","application":"One device captures photos and video with sound.","situation":"A reporter takes a photo and immediately transfers it from memory to a laptop."},
    tr: {"title":"Dijital kamera","description":"Fotoğraf ve sesli video kaydedebilen aygıttır.","application":"Aynı aygıtla fotoğraf ve sesli video çekiyorsun.","situation":"Muhabir çektiği fotoğrafı hemen bellekten dizüstü bilgisayara aktarıyor."}
  }],
  ["Skaner", {
    en: {"title":"Scanner","description":"An optical device converts a physical original into a digital image.","application":"You make a digital copy of a paper document.","situation":"An archivist converts an old manuscript into image files one page at a time.","misconception":"Scanning turns paper into a digital copy. Printing goes in the opposite direction."},
    tr: {"title":"Tarayıcı","description":"Fiziksel bir belgeyi dijital görüntüye dönüştüren optik aygıttır.","application":"Kâğıt belgenin dijital kopyasını oluşturuyorsun.","situation":"Arşivci eski bir el yazmasını sayfa sayfa görüntü dosyalarına dönüştürüyor.","misconception":"Tarama kâğıdı dijital kopyaya dönüştürür. Baskıda işlem ters yöndedir."}
  }],
  ["CCD matrisi", {
    en: {"title":"CCD sensor","description":"A charge-coupled array converts light into electrical charge.","situation":"A charge-coupled component that converts light into electrical charge fails."},
    tr: {"title":"CCD sensör","description":"Yük bağlaşımlı algılayıcı dizisi ışığı elektrik yüküne dönüştürür.","situation":"Işığı elektrik yüküne dönüştüren yük bağlaşımlı bileşen arızalanıyor."}
  }],
  ["CIS matrisi", {
    en: {"title":"CIS sensor","description":"A contact image sensor reads the original at close range.","situation":"A document reader needs a contact imaging component close to the original."},
    tr: {"title":"CIS sensör","description":"Temaslı görüntü algılayıcısı belgeyi çok yakından okur.","situation":"Belge okuyucu için kâğıda çok yakın duran temaslı bir algılayıcı gerekiyor."}
  }],
  ["Əl skaneri", {
    en: {"title":"Handheld scanner","description":"The operator moves the reader across the page.","situation":"You slide a reader down a book page at your own pace."},
    tr: {"title":"El tarayıcısı","description":"Okuyucuyu sayfa üzerinde kullanıcı hareket ettirir.","situation":"Okuyucuyu kitap sayfası üzerinde istediğin hızda kaydırıyorsun."}
  }],
  ["Barabanlı skaner", {
    en: {"title":"Drum scanner","description":"The original is mounted on a rotating cylinder.","situation":"A transparent original is fastened to a rotating cylinder for capture."},
    tr: {"title":"Tamburlu tarayıcı","description":"Belge dönen bir silindire sabitlenir.","situation":"Saydam belge görüntüleme için dönen bir silindire sabitleniyor."}
  }],
  ["Kameranın fokuslanması", {
    en: {"title":"Camera focus","description":"Adjusting the lens brings the subject into sharp view.","application":"You move the lens until the scanned image is sharp."},
    tr: {"title":"Kamerada odaklama","description":"Objektifi ayarlamak konunun net görünmesini sağlar.","application":"Taranan görüntü netleşene kadar objektifi hareket ettiriyorsun."}
  }],
  ["Proyeksiyalı skaner", {
    en: {"title":"Projection scanner","description":"An optical system captures the original from above.","situation":"An optical system captures an open book from above."},
    tr: {"title":"Projeksiyonlu tarayıcı","description":"Optik sistem belgeyi yukarıdan görüntüler.","situation":"Optik bir sistem açık kitabı yukarıdan görüntülüyor."}
  }],
  ["3D skaner", {
    en: {"title":"3D scanner","description":"Surface measurements produce a spatial model of a physical object.","application":"You capture the spatial shape of a complex object.","situation":"A museum records the surface coordinates of a statue as well as its front view."},
    tr: {"title":"3B tarayıcı","description":"Yüzey ölçümlerinden fiziksel bir nesnenin sayısal modeli çıkarılır.","application":"Karmaşık bir nesnenin üç boyutlu biçimini kaydediyorsun.","situation":"Müze heykelin ön görünüşüyle birlikte yüzey koordinatlarını da kaydediyor."}
  }],
  ["Lazer skanı", {
    en: {"title":"Laser scanning","description":"Measured points with spatial coordinates form a model of the object.","application":"You reconstruct a model from measured coordinates."},
    tr: {"title":"Lazer tarama","description":"Uzaydaki koordinatları ölçülen noktalardan nesnenin modeli kurulur.","application":"Ölçülen koordinatlardan bir model oluşturuyorsun."}
  }],
  ["Diqitayzer", {
    en: {"title":"Digitizer","description":"A pen moving over a special surface sends coordinates to the computer.","situation":"An artist moves a pen on a special surface to send coordinates to a computer."},
    tr: {"title":"Sayısallaştırıcı","description":"Özel bir yüzeyde hareket eden kalem bilgisayara koordinat iletir.","situation":"Sanatçı özel bir yüzeyde kalemi hareket ettirerek bilgisayara koordinat gönderiyor."}
  }],
  ["Ekran görüntüsü", {
    en: {"title":"Screenshot","description":"The current display is saved as a picture.","application":"You save a picture of an error message on your display.","situation":"You save the current appearance of a dialog box to send to support."},
    tr: {"title":"Ekran görüntüsü","description":"O anda ekranda görünen içerik resim olarak kaydedilir.","application":"Ekrandaki hata iletisinin resmini kaydediyorsun.","situation":"Destek ekibine göndermek için iletişim kutusunun o anki görünümünü kaydediyorsun."}
  }],
  ["Şəklin redaktəsi", {
    en: {"title":"Image editing","description":"An original picture is altered using traditional or digital methods."},
    tr: {"title":"Görüntü düzenleme","description":"Bir görsel geleneksel veya sayısal yöntemlerle değiştirilir."}
  }],
  ["Təsvirin bərpası", {
    en: {"title":"Image restoration","description":"A known model of distortion helps reverse its effects.","application":"You reverse a distortion whose cause is known.","situation":"You compensate for a known blur caused by camera shake."},
    tr: {"title":"Görüntü onarımı","description":"Bozulmanın modeli biliniyorsa etkisi giderilebilir.","application":"Nedeni bilinen bir bozulmanın etkisini gideriyorsun.","situation":"Kameranın sarsılmasından kaynaklanan bulanıklığı gideriyorsun."}
  }],
  ["Təsvirin seqmentasiyası", {
    en: {"title":"Image segmentation","description":"A picture is divided into regions for separate processing.","situation":"You divide a photograph into sky, land and buildings to edit each region separately."},
    tr: {"title":"Görüntü bölütleme","description":"Bir resim ayrı ayrı işlenebilecek bölgelere ayrılır.","situation":"Fotoğrafı gökyüzü, zemin ve binalara ayırıp her bölgeyi ayrı işliyorsun."}
  }],
  ["Təsvirlərin struktur redaktəsi", {
    en: {"title":"Structural image editing","description":"Cropping, stitching or removing details changes the composition."},
    tr: {"title":"Görüntüde yapısal düzenleme","description":"Kırpma, birleştirme veya ayrıntıları silme işlemleri kompozisyonu değiştirir."}
  }],
  ["Fotoşəkildə qüsurların düzəldilməsi", {
    en: {"title":"Photo defect correction","description":"Software compensates for technical flaws introduced during capture.","application":"You fix a technical flaw introduced during a photo shoot."},
    tr: {"title":"Fotoğraf kusurlarını düzeltme","description":"Yazılım çekim sırasında oluşan teknik sorunları giderir.","application":"Fotoğraf çekiminde oluşan teknik bir kusuru gideriyorsun."}
  }],
  ["Səs kartı", {
    en: {"title":"Sound card","description":"An adapter handles audio input and playback on a computer.","application":"You choose hardware for recording and playing sound.","situation":"A technician replaces the adapter handling microphone input and speaker output."},
    tr: {"title":"Ses kartı","description":"Bilgisayardaki ses girişini ve oynatmayı yöneten donanımdır.","application":"Ses kaydı ve oynatma için donanım seçiyorsun.","situation":"Teknisyen mikrofon girişini ve hoparlör çıkışını yöneten adaptörü yeniliyor."}
  }],
  ["Dalğa cədvəli ilə sintez", {
    en: {"title":"Wavetable synthesis","description":"Stored instrument samples are played to produce musical notes.","application":"You play notes using recorded samples of real instruments.","situation":"Pressing a key on an electronic piano plays a stored sample of an acoustic piano."},
    tr: {"title":"Dalga tablosu sentezi","description":"Müzik notalarını üretmek için bellekteki çalgı örnekleri çalınır.","application":"Gerçek çalgılardan alınan kayıtlarla notaları çalıyorsun.","situation":"Elektronik piyanoda tuşa basınca bellekteki akustik piyano örneği çalıyor."}
  }],
  ["FM sintezi", {
    en: {"title":"FM synthesis","description":"One signal changes the frequency of another oscillation.","situation":"An electronic instrument uses one signal to alter another signal’s frequency."},
    tr: {"title":"FM sentezi","description":"Bir sinyal başka bir salınımın frekansını değiştirir.","situation":"Elektronik çalgıda bir sinyal diğer sinyalin frekansını değiştiriyor."}
  }],
  ["Məlumat daşıyıcısı", {
    en: {"title":"Storage medium","description":"A physical carrier holds data for later retrieval.","application":"You select a device to retain data for later use.","situation":"A studio needs a physical device to save a project today and retrieve it tomorrow."},
    tr: {"title":"Depolama ortamı","description":"Verileri daha sonra okumak üzere saklayan fiziksel araçtır.","application":"Verileri daha sonra kullanmak üzere saklayacak bir araç seçiyorsun.","situation":"Stüdyonun projeyi bugün kaydedip yarın okuyabileceği fiziksel bir araca ihtiyacı var."}
  }],
  ["Disket", {
    en: {"title":"Floppy disk","description":"A flexible magnetic disk holds data.","application":"You save a file on a flexible magnetic disk."},
    tr: {"title":"Disket","description":"Veriler esnek bir manyetik diske yazılır.","application":"Dosyayı esnek bir manyetik diske kaydediyorsun."}
  }],
  ["Oyun kartrici", {
    en: {"title":"Game cartridge","description":"A removable module stores a game program on ROM chips."},
    tr: {"title":"Oyun kartuşu","description":"Çıkarılabilir bir modül oyun programını ROM yongalarında saklar."}
  }],
  ["CD-R", {
    en: {"title":"CD-R","description":"A recordable compact disc allows a single write to each area.","situation":"A publisher distributes an album on write-once compact discs."},
    tr: {"title":"CD-R","description":"Her alanına yalnızca bir kez veri yazılabilen kompakt disktir.","situation":"Yayınevi bir albümü tek sefer yazılabilen kompakt disklerle dağıtıyor."}
  }],
  ["Sərt disk", {
    en: {"title":"Hard disk","description":"Data is stored on rotating magnetic platters.","situation":"An archive uses a device with spinning magnetic platters."},
    tr: {"title":"Sabit disk","description":"Veriler dönen manyetik plakalar üzerinde saklanır.","situation":"Arşivde dönen manyetik plakaları olan bir aygıt kullanılıyor."}
  }],
  ["USB", {
    en: {"title":"USB flash drive","description":"A portable storage device connects through a USB port."},
    tr: {"title":"USB bellek","description":"USB bağlantısı üzerinden çalışan taşınabilir depolama aygıtıdır."}
  }],
  ["Flash yaddaş", {
    en: {"title":"Flash memory","description":"Semiconductor storage retains data when power is removed.","application":"You choose semiconductor storage that keeps data without power."},
    tr: {"title":"Flaş bellek","description":"Yarı iletken depolama birimi elektrik kesildiğinde veriyi korur.","application":"Elektrik kesildiğinde veriyi koruyan yarı iletken bellek seçiyorsun."}
  }],
  ["Kompüter siçanı", {
    en: {"title":"Computer mouse","description":"Moving this device over a surface controls the pointer.","application":"You move a device on the desk to steer the cursor."},
    tr: {"title":"Bilgisayar faresi","description":"Aygıtı bir yüzeyde hareket ettirmek imleci yönlendirir.","application":"İmleci yönlendirmek için masadaki aygıtı hareket ettiriyorsun."}
  }],
  ["Coystik", {
    en: {"title":"Joystick","description":"Tilting a lever controls movement in a simulation.","application":"You steer a simulated vehicle with a lever.","situation":"A pilot turns a simulated plane by tilting a control lever to the right."},
    tr: {"title":"Oyun çubuğu","description":"Bir kolu eğerek simülasyondaki hareketi yönlendirirsin.","application":"Simülasyondaki aracı bir kolla yönlendiriyorsun.","situation":"Pilot kumanda kolunu sağa yatırarak simülasyondaki uçağı döndürüyor."}
  }],
  ["Virtual reallıq", {
    en: {"title":"Virtual reality","description":"A user experiences a computer-generated environment from within.","situation":"A visitor explores a computer-generated room. The view follows every turn of the head."},
    tr: {"title":"Sanal gerçeklik","description":"Kullanıcı bilgisayarın oluşturduğu bir ortamı içindeymiş gibi deneyimler.","situation":"Ziyaretçi bilgisayarda oluşturulan odada dolaşıyor. Başını çevirdikçe bakış açısı değişiyor."}
  }],
  ["Stereoskopik eynək", {
    en: {"title":"Stereoscopic glasses","description":"Each eye sees a different view to create a sense of depth.","application":"You show different views to the two eyes in turn."},
    tr: {"title":"Stereoskopik gözlük","description":"Derinlik hissi için her göze farklı bir görüntü sunulur.","application":"Her göze sırayla farklı bir görüntü gösteriyorsun."}
  }],
  ["Virtual reallıq dəbilqəsi", {
    en: {"title":"VR headset","description":"A head-mounted device presents a separate display to each eye.","application":"A wearable device puts one display in front of each eye."},
    tr: {"title":"Sanal gerçeklik başlığı","description":"Başa takılan aygıt her göze ayrı bir ekran sunar.","application":"Başa takılan aygıtta her gözün önünde ayrı bir ekran var."}
  }],
  ["Məkan səsi", {
    en: {"title":"Spatial audio","description":"A listener can perceive the direction of a sound source.","application":"You hear where a sound comes from in a virtual scene."},
    tr: {"title":"Uzamsal ses","description":"Dinleyici ses kaynağının yönünü algılayabilir.","application":"Sanal sahnede sesin hangi yönden geldiğini duyuyorsun."}
  }],
  ["Multimediyanın proqram vəsaitləri", {
    en: {"title":"Multimedia software","description":"Some programs are embedded directly on boards in ROM chips."},
    tr: {"title":"Multimedya yazılımları","description":"Bazı programlar doğrudan kartlardaki ROM yongalarında bulunur."}
  }],
  ["Audio proqramların təsnifatı", {
    en: {"title":"Audio software categories","description":"Programs are grouped by tasks such as playback, editing and encoding.","application":"You compare programs for playing, editing and encoding audio."},
    tr: {"title":"Ses yazılımı türleri","description":"Programlar oynatma, düzenleme ve kodlama gibi görevlere göre sınıflandırılır.","application":"Ses oynatma, düzenleme ve kodlama programlarını karşılaştırıyorsun."}
  }],
  ["Pleyer", {
    en: {"title":"Media player","description":"A program plays an existing recording without changing it.","application":"You listen to a file without changing it.","situation":"A judge listens to a song file and skips to the next recording."},
    tr: {"title":"Medya oynatıcı","description":"Hazır bir kaydı değiştirmeden dinlemeyi sağlayan programdır.","application":"Dosyayı değiştirmeden dinliyorsun.","situation":"Jüri üyesi şarkıyı dinleyip sıradaki kayda geçiyor."}
  }],
  ["Səsin kodlaşdırılması", {
    en: {"title":"Audio encoding","description":"An audio signal is represented according to a chosen format.","situation":"A studio converts a recording to match the rules of a selected digital format."},
    tr: {"title":"Ses kodlama","description":"Ses sinyali seçilen biçimin kurallarına göre ifade edilir.","situation":"Stüdyo bir kaydı seçilen dijital biçimin kurallarına göre dönüştürüyor."}
  }],
  ["Səs redaktoru", {
    en: {"title":"Audio editor","description":"A program can cut, join or modify parts of a recording.","application":"You cut an unwanted passage from a recording.","situation":"You remove a cough from a podcast and join two interviews.","misconception":"Playing a file does not mean the program can edit it."},
    tr: {"title":"Ses düzenleyici","description":"Kaydın parçalarını kesmeye, birleştirmeye veya değiştirmeye yarayan programdır.","application":"Bir kayıttan istenmeyen bölümü kesiyorsun.","situation":"Podcast kaydından bir öksürüğü kesip iki röportajı birleştiriyorsun.","misconception":"Bir dosyayı oynatabilen her program içeriğini düzenleyemez."}
  }],
  ["MIDI sekvenser", {
    en: {"title":"MIDI sequencer","description":"Instrument parts and note events are arranged on a timeline.","application":"You arrange the parts for different instruments in order.","situation":"A composer adjusts when drum and piano notes begin on separate tracks."},
    tr: {"title":"MIDI sıralayıcı","description":"Çalgı partileri ve nota olayları zaman çizelgesine yerleştirilir.","application":"Farklı çalgıların partilerini sıraya koyuyorsun.","situation":"Besteci davul ve piyano notalarının başlangıçlarını ayrı kanallarda ayarlıyor."}
  }],
  ["Kompüter qrafikası", {
    en: {"title":"Computer graphics","description":"Software creates and processes visual representations of objects.","application":"You create and modify a picture on a computer.","situation":"A designer creates and edits digital illustrations from scratch."},
    tr: {"title":"Bilgisayar grafiği","description":"Nesnelerin görsel temsilleri yazılımla oluşturulur ve işlenir.","application":"Bilgisayarda bir resim oluşturup düzenliyorsun.","situation":"Tasarımcı yazılımla sıfırdan çizimler oluşturup düzenliyor."}
  }],
  ["İnteraktiv qrafika", {
    en: {"title":"Interactive graphics","description":"An image changes immediately in response to user input.","situation":"A curve changes shape as soon as a user drags its control point."},
    tr: {"title":"Etkileşimli grafik","description":"Görüntü kullanıcının hareketine anında tepki verir.","situation":"Kullanıcı kontrol noktasını sürükler sürüklemez eğrinin biçimi değişiyor."}
  }],
  ["Üçölçülü qrafika", {
    en: {"title":"Three-dimensional graphics","description":"Models represent width, height and depth.","situation":"An architect models an unbuilt house with width, height and depth."},
    tr: {"title":"Üç boyutlu grafik","description":"Modeller genişlik, yükseklik ve derinliği gösterir.","situation":"Mimar henüz yapılmamış evi genişlik, yükseklik ve derinliğiyle modelliyor."}
  }],
  ["Vektor qrafikasının əsas üstünlükləri", {
    en: {"title":"Advantages of vector graphics","description":"Shapes retain clear edges when resized or transformed."},
    tr: {"title":"Vektör grafiğinin avantajları","description":"Şekillerin boyutu veya yönü değişse de kenarları net kalır."}
  }],
  ["Rastr qrafikası", {
    en: {"title":"Raster graphics","description":"A rectangular grid of colored pixels represents an image.","application":"You store a photograph as a rectangular grid of colored dots.","situation":"A photo editor reads a separate color value at each row and column position."},
    tr: {"title":"Raster grafik","description":"Görüntü, renkli piksellerden oluşan dikdörtgen bir ızgarayla temsil edilir.","application":"Fotoğrafı dikdörtgen bir renkli nokta ızgarası olarak saklıyorsun.","situation":"Fotoğraf düzenleyici her satır ve sütunun kesişiminde ayrı bir renk değeri okuyor."}
  }],
  ["Piksel", {
    en: {"title":"Pixel","description":"The smallest individual picture element in a raster image has its own color value.","application":"You change the color of a single dot in an image.","situation":"You turn one cell of a magnified photo green. Identify the smallest element that changed."},
    tr: {"title":"Piksel","description":"Raster görüntünün kendine özgü renk değeri olan en küçük birimidir.","application":"Resimde tek bir noktanın rengini değiştiriyorsun.","situation":"Büyütülmüş fotoğrafta yalnızca bir hücreyi yeşile boyuyorsun. Değişen en küçük öğeyi belirle."}
  }],
  ["Ayırdetmə qabiliyyəti", {
    en: {"title":"Resolution","description":"The density of dots determines how much detail a print can show.","application":"You compare the number of dots per inch in two prints.","situation":"Dot density explains the difference in fine detail between two prints of equal width.","misconception":"Dot density measures detail. The number of available colors is a separate property."},
    tr: {"title":"Çözünürlük","description":"Nokta yoğunluğu baskıda görülebilecek ayrıntı düzeyini belirler.","application":"İki baskının inç başına düşen nokta sayılarını karşılaştırıyorsun.","situation":"Aynı genişlikteki iki baskıda ince ayrıntı farkını nokta yoğunluğu açıklıyor.","misconception":"Nokta yoğunluğu ayrıntıyı gösterir. Kullanılabilir renk sayısı ayrı bir özelliktir."}
  }],
  ["Rəng dərinliyi", {
    en: {"title":"Color depth","description":"The bits allocated per pixel determine how many colors can be encoded.","application":"You calculate how bits per pixel affect the number of possible colors.","situation":"An image keeps its dimensions but uses a different number of bits per pixel.","misconception":"Bits per pixel determine color depth. Pixel count describes the size of the image grid."},
    tr: {"title":"Renk derinliği","description":"Piksel başına ayrılan bit sayısı kaç rengin kodlanabileceğini belirler.","application":"Piksel başına bit sayısının renk sayısını nasıl etkilediğini hesaplıyorsun.","situation":"Görüntünün boyutları sabitken piksel başına ayrılan bit sayısı değişiyor.","misconception":"Renk derinliği piksel başına bit sayısıyla ölçülür. Piksel sayısı ızgaranın boyutunu gösterir."}
  }],
  ["İkili rəng rejimi", {
    en: {"title":"Binary color mode","description":"One bit per pixel distinguishes black from white.","application":"You encode black and white with one bit per dot.","situation":"Each cell in a stamp image records only whether ink is present."},
    tr: {"title":"İkili renk modu","description":"Piksel başına bir bit siyah ile beyazı ayırır.","application":"Her noktanın siyah veya beyaz olduğunu tek bitle kodluyorsun.","situation":"Mühür görüntüsündeki her hücrede yalnızca mürekkep olup olmadığı kaydediliyor."}
  }],
  ["Boz rəngin dərəcələnməsi", {
    en: {"title":"Grayscale","description":"An image uses shades between black and white.","application":"You display a photograph in shades between black and white."},
    tr: {"title":"Gri tonlama","description":"Görüntü siyah ile beyaz arasındaki tonlardan oluşur.","application":"Fotoğrafı siyah ve beyaz arasındaki tonlarda gösteriyorsun."}
  }],
  ["İndekslənmiş rənglər", {
    en: {"title":"Indexed color","description":"Each pixel stores a reference to a palette entry.","situation":"Each image point holds a palette number in place of color components."},
    tr: {"title":"İndeksli renk","description":"Her pikselde paletteki bir rengin sıra numarası saklanır.","situation":"Her noktada renk bileşenleri yerine paletteki sıra numarası tutuluyor."}
  }],
  ["Rəngli görüntü", {
    en: {"title":"Full-color image","description":"The course describes a representation using at least 24 bits per pixel.","application":"You allocate at least 24 bits per pixel for a picture."},
    tr: {"title":"Tam renkli görüntü","description":"Derste piksel başına en az 24 bit kullanan bir gösterim anlatılır.","application":"Görüntüde her piksele en az 24 bit ayırıyorsun."}
  }],
  ["Vektor qrafikası", {
    en: {"title":"Vector graphics","description":"An image is described with points, lines, curves and other geometric objects.","application":"You store a logo as nodes, lines and polygons.","situation":"You adjust a map boundary by moving one anchor point on its line.","misconception":"A vector image stores geometric descriptions. Rendering determines the pixel grid."},
    tr: {"title":"Vektör grafiği","description":"Görüntü noktalar, çizgiler, eğriler ve başka geometrik nesnelerle tanımlanır.","application":"Logoyu düğüm, çizgi ve çokgenlerle kaydediyorsun.","situation":"Haritanın sınırını düzeltmek için çizginin tek bir bağlantı noktasını kaydırıyorsun.","misconception":"Vektör görüntüsü geometrik tanımları saklar. Piksel ızgarası görüntüleme sırasında belirlenir."}
  }],
  ["Həndəsi primitivlər", {
    en: {"title":"Geometric primitives","description":"Simple elements such as lines and circles combine into complex shapes.","situation":"You build a symbol from a circle, a line and a rectangle."},
    tr: {"title":"Temel geometrik şekiller","description":"Çizgi ve çember gibi basit öğeler birleşerek karmaşık biçimler oluşturur.","situation":"Çember, çizgi ve dikdörtgen kullanarak bir simge oluşturuyorsun."}
  }],
  ["Bezie əyriləri", {
    en: {"title":"Bézier curves","description":"Control points determine the shape of a smooth path.","situation":"A type designer adjusts the smooth outline of a letter using control points."},
    tr: {"title":"Bézier eğrileri","description":"Kontrol noktaları yumuşak bir hattın biçimini belirler.","situation":"Yazı tipi tasarımcısı bir harfin yumuşak dış hattını kontrol noktalarıyla ayarlıyor."}
  }],
  ["Vektor təsvirinin miqyaslandırılması", {
    en: {"title":"Vector scaling","description":"Changing geometric coefficients alters an object’s size.","application":"You enlarge a logo by changing coefficients without increasing file size.","situation":"You change geometric coefficients to enlarge a business card logo to wall size."},
    tr: {"title":"Vektörel ölçekleme","description":"Geometrik katsayılar değiştirilerek nesnenin boyutu ayarlanır.","application":"Dosya boyutunu artırmadan katsayıları değiştirip logoyu büyütüyorsun.","situation":"Kartvizitteki logoyu duvar boyutuna getirmek için geometrik katsayıları değiştiriyorsun."}
  }],
  ["Vektor qrafikasında çap", {
    en: {"title":"Vector printing","description":"The same design can be printed at different sizes with sharp outlines.","application":"You need sharp edges on prints of a logo at several sizes."},
    tr: {"title":"Vektörel baskı","description":"Aynı tasarım farklı boyutlarda net hatlarla basılabilir.","application":"Logonun farklı boyutlardaki baskılarında net hatlar istiyorsun."}
  }],
  ["Vektor qrafikasının mənfi cəhətləri", {
    en: {"title":"Limitations of vector graphics","description":"Some objects are difficult to describe with geometric shapes."},
    tr: {"title":"Vektör grafiğinin sınırlamaları","description":"Bazı nesneleri geometrik şekillerle anlatmak zordur."}
  }],
  ["Fraktal qrafika", {
    en: {"title":"Fractal graphics","description":"Repeating a construction rule at different scales generates complex forms.","situation":"A landscape emerges from repeating one construction rule at many scales."},
    tr: {"title":"Fraktal grafik","description":"Bir oluşturma kuralını farklı ölçeklerde yinelemek karmaşık biçimler üretir.","situation":"Aynı oluşturma kuralını farklı ölçeklerde tekrarlayınca bir manzara ortaya çıkıyor."}
  }],
  ["Özünəbənzərlik", {
    en: {"title":"Self-similarity","description":"A small part of a structure resembles the whole.","application":"A magnified branch resembles the entire tree.","situation":"A small part of a fern leaf repeats the structure of the whole leaf."},
    tr: {"title":"Kendine benzerlik","description":"Bir yapının küçük bir parçası bütününe benzer.","application":"Büyütülmüş bir dal ağacın tamamına benziyor.","situation":"Eğrelti otunun küçük bir parçası yaprağın tamamındaki yapıyı tekrarlıyor."}
  }],
  ["Təbiətdə fraktallar", {
    en: {"title":"Fractals in nature","description":"Branching patterns repeat at progressively smaller scales.","application":"You observe branching patterns repeated at smaller scales."},
    tr: {"title":"Doğadaki fraktallar","description":"Dallanma biçimleri giderek küçülen ölçeklerde tekrarlanır.","application":"Dallanma biçimlerinin daha küçük ölçeklerde tekrarlandığını gözlüyorsun."}
  }],
  ["Fraktal yaradıcısı", {
    en: {"title":"Fractal artist","description":"The course describes a creator combining art, science and invention."},
    tr: {"title":"Fraktal tasarımcısı","description":"Ders bu kişiyi sanat, bilim ve buluşları bir araya getiren bir yaratıcı olarak tanımlar."}
  }],
  ["Analoq səs", {
    en: {"title":"Analog sound","description":"The signal changes continuously with sound pressure.","application":"You examine a continuously varying audio signal.","situation":"Microphone voltage varies continuously with sound pressure."},
    tr: {"title":"Analog ses","description":"Sinyal, ses basıncıyla birlikte kesintisiz değişir.","application":"Sürekli değişen bir ses sinyalini inceliyorsun.","situation":"Mikrofonun çıkış gerilimi ses basıncıyla birlikte kesintisiz değişiyor."}
  }],
  ["Rəqəmsal səs", {
    en: {"title":"Digital sound","description":"A sequence of numerical measurements represents an audio signal.","application":"You represent sound as numbers for computer processing.","situation":"An editor reads speech from memory as a series of numerical measurements."},
    tr: {"title":"Dijital ses","description":"Bir ses sinyali ardışık sayısal ölçümlerle gösterilir.","application":"Bilgisayarda işlemek için sesi sayılarla gösteriyorsun.","situation":"Düzenleme yazılımı konuşmayı bellekten ardışık sayısal ölçümler olarak okuyor."}
  }],
  ["Seçmə tezliyi", {
    en: {"title":"Sampling rate","description":"The number of measurements taken each second is expressed in hertz.","application":"You change the number of measurements taken each second.","situation":"An engineer shortens the interval between measurements while keeping bits per sample constant.","misconception":"Samples per second measure frequency. Bits per sample determine precision."},
    tr: {"title":"Örnekleme frekansı","description":"Saniyede alınan ölçüm sayısı hertz cinsinden ifade edilir.","application":"Saniyede alınan ölçüm sayısını değiştiriyorsun.","situation":"Mühendis ölçüm başına bit sayısını değiştirmeden ölçümler arasındaki süreyi kısaltıyor.","misconception":"Saniyedeki örnek sayısı frekansı, örnek başına bit sayısı hassasiyeti belirler."}
  }],
  ["Səsin bit dərinliyi", {
    en: {"title":"Audio bit depth","description":"The number of binary digits per sample determines how many amplitude levels are available.","application":"You choose how many binary digits encode one audio sample.","situation":"The number of measurements per second stays fixed. You want more levels for each sample.","misconception":"Bit depth is measured in bits per sample. Hertz measures sampling frequency."},
    tr: {"title":"Ses bit derinliği","description":"Her ölçüm için ayrılan ikili basamak sayısı kaç genlik düzeyinin gösterilebileceğini belirler.","application":"Bir ses örneğini kaç ikili basamakla kodlayacağını seçiyorsun.","situation":"Saniyedeki ölçüm sayısı sabit. Her ölçümü daha fazla genlik düzeyiyle ifade etmek istiyorsun.","misconception":"Bit derinliği örnek başına bitle ölçülür. Hertz örnekleme frekansının birimidir."}
  }],
  ["CD keyfiyyətli səs", {
    en: {"title":"CD-quality audio","description":"Stereo audio uses 44,100 samples per second per channel and 16 bits per sample.","application":"You interpret the 44,100 Hz and 16-bit settings of a stereo track.","situation":"Each of two channels uses 44,100 samples per second and 16 bits per sample."},
    tr: {"title":"CD kalitesinde ses","description":"Stereo kayıtta kanal başına saniyede 44.100 örnek alınır ve her örnek 16 bitle kodlanır.","application":"Stereo kaydın 44.100 Hz ve 16 bit ayarlarını yorumluyorsun.","situation":"İki kanalın her birinde saniyede 44.100 örnek alınıyor ve her örneğe 16 bit ayrılıyor."}
  }],
  ["MP3 formatı", {
    en: {"title":"MP3 format","description":"Audio is encoded using MPEG Audio Layer III.","situation":"You save an uncompressed recording using MPEG Audio Layer III."},
    tr: {"title":"MP3 biçimi","description":"Ses, MPEG Audio Layer III standardıyla kodlanır.","situation":"Sıkıştırılmamış kaydı MPEG Audio Layer III standardıyla saklıyorsun."}
  }],
  ["Səsin sıxılması", {
    en: {"title":"Audio compression","description":"The amount of data needed to store or send a recording is reduced.","situation":"You reduce the data needed to send a podcast without shortening it."},
    tr: {"title":"Ses sıkıştırma","description":"Bir kaydı saklamak veya iletmek için gereken veri miktarı azaltılır.","situation":"Podcast süresini kısaltmadan iletilecek veri miktarını azaltıyorsun."}
  }],
  ["Optik diskdən oxuma", {
    en: {"title":"Optical disc reading","description":"A focusing and tracking system retrieves recorded information.","application":"You retrieve data using a focusing and tracking system."},
    tr: {"title":"Optik disk okuma","description":"Odaklama ve izleme sistemi kayıtlı veriyi alır.","application":"Odaklama ve izleme sistemiyle diskteki veriyi okuyorsun."}
  }],
  ["Səs axınının ötürülməsi", {
    en: {"title":"Audio streaming","description":"A network delivers a continuous sequence of audio data.","application":"You trace the path of audio data arriving over a network."},
    tr: {"title":"Ses akışı","description":"Ağ üzerinden kesintisiz bir ses verisi dizisi iletilir.","application":"Ağdan gelen ses verisinin izlediği yolu takip ediyorsun."}
  }],
  ["Video", {
    en: {"title":"Video","description":"A camera records moving images of real events.","application":"You capture a real event with a camera.","situation":"A camera operator records moving images of events in a square."},
    tr: {"title":"Video","description":"Kamera gerçek olayları hareketli görüntü olarak kaydeder.","application":"Gerçek bir olayı kamerayla kaydediyorsun.","situation":"Kameraman meydanda yaşananları hareketli görüntü olarak kaydediyor."}
  }],
  ["Animasiya", {
    en: {"title":"Animation","description":"Displaying separate pictures in sequence creates an illusion of motion.","application":"You show successive drawings to create motion.","situation":"Drawings on paper appear to move when shown in rapid succession."},
    tr: {"title":"Animasyon","description":"Ayrı görüntülerin art arda gösterilmesi hareket yanılsaması yaratır.","application":"Çizimleri peş peşe gösterip hareket oluşturuyorsun.","situation":"Kâğıttaki çizimler hızla peş peşe gösterilince hareket ediyormuş gibi görünüyor."}
  }],
  ["Rotoscoping", {
    en: {"title":"Rotoscoping","description":"Drawings follow movements captured on film.","application":"You base a drawing on an actor’s filmed movements."},
    tr: {"title":"Rotoskopi","description":"Çizimler filme alınmış hareketleri izleyerek oluşturulur.","application":"Çizim için oyuncunun filme alınmış hareketlerini temel alıyorsun."}
  }],
  ["Plastilin animasiyası", {
    en: {"title":"Clay animation","description":"A model is reshaped by hand between photographs.","application":"You reshape a figure by hand between photographs."},
    tr: {"title":"Kil animasyonu","description":"Fotoğraf çekimleri arasında modelin biçimi elle değiştirilir.","application":"Fotoğraf çekimleri arasında figürün biçimini elle değiştiriyorsun."}
  }],
  ["Qum animasiyası", {
    en: {"title":"Sand animation","description":"An artist rearranges grains on a surface to create moving images.","application":"You create motion by moving grains across a surface."},
    tr: {"title":"Kum animasyonu","description":"Sanatçı bir yüzeydeki tanecikleri hareket ettirerek görüntüler oluşturur.","application":"Yüzeydeki tanecikleri kaydırarak hareket oluşturuyorsun."}
  }],
  ["Kadr-kadr animasiyası", {
    en: {"title":"Frame-by-frame animation","description":"The artist draws each successive pose separately.","application":"You save each moment of movement as a separate drawing.","situation":"An artist draws every pose individually without automatic interpolation."},
    tr: {"title":"Kare kare animasyon","description":"Sanatçı ardışık her pozu ayrı ayrı çizer.","application":"Hareketin her anını ayrı bir çizim olarak kaydediyorsun.","situation":"Sanatçı ara konumları yazılıma hesaplatmadan her pozu tek tek çiziyor."}
  }],
  ["Transformasiya animasiyası", {
    en: {"title":"Tweening","description":"Software calculates intermediate poses between specified start and end states.","application":"You specify start and end poses and let software fill the gaps.","situation":"Only the first and last positions of a ball are set. Software generates the rest."},
    tr: {"title":"Ara kare oluşturma","description":"Yazılım başlangıç ve bitiş durumları arasındaki konumları hesaplar.","application":"İlk ve son pozu belirleyip aradaki hareketi yazılıma hesaplatıyorsun.","situation":"Topun yalnızca ilk ve son konumu belirleniyor. Diğer konumları yazılım oluşturuyor."}
  }],
  ["3D animasiya", {
    en: {"title":"3D animation","description":"A spatial model moves along a defined path over time.","situation":"A car model in space is given a path and a duration in frames."},
    tr: {"title":"3B animasyon","description":"Üç boyutlu bir model belirlenen yol boyunca zaman içinde hareket eder.","situation":"Uzaydaki otomobil modeline bir yol ve kare cinsinden hareket süresi veriliyor."}
  }],
  ["Prosedur animasiyası", {
    en: {"title":"Procedural animation","description":"A computer calculates movement by applying a set of rules.","application":"You define motion with rules a computer evaluates."},
    tr: {"title":"Prosedürel animasyon","description":"Bilgisayar bir dizi kuralı uygulayarak hareketi hesaplar.","application":"Hareketi bilgisayarın uyguladığı kurallarla tanımlıyorsun."}
  }],
  ["Proqramlaşdırıla bilən animasiya", {
    en: {"title":"Programmed animation","description":"All object movements are specified through computer code."},
    tr: {"title":"Programlanmış animasyon","description":"Nesnelerin tüm hareketleri bilgisayar koduyla belirlenir."}
  }],
  ["Videokart", {
    en: {"title":"Graphics card","description":"A hardware adapter prepares images for a monitor.","application":"You choose the hardware that prepares an image for a monitor.","situation":"A technician installs a display adapter with its own memory, controller and converter."},
    tr: {"title":"Ekran kartı","description":"Monitöre gönderilecek görüntüleri hazırlayan donanım birimidir.","application":"Monitöre gönderilecek görüntüyü hazırlayan donanımı seçiyorsun.","situation":"Teknisyen kendi belleği, denetleyicisi ve dönüştürücüsü olan bir görüntü adaptörü takıyor."}
  }],
  ["Video yaddaşı", {
    en: {"title":"Video memory","description":"Storage on the adapter holds pixel values for a frame.","situation":"The adapter lacks space to store all pixel values for one frame."},
    tr: {"title":"Video belleği","description":"Kart üzerindeki depolama alanı bir karenin piksel değerlerini tutar.","situation":"Adaptörde bir karenin tüm piksel değerlerini saklayacak alan yok."}
  }],
  ["Videokontroller", {
    en: {"title":"Video controller","description":"A component builds the display from memory and handles processor requests.","situation":"You test the component that builds images from memory and handles processor requests."},
    tr: {"title":"Video denetleyicisi","description":"Bellekteki verilerden görüntü oluşturan ve işlemci isteklerini yöneten birimdir.","situation":"Bellekten görüntü oluşturan ve işlemci isteklerini karşılayan birimi sınayacaksın."}
  }],
  ["RAMDAC", {
    en: {"title":"RAMDAC","description":"A converter turns digital color values into an analog output signal.","situation":"You need a component that converts digital colors into an analog signal for a monitor."},
    tr: {"title":"RAMDAC","description":"Sayısal renk değerlerini analog çıkış sinyaline dönüştüren birimdir.","situation":"Sayısal renk değerlerini monitör için analog sinyale dönüştüren bir birim gerekiyor."}
  }],
  ["Video DYQ", {
    en: {"title":"Video ROM","description":"Nonvolatile storage holds the adapter’s BIOS, screen fonts and tables."},
    tr: {"title":"Video ROM","description":"Kalıcı bellek kartın BIOS yazılımını, ekran yazı tiplerini ve tablolarını saklar."}
  }],
  ["Məlumat şininin tezliyi", {
    en: {"title":"Data bus frequency","description":"The clock rate influences transfer speed between processors.","application":"You look for a clock setting that affects transfers between processors."},
    tr: {"title":"Veri yolu frekansı","description":"Saat hızı işlemciler arasındaki aktarım hızını etkiler.","application":"İşlemciler arasındaki aktarımı etkileyen saat ayarını arıyorsun."}
  }],
  ["Rəqəmsal video", {
    en: {"title":"Digital video","description":"Moving pictures are stored as numerically represented frames.","situation":"A computer stores footage as numerically represented frames."},
    tr: {"title":"Dijital video","description":"Hareketli görüntüler sayılarla ifade edilen kareler hâlinde saklanır.","situation":"Bilgisayar çekimi sayılarla temsil edilen kareler olarak saklıyor."}
  }],
  ["AVI formatı", {
    en: {"title":"AVI format","description":"Microsoft developed this video format in the early 1990s.","situation":"An archive contains files in a format developed for Microsoft Video in the early 1990s."},
    tr: {"title":"AVI biçimi","description":"Microsoft bu video biçimini 1990’ların başında geliştirdi.","situation":"Arşivde Microsoft Video için 1990’ların başında geliştirilen biçimde dosyalar bulunuyor."}
  }],
  ["WMV formatı", {
    en: {"title":"WMV format","description":"A Windows Media video format can also appear in an ASF container.","situation":"An archivist identifies a Windows Media video format also found in .asf files."},
    tr: {"title":"WMV biçimi","description":"Windows Media ailesindeki bu video biçimi ASF kapsayıcısında da bulunabilir.","situation":"Arşivci .asf dosyalarında da bulunan bir Windows Media video biçimini tanımlıyor."}
  }],
  ["MPEG", {
    en: {"title":"MPEG","description":"An expert group develops common audio and video coding standards."},
    tr: {"title":"MPEG","description":"Ses ve video kodlama için ortak standartlar geliştiren uzman grubudur."}
  }],
  ["MPEG I", {
    en: {"title":"MPEG I","description":"An early 1990s standard for synchronized video with moderate compression."},
    tr: {"title":"MPEG I","description":"1990’ların başında eşzamanlı video ve orta düzeyde sıkıştırma için geliştirilen standarttır."}
  }],
  ["MPEG II", {
    en: {"title":"MPEG II","description":"The course associates this standard with DVD-Video discs."},
    tr: {"title":"MPEG II","description":"Ders bu standardı DVD-Video diskleriyle ilişkilendirir."}
  }],
  ["MPEG III", {
    en: {"title":"MPEG III","description":"A proposal for high-definition television was incorporated into MPEG II."},
    tr: {"title":"MPEG III","description":"Yüksek çözünürlüklü televizyona yönelik öneri MPEG II kapsamına alındı."}
  }],
  ["MPEG IV", {
    en: {"title":"MPEG IV","description":"The course highlights distributing films over the internet."},
    tr: {"title":"MPEG IV","description":"Derste filmlerin internet üzerinden dağıtılması öne çıkarılır."}
  }],
  ["Videonun emalı", {
    en: {"title":"Video processing","description":"Editing changes colors or removes unwanted details from frames.","application":"You remove unwanted details and change colors in frames.","situation":"An editor corrects color balance and removes stray objects from a few frames."},
    tr: {"title":"Video işleme","description":"Düzenleme sırasında renkler değiştirilir veya karelerden gereksiz ayrıntılar silinir.","application":"Karelerden gereksiz ayrıntıları silip renkleri değiştiriyorsun.","situation":"Kurgu uzmanı renk dengesini düzeltiyor ve birkaç kareden gereksiz nesneleri siliyor."}
  }],
  ["Qeyri-xətti video montaj", {
    en: {"title":"Nonlinear video editing","description":"Any scene can be edited independently of earlier scenes.","application":"You edit the last scene without touching the first."},
    tr: {"title":"Doğrusal olmayan video kurgusu","description":"Herhangi bir sahne önceki sahnelerden bağımsız düzenlenebilir.","application":"İlk sahneye dokunmadan son sahneyi düzenliyorsun."}
  }],
  ["Hipermətn", {
    en: {"title":"Hypertext","description":"Links let readers choose their own path between passages.","application":"Readers choose their own route through passages.","situation":"Entries in an online dictionary reference one another without a fixed reading order."},
    tr: {"title":"Hiper metin","description":"Bağlantılar okurun metin parçaları arasında kendi yolunu seçmesini sağlar.","application":"Okurlar metin parçaları arasında kendi yollarını seçiyor.","situation":"Çevrimiçi sözlük maddeleri birbirine gönderme yapıyor. Sabit bir okuma sırası yok."}
  }],
  ["Hiperkeçid", {
    en: {"title":"Hyperlink","description":"An active reference leads to a target in the same document or another resource.","application":"You make a heading jump to another section of the document.","situation":"Tapping a highlighted word opens its dictionary entry. Identify what makes this jump possible.","misconception":"A link can also lead to another passage in the same document."},
    tr: {"title":"Köprü","description":"Etkin bir başvuru aynı belgedeki bir konuma veya başka bir kaynağa götürür.","application":"Başlığa tıklanınca belgenin başka bir bölümünün açılmasını sağlıyorsun.","situation":"Vurgulanan sözcüğe dokununca sözlük maddesi açılıyor. Bu geçişi sağlayan öğeyi belirle.","misconception":"Bağlantı aynı belgenin başka bir bölümüne de götürebilir."}
  }],
  ["Hipermediya", {
    en: {"title":"Hypermedia","description":"Links connect text, video and sound recordings.","application":"References connect text, video and recordings.","situation":"A museum catalog links an exhibit to a video interview and then to an audio archive."},
    tr: {"title":"Hiper medya","description":"Bağlantılar metin, video ve ses kayıtlarını birbirine bağlar.","application":"Bağlantılar metni, videoyu ve ses kayıtlarını birleştiriyor.","situation":"Müze kataloğundaki bağlantılar bir eserden video röportaja, oradan ses arşivine götürüyor."}
  }],
  ["Adaptiv hipermediya", {
    en: {"title":"Adaptive hypermedia","description":"The system adjusts presentation or navigation to a user’s knowledge and goals.","application":"The presentation changes with the learner’s knowledge and goal.","situation":"An online course recommends different links to readers with different prior knowledge."},
    tr: {"title":"Uyarlanabilir hiper medya","description":"Sistem sunumu veya gezinme yolunu kullanıcının bilgisine ve hedeflerine göre uyarlar.","application":"Sunum öğrencinin bilgisine ve hedefine göre değişiyor.","situation":"Çevrimiçi ders ön bilgileri farklı okurlara farklı bağlantılar öneriyor."}
  }],
  ["Adobe Photoshop", {
    en: {"title":"Adobe Photoshop","description":"A raster image editor is used for tasks such as retouching photos.","situation":"A designer retouches a photo for a talk in Adobe’s raster editor."},
    tr: {"title":"Adobe Photoshop","description":"Fotoğraf rötuşu gibi işlemlerde kullanılan raster görüntü düzenleyicidir.","situation":"Tasarımcı sunu fotoğrafına Adobe’nin raster düzenleyicisinde rötuş yapıyor."}
  }],
  ["Photoshop menyusu", {
    en: {"title":"Photoshop menu","description":"Groups of commands provide access to operations such as opening and saving files.","situation":"You use grouped commands at the top of the editor to open and save a file."},
    tr: {"title":"Photoshop menüsü","description":"Komut grupları dosya açma ve kaydetme gibi işlemlere erişim sağlar.","situation":"Dosya açıp kaydetmek için düzenleyicinin üst kısmındaki komut gruplarını kullanıyorsun."}
  }],
  ["Nəzarət paneli", {
    en: {"title":"Options bar","description":"The settings shown here depend on the selected tool.","situation":"After selecting a brush you look for the area displaying its settings."},
    tr: {"title":"Seçenekler çubuğu","description":"Burada gösterilen ayarlar seçili araca göre değişir.","situation":"Fırçayı seçtikten sonra ayarlarının gösterildiği alanı arıyorsun."}
  }],
  ["Photoshop sənəd pəncərəsi", {
    en: {"title":"Photoshop document window","description":"The editor displays an open picture in this area.","application":"You find the window displaying the photo you opened."},
    tr: {"title":"Photoshop belge penceresi","description":"Düzenleyici açılan resmi bu alanda gösterir.","application":"Açtığın fotoğrafın göründüğü pencereyi buluyorsun."}
  }],
  ["Qradient", {
    en: {"title":"Gradient","description":"One color changes gradually into another.","application":"You create a smooth change of color in the background.","situation":"You paint a sky that changes smoothly from dark blue to pale blue."},
    tr: {"title":"Degrade","description":"Bir renkten diğerine kademeli bir geçiş oluşur.","application":"Arka planda yumuşak bir renk geçişi oluşturuyorsun.","situation":"Gökyüzünü koyu maviden açık maviye yumuşak geçişlerle boyuyorsun."}
  }],
  ["Ön və arxa fon rəngləri", {
    en: {"title":"Foreground and background colors","description":"Two swatches control the active drawing and background colors.","situation":"You swap the two color swatches for the brush and background."},
    tr: {"title":"Ön plan ve arka plan renkleri","description":"İki renk kutusu çizim ve zemin için kullanılacak renkleri belirler.","situation":"Fırça ve zemin için kullanılan iki renk kutusunun yerini değiştiriyorsun."}
  }],
  ["Qradient redaktoru", {
    en: {"title":"Gradient editor","description":"A tool lets you set color stops and name a transition.","situation":"You add a color stop and give the resulting transition a name."},
    tr: {"title":"Degrade düzenleyicisi","description":"Renk duraklarını ayarlamaya ve geçişi adlandırmaya yarayan araçtır.","situation":"Bir ara renk durağı ekleyip oluşan geçişe ad veriyorsun."}
  }],
  ["Rəngin şəffaflığı", {
    en: {"title":"Color transparency","description":"Opacity controls determine how much of the layer below remains visible.","application":"You move the upper stops to adjust visibility."},
    tr: {"title":"Renk saydamlığı","description":"Opaklık ayarları alttaki katmanın ne kadar görüneceğini belirler.","application":"Görünürlüğü ayarlamak için üstteki durakları kaydırıyorsun."}
  }],
  ["Slayd təqdimatı", {
    en: {"title":"Slide presentation","description":"A sequence of screen pages combines text and illustrations for a talk.","application":"You deliver a lecture using a sequence of screen pages.","situation":"You prepare a conference talk as a sequence of screens with text and illustrations."},
    tr: {"title":"Slayt sunusu","description":"Konuşmayı destekleyen ekran sayfalarında metin ve görseller bir araya gelir.","application":"Dersi peş peşe gelen ekran sayfalarıyla anlatıyorsun.","situation":"Konferans konuşmanı metin ve görseller içeren ardışık ekranlar hâlinde hazırlıyorsun."}
  }],
  ["Struktur rejimi", {
    en: {"title":"Outline view","description":"Titles and body text from the whole presentation appear together.","situation":"You read all the titles and body text together to check your talk."},
    tr: {"title":"Anahat görünümü","description":"Sununun tüm başlık ve metinleri bir arada gösterilir.","situation":"Konuşmanı kontrol etmek için tüm başlık ve metinleri bir arada okuyorsun."}
  }],
  ["Slaydların nizamlanması", {
    en: {"title":"Slide sorter","description":"Thumbnails let you review and rearrange a presentation.","application":"You want all page thumbnails side by side.","situation":"You view the presentation as thumbnails and drag the last page to the front."},
    tr: {"title":"Slayt sıralayıcısı","description":"Küçük resimler sunuyu gözden geçirip yeniden sıralamayı sağlar.","application":"Tüm sayfaların küçük resimlerini yan yana görmek istiyorsun.","situation":"Sunuyu küçük resimler hâlinde görüp son sayfayı başa sürüklüyorsun."}
  }],
  ["Adi rejim", {
    en: {"title":"Normal view","description":"The editing workspace combines slide, outline and notes areas."},
    tr: {"title":"Normal görünüm","description":"Düzenleme alanında slayt, anahat ve notlar bir arada bulunur."}
  }],
  ["Slayd nümayişi", {
    en: {"title":"Slide show","description":"A finished presentation runs full screen for the audience.","situation":"You start the finished presentation in full screen for an audience."},
    tr: {"title":"Slayt gösterisi","description":"Hazır sunu izleyicilere tam ekran gösterilir.","situation":"Hazır sunuyu izleyiciler için tam ekran başlatıyorsun."}
  }],
  ["Yeni slaydın əlavə edilməsi", {
    en: {"title":"Inserting a slide","description":"A new page is added to a presentation.","application":"You insert a blank page into a presentation."},
    tr: {"title":"Slayt ekleme","description":"Sunuya yeni bir sayfa yerleştirilir.","application":"Sunuya boş bir sayfa ekliyorsun."}
  }],
  ["Slayd nümunəsi", {
    en: {"title":"Slide master","description":"A shared template controls the look of multiple slides.","application":"You place an image on the shared presentation template."},
    tr: {"title":"Asıl slayt","description":"Ortak bir şablon birden çok sayfanın tasarımını belirler.","application":"Ortak sunu şablonuna bir resim yerleştiriyorsun."}
  }],
  ["Slaydlararası keçid", {
    en: {"title":"Links between slides","description":"An active reference jumps to another page of the presentation.","application":"A button takes you back to the previous page."},
    tr: {"title":"Slaytlar arası bağlantı","description":"Etkin bir bağlantı sununun başka bir sayfasına götürür.","application":"Bir düğmeyle önceki sayfaya dönüyorsun."}
  }],
  ["Avtofiqurlar", {
    en: {"title":"AutoShapes","description":"A gallery offers ready-made geometric forms and arrows.","application":"You select an arrow from a gallery of geometric forms."},
    tr: {"title":"Otomatik şekiller","description":"Galeriden hazır geometrik biçimler ve oklar seçilebilir.","application":"Geometrik biçimler galerisinden bir yön oku seçiyorsun."}
  }],
  ["WAV formatı", {
    en: {"title":"WAV format","description":"The example stores uncompressed Waveform audio.","situation":"An editor opens an uncompressed Waveform audio file."},
    tr: {"title":"WAV biçimi","description":"Örnekte sıkıştırılmamış Waveform ses verisi saklanır.","situation":"Kurgu uzmanı sıkıştırılmamış bir Waveform ses dosyası açıyor."}
  }],
  ["MIDI faylı", {
    en: {"title":"MIDI file","description":"A sequence of instructions tells a synthesizer which notes to play.","application":"You store synthesizer commands instead of recording sound waves.","misconception":"MIDI stores performance instructions. A waveform records the sound itself."},
    tr: {"title":"MIDI dosyası","description":"Bir komut dizisi sentezleyiciye hangi notaları çalacağını bildirir.","application":"Ses dalgaları yerine sentezleyici komutlarını kaydediyorsun.","misconception":"MIDI icra komutlarını saklar. Dalga biçimi kaydı sesin kendisini temsil eder."}
  }],
  ["Slayda səs əlavə etmək", {
    en: {"title":"Adding audio to a slide","description":"A sound effect can play when a presentation page appears.","situation":"You set applause to play when the opening page appears."},
    tr: {"title":"Slayda ses ekleme","description":"Sunu sayfası açıldığında bir ses efekti çalınabilir.","situation":"Açılış sayfası görününce alkış efekti çalmasını ayarlıyorsun."}
  }],
  ["MS Visio", {
    en: {"title":"MS Visio","description":"Microsoft’s two-dimensional design tool creates process diagrams.","situation":"An engineer draws a process diagram in Microsoft’s two-dimensional design program."},
    tr: {"title":"MS Visio","description":"Microsoft’un iki boyutlu tasarım aracıyla süreç şemaları hazırlanır.","situation":"Mühendis Microsoft’un iki boyutlu tasarım programında süreç şeması çiziyor."}
  }],
  ["Visio idarəetmə paneli", {
    en: {"title":"Visio control panel","description":"Menus group graphical operations and system commands.","situation":"You find the menus for drawing operations and system commands in a diagram editor."},
    tr: {"title":"Visio denetim paneli","description":"Menüler grafik işlemlerini ve sistem komutlarını gruplandırır.","situation":"Şema düzenleyicisinde çizim işlemlerinin ve sistem komutlarının menülerini buluyorsun."}
  }],
  ["Visio piktoqramları", {
    en: {"title":"Visio icons","description":"Small graphical buttons activate drawing commands.","application":"You click a symbol to draw a line or circle."},
    tr: {"title":"Visio simgeleri","description":"Küçük görsel düğmeler çizim komutlarını etkinleştirir.","application":"Çizgi veya çember çizmek için bir simgeye tıklıyorsun."}
  }],
  ["Visio işçi sahəsi", {
    en: {"title":"Visio drawing area","description":"Shapes are placed and connected on this part of the document.","situation":"You connect shapes in the part of the document used for drawing."},
    tr: {"title":"Visio çizim alanı","description":"Belgenin bu bölümüne şekiller yerleştirilip birbirine bağlanır.","situation":"Belgenin çizim yapılan bölümünde şekilleri birbirine bağlıyorsun."}
  }],
  ["Hazır təsvir formaları", {
    en: {"title":"Predefined shapes","description":"A library provides reusable symbols for diagrams.","application":"You assemble a diagram from library symbols.","situation":"You drag standard network symbols from a library onto a diagram."},
    tr: {"title":"Hazır şekiller","description":"Kitaplıkta şemalar için yeniden kullanılabilen simgeler bulunur.","application":"Kitaplıktaki simgelerle bir şema oluşturuyorsun.","situation":"Standart ağ simgelerini kitaplıktan sürükleyerek şemaya yerleştiriyorsun."}
  }],
]);

// Original headings disambiguate sections with repeated numbers.
export const lectures = new Map([
  ["Mühazirə 1. Fənninin məqsədi, əsas anlayışlar. Multimediya texnologiyalarının inkişaf tarixi və mərhələləri",
    {en:"Lecture 1. Course objectives, basic concepts and the history of multimedia technology",tr:"Ders 1. Dersin amacı, temel kavramlar ve multimedya teknolojilerinin tarihçesi"}],
  ["1.1.Multimediya texnologiyaları anlayışı",
    {en:"1.1 Introduction to multimedia technology",tr:"1.1 Multimedya teknolojilerine giriş"}],
  ["1.2.Multimediya texnologiyalarının inkişaf tarixi",
    {en:"1.2 History of multimedia technology",tr:"1.2 Multimedya teknolojilerinin tarihçesi"}],
  ["1.3.MT-nin inkişaf mərhələləri",
    {en:"1.3 Stages of multimedia development",tr:"1.3 Multimedyanın gelişim aşamaları"}],
  ["Mühazirə 2. Multimediya məhsulu, prinsipləri, məqsədləri. Multimedia əlavələrinin istifadə etdiyi sahələr. Multimediyanın imkanları",
    {en:"Lecture 2. Multimedia products, principles, goals, applications and capabilities",tr:"Ders 2. Multimedya ürünleri, ilkeleri, amaçları, kullanım alanları ve olanakları"}],
  ["2.1 Multimediya məhsulu",
    {en:"2.1 Multimedia products",tr:"2.1 Multimedya ürünleri"}],
  ["2.2 Multimediyanın prinsipləri, məqsədləri",
    {en:"2.2 Multimedia principles and goals",tr:"2.2 Multimedyanın ilkeleri ve amaçları"}],
  ["2.3.Multimediya əlavələrinin istifadə etdiyi sahələr",
    {en:"2.3 Applications of multimedia",tr:"2.3 Multimedyanın kullanım alanları"}],
  ["2.4.Multimediyanın imkanları",
    {en:"2.4 Multimedia capabilities",tr:"2.4 Multimedyanın sunduğu olanaklar"}],
  ["Muhazirə 3. Multimediya texnologiyalarının əsas alətlərinin arxitekturası",
    {en:"Lecture 3. Architecture of core multimedia tools",tr:"Ders 3. Temel multimedya araçlarının mimarisi"}],
  ["Mühazirə 4. MT-in texniki təminatının əsas alətləri, onların növləri, vəzifələri",
    {en:"Lecture 4. Multimedia hardware, types and functions",tr:"Ders 4. Multimedya donanımları, türleri ve işlevleri"}],
  ["Mühazirə 5. MT-in proqram təminatının ümumi quruluşu",
    {en:"Lecture 5. Structure of multimedia software",tr:"Ders 5. Multimedya yazılımlarının genel yapısı"}],
  ["Mühazirə 6. Multimediyanın aparat-proqram vəsaitləri. Görüntünün yaradılması və emal edilməsi vəsaitləri",
    {en:"Lecture 6. Multimedia hardware and software for creating and processing images",tr:"Ders 6. Görüntü oluşturma ve işleme için multimedya donanımları ve yazılımları"}],
  ["6.1. Multimediyanın aparat-proqram vəsaitləri",
    {en:"6.1 Multimedia hardware and software",tr:"6.1 Multimedya donanımları ve yazılımları"}],
  ["6.2. Görüntünün yaradılması və emal edilməsi vəsaitələri",
    {en:"6.2 Tools for creating and processing images",tr:"6.2 Görüntü oluşturma ve işleme araçları"}],
  ["6.3.Rəqəmsal kameralar və onların sinfi",
    {en:"6.3 Types of digital cameras",tr:"6.3 Dijital kamera türleri"}],
  ["6.4 Skaner. CCD-matrisli və CİS matrisli skanerlər",
    {en:"6.4 Scanners with CCD and CIS sensors",tr:"6.4 CCD ve CIS sensörlü tarayıcılar"}],
  ["6.5. Skaner qrupları",
    {en:"6.5 Types of scanners",tr:"6.5 Tarayıcı türleri"}],
  ["Mühazirə 7. Multimediyanın aparat-proqram vəsaitləri: diqitayzer, screenşotlar (ekran görüntüləri), şəkillərin redaktəsi, şəkil redaktəsinin növləri və məqsədləri",
    {en:"Lecture 7. Digitizers, screenshots and image editing",tr:"Ders 7. Sayısallaştırıcılar, ekran görüntüleri ve görüntü düzenleme"}],
  ["7.1.Diqitayzer",
    {en:"7.1 Digitizers",tr:"7.1 Sayısallaştırıcılar"}],
  ["7.2.Screenshot-lar",
    {en:"7.2 Screenshots",tr:"7.2 Ekran görüntüleri"}],
  ["7.3.Şəkillərin redaktəsi",
    {en:"7.3 Image editing",tr:"7.3 Görüntü düzenleme"}],
  ["7.4.Şəkil redaktəsinin növləri və məqsədləri",
    {en:"7.4 Types and purposes of image editing",tr:"7.4 Görüntü düzenleme türleri ve amaçları"}],
  ["Mühazirə 8. Multimediyanın aparat-proqram vasitələri: səs yazma və reproduksiya vasitələri, məlumat daşıyıcıları, manipulyatorlar, virtual reallıq vasitələri",
    {en:"Lecture 8. Audio recording and playback, storage media, controllers and virtual reality",tr:"Ders 8. Ses kaydı ve oynatma, depolama ortamları, denetleyiciler ve sanal gerçeklik"}],
  ["8.1. Səs yazma və reproduksiya vasitələri",
    {en:"8.1 Audio recording and playback devices",tr:"8.1 Ses kayıt ve oynatma aygıtları"}],
  ["8.2. Məlumat daşıyıcıları",
    {en:"8.2 Storage media",tr:"8.2 Depolama ortamları"}],
  ["8.3. Manipulyatorlar",
    {en:"8.3 Controllers",tr:"8.3 Denetleyiciler"}],
  ["8.4. Virtual reallıq vasitələri",
    {en:"8.4 Virtual reality devices",tr:"8.4 Sanal gerçeklik aygıtları"}],
  ["Mühazirə 9. Multimediyanın proqram vəsaitləri. Səs yazıları ilə işləmək üçün əsas proqram kateqoriyaları",
    {en:"Lecture 9. Multimedia software and tools for working with audio",tr:"Ders 9. Multimedya yazılımları ve ses işleme araçları"}],
  ["9.1. Multimediyanın proqram vəsaitləri",
    {en:"9.1 Multimedia software",tr:"9.1 Multimedya yazılımları"}],
  ["9.2.Səs yazıları ilə işləmək üçün əsas proqram kateqoriyaları",
    {en:"9.2 Types of audio software",tr:"9.2 Ses yazılımı türleri"}],
  ["Mühazirə 10. Kompüter qrafikası. Rastr qrafikası",
    {en:"Lecture 10. Computer graphics and raster graphics",tr:"Ders 10. Bilgisayar grafikleri ve raster grafikler"}],
  ["10.1. Kompüter qrafikası",
    {en:"10.1 Computer graphics",tr:"10.1 Bilgisayar grafikleri"}],
  ["10.2 Rastr qrafikası",
    {en:"10.2 Raster graphics",tr:"10.2 Raster grafikler"}],
  ["10.3 Rastr təsvirlərin rejimləri",
    {en:"10.3 Raster image modes",tr:"10.3 Raster görüntü modları"}],
  ["Mühazirə 11. Vektor və fraktal qrafikalar",
    {en:"Lecture 11. Vector and fractal graphics",tr:"Ders 11. Vektör ve fraktal grafikler"}],
  ["11.1 Vektor qrafikası",
    {en:"11.1 Vector graphics",tr:"11.1 Vektör grafikleri"}],
  ["11.2.Vektor qrafikasının üstünlükləri",
    {en:"11.2 Advantages of vector graphics",tr:"11.2 Vektör grafiklerinin avantajları"}],
  ["11.3.Vektor qrafikasının mənfi cəhətləri",
    {en:"11.3 Limitations of vector graphics",tr:"11.3 Vektör grafiklerinin sınırlamaları"}],
  ["11.4 Fraktal qrafika",
    {en:"11.4 Fractal graphics",tr:"11.4 Fraktal grafikler"}],
  ["Mühazirə 12. Akustik media mühiti: rəqəmsal səs yazısı, audio yazı formatları, səsin səsləndirilməsi",
    {en:"Lecture 12. Digital audio recording, formats and playback",tr:"Ders 12. Dijital ses kaydı, ses biçimleri ve oynatma"}],
  ["12.1 Rəqəmsal səs yazısı",
    {en:"12.1 Digital audio recording",tr:"12.1 Dijital ses kaydı"}],
  ["12.2 Audio yazı formatları",
    {en:"12.2 Audio formats",tr:"12.2 Ses biçimleri"}],
  ["12.3 Səsin səsləndirilməsi",
    {en:"12.3 Audio playback",tr:"12.3 Ses oynatma"}],
  ["Mühazirə 13. Multimediyanın video mühiti. Animasiya Animasiyanın yaradılmasının əsas texnologiyaları. Video Video formatları. Videonun emalı",
    {en:"Lecture 13. Video and animation techniques, formats and processing",tr:"Ders 13. Video ve animasyon teknikleri, biçimleri ve işleme"}],
  ["13.1Multimediyanın video mühiti",
    {en:"13.1 Video in multimedia",tr:"13.1 Multimedyada video"}],
  ["13.2. Animasiya. Animasiyanın yaradılmasının əsas texnologiyaları",
    {en:"13.2 Animation techniques",tr:"13.2 Animasyon teknikleri"}],
  ["13.3. Kompüter animasiyası",
    {en:"13.3 Computer animation",tr:"13.3 Bilgisayar animasyonu"}],
  ["13.4. İki ölçülü (2D qrafik) animasiya və Üçölçülü (3D qrafik) animasiyası",
    {en:"13.4 2D and 3D animation",tr:"13.4 İki ve üç boyutlu animasyon"}],
  ["13.5. Video alt sistemi",
    {en:"13.5 Video subsystem",tr:"13.5 Video alt sistemi"}],
  ["13.6. Videokartın işləmə prinsipi",
    {en:"13.6 How graphics cards work",tr:"13.6 Ekran kartının çalışma ilkeleri"}],
  ["13.4. Video formatları",
    {en:"13.4 Video formats",tr:"13.4 Video biçimleri"}],
  ["13.5. Videonun emalı",
    {en:"13.5 Video processing",tr:"13.5 Video işleme"}],
  ["Mühazirə 14.Hipermətn texnologiyası, hipermediya, adaptiv hipermediya",
    {en:"Lecture 14. Hypertext, hypermedia and adaptive hypermedia",tr:"Ders 14. Hiper metin, hiper ortam ve uyarlanabilir hiper ortam"}],
  ["Mühazirə 15. PhotoShop sisteminin quruluşu və interfeysin proqram prosedurları",
    {en:"Lecture 15. Photoshop structure and interface",tr:"Ders 15. Photoshop’un yapısı ve arayüzü"}],
  ["15.1. Adobe Photoshop sisteminin inkişafı",
    {en:"15.1 Development of Adobe Photoshop",tr:"15.1 Adobe Photoshop’un gelişimi"}],
  ["15.2. Adobe Photoshop-da Menyu",
    {en:"15.2 Menus in Adobe Photoshop",tr:"15.2 Adobe Photoshop menüleri"}],
  ["15.3. Photoshop-da Nəzarət paneli, alətlər paneli",
    {en:"15.3 Photoshop control panel and toolbar",tr:"15.3 Photoshop denetim paneli ve araç çubuğu"}],
  ["15.4. Photoshop-da pəncərələr",
    {en:"15.4 Windows in Photoshop",tr:"15.4 Photoshop pencereleri"}],
  ["Mühazirə 16. MS Power Point sistemində multimediya təyinatlı proqram funksiyaları",
    {en:"Lecture 16. Multimedia features in Microsoft PowerPoint",tr:"Ders 16. Microsoft PowerPoint’te multimedya özellikleri"}],
  ["16.1. MS Power Point sisteminin təyinatı",
    {en:"16.1 Purpose of Microsoft PowerPoint",tr:"16.1 Microsoft PowerPoint’in kullanım amacı"}],
  ["16.2. Power Point-də səsli və video parçalarını özündə saxlayan təqdimatların hazırlanması",
    {en:"16.2 Creating presentations with audio and video in PowerPoint",tr:"16.2 PowerPoint’te ses ve video içeren sunumlar hazırlama"}],
  ["Mühazirə 17. MS Visio sistemi əsasında KQ və MM əməliyyatlarının tətbiqi",
    {en:"Lecture 17. Computer graphics and multimedia in Microsoft Visio",tr:"Ders 17. Microsoft Visio’da bilgisayar grafikleri ve multimedya"}],
  ["17.1 MS Visio sisteminin ümumi quruluşu",
    {en:"17.1 Overview of Microsoft Visio",tr:"17.1 Microsoft Visio’nun genel yapısı"}],
  ["17.2. MS Visio sistemi əsasında KQ və MM əməliyyatların tətbiqi",
    {en:"17.2 Working with graphics and multimedia in Microsoft Visio",tr:"17.2 Microsoft Visio’da grafiklerle ve multimedya ile çalışma"}],
]);
