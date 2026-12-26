# Everfolio Storage v1

İlk sürüm Supabase Storage üzerinde kalacak. R2, S3 veya başka bir sağlayıcıya geçiş ancak gerçek kullanım ve maliyet verileriyle yeniden değerlendirilecek.

## Karar ve yayın durumu

Repo mimarisi ilk sürüm için uygun. Canlı yayın onayı için fiziksel silme, hazır görsellerin görünür olması ve gerçek ortamın erişim ayarları ayrıca doğrulanmalı. Üretim üzerinde sorgu çalıştırılmadı. Repo politikaları canlı durumun kanıtı sayılmadı.

| Alan | Mevcut davranış | Yayın öncesi |
|---|---|---|
| Erişim | Migration özel `everfolio` bucket’ı kuruyor. Rezervasyon sahibi yükleyebiliyor. Hazır dosyaları izinli aile üyeleri okuyabiliyor. Web portfolyoları kullanıcının seçtiği kopyaları yayımlıyor. | İzole ortamda oturumlu farklı aile ve anonim tarayıcı senaryolarını ayır. Süreli URL’nin bir taşıyıcı bağlantı olduğunu dikkate al. |
| Limit | Fotoğraf 20 MB, belge 30 MB, ses ve video 100 MB. Aile kotası varsayılan 1 GB. Hazır, karantinada veya süresi dolmamış rezervasyonlar kotaya giriyor. | Mevcut limitleri koru. Uygulamadaki 30 saniyelik video sınırı ile byte sınırı ayrı. 6 MiB parçalı yükleme taşıma davranışı ve ürün limiti değil. |
| Değiştirme | Dosya anahtarı değiştiğinde veya kayıt silindiğinde eski anahtar erasure kuyruğuna giriyor. Sonlandırılmayan yükleme, tekrar denenene veya kayıt silinene kadar Storage’da kalabilir. | Süresi dolan rezervasyon nesnelerini ve kuyruk yaşını ölç. Mevcut dosyaları topluca silme. |
| Tarama | Hazır olmayan medya özel kalıyor. Repo tarayıcısı karantinadaki dosyayı işler. | Kullanıcı taramayı kapalı tutmak istedi. Onayı olmadan açma. Canlı yüklemenin hazır statüsüne hangi güvenli yoldan ulaşacağını kapalı testten önce doğrula. |
| Hesap silme | SQL sıraya alıyor ve erişimi kesiyor. Zamanlanmış tüketici Storage API ile nesne silme isteği gönderiyor. | İzole Supabase projesinde sentetik iki aile ile fiziksel silmeyi, başarısız çağrının tekrar denenmesini ve diğer aile üyelerinin içeriğini doğrula. PGlite kuyruk ve politika testi fiziksel silme kanıtı değildir. |
| AI geçici dosyaları | İşçi geçici dizini `finally` ile temizliyor. Sonuçların bellek ömrü yaklaşık 30 dakika. | İşçi sert şekilde kapanırsa tmp dizininde kalanları izole dağıtımda incele. Sunucu tarafı temizleme onayı ve barındırma koşulları ayrı doğrulanmalı. |
| Görsel kalite | Orijinaller korunuyor. Yayın seçicisi hazır dosyaların kısa ömürlü bağlantılarını alıyor ve sadece seçilenleri son aşamada JPEG’e çeviriyor. | Ekran önizlemelerinde orijinal indirme maliyetini ölç. Yoğunluk doğrulanınca özel küçük önizlemeleri değerlendir. |

## Ölçüm

[Salt okunur sorgular](storage-v1-metrics.sql) toplam nesne ve depolanan byte, aile ve dosya türü başına metadata, başarısız kayıtlar, en büyük dosya, silme kuyruğu ve kayıtsız nesne sayısını verir. Aile bazındaki değerler ürün muhasebesidir. Dışa aktarılmış kopyaları cihaz veya kullanıcı bazında izlediği varsayılmamalı.

Yükleme ve indirme talebi adedini sağlayıcı API loglarından, gerçekten servis edilen byte’ı Supabase kullanım panelinde cached ve uncached egress olarak ayrı izle. İmzalı URL üretimi indirme değildir. TUS parçaları ve retry çağrıları ayrı HTTP isteğidir. Uygulama olayları gerekiyorsa sonucu, MIME grubunu, boyut aralığını ve süreyi ölç. İmzalı URL, nesne yolu, dosya adı ve aile adı kaydetme. Başarısız asset durumu tarihsel başarısız yükleme denemesi sayısı değildir. Başarısız denemeleri sağlayıcı logları veya gelecekteki olay telemetrisi ile ayrı say.

## Yeniden değerlendirme

En büyük maliyet riski büyük orijinallerin, özellikle videoların, tekrar tekrar indirilmesi ve dışa aktarımlardaki egress. İlk ay haftalık izleme yap. İki ay boyunca Storage ve egress bütçesinin %80’i aşılırsa, video toplam egress’in yarısından fazlasını oluşturursa veya bekleyen silme işlemleri 24 saati aşarsa inceleme başlat. Bunlar işletim eşikleri, sağlayıcı geçiş koşulu değil. Önce önizleme, indirme tekrarı ve yaşam döngüsü iyileştirmelerini karşılaştır.
