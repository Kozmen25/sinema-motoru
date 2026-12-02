#!/usr/bin/env node
/* Kontak sayfası: bütün stillerin imza sahnesini bir biçimde, verilen zaman oranında tek görüntüde gösterir.
   node kontak.js <cikti.png> [--bicim yatay|dikey|kare] [--oran 0.7] [--tur imza] */
const path = require('path');
function arg(a, v) { const i = process.argv.indexOf('--' + a); return i > -1 ? process.argv[i + 1] : v; }
(async () => {
  const { chromium } = require('playwright');
  const B = { yatay: [640, 360, 4], dikey: [270, 480, 6], kare: [360, 360, 6] }[arg('bicim', 'yatay')];
  const oran = Number(arg('oran', 0.7)), tur = arg('tur', 'imza');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1200 } });
  await p.goto('file://' + path.join(__dirname, 'sahne.html')); await p.evaluate(() => window.fontlar());
  const veri = await p.evaluate(([w, h, sut, oran, tur]) => {
    const L = STIL.STILLER, sat = Math.ceil(L.length / sut), tv = document.createElement('canvas');
    tv.width = w * sut; tv.height = h * sat; const c = tv.getContext('2d');
    L.forEach((S, i) => { c.save(); c.translate((i % sut) * w, Math.floor(i / sut) * h); c.beginPath(); c.rect(0, 0, w, h); c.clip(); STIL.sahne(c, w, h, (S.dongu || 8) * oran, S, tur, null); c.restore(); c.strokeStyle = '#000'; c.strokeRect((i % sut) * w, Math.floor(i / sut) * h, w, h); });
    return tv.toDataURL('image/png');
  }, [B[0], B[1], B[2], oran, tur]);
  require('fs').writeFileSync(process.argv[2], Buffer.from(veri.split(',')[1], 'base64'));
  await b.close(); console.log('✓ ' + process.argv[2]);
})();
