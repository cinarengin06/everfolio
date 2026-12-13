# Everfolio • Tasarım sistemi

Resmî referans Everfolio_Design_Handoff.zip içindeki ana sayfa, ekran panosu, sistem sayfası ve beş detaydır. Görseller ölçü ve hiyerarşi referansıdır. Ekranları gerçek bileşenlerle kur.

## Temel kararlar

src/design.tsx renkler ve ortak kontroller için kaynak dosyadır. Lacivert #26344D, şampanya #D6B47C, fildişi #F9F6EF, beyaz #FFFFFF, gri mavi #A8B4C5 ve gövde #343434. Açık zeminde küçük vurgulu yazı için #805821 kullan. Koyu modda zemin #101723 ve kart #1E2A40. Durumu metinle de anlat.

Georgia veya sistem serif başlık, sistem sans gövde ve kontroller. Aralıklar 4, 8, 12, 16, 20, 24, 32. Kart yarıçapı 18, dokunma hedefi en az 48. Yazı ölçeklenirken satırların büyümesine izin ver. Ekran kenarlarını güvenli alana göre ayarla.

## Ekran bileşimi

- Ana sayfada marka, öğrenci, hikâye başlığı, büyük an, son kayıtlar ve yıl bölümleri. Gerçek fotoğraf yoksa tipografik kapak kullan. Aynı anı tekrar öne çıkarma.
- Portfolio gezinme ve hikâye kartlarını, Media dosya önizlemesini, Capture taslak ve ilerlemeyi, Builder seçim ve baskı düzenini yönetir.
- Her görünümde bir baskın eylem kullan. İkincil eylemleri hafif tut. Silme ayrı onay gerektirir.
- Yeni ekranı 320 ve 390 genişlikte, iki temada, büyük metin ve klavye açıkken değerlendir. Yerel ekran okuyucuyla sıra, rol ve odak kontrolü yap.
