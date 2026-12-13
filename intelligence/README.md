# Everfolio – AI Portfolio Intelligence

Python 3.12 sanal ortamında depo kökünden çalıştır. FFmpeg ve ffprobe PATH üzerinde olmalı. Yerel Ollama için qwen3-vl:2b modelini indir veya görsel projektörüyle çalışan llama.cpp sunucusunu LLAMA_URL ile tanımla. İlk konuşma çözümünde Whisper ağırlıkları indirilir.

```sh
pip install -r intelligence/requirements.txt
python -m pytest intelligence -q
set -a
source .env.local
set +a
python -m uvicorn server:app --app-dir intelligence --host 127.0.0.1 --port 8792 --no-access-log
```

Supabase proje adresi ve yayımlanabilir anahtarı EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ile ver. Mobil derleme için EXPO_PUBLIC_INTELLIGENCE_URL değerini HTTPS arkasındaki hizmetin /intelligence adresine ayarla. Gizli yönetici anahtarı kullanma. Gövde sınırı, zaman aşımı, kullanıcı kotası ve izole medya çalışanı olmadan servisi internete açma.

Tek süreç kullan. İşler bellekte tutulur ve yeniden başlatmayla kaybolur. Geçici dosyalar iş sonunda temizlenir. Kullanım kaydı fatura ölçümü değildir. Üretim öncesi kalıcı kuyruk, kaynak sınırlaması, tarama, kalıcı silme ve yedek saklama politikalarını doğrula. Demo örneği public/sample.pdf ve kaydedilmiş örnek sonuçtan gelir.
