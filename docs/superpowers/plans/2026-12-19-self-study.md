# EŞİT · Kendi başına öğrenme

Öğrenci bir hedef yazar. Model birden fazla çalışma kolu önerir. Öğrenci bir konuyu açar, örneği uygular, soru sorar veya çalışmasını gönderir. Geri bildirim, yazdığı yanıt ve seçtiği konu ile birlikte saklanır. Başka bir modelle veya ertesi gün aynı işten devam eder. Eski yüzde alıştırmaları ayrı bir sayfada korunur.

1. Testlerle serbest hedef, bağlantılı konu ağacı, eksik veya bozuk model cevabı ve bağlam aktarımını tanımla. src/server/studyModel.ts üzerinden mevcut kaynakları kullan.
2. SQLite içinde her profil için ayrı çalışma kayıtları tut. /api/study üzerinden yükle, seç, ders getir ve yanıtla. Sürüm çakışmasında eski yazmayı reddet. Tekrar başlatma ve profil sınırlarını test et.
3. Ana ekranda profil, hedef, kaynak, konu haritası, ders ve konuşmayı bağla. /practice eski akışı sürdürsün. Başarıyı kullanıcının bildirdiği uygulama ve model değerlendirmesi ile sınırla.
4. Blender ve ilgisiz bir hedef, kaynak kesintisi, yenileme, dar ekran ve klavye ile dene. npm test, npm run typecheck ve npm run build çalıştır. Gerçek model denemelerini kontrollü testlerden ayrı raporla.
