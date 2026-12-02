#!/usr/bin/env node
/*
  Stil Defteri kalite incelemesi: bir storyboard'u karelerden puanlar.
    node inceleme.js <storyboard.json> [--mp4 cikti.mp4] [--json rapor.json]

  Ölçülenler
    KONTRAST    her yazının rengi ile arkasındaki zeminin WCAG kontrast oranı (büyük yazı ≥ 3, küçük ≥ 4.5)
    OKUMA       her tam yazının ekranda kalma süresi ≥ karakter ÷ 17 + 0.8 sn (seslendirmeyle birlikte)
    DURAGAN     2.5 sn'den uzun neredeyse hareketsiz bölüm
    BOS         neredeyse tek renk kare (geçiş anları hariç)
    SES         (--mp4 ile) entegre ses -14 ± 1 LUFS, tepe ≤ -1 dBTP
    ANLATI      giriş-gelişme-sonuç: kanca ve tanıtımla başlar, girişte yakın plana dalmaz, özetle ve en az 3 sn'lik kapanışla biter
  Çıktı: kategori puanları (10 üzerinden) ve zaman damgalı sorun listesi.
*/
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
function arg(a, v) { const i = process.argv.indexOf('--' + a); return i > -1 ? process.argv[i + 1] : v; }

async function main() {
  const girdi = process.argv[2];
  if (!girdi || girdi.startsWith('--')) { console.error('Kullanım: node inceleme.js <storyboard.json> [--mp4 cikti.mp4] [--json rapor.json]'); process.exit(1); }
  const sb = JSON.parse(fs.readFileSync(girdi, 'utf8'));
  const W = sb.genislik || 1280, H = sb.yukseklik || 720;
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: Math.min(W, 1920), height: Math.min(H, 1920) } });
  p.on('pageerror', (e) => console.error('Sahne hatası:', e.message));
  await p.goto('file://' + path.join(__dirname, 'sahne.html'), { waitUntil: 'load' });
  await p.evaluate(() => window.fontlar());
  const sonuc = await p.evaluate((sb) => {
    const S = STIL.STILLER.find((x) => x.id === sb.stil);
    const W = sb.genislik || 1280, H = sb.yukseklik || 720, top = STIL.sureToplam(sb.sahneler);
    const tv = document.createElement('canvas'); tv.width = W; tv.height = H; const c = tv.getContext('2d', { willReadFrequently: true });
    const kk = document.createElement('canvas'); kk.width = 96; kk.height = Math.round(96 * H / W); const kc = kk.getContext('2d', { willReadFrequently: true });
    function lum(r, g, b) { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); }
    function renk(st) {
      if (typeof st !== 'string') return null;
      let m = st.match(/^#([0-9a-f]{6})$/i); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255, 1]; }
      m = st.match(/rgba?\(([^)]+)\)/); if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; }
      return null;
    }
    const P = CanvasRenderingContext2D.prototype, asil = P.fillText; let kayit = null;
    P.fillText = function (m, x, y) {
      if (kayit && this === c && String(m).trim().length > 1 && this.globalAlpha > .6) {
        const ol = this.measureText(m), T = this.getTransform();
        const x0 = T.a * (x - ol.actualBoundingBoxLeft) + T.e, x1 = T.a * (x + ol.actualBoundingBoxRight) + T.e, y0 = T.d * (y - ol.actualBoundingBoxAscent) + T.f, y1 = T.d * (y + ol.actualBoundingBoxDescent) + T.f;
        const bx = Math.max(0, Math.floor(x0)), by = Math.max(0, Math.floor(y0)), bw = Math.min(W - bx, Math.ceil(x1 - x0)), bh = Math.min(H - by, Math.ceil(y1 - y0));
        const yr = renk(this.fillStyle);
        if (bw > 2 && bh > 2 && yr && yr[3] > .6) {
          const d = c.getImageData(bx, by, bw, bh).data, L = [];
          for (let i = 0; i < d.length; i += 16) L.push(lum(d[i], d[i + 1], d[i + 2]));
          L.sort((a, b) => a - b);
          const zemin = L[Math.floor(L.length / 2)], yazi = lum(yr[0], yr[1], yr[2]);
          const oran = (Math.max(zemin, yazi) + .05) / (Math.min(zemin, yazi) + .05);
          kayit.push({ metin: String(m), oran: oran, buyuk: (y1 - y0) >= Math.min(W, H) * .045 });
        } else kayit.push({ metin: String(m), oran: null });
      }
      return asil.apply(this, arguments);
    };
    const adim = .1, kareler = [];
    let onceki = null;
    for (let t = 0; t < top; t += adim) {
      kayit = [];
      c.save(); STIL.storyboard(c, W, H, t, S, sb.sahneler); c.restore();
      const yazilar = kayit; kayit = null;
      kc.drawImage(tv, 0, 0, kk.width, kk.height);
      const d = kc.getImageData(0, 0, kk.width, kk.height).data;
      let fark = 0, ort = 0, kare = 0; const L = [];
      for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); L.push(l); ort += l; if (onceki) fark += Math.abs(l - onceki[i / 4]); }
      ort /= L.length; L.forEach((l) => { kare += (l - ort) * (l - ort); });
      kareler.push({ t: +t.toFixed(2), yazilar, fark: onceki ? fark / L.length : null, sapma: Math.sqrt(kare / L.length), gecis: STIL.gecisteMi(t, S, sb.sahneler) });
      onceki = L;
    }
    return { top, kareler };
  }, sb);
  await b.close();

  const sorunlar = [];
  /* kontrast */
  let kSay = 0, kKotu = 0; const kGoruldu = {};
  sonuc.kareler.forEach((k) => k.yazilar.forEach((y) => {
    if (y.oran == null || k.gecis) return; kSay++;
    const esik = y.buyuk ? 3 : 4.5;
    if (y.oran < esik) { kKotu++; if (!kGoruldu[y.metin]) { kGoruldu[y.metin] = 1; sorunlar.push({ tur: 'KONTRAST', t: k.t, ayrinti: `"${y.metin.slice(0, 40)}" oran ${y.oran.toFixed(2)} (gereken ${esik})` }); } }
  }));
  /* okuma süresi: tam metinler (daktilo ara hâlleri hariç) */
  const sure = {}, tum = new Set();
  sonuc.kareler.forEach((k) => { const bu = new Set(k.yazilar.map((y) => y.metin)); bu.forEach((m) => { tum.add(m); sure[m] = (sure[m] || 0) + .1; }); });
  const metinler = [...tum].filter((m) => ![...tum].some((o) => o !== m && o.startsWith(m)));
  /* sayaç ara değerleri (0'dan hedefe sayan rakamlar) okuma ölçümüne girmez; yalnızca en uzun görünen sayı ölçülür */
  const sayisal = metinler.filter((m) => /^[^\p{L}]*\d[^\p{L}]*$/u.test(m));
  const enUzunSayi = sayisal.sort((a, b) => sure[b] - sure[a])[0];
  for (let i = metinler.length - 1; i >= 0; i--) if (sayisal.includes(metinler[i]) && metinler[i] !== enUzunSayi && sure[metinler[i]] < .5) metinler.splice(i, 1);
  let oSay = 0, oKotu = 0;
  metinler.forEach((m) => {
    if (m.replace(/\s/g, '').length < 3) return; oSay++;
    const gerek = m.replace(/\s/g, '').length / 17 + .8;
    if (sure[m] + 1e-6 < gerek) { oKotu++; sorunlar.push({ tur: 'OKUMA', t: null, ayrinti: `"${m.slice(0, 40)}" ${sure[m].toFixed(1)} sn ekranda (gereken ${gerek.toFixed(1)} sn)` }); }
  });
  /* durağanlık ve boş kare */
  let durgunBas = null, enUzun = 0, bos = 0, bildirildi = false;
  sonuc.kareler.forEach((k) => {
    if (k.fark != null && k.fark < .12) { if (durgunBas == null) durgunBas = k.t; const u = k.t - durgunBas; if (u > enUzun) enUzun = u; if (u > 2.5 && !bildirildi) { bildirildi = true; sorunlar.push({ tur: 'DURAGAN', t: durgunBas, ayrinti: `${durgunBas.toFixed(1)} sn'den itibaren 2,5 sn'den uzun hareket yok` }); } }
    else { durgunBas = null; bildirildi = false; }
    if (!k.gecis && k.sapma < 2) { bos++; if (bos === 1) sorunlar.push({ tur: 'BOS', t: k.t, ayrinti: 'neredeyse tek renk kare' }); }
  });
  /* anlatı yapısı: giriş, gelişme, sonuç */
  const SH = sb.sahneler, TOP = SH.reduce((a, x) => a + x.sure, 0), anlati = [];
  const bolumOf = (x, i) => x.bolum || (i === 0 ? 'giris' : i === SH.length - 1 ? 'sonuc' : 'gelisme');
  const ilk = SH[0], son = SH[SH.length - 1], basSure = SH.filter((x, i) => bolumOf(x, i) === 'giris').reduce((a, x) => a + x.sure, 0), sonSure = SH.filter((x, i) => bolumOf(x, i) === 'sonuc').reduce((a, x) => a + x.sure, 0);
  if (!(ilk.tur === 'baslik' || (bolumOf(ilk, 0) === 'giris' && (ilk.baslik || (ilk.imza && ilk.imza.baslik))))) anlati.push('video bir girişle (kanca ve başlık) başlamıyor; ilk sahne doğrudan konunun ortasına giriyor');
  SH.forEach((x, i) => { if (bolumOf(x, i) === 'giris' && x.tur === 'beden' && x.yakinlas !== false) anlati.push(`giriş sahnesi ${i + 1} yakın plana dalıyor; girişte konunun bütünü geniş planda gösterilmeli (yakinlas: false)`); });
  if (basSure < TOP * .1) anlati.push(`giriş çok kısa (${basSure.toFixed(1)} sn, sürenin %${Math.round(basSure / TOP * 100)}'i; en az %10-15)`);
  if (!(bolumOf(son, SH.length - 1) === 'sonuc')) anlati.push('son sahne sonuç bölümü değil');
  if (son.sure < 3) anlati.push(`kapanış ${son.sure} sn; en az 3 sn olmalı, video aniden bitiyor`);
  if (sonSure < TOP * .1) anlati.push(`sonuç çok kısa (${sonSure.toFixed(1)} sn; en az sürenin %10-15'i)`);
  const sira = { giris: 0, gelisme: 1, sonuc: 2 }; let enb = 0; SH.forEach((x, i) => { const b = sira[bolumOf(x, i)]; if (b < enb) anlati.push(`sahne ${i + 1} bölüm sırasını bozuyor (${bolumOf(x, i)})`); enb = Math.max(enb, b); });
  if (!SH.some((x, i) => bolumOf(x, i) === 'gelisme')) anlati.push('gelişme bölümü yok');
  anlati.forEach((a) => sorunlar.push({ tur: 'ANLATI', t: null, ayrinti: a }));
  /* ses */
  let ses = null; const mp4 = arg('mp4');
  if (mp4) {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-i', mp4, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
    const I = (r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop(), pk = (r.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop();
    ses = { lufs: I ? Number(I.match(/-?[\d.]+/)[0]) : null, tepe: pk ? Number(pk.match(/-?[\d.]+/)[0]) : null };
    if (ses.lufs == null) sorunlar.push({ tur: 'SES', t: null, ayrinti: 'ses akışı yok' });
    else { if (Math.abs(ses.lufs + 14) > 1) sorunlar.push({ tur: 'SES', t: null, ayrinti: `entegre ${ses.lufs} LUFS (hedef -14)` }); if (ses.tepe > -1) sorunlar.push({ tur: 'SES', t: null, ayrinti: `tepe ${ses.tepe} dBFS (> -1)` }); }
  }
  const puan = (oran) => Math.max(1, Math.round(10 - oran * 30));
  const puanlar = {
    kontrast: kSay ? puan(kKotu / kSay) : 10,
    okuma: oSay ? puan(oKotu / oSay) : 10,
    hareket: enUzun > 2.5 ? Math.max(1, 10 - Math.round((enUzun - 2.5) * 2)) : 10,
    bos_kare: bos ? Math.max(1, 10 - bos) : 10,
    anlati: Math.max(1, 10 - anlati.length * 3)
  };
  if (ses) puanlar.ses = ses.lufs == null ? 1 : Math.max(1, 10 - Math.round(Math.abs(ses.lufs + 14) * 2) - (ses.tepe > -1 ? 3 : 0));
  const genel = Math.round(Object.values(puanlar).reduce((a, b) => a + b, 0) / Object.values(puanlar).length * 10) / 10;
  console.log(`\n${path.basename(girdi)} · ${sonuc.top.toFixed(1)} sn · stil: ${sb.stil}`);
  Object.entries(puanlar).forEach(([k, v]) => console.log(`  ${k.padEnd(9)} ${'█'.repeat(v)}${'░'.repeat(10 - v)} ${v}/10`));
  console.log(`  GENEL     ${genel}/10${ses ? `   (ses ${ses.lufs} LUFS, tepe ${ses.tepe} dBFS)` : ''}`);
  sorunlar.slice(0, 12).forEach((s) => console.log(`  - ${s.tur.padEnd(8)} ${s.t != null ? 't=' + s.t + ' ' : ''}${s.ayrinti}`));
  if (sorunlar.length > 12) console.log(`  … ${sorunlar.length - 12} sorun daha`);
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ dosya: girdi, puanlar, genel, ses, sorunlar }, null, 1));
}
main().catch((e) => { console.error(e); process.exit(2); });
