#!/usr/bin/env node
/*
  Seslendirmenin gerçek kelime zamanlarını storyboard'a işler; altyazıda konuşulan kelime sese tam oturur.
    node hizala.js <storyboard.json> <kelimeler.json> [--yaz]
  kelimeler.json: [{"text": "Kalbin", "start": 0.12, "end": 0.48}, ...]  (ElevenLabs Scribe, Whisper ya da benzeri;
  "word"/"start"/"end" ya da "k"/"bas"/"son" adları da kabul edilir). Zamanlar videonun başına göre saniye.
  Her sahnenin "seslendirme" metnindeki kelimeler sırayla dökümdeki kelimelerle eşleştirilir ve sahneye
  "kelimeZaman": [[bas, son], ...] yazılır. --sureler sahne sınırlarını cümleler arasındaki boşluğun ortasına
  taşır (sahne görüntüsü konuşulan cümleyle aynı anda değişir). --yaz verilmezse yalnızca rapor verir.
*/
const fs = require('fs');
const [sbYol, kYol] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!sbYol || !kYol) { console.error('Kullanım: node hizala.js <storyboard.json> <kelimeler.json> [--yaz]'); process.exit(1); }
const sb = JSON.parse(fs.readFileSync(sbYol, 'utf8'));
let K = JSON.parse(fs.readFileSync(kYol, 'utf8'));
if (!Array.isArray(K)) K = K.words || K.kelimeler || [];
K = K.map((w) => ({ m: String(w.text || w.word || w.k || ''), bas: Number(w.start ?? w.bas), son: Number(w.end ?? w.son) }))
  .filter((w) => w.m.trim() && /[\p{L}\p{N}]/u.test(w.m) && isFinite(w.bas));
const norm = (v) => v.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
let i = 0, eslesen = 0, toplam = 0;
sb.sahneler.forEach((sh, si) => {
  const kel = String(sh.seslendirme || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!kel.length) return;
  const z = [];
  kel.forEach((k) => {
    toplam++;
    const n = norm(k); let bul = -1;
    for (let j = i; j < Math.min(K.length, i + 6); j++) if (norm(K[j].m) === n || (n.length > 3 && norm(K[j].m).startsWith(n.slice(0, 4)))) { bul = j; break; }
    if (bul > -1) { z.push([+K[bul].bas.toFixed(3), +K[bul].son.toFixed(3)]); i = bul + 1; eslesen++; }
    else z.push(null);
  });
  /* eşleşmeyenleri komşularından doldur */
  z.forEach((v, j) => { if (v) return; const once = z.slice(0, j).reverse().find(Boolean), sonra = z.slice(j + 1).find(Boolean); const a = once ? once[1] : (sonra ? sonra[0] - .3 : 0), b = sonra ? sonra[0] : a + .3; z[j] = [+a.toFixed(3), +Math.max(a + .05, b).toFixed(3)]; });
  sh.kelimeZaman = z;
  const bas = sb.sahneler.slice(0, si).reduce((t, x) => t + x.sure, 0), son = bas + sh.sure;
  const tasan = z.filter((v) => v[0] < bas - .2 || v[1] > son + .2).length;
  console.log(`sahne ${si + 1} (${sh.tur}): ${kel.length} kelime, ${z[0][0].toFixed(2)}–${z[z.length - 1][1].toFixed(2)} sn, sahne ${bas.toFixed(2)}–${son.toFixed(2)}${tasan ? `  UYARI: ${tasan} kelime sahne dışında` : ''}`);
});
console.log(`${eslesen}/${toplam} kelime dökümle eşleşti.`);
if (process.argv.includes('--sureler')) {
  const S = sb.sahneler, uc = S.map((sh) => sh.kelimeZaman ? [sh.kelimeZaman[0][0], sh.kelimeZaman[sh.kelimeZaman.length - 1][1]] : null);
  let onceki = 0;
  S.forEach((sh, si) => {
    let son;
    const sonraki = uc.slice(si + 1).find(Boolean);
    if (si === S.length - 1) son = Math.max(onceki + sh.sure, uc[si] ? uc[si][1] + .85 : 0);
    else if (uc[si] && sonraki) son = (uc[si][1] + sonraki[0]) / 2;
    else son = onceki + sh.sure;
    const yeni = +(son - onceki).toFixed(3);
    if (Math.abs(yeni - sh.sure) > .05) console.log(`  sahne ${si + 1}: ${sh.sure} sn -> ${yeni} sn`);
    sh.sure = yeni; onceki = son;
  });
}
if (process.argv.includes('--yaz')) { fs.writeFileSync(sbYol, JSON.stringify(sb, null, 1)); console.log('Yazıldı: ' + sbYol); }
