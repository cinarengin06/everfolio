# Everfolio • Sprint sonuçları

| Sprint | Önceki sorun ve değişiklik | Kontrol ve açık iş |
|---|---|---|
| UI-0 | Dağınık ekran stilleri için renkler, alanlar ve ortak eylemler | Tip ve lint geçti. Aile yönetiminde eski stiller kalıyor. |
| UI-1 | Liste ağırlıklı giriş yerine öğrenci hikâyesi ve beş sekme | Web demosunda aynı kaydın tekrarı gözlendi. Son eklenenler öne çıkan kaydı dışlıyor. |
| UI-2 | Uzun formun önüne dosya seçimi ve düzenlenebilir analiz geldi | Örnek PDF başlığı değiştirilip kaydedildi. Canlı hesapla yükleme açık. |
| UI-3 | Yıl, arama, filtre ve kayıt ayrıntısı eklendi | Türkçe işaretsiz arama ve tarih testleri geçti. |
| UI-4 | Kayıt seçimi, kapak sırası ve baskı önizlemesi geldi | İki kayıt yeniden sıralandı. AirPrint ve fiziksel PDF paylaşımı bekliyor. |
| UI-5 | Öğrenci geçişi, ilk kayıt ve girişsiz deneme ayrıldı | Demo açıldı. Gerçek e-posta dönüşü ve ilk profil cihazda denenmeli. |
| UI-6 | Koyu tema, etiketli kontroller, daha küçük simge bağımlılıkları | iOS paketi indirildi. VoiceOver ve TalkBack kontrolü açık. |
| UI-7 | Mobil web regresyon betiği, veri politikası ve analiz testleri | QA_REPORT.md kapsamı ve kalan riskleri içerir. |
| Sprint 5.2 | A4 kapak ve kayıt sayfaları, isteğe bağlı fotoğraflar, öğrenci değişiminde seçim sıfırlama | 18 birim testi ve 5 yerel veritabanı grubu geçti. Fiziksel cihazda baskı, paylaşım ve arşiv ihracı açık. |

PDF için yalnızca önizlemede hazır olan kayıt görselleri kullanılır. Fotoğraflar varsayılan olarak kapalıdır. Açıldığında görseller cihazda JPEG olarak yeniden kodlanır. Toplam Base64 boyutu 16 milyon karakteri aşarsa çıktı durur. Büyük albümleri bölerek veya fotoğrafsız dışa aktarın. İndirilen kopyalar geri alınamaz.

Her sürümde onaylı ekranlarla önce aynı genişlikte karşılaştır. Gerçek cihaz, tarayıcı ve birim testlerini ayrı raporla. Her sprintin ayrı cihaz görüntüsü alınmadı.
