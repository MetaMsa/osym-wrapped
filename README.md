# ÖSYM Wrapped — Chrome / Edge Eklentisi (Aşama 2)

**0 Sunucu · 0 Veritabanı · %100 İstemci Taraflı Manifest V3**

Bu depo, `https://ais.osym.gov.tr/Sonuc/Listele` sayfasına erişen pasif tarayıcı eklentisini ve tam ekran Wrapped Stüdyosunu içerir.

## Özellikler
- Kullanıcı giriş yapmamışsa kendi e-Devlet/AİS bilgileriyle giriş yapmasını ister (asla şifre istemez).
- Kullanıcının tıklamasıyla listelenen sınavları ve sonuç detaylarını yalnız aktif sekme DOM'undan okur (`fetch`/`XHR` yok).
- T.C. Kimlik No, fotoğraf, barkod/kontrol kodu, telefon ve adres bilgilerini RAM'de maskeler.
- Verileri yalnız `chrome.storage.session` (oturum RAM'i) üzerinde tutar.

## Komutlar & Tarayıcıya Yükleme

```bash
npm install
npm test        # Birim testleri (Vitest)
npm run build   # Eklenti paketi (dist/)
```

1. Tarayıcıda `chrome://extensions` (veya `edge://extensions`) açın ve **Geliştirici Modu**'nu etkinleştirin.
2. **Paketlenmemiş öğe yükle** ile `dist/` klasörünü seçin.
