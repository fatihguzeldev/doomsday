# Doomsday’e giden yol

Avengers: Doomsday öncesinde geçen Marvel olayları için Türkçe, bağımsız bir okuma sitesi. Yapım kartı bir olay penceresi açar. Her olayın ayrıca kaynakları ve görsel kredisi bulunan kalıcı bir sayfası vardır.

## Yerelde

Node.js 22 veya üzeri derleme için yeterli. Önizleme komutu Python 3 ile çalışır.

```sh
npm run check
npm run build
npm run preview
```

Önizleme [localhost:4173](http://127.0.0.1:4173/) adresinden açılır. `dist/` statik çıktıdır.

## İçerik

Bölümler ve hat sırası `src/timeline.mjs` dosyasında. Olay metinleri, ilişkili olaylar ve kaynaklar `src/content/` altında. Görsel dosyaları `public/stills/` içinde. Her görselin kaynağı, alt metni ve kredisi `src/content/stills.json` dosyasında tutulur. Doomsday eşiği, 11 Aralık 2026 itibarıyla yayımlanmış sahneleri ve resmî tanıtımları kapsar.
