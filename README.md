# Saatlik Kelime

Beş harfli Türkçe kelimeyi altı tahminde bulma oyunu. Her saat başı yeni kelime, herkese aynı.

**Oyna: [racknroll.github.io/saatlik-kelime](https://racknroll.github.io/saatlik-kelime/)**

## Nasıl oynanır

Her tahminden sonra harflerin dairesi, saat kadranı gibi dolar:

- ● **Tam daire:** harf kelimede var ve yerinde.
- ◐ **Yarım daire:** harf kelimede var, yeri başka.
- ○ **Boş:** harf kelimede yok.

Saat dolarken oynuyorsan oyunun bozulmaz: bitirir, sonra yenisine geçersin. Sayfayı yenilemek de oyunu silmez. İstatistikler yalnızca kendi cihazında tutulur.

## Nasıl çalışır

Düz HTML, CSS ve JavaScript; derleme, sunucu ve dışarıdan istek yok.

| Dosya | İçinde ne var |
|---|---|
| `game.js` | Kurallar: puanlama, Türkçe harfler, saatin kelimesi, istatistik, paylaşım metni |
| `words.js` | `ANSWERS`: sorulan yaygın kelimeler, sırasıyla. `GUESSES`: tahmin olarak kabul edilen bütün kelimeler |
| `script.js`, `style.css`, `index.html` | Sayfa |
| `game.test.js` | Kuralların testi |
| `font/` | Afacad Flux (SIL Open Font License) |

Kelimeyi tarayıcı seçer: 1970'ten beri geçen saat sayısı (UTC), `ANSWERS` listesinde sıradaki yeri verir. Liste bitmeden hiçbir kelime tekrar etmez. Liste açık olduğu için isteyen kelimeyi koddan bulabilir; oyun buna karşı bir koruma vaat etmez.

`ANSWERS` listesine kelime eklemek ya da sırasını değiştirmek bütün saatlerin kelimesini değiştirir.

## Yerelde çalıştırma

```bash
python3 -m http.server 8000   # http://localhost:8000
node --test                   # kuralların testi, Node 24
```

`main` dalına giren her değişiklik GitHub Pages'te yayınlanır.
