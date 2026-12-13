# Everfolio – AI Portfolio Intelligence • Kabul ve UX denetimi

13 Aralık 2026. Önceki sürüm 036e2cf. Bu değerlendirme uygulamayı geliştiren kişinin testlerine dayanır. Bağımsız araştırmacı veya ebeveyn oturumu yapılmadı. Puanlar yalnızca incelenen web arayüzü ve belirtilen test kapsamı için uzman görüşüdür. Çizgi, puan vermeye yetecek ölçüm olmadığını belirtir.

## Veli senaryosu ve karşılaştırma

Önceki kayıt akışında velinin içeriği kendisinin tarif etmesi gerekiyordu. Yeni akışta örnek PDF sonucunda başlığı değiştirip onayladım, ardından Türkçe karakterleri yazmadan buldum. İki kaydı seçip kapak sırasını değiştirerek önizledim. Bu deneme, elle doldurulacak alan sayısının azalabileceğini gösteriyor. Gerçek zaman tasarrufu ölçülmedi.

Onaylı paketin sekiz görseli ve README incelendi. Ana ekranın ilk uygulamasında aynı an üç yerde görünüyordu. Son kayıt listesinden öne çıkan an çıkarıldı, yıl ayrı bölüm oldu. Türkçe öğrenci adı iyelik eki düzeltildi. Referanstaki kaliteli öğrenci fotoğrafları yerine dosyası olmayan kayıtta tipografik kapak kullanılıyor. Demoda görülen içerikler örnektir. Öğrencilerin gerçek kayıtlarına eklenmez.

| Kriter | /100 | Kanıt ve sınırlama |
|---|---:|---|
| Görsel kalite | 78 | Başlık ve ikincil metin ayrışıyor. Fotoğraf olmayan görünüm referansa göre metin ağırlıklı. |
| Premium görünüm | 74 | Serif başlık, fildişi zemin ve altın vurgu uyumlu. Medya olmayan örnekte albüm duygusu zayıf. |
| Kullanım kolaylığı | 80 | Webde başlık düzenleme ve onay tamamlandı. E-posta dönüşü gerçek hesapla tekrar denenmeli. |
| Kullanıcı empatisi | — | Veli görüşmesi yapılmadı. Boş tarih ve katılım ayrımı yanlış başarı baskısını azaltmayı hedefliyor. |
| Bilgi hiyerarşisi | 79 | Ana alanlar önce, diğer bilgiler açılır bölümde. Yıl ve profil kontrolleri küçük ekran alanını paylaşıyor. |
| Navigasyon | 82 | Ekle, Hikâyem ve Portfolyo sekmelerinden hedeflere erişildi. Seçim ve kapak sırası ayrı işlem. |
| Bilişsel yük | — | Tekrarlanan kart azaltıldı. Kullanıcı görev süresi ve hata oranı ölçülmedi. |
| Manuel giriş | 80 | Hazır sonuç tek başlık değişikliğiyle kaydedildi. Eksik kaynakta manuel kontrol şart. |
| AI faydası | 70 | Gerçek model sentetik sertifikaya başlık verdi, derece eklemedi. Geniş Türkçe örneklem yok. |
| Mobil kullanım | — | Derleme fiziksel cihazda tek elle kullanımın kanıtı değildir. |
| Erişilebilirlik | — | Etiketler ve dokunma hedefleri incelendi. VoiceOver, TalkBack ve en büyük yazı boyutu bekliyor. |
| Tasarım tutarlılığı | 76 | Ortak kontroller ve tema var. Eski yönetim ekranları bütünüyle taşınmadı. |
| Performans | — | Yerel iOS geliştirme paketi 3845 modülden 1677 modüle düştü. Cihaz açılış süresi ve bellek ölçülmedi. |
| Güven ve gizlilik | — | İzole RLS testleri geçti. Üretim güvenlik denetimi ve fiziksel silme testi eksik. |

