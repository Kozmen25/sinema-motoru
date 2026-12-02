#!/usr/bin/env node
/*
  Simge arama ve storyboard simge kontrolü.
    node simge.js ara yağmur bulut        konuya uyan simge adlarını listeler
    node simge.js kontrol isler/benim.json storyboard'daki her simge adının çizilebildiğini denetler

  Simgeler: Stil Defteri'nin 42 kendi simgesi + Lucide'in 2400 ikonu (ISC, bkz. LICENSE-lucide.txt).
  Türkçe adlar (yağmur, roket, hastane…) Lucide karşılığına çevrilir.
*/
const fs = require('fs');
const path = require('path');
const STIL = require('./cizerler.js');
const LUCIDE = require('./lucide.js');

let etiket = {};
try { etiket = JSON.parse(fs.readFileSync(path.join(__dirname, 'lucide-etiket.json'), 'utf8')); } catch (e) { /* etiket dosyası yoksa yalnızca adlarla arar */ }

function ara(sozcukler) {
  sozcukler.forEach((soz) => {
    const sonuc = [], q = soz.toLowerCase();
    const dogrudan = STIL.simgeAdi(soz);
    if (dogrudan) sonuc.push([dogrudan, 100]);
    STIL.SIMGE_ADLARI.forEach((a) => { if (a.includes(q) && a !== dogrudan) sonuc.push([a, 50]); });
    Object.entries(LUCIDE.tr).forEach(([tr, en]) => { if (tr.includes(q) && en !== dogrudan) sonuc.push([en, 40]); });
    Object.keys(LUCIDE.yol).concat(Object.keys(LUCIDE.es)).forEach((a) => {
      let p = 0;
      if (a === q) p += 30; else if (a.split('-').includes(q)) p += 20; else if (a.includes(q)) p += 8;
      if ((etiket[a] || []).some((e) => e === q)) p += 12; else if ((etiket[a] || []).some((e) => e.includes(q))) p += 4;
      if (p) sonuc.push([a, p]);
    });
    const gor = new Set(), en = sonuc.sort((a, b) => b[1] - a[1]).filter(([a]) => !gor.has(a) && gor.add(a)).slice(0, 15).map(([a]) => a);
    console.log(`${soz}: ${en.length ? en.join(', ') : 'bulunamadı (İngilizce bir eş anlamlı deneyin)'}`);
  });
}

function kontrol(dosya) {
  const sb = JSON.parse(fs.readFileSync(dosya, 'utf8')), hatalar = [];
  const bak = (ad, yer) => { if (ad && !STIL.simgeAdi(ad)) hatalar.push(`${yer}: "${ad}" çizilemez`); };
  (sb.sahneler || []).forEach((sh, i) => {
    const yer = `sahne ${i + 1} (${sh.tur})`;
    (sh.dugumler || []).forEach((d) => bak(d.simge, yer));
    (sh.nesneler || []).forEach((d) => bak(d.simge, yer));
    if (sh.sol) bak(sh.sol.simge, yer); if (sh.sag) bak(sh.sag.simge, yer);
    const im = sh.imza || {};
    (im.simgeler || []).forEach((a) => bak(a, yer)); bak(im.tasiyici, yer);
  });
  if (hatalar.length) { hatalar.forEach((h) => console.log('  - ' + h)); console.log(`${hatalar.length} simge sorunu. "node simge.js ara <kelime>" ile doğru adı bulun.`); process.exit(1); }
  console.log('Bütün simgeler çizilebilir.');
}

const [komut, ...gerisi] = process.argv.slice(2);
if (komut === 'ara' && gerisi.length) ara(gerisi);
else if (komut === 'kontrol' && gerisi[0]) kontrol(gerisi[0]);
else { console.log(`Kullanım:\n  node simge.js ara <kelime…>\n  node simge.js kontrol <storyboard.json>\n\n${STIL.SIMGE_ADLARI.length} kendi simgesi + ${STIL.LUCIDE_SAYI} Lucide ikonu.`); }
