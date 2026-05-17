# Mute Smusic

Electron + React + Tailwind + Axios (1.13.6) ile ezan vakti geldiğinde bilgisayar sesini otomatik kapatır.

## Kurulum

```bash
npm install
npm run dev
```

## Özellikler

- API'den ülke / il / ilçe listesi çekme
- İlçe bazlı günlük ezan vakitlerini kart görünümünde gösterme
- Otomatik sessize alma (İmsak, Öğle, İkindi, Akşam, Yatsı)
- Sessiz kalma süresi (dakika) ayarı
- Tetikleme ofseti (`-5` / `+5` dk) ayarı
- Manuel "Şimdi Sessize Al" ve "Sesi Aç" butonları

## API

Uygulama açıldığında `API Base URL` alanına Swagger dokümanını sağlayan servisin base URL'sini girin.

Beklenen endpoint'ler:

- `GET /ulkeler`
- `GET /sehirler/{ulke}`
- `GET /ilceler/{sehir}`
- `GET /vakitler/{ilce}`

## Sistem Ses Komutları

- macOS: `osascript`
- Windows: `nircmd.exe` (PATH içinde olmalı)
- Linux: `pactl`

## Not

Geliştirme modunda Electron, `http://localhost:5173` adresindeki Vite sunucusunu açar.
