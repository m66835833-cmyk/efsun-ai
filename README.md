# Efsun AI — İlk Sürüm

Efsun AI, Ollama üzerinden yerel açık kaynak model kullanan kişisel sohbet asistanı başlangıç projesidir.

## Gerekenler
- Node.js 18 veya üstü
- Ollama: https://ollama.com
- İlk model: `llama3.2:3b` (yaklaşık 2 GB indirme; cihazına göre yavaş olabilir)

## Kurulum

1. Ollama'yı kur ve aç.
2. Terminal / Komut İstemi'nde modeli indir:
   ```bash
   ollama pull llama3.2:3b
   ```
3. Bu proje klasöründe terminal aç.
4. Sunucuyu başlat:
   ```bash
   npm start
   ```
5. Tarayıcıda aç:
   http://localhost:3000

Node.js 18+ gereklidir. Projede harici npm paketi yoktur.

## Model değiştirme
Varsayılan model `llama3.2:3b`. Başka bir Ollama modelini kullanmak için:
- macOS/Linux:
  `OLLAMA_MODEL=qwen2.5:3b npm start`
- Windows PowerShell:
  `$env:OLLAMA_MODEL="qwen2.5:3b"; npm start`

Önce ilgili modeli `ollama pull MODEL_ADI` ile indir.

## Hafıza ve gizlilik
- Sohbet geçmişi ve kişisel notlar tarayıcının localStorage alanında tutulur.
- Bu ilk sürümde hafıza otomatik olarak tüm konuşmalardan öğrenmez; kullanıcı Hafızam sekmesine not ekler.
- Sunucu sadece `127.0.0.1` üzerinde dinler, yani varsayılan olarak yerel bilgisayara açıktır.
- Tarayıcı verilerini silersen sohbetler ve hafıza da silinebilir.
- Hassas kişisel bilgileri hafızaya yazma.

## GitHub'a yükleme
1. GitHub'da yeni, Private bir repository oluştur: `efsun-ai`.
2. Bu klasörde terminal aç:
   ```bash
   git init
   git add .
   git commit -m "Efsun AI ilk sürüm"
   git branch -M main
   git remote add origin https://github.com/KULLANICI_ADIN/efsun-ai.git
   git push -u origin main
   ```
3. `KULLANICI_ADIN` bölümünü kendi GitHub kullanıcı adınla değiştir.

## Bilinen sınırlar
- Bu ilk sürüm yerel geliştirme sürümüdür; internete açık bir web sitesi değildir.
- Modelin yanıt kalitesi, bilgisayarının donanımına ve seçilen modele bağlıdır.
- Gerçek kullanıcı hesabı, bulut veritabanı, cihazlar arası senkronizasyon, sesli konuşma ve mobil uygulama sonraki aşamalardır.
- İnternette herkese açmadan önce kimlik doğrulama, HTTPS, hız sınırı ve güvenli veri saklama eklenmelidir.
