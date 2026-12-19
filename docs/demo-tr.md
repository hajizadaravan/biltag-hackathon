# EŞİT · Jüri Demo Senaryosu (180 Saniye)

> **Açılış sorusu:** “Aynı puanı alan iki öğrenciye neden aynı dersi veriyoruz?”

*(Organizatörün süresi 180 saniyeden kısaysa 2. profildeki mağaza adımını özetleyip doğrudan yeni kontrol sorusuna geçin. Önceki deneme parametreleri kullanıldıysa başlamadan yeni profil açın.)*

## Ön Hazırlık (Sunumdan Önce)

- Uygulamayı `http://127.0.0.1:3000` adresinde açın.
- Önceki testlerden kalan profiller varsa iki **taze profil** açmaya hazır olun (`Deniz` ve `Ece`).

## Canlı Akış (Toplam: 180 sn)

### 1. Giriş ve Problem (0:00–0:20 · 20 sn)
- Açılış sorusunu söyleyin: **“Aynı puanı alan iki öğrenciye neden aynı dersi veriyoruz?”**
- EŞİT’in aynı hatadan sonra öğrencinin nasıl öğrendiğine bakarak yolu anlık olarak dallandırdığını vurgulayın.

### 2. Birinci Taze Profil · `Deniz` (0:20–0:55 · 35 sn)
- `Deniz` adıyla yeni bir profil oluşturun, **LGS matematik → Yüzdeler** yolunu açın.
- İlk soruda (`%25` indirim, `180 TL`) yanlış cevap olarak **`225`** girin → sade dilli ikinci soru açılır.
- İkinci soruda (`%20` indirim, `160 TL`) doğru cevap olarak **`200`** girin.
- **Göster:** Mor durum (**“Biçime göre değişti”**) ve öğrencinin sade metinde çözdüğü için yönlendirildiği uygun sonraki alıştırmayı gösterin.

### 3. İkinci Taze Profil · `Ece` ve Mağaza (0:55–2:05 · 70 sn)
- Çıkış yapıp `Ece` adıyla ikinci taze profili oluşturun.
- İlk soruda **`225`**, sade dilli ikinci soruda **`190`** girin.
- **Göster:** Kırmızı durum (**“Birlikte çalışalım”**) ve öğrencinin doğrudan **Mağaza projesi** alıştırmasına yönlendirilmesini gösterin (Deniz’in mor yolundan farklılaştığını vurgulayın).
- Mağaza alıştırmasını tamamlayın.
- **Jüri etkileşimi:** Yeni kontrol sorusu açıldığında jüriden indirimi **`%40`** olarak değiştirmesini isteyin.
- Yeni kontrol sorusunda (`%40`, `180 TL`) cevabı **`300`** olarak girin → **“Kendi başına çözdü”** (yeşil) durumunu gösterin.

### 4. Hazır ipucu (2:05–2:40 · 35 sn)
- İnternet bağlantısını bir kez kesin.
- Bir soruda **“İpucu”** düğmesine basın.
- **Göster:** Ağ yokken veya model yanıt veremediğinde sistemin cevabı sızdırmadan yerel **“Hazır ipucu”** ile dersi kesintisiz sürdürdüğünü gösterin.
- Kısaca **Sınıf Görünümü** ekranını açıp öğretmenlerin her sonucun arkasındaki kanıtları gördüğünü gösterin.

### 5. Kapanış (2:40–3:00 · 20 sn)
- Özetleyin: EŞİT, cevabı vermek yerine kanıta göre yolu uyarlar; internet kopsa bile öğrenciyi yarı yolda bırakmaz.

## Yedek Adımlar

- **Model gecikirse:** Beklemeden **Hazır ipucu** bölümünü öne alıp yerel ipucunu gösterin.
- **Tarayıcı kapanırsa:** Aynı profili yeniden açın; son deneme ve ilerleme SQLite üzerinden kaldığı yerden devam eder.
- **Mac demosunda teknik aksaklık olursa:** Hazır yedek videoyu **“Kayıt”** olarak sunun.