## 15 kabul senaryosu

| No | Senaryo | Gerçekte sınanan |
|---|---|---|
| 1 | Katılım | PNG ve yerel görsel model, katılım metni ve ödül engeli geçti. |
| 2 | Derece | Kaynaktaki birebir dereceyi koruyan kural geçti. |
| 3 | Tarihsiz belge | Kaynaksız tarih reddedildi. |
| 4 | Okul fotoğrafı | Görsel rolü reddeden kural geçti. Gerçek sınıf fotoğrafı kullanılmadı. |
| 5 | Robotik videosu | Sentetik MP4 kare çıkarma geçti. Robotik içeriği ve konuşma doğruluğu açık. |
| 6 | Sunum | Sentetik PPTX slayt sırası geçti. |
| 7 | Çok sayfalı PDF | Sayfa okuma testi geçti. Uzun proje özetinin doğruluğu ölçülmedi. |
| 8 | Çoklu medya | İki kaynak tek öneride işlendi. Model yerine test sağlayıcısı kullanıldı. |
| 9 | Mükerrer belge | Aynı özet ve benzer başlık eşleştirme geçti. |
| 10 | Birden çok öğrenci | İki aday ve eksik ad senaryosu geçti. |
| 11 | Okunamayan | Bozuk PDF reddedildi. Bulanık çekimler için doğruluk ölçülmedi. |
| 12 | Düzenleme | Webde örnek taslak değiştirildi ve onaylandı. |
| 13 | AI hatası | Geçersiz JSON reddedildi. Gerçek hizmet kesintisi cihazda denenmedi. |
| 14 | Uzun video | İki saat için dört kare örnekleme kuralı geçti. İki saatlik gerçek dosya işlenmedi. |
| 15 | Silme | İzole veritabanında erişim iptali, kuyruk ve analiz sahibi denetimi geçti. Depodan fiziksel silme doğrulanmadı. |

## Sürüm sınırları

Yerel çalıştırmada 13 TypeScript ve 13 Python testi ile beş veritabanı test grubu geçti. Python görsel testi için LLAMA_URL gerekir. Tip kontrolü, lint ve Expo dışa aktarımı iOS, Android ve web için çalıştırıldı. Ayrıntılı sprint listesi UI_ROADMAP.md içinde.

Gerçek çocuk içeriği için önce HTTPS analiz dağıtımı, izole medya işleme, tarama ve fiziksel silme akışlarını doğrula. Tarama duraklatıldığı için yeni dosyalar karantinada kalabilir. Bellekteki işler sunucu yeniden başlatılınca kaybolur. PDF metin odaklıdır. Kapsamlı video bölümleme, konuşma kalitesi, belge doğruluğu, oturum dönüşü ve cihaz paylaşımı için ek doğrulama gerekir.

## Dar ekran ve ses kontrolü

GitHub Actions 49131169598 çalışmasında 390 × 844 açık ve 320 × 690 koyu Chrome görünümlerinde sekiz ekranın her birinden görüntü alındı. Seçim, inceleme, düzenleme, kaydetme, arama, kapak sırası ve öğrenci değişimi geçti. Mobil web düzenine 77/100 veriyorum. Küçük ekranda öğrenci adı kısaldığı ve açıklamanın son satırı kesildiği için seçici boşlukları azaltıldı, isim iki satıra ve çok satırlı giriş en az 120 yüksekliğe çıkarıldı. Düzenlenen metnin yanından eski kaynak numarası kaldırıldı.

Sentetik İngilizce konuşmada PyAV uyumsuzluğu bulundu. FFmpeg çıkışı doğrudan 16 kHz mono PCM olarak Whisper’a aktarıldı. İki zaman damgası alındı, bazı sözcükler yanlış çıktı. Bu nedenle metni doğrulamadan akademik kanıt olarak kullanma. Ses biçimi için ek regresyon testi yazıldı.
