#!/usr/bin/env node
/*
  Stil Defteri yazı denetimi
  Her stili, her biçimde, her sahne türünde zaman boyunca tarar; çizilen her yazının
  kutusunu ölçer ve şunları raporlar:
    TASMA     yazı kadrajın dışına çıkıyor
    GUVENLI   yazı %4 güvenli alanın dışında
    CAKISMA   iki yazı birbirinin üstüne biniyor
  Kullanım:
    node denetim.js                     # bütün stiller, varsayılan + uzun metinler
    node denetim.js --stil tahta        # tek stil
    node denetim.js --storyboard sb.json  # bir storyboard'u denetle
    node denetim.js --altyazi             # altyazı şeridi açıkken denetle
*/
const path = require('path');
const fs = require('fs');

function arg(ad, v) { const i = process.argv.indexOf('--' + ad); return i > -1 ? process.argv[i + 1] : v; }

const BICIMLER = [['yatay', 1280, 720], ['dikey', 720, 1280], ['kare', 1080, 1080]];
const TURLER = ['imza', 'beden', 'diyagram', 'akis', 'karsilastirma', 'baslik', 'sayi', 'liste', 'kapanis'];

async function main() {
  const { chromium } = require('playwright');
  const tarayici = await chromium.launch();
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 1280 } });
  sayfa.on('pageerror', (e) => console.error('Sayfa hatası:', e.message));
  await sayfa.goto('file://' + path.join(__dirname, 'sahne.html'), { waitUntil: 'load' });
  await sayfa.evaluate(() => window.fontlar());
  if (process.argv.includes('--altyazi')) await sayfa.evaluate(() => { window.ALTYAZI = true; });
  await sayfa.addScriptTag({ content: `
    (function () {
      var P = CanvasRenderingContext2D.prototype, kayit = null;
      function olc(c, metin, x, y) {
        var m = c.measureText(metin), T = c.getTransform();
        var sol = -m.actualBoundingBoxLeft, sag = m.actualBoundingBoxRight, ust = -m.actualBoundingBoxAscent, alt = m.actualBoundingBoxDescent;
        var k = [[x + sol, y + ust], [x + sag, y + ust], [x + sol, y + alt], [x + sag, y + alt]].map(function (p) { return [T.a * p[0] + T.c * p[1] + T.e, T.b * p[0] + T.d * p[1] + T.f]; });
        var dpr = 1;
        return { metin: String(metin), x0: Math.min.apply(0, k.map(function (p) { return p[0]; })) / dpr, x1: Math.max.apply(0, k.map(function (p) { return p[0]; })) / dpr, y0: Math.min.apply(0, k.map(function (p) { return p[1]; })) / dpr, y1: Math.max.apply(0, k.map(function (p) { return p[1]; })) / dpr, a: c.globalAlpha };
      }
      var asilF = P.fillText, asilS = P.strokeText;
      P.fillText = function (m, x, y) { if (kayit && String(m).trim() && this.globalAlpha > .25) kayit.push(olc(this, m, x, y)); return asilF.apply(this, arguments); };
      P.strokeText = function (m, x, y) { if (kayit && String(m).trim() && this.globalAlpha > .25) kayit.push(olc(this, m, x, y)); return asilS.apply(this, arguments); };
      window.denetle = function (stilId, tur, M, w, h, zamanlar, sb) {
        var S = STIL.STILLER.filter(function (s) { return s.id === stilId; })[0];
        var tv = document.createElement('canvas'); tv.width = w; tv.height = h; var c = tv.getContext('2d');
        var sorun = [];
        if (window.ALTYAZI && !sb) sb = [Object.assign({}, M || {}, { tur: tur, sure: 9, imza: M || undefined, seslendirme: 'Bu cümle altyazı şeridinin uzun bir seslendirmeyi taşıyıp taşımadığını sınar. Kelimeler sırayla vurgulanır, satırlar şeride sığmalıdır.' })];
        zamanlar.forEach(function (t) {
          if (sb && STIL.gecisteMi(t, S, sb)) return; /* kaydırma geçişinde yazının kadrajdan kayması kasıtlı */
          kayit = [];
          c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
          if (sb) STIL.storyboard(c, w, h, t, S, sb, { altyazi: !!window.ALTYAZI }); else STIL.sahne(c, w, h, t, S, tur, M);
          c.restore();
          var kutular = kayit; kayit = null;
          var g = Math.min(w, h) * .04;
          kutular.forEach(function (k, i) {
            if (k.x0 < -1 || k.y0 < -1 || k.x1 > w + 1 || k.y1 > h + 1) sorun.push({ tur: 'TASMA', t: t, metin: k.metin, kutu: [k.x0, k.y0, k.x1, k.y1].map(Math.round) });
            else if (k.x0 < g - 1 || k.y0 < g - 1 || k.x1 > w - g + 1 || k.y1 > h - g + 1) sorun.push({ tur: 'GUVENLI', t: t, metin: k.metin, kutu: [k.x0, k.y0, k.x1, k.y1].map(Math.round) });
            for (var j = i + 1; j < kutular.length; j++) {
              var o = kutular[j], ix = Math.min(k.x1, o.x1) - Math.max(k.x0, o.x0), iy = Math.min(k.y1, o.y1) - Math.max(k.y0, o.y0);
              if (ix > 2 && iy > 2) {
                var kucuk = Math.min((k.x1 - k.x0) * (k.y1 - k.y0), (o.x1 - o.x0) * (o.y1 - o.y0));
                if (ix * iy > kucuk * .12 && k.metin !== o.metin) sorun.push({ tur: 'CAKISMA', t: t, metin: k.metin + '  ×  ' + o.metin });
              }
            }
          });
        });
        return sorun;
      };
    })();` });

  /* uzun metin: stilin metin alanlarındaki karakter sınırına kadar doldurulmuş Türkçe metin */
  const KELIMELER = 'Güçlü İşığın Şeklini Çözümleyen Öğrenciler Ağaçlarda Görülmüş Değişimi Ölçüyor Yağmurun Ürünlere Etkisini'.split(' ');
  function doldur(n) { let s = '', i = 0; while (s.length < n) { s += (s ? ' ' : '') + KELIMELER[i++ % KELIMELER.length]; } return s.slice(0, n).trim(); }
  function uzunM(S) {
    const M = {}, alan = S.alan || '';
    const sinir = (k, v) => { const m = alan.match(new RegExp('"' + k + '"\\s*:\\s*\\[?\\s*"[^"]*?en çok (\\d+)')); return m ? Number(m[1]) : v; };
    ['etiket', 'baslik', 'alt'].forEach((k) => { M[k] = doldur(sinir(k, k === 'etiket' ? 24 : 40)); });
    M.sayi = '%86,5';
    ['basliklar', 'adimlar', 'notlar'].forEach((k) => { const n = sinir(k, 12); M[k] = Array.from({ length: 7 }, (_, i) => doldur(n - (i % 2))); });
    M.maddeler = Array.from({ length: 4 }, () => doldur(30));
    M.dugumler = Array.from({ length: 5 }, (_, i) => ({ ad: doldur(12), simge: ['disli', 'damla', 'insan', 'sunucu', 'yildiz'][i], not: doldur(10) }));
    M.sol = { ad: doldur(12), simge: 'saat', maddeler: [doldur(22), doldur(22), doldur(22)] };
    M.sag = { ad: doldur(12), simge: 'simsek', maddeler: [doldur(22), doldur(22), doldur(22)] };
    M.nesneler = Array.from({ length: 7 }, (_, i) => ({ id: 'n' + i, ad: doldur(12), simge: ['disli', 'damla', 'insan', 'sunucu', 'yildiz', 'kalp', 'ev'][i], x: [.5, .1, .9, .1, .9, .3, .7][i], y: [.5, .1, .1, .9, .9, .5, .5][i], boy: i ? 'o' : 'b', not: doldur(10) }));
    M.baglantilar = [1, 2, 3, 4, 5, 6].map((i) => ({ a: 'n0', b: 'n' + i, etiket: doldur(14) }));
    M.vurgu = 'n0';
    M.govde = 'insan'; M.vurgu = 'kalp';
    M.parcalar = [['kalp', 'kalp'], ['akciger', 'akciger'], ['beyin', 'beyin'], ['mide', 'mide'], ['karaciger', 'karaciger'], ['bobrek', 'bobrek'], ['kas', null]].map(([id, org]) => (Object.assign({ id, ad: doldur(14), not: doldur(16) }, org ? { organ: org } : { simge: 'dumbbell', x: .8, y: .7 })));
    M.akislar = [{ yol: ['kalp', 'akciger', 'kalp'], renk: 'mavi', etiket: doldur(18) }, { yol: ['kalp', 'beyin'], renk: 'kirmizi', etiket: doldur(18) }, { yol: ['kalp', 'mide'], renk: 'kirmizi', etiket: doldur(18) }, { yol: ['bobrek', 'kalp'], renk: 'mavi', etiket: doldur(18) }];
    M.simgeler = ['cloud-rain', 'rocket', 'hospital', 'tractor'];
    M.tasiyici = 'droplet';
    M.degerler = [12, 40, 33, 90, 70, 120];
    return M;
  }

  const stiller = await sayfa.evaluate(() => STIL.STILLER.map((s) => ({ id: s.id, alan: s.alan, dongu: s.dongu })));
  const secim = arg('stil');
  const sbYol = arg('storyboard');
  let toplam = 0;
  const rapor = [];

  async function calis(etiket, stilId, tur, M, w, h, sure, sb) {
    const zamanlar = []; for (let t = 0.1; t < sure; t += 0.2) zamanlar.push(Number(t.toFixed(2)));
    const sorun = await sayfa.evaluate(([a, b, c, d, e, f, g]) => window.denetle(a, b, c, d, e, f, g), [stilId, tur, M, w, h, zamanlar, sb || null]);
    const tekil = {};
    sorun.forEach((s) => { const k = s.tur + '|' + s.metin; if (!tekil[k]) tekil[k] = s; });
    Object.values(tekil).forEach((s) => { rapor.push(Object.assign({ yer: etiket }, s)); toplam++; });
  }

  if (sbYol) {
    const sb = JSON.parse(fs.readFileSync(sbYol, 'utf8'));
    const sure = sb.sahneler.reduce((a, x) => a + x.sure, 0);
    await calis(path.basename(sbYol), sb.stil, null, null, sb.genislik || 1280, sb.yukseklik || 720, sure, sb.sahneler);
  } else {
    for (const S of stiller) {
      if (secim && S.id !== secim) continue;
      for (const [bad, w, h] of BICIMLER) {
        for (const tur of TURLER) {
          for (const [mAd, M] of [['varsayılan', null], ['uzun', uzunM(S)]]) {
            if (['imza', 'akis', 'karsilastirma', 'diyagram'].indexOf(tur) < 0 && mAd === 'varsayılan') continue;
            await calis(`${S.id} ${bad} ${tur} ${mAd}`, S.id, tur, M, w, h, tur === 'imza' ? (S.dongu || 8) : 6);
          }
        }
      }
    }
  }
  await tarayici.close();

  const gruplu = {};
  rapor.forEach((r) => { (gruplu[r.yer] = gruplu[r.yer] || []).push(r); });
  Object.keys(gruplu).forEach((yer) => {
    console.log('\n' + yer);
    gruplu[yer].slice(0, 6).forEach((r) => console.log(`  ${r.tur.padEnd(8)} t=${r.t}  ${r.metin.slice(0, 70)}${r.kutu ? '  ' + JSON.stringify(r.kutu) : ''}`));
    if (gruplu[yer].length > 6) console.log(`  … ${gruplu[yer].length - 6} sorun daha`);
  });
  const sayac = rapor.reduce((a, r) => { a[r.tur] = (a[r.tur] || 0) + 1; return a; }, {});
  console.log(`\nToplam ${toplam} sorun: ${JSON.stringify(sayac)}`);
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(rapor, null, 1));
  process.exit(toplam ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
