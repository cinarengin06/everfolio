# Portfolyo, paylaşım ve cihaz özellikleri

## Web sunumu

GitHub Pages yalnızca `viewer/` içindeki okuyucuyu ve Supabase yayınlanabilir anahtarını içerir. Yeniden dağıtım için repo kökünde `bash scripts/publish-viewer.sh` çalıştırılır. Kaynak dalı `gh-pages` olarak kalmalıdır. Kullanıcı dosyaları Git deposuna yazılmaz.

- Herkese açık bağlantı güncel yayını açar. Yayını kaldırmak bu bağlantıyı kapatır.
- Özel bağlantı, oluşturulduğu andaki metni, etiketleri ve isteğe bağlı fotoğraf kopyalarını içerir. Bağlantıyı alan herkes süre sonuna kadar açabilir. Alıcı kimliği doğrulanmaz.
- Özel bağlantı ayrı bir kopyadır. Yayını kaldırmak bu kopyayı iptal etmez. Yönet ve paylaş menüsünden erişim kapatılabilir. Portfolyoyu silmek bağlantıları da siler. Daha önce indirilmiş bir kopya geri alınamaz.
- Süre kontrolü sunucudadır. Süresi dolmuş kayıtlar bağlantı yönetimi tekrar açıldığında temizlenir. Açık web sayfalarındaki önceden yüklenen görüntüler uzaktan silinmez.
- İçerik bildirimleri Supabase içinde tutulur. Moderatör ataması için proje yöneticisi doğrulanmış hesap kimliğini `private.reviewers.user_id` alanına ekler. Bu yetki tüm yayınları kaldırabildiği için varsayılan olarak kimseye verilmez.

## Cihaz

iOS yerel modülü için CocoaPods kurulumu ve yeni uygulama derlemesi gerekir. Vision cihazda görüntü sınıflandırması ve metin tanıma yapar. PDF önizlemesi ilk dört sayfayı işler. Öneriler kontrol edilerek kaydedilir. Konulu portfolyo seçimi TF-IDF benzerliği ve konu çeşitliliğini kullanır. Gelişim özeti kayıtların yıllık dökümüdür.

MP4 çıktısı, GIF için hazırlanan dikey kartların sessiz H.264 sunumudur. ZIP arşivi aktif öğrencinin oturum tarafından görülebilen tüm kayıtlarını içerir. Hazır olmayan eklerin durumları memories.json içinde belirtilir. Favoriler cihazda tutulur. Bildirimler uygulama içindedir.
