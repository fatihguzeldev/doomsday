# Nexus — Doomsday’e Giden Yol

Marvel hikâyelerinin kesiştiği noktaları anlatan bağımsız Türkçe okuma sitesi. Altı bölümde 69 olay yer alıyor. Ana evren, Fox X-Men, TVA ve Fantastic Four kendi zaman hatlarında ilerliyor. Aynı bölümdeki farklı hatlar eşzamanlı olmak zorunda değil.

## Yerelde çalıştırma

Derleme için Node.js 22 veya üzeri, önizleme için Python 3 yeterli.

```sh
npm run check
npm run build
npm run preview
```

[Önizlemeyi aç](http://127.0.0.1:4173/). Değişikliklerden sonra yeniden derle. Statik çıktı `dist/` altında ve alan adının kökünden sunulacak şekilde hazırlanıyor.

## Okuma

Bir kareyi seçerek ilgili döneme git. Çizgiden ayrılan bağlantılar bir nesnenin, kararın veya karakterin izini başka bir olayda sürer. Her olayın `/olay/<id>/` altında kalıcı bir adresi var. Çizelge ve yazılar JavaScript kapalıyken de okunabilir.

- Aramayı açmak için `/`, `⌘K` veya `Ctrl+K` kullan. Arama metinlerin içinde de çalışır.
- `Escape` açık paneli kapatır. Yazıdayken çizelgedeki olaya döner.
- Yer imleri tarayıcıda saklanır. İsteğe bağlı ortam müziği Web Audio ile üretilir. Ses tercihi sekme oturumu boyunca korunur.

## İçerik ve görseller

`src/timeline.mjs` bölümleri, hatları ve olaylar arası geçişleri belirler. Metinler ve kaynaklar `src/content/` içinde. `stills.json` sahne görsellerinin, `covers.json` altı bölüm kapağının kaynaklarını tutar. Görseller `public/stills/` ve `public/chapters/` içinde.

Anlatı 11 Aralık 2026 itibarıyla yayımlanmış sahneleri ve tanıtımları esas alır. Görsellerin kullanım izinleri ayrıca doğrulanmadı.
