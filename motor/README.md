# Stil Defteri render motoru

Storyboard JSON dosyasını sesli, sinematik bir MP4'e çevirir. Her kare, `sahne.html` içinde `cizerler.js` ile zamanın saf fonksiyonu olarak çizilir; aynı storyboard her seferinde aynı videoyu verir.

Akış:

1. **Görüntü:** her kare 180° obtüratörle 8 alt karenin ortalaması (hareket bulanıklığı; geçişlerde 24). Kamera, tek ışık mantığı ve kaydırmalı geçişler çizerlerin içinde.
2. **Kodlama:** ffmpeg ile H.264, yuv420p; film greni ffmpeg'de, stilin kendi şiddetiyle.
3. **Ses:** müzik yatağı ve olaylara bağlı efektler (geçiş vınlaması, oturma darbesi, madde tıkı, kapanış tınısı) WebAudio ile kodla sentezlenir; dış dosya ya da lisans gerekmez.
4. **Seslendirme:** `--ses` ile verilen kayıt karışıma eklenir, müzik altında kalır.
5. **Mastering:** iki geçişli loudnorm, -14 LUFS, -1,5 dBTP.

## Gerekenler

- Node.js 18 ya da üstü
- ffmpeg (`ffmpeg -version` çalışmalı)
- `npm install` (Playwright'ı kurar; tarayıcı yoksa `npx playwright install chromium`)

## Kullanım

```bash
npm install
node denetim.js --storyboard ornekler/espresso.json     # yazı taşması / çakışma denetimi
node render.js ornekler/espresso.json cikti/espresso.mp4
node render.js isler/benim.json cikti/benim.mp4 --ses seslendirme.mp3
node inceleme.js ornekler/kalp-sesli.json --mp4 cikti/kalp-sesli.mp4   # kalite puanı
node kontak.js cikti/kareler.png --bicim dikey           # bütün stillerin kontak sayfası
npm run ornekler                                          # beş örnek videoyu üretir
```

| Seçenek | Varsayılan | Görevi |
|---|---|---|
| `--fps` | 30 | kare hızı |
| `--alt` | 8 | hareket bulanıklığı alt kare sayısı (1 = kapalı, hızlı önizleme) |
| `--obturator` | 180 | obtüratör açısı |
| `--gren` | stilin değeri | film greni (0 = yok) |
| `--ses` | yok | seslendirme kaydı |
| `--sessiz` | | müzik ve efekt üretme |
| `--altyazi` | | seslendirmeyi alttaki stil renkli şeride, konuşulan kelimeyi vurgulayarak yakar; sahne şeridin üstüne yeniden yerleşir |

Kelime zamanları: seslendirmeyi yazıya dökün (ElevenLabs Scribe, Whisper), sonra `node hizala.js sb.json kelimeler.json --sureler --yaz`. Her sahneye `kelimeZaman` yazılır; altyazıda vurgulanan kelime sese tam oturur ve sahneler cümleyle aynı anda değişir. Döküm yoksa zamanlar sahne süresine ve kelime uzunluğuna göre tahmin edilir.

Seslendirmesi olan her storyboard için videonun yanına aynı adla bir `.srt` altyazı dosyası yazılır (YouTube, Instagram ve kurgu programları için). Kelime zamanları sahne süresine ve kelime uzunluğuna göre dağıtılır; sahneleri seslendirme cümlelerine hizaladığınızda altyazı da sese oturur.

`denetim.js` her stili ya da verilen storyboard'u zaman boyunca tarar (`--altyazi` ile altyazı şeridi açıkken); kadrajdan taşan (TASMA), güvenli alanın dışına çıkan (GUVENLI) ve üst üste binen (CAKISMA) yazıları listeler. Sıfır sorun olmadan render etmeyin.

`inceleme.js` storyboard'u 0,1 sn aralıkla oynatıp puanlar (10 üzerinden):

- **kontrast:** her yazının arkasındaki zemine WCAG oranı; büyük yazı ≥ 3, küçük ≥ 4,5.
- **okuma:** her yazı en az karakter ÷ 17 + 0,8 sn ekranda kalmalı.
- **hareket:** 2,5 sn'den uzun durağan bölüm olmamalı.
- **boş kare:** geçiş dışında tek renk kare olmamalı.
- **ses:** `--mp4` ile, -14 ± 1 LUFS ve tepe ≤ -1 dBTP.
- **anlati:** giriş-gelişme-sonuç: başlık ya da kancayla açılış, girişte yakın plana dalmama, giriş ve sonucun her biri sürenin en az %10'u, en az 3 sn'lik son sahne, bölüm sırası.

Her kategori 8 ve üstü olmadan teslim etmeyin. `--json rapor.json` ile sorun listesini dosyaya yazar.

## Storyboard şeması

```json
{
  "stil": "mavikopya",
  "genislik": 1280,
  "yukseklik": 720,
  "sahneler": [
    { "tur": "baslik",  "sure": 3.5, "etiket": "Kesit A–A", "baslik": "Espresso nasıl çıkar?", "alt": "Bir fincanın arkasındaki mühendislik", "seslendirme": "..." },
    { "tur": "imza",    "sure": 8,   "imza": { "baslik": "...", "notlar": ["..."], "simgeler": ["coffee", "flame"] }, "seslendirme": "..." },
    { "tur": "akis",    "sure": 6.5, "etiket": "Suyun yolu", "baslik": "Hazneden fincana", "dugumler": [{ "ad": "Hazne", "simge": "damla", "not": "soğuk" }, { "ad": "Kazan", "simge": "alev", "not": "93 °C" }, { "ad": "Fincan", "simge": "fincan" }] },
    { "tur": "karsilastirma", "sure": 6.5, "etiket": "Yöntem", "baslik": "Espresso mu, filtre mi?", "sol": { "ad": "Espresso", "simge": "disli", "maddeler": ["9 bar", "25 saniye"] }, "sag": { "ad": "Filtre", "simge": "damla", "maddeler": ["Yer çekimi", "4 dakika"] } },
    { "tur": "diyagram", "sure": 9, "etiket": "Dolaşım", "baslik": "Kalp merkezde", "nesneler": [{ "id": "kalp", "ad": "Kalp", "simge": "kalp", "x": 0.5, "y": 0.55, "boy": "b", "not": "pompa" }, { "id": "akciger", "ad": "Akciğer", "simge": "bulut", "x": 0.5, "y": 0, "boy": "o" }], "baglantilar": [{ "a": "akciger", "b": "kalp", "etiket": "temiz kan" }], "vurgu": "kalp" },
    { "tur": "beden", "sure": 9, "baslik": "Kalp kanı pompalar", "govde": "insan", "parcalar": [{ "id": "kalp", "ad": "Kalp", "organ": "kalp", "not": "pompa" }, { "id": "akciger", "ad": "Akciğer", "organ": "akciger" }], "akislar": [{ "yol": ["kalp", "akciger", "kalp"], "renk": "mavi", "etiket": "oksijensiz kan" }], "vurgu": "kalp", "yakinlas": true },
    { "tur": "sayi",    "sure": 3.5, "etiket": "Basınç", "sayi": "9 bar", "baslik": "Su bu basınçla geçer", "seslendirme": "..." },
    { "tur": "liste",   "sure": 4.5, "etiket": "Doğru shot", "baslik": "Üç ayar", "maddeler": ["93 °C su", "18 g kahve", "25 sn akış"], "seslendirme": "..." },
    { "tur": "kapanis", "sure": 3,   "etiket": "Pafta 02", "baslik": "Basınç + ısı + zaman", "alt": "Stil Defteri", "seslendirme": "..." }
  ]
}
```

- `bolum`: her sahnede `giris`, `gelisme` ya da `sonuc`. Video kanca ve tanıtımla başlar (girişte yakın plan yok), mekanizmayı genelden özele anlatır, özet ve en az 3 sn'lik kapanışla biter. `inceleme.js` bunu `anlati` puanıyla ölçer; dağılım: 4 sahne = 1+2+1, 6 = 2+3+1, 9 = 2+5+2.
- `stil`: `cizerler.js` içindeki `STILLER` kimliklerinden biri: kolaj, kinetik, mavikopya, harita, neon, bauhaus, suluboya, izometrik, risograf, tahta, terminal, veri, studyo (gerçek 3B; three.js internetten yüklenir).
- `imza`: stilin kendi sahnesi. Alanlar stile göre değişir; her stil kartının "Metin alanları" bölümüne bakın. Boş bırakılan alan varsayılan örnek metni kullanır. `simgeler` (1-4 ad) çizimin öznesini konuya çevirir: Kolaj'da durakları ve `tasiyici` ile taşınan şeyi, Mavi Kopya'da kesiti çizilen nesneyi, Sulu Boya ve Kara Tahta'da ana şekli, Neon'da tüpteki istasyonları, Harita'da durak damgalarını, İzometrik ve Stüdyo 3B'de blokların üstünü, Risograf'ta afiş simgesini, Kinetik Tipo'da her dev kelimenin yanındaki çizimi, Terminal'de ASCII sanatını, Bauhaus'ta grafiğin işaretlerini. Veri Hikâyesi `degerler` (6 sayı) alır.
- `akis`: 2-5 düğümlü süreç; her düğümün simgesi stilin işleme biçimiyle çizilir (kâğıt, tebeşir, neon, teknik çizgi, mühür, sulu boya, yarım ton, izometrik, yumuşak 3B gölge; Terminal'de ASCII, Kinetik'te dev kelime).
- `karsilastirma`: iki taraf; her birinde simge, ad ve en çok 3 madde.
- `beden`: konunun gerçek taşıyıcısı (`govde`: insan, kopek, kedi, bitki, hucre, dunya). `parcalar` en çok 7: `organ` gerçek renkleriyle ayrıntılı çizilir: insan ve hayvanda kalp, akciger, beyin, mide, karaciger, bobrek, bagirsak; bitkide cicek, yaprak, govde, kok, toprak (yapraklar damarlı, gövdede su ve şeker boruları, köklerde kök tüyleri); tek büyük yaprakta (`govde: yaprak`) sap, anadamar, yandamar, kilcal, gozenek, kenar (kılcal damar ağı, akan su, yakınlaşınca açılıp kapanan gözenekler; `yakinlas: 4.5` gibi bir kat ile gözeneklere inilir); hücrede cekirdek, mitokondri, kloroplast, koful, ribozom, zar; Dünya'da kabuk, manto, discekirdek, iccekirdek; motorda buji, emme, egzoz, yanma, silindir, piston, biyel, krank (motor kendi kendine çalışır: piston iner çıkar, supaplar açılır, buji ateşler, o anki zaman sağ üstte yazar). Kalbe yakınlaşınca (`yakinlas: 3`) kesit açılır: dört odacık (sağda mavi, solda kırmızı kan), bölme duvarı, atışla açılıp kapanan kapakçıklar; odacıklar `sagkulakcik`, `sagkarincik`, `solkulakcik`, `solkarincik`, `kapakcik` parçalarıyla etiketlenir. `ritim` vurgulanan organın dakikadaki atışını ayarlar (insan 72, köpek 100). Akış uçları için ek noktalar: bitkide hava ve gunes, hücrede disari, Dünya'da yuzey ve uzay; organ yoksa `simge` ve `renk`. Konum verilmezse organ yerinde durur; `x`, `y` (0-1, gövde kutusunda) ile değiştirilebilir. `akislar` en çok 4: `yol` parça kimlikleri arasında (kol, bacak, bas gibi beden noktaları da olur), `renk` anlamlı (kirmizi, mavi), `etiket` sağ üstteki açıklamada görünür. `vurgu` gerçek ritminde atar; `yakinlas` (varsayılan açık) sahnenin ortasında kamerayı ona yaklaştırır. Etiketler anatomi şeması gibi iki kenarda dizilir ve sığmazsa küçülür.
- `renk`: düğüm, nesne, karşılaştırma tarafı ve beden parçası için anlamsal renk (`kirmizi`, `mavi`, `yesil`, `sari`, `turuncu`, `mor`, `pembe`, `kahverengi`, `gri`, `siyah`, `beyaz`, `ten`, `altin`, `turkuaz` ya da `#hex`). Stilin malzemesi korunur, renk gerçek olur.
- `diyagram`: serbest kavram haritası. `nesneler` 2-7 öğe; `x`, `y` 0-1 arası konum (çizim alanı içinde), `boy` k/o/b, `not` isteğe bağlı. `baglantilar` `a` → `b` okları, isteğe bağlı `etiket`. `vurgu` bir nesnenin `id`'si; o nesne nabız gibi atar. Etiketler çakışırsa motor nesneleri iter ve küçültür; çakışmaya devam eden bağlantı etiketi gizlenir. Konum anlam taşımalı: merkez-çevre, yukarıdan aşağı, sol-sağ.
- Simgeler: 42 kendi simgemiz, Lucide'in 2400'ü aşkın ikonu (İngilizce, tireli ad: `cloud-rain`, `microscope`, `heart-pulse`) ya da yaygın Türkçe ad (`yağmur`, `hastane`, `traktör`). Her biri stilin işleme biçimiyle çizilir; dolgulu stillerde stilin malzemesinden bir rozetin üstüne. `node simge.js ara <kelime>` ad önerir, `node simge.js kontrol <storyboard>` denetler. Kendi simgeler: disli, damla, alev, yaprak, gunes, simsek, insan, ev, sunucu, telefon, para, grafik, kitap, kalp, fincan, dunya, kamyon, fabrika, bulut, kilit, saat, miknatis, atom, hucre, ari, cicek, araba, ampul, beyin, goz, mesaj, dosya, anahtar, hedef, terazi, agac, balik, kumsaati, yildiz, okul, sepet, kalkan.
- `sayi`: baştaki ve sondaki metin korunur, sayı kısmı sıfırdan sayar (`%86`, `3,2 milyon`, `9 bar`).
- Önerilen biçimler: yatay 1280×720, dikey 720×1280, kare 1080×1080.

## Dosyalar

| Dosya | Görev |
|---|---|
| `cizerler.js` | Bütün stillerin çizerleri, genel sahne türleri, storyboard oynatıcı |
| `sahne.html` | Tek bir tuval; `hazirla(sb)`, `kare(t, alt, obturator)` açar |
| `ses.js` | Müzik ve efekt sentezi (`sesUret(sb)` → WAV) |
| `render.js` | Kareler, kodlama, ses, mastering |
| `denetim.js` | Yazı denetimi |
| `inceleme.js` | Kalite puanı (kontrast, okuma, hareket, boş kare, ses) |
| `simge.js` | Simge arama ve storyboard simge kontrolü |
| `hizala.js` | Seslendirme dökümündeki gerçek kelime zamanlarını storyboard'a işler (`kelimeZaman`), `--sureler` ile sahne sınırlarını cümle aralarına taşır |
| `lucide.js`, `lucide-etiket.json` | Lucide ikon yolları ve arama etiketleri (ISC, `LICENSE-lucide.txt`) |
| `kontak.js` | Kontak sayfası |
| `ornekler/` | 13 stil için hazır storyboard + seslendirmeli espresso ve kalp |
