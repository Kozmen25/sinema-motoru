#!/usr/bin/env node
/*
  Bilgi kapsülü render: node kapsul-render.js <sb.json> <video.mp4> [--fps 30] [--kareler 1,5.2,9] [--alt 1]
  --kareler verilirse yalnızca o saniyelerin PNG karelerini yazar (önizleme).
  Çıktı yalnızca görüntüdür; ses ayrıca karıştırılır (kapsul-ses.py).
*/
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
function arg(ad, v) { const i = process.argv.indexOf('--' + ad); return i > -1 ? process.argv[i + 1] : v; }
(async () => {
  const [girdi, cikti] = process.argv.slice(2).filter((a, i, d) => !a.startsWith('--') && !(d[i - 1] || '').startsWith('--'));
  const fps = Number(arg('fps', 30)), kareler = arg('kareler', null);
  const sb = JSON.parse(fs.readFileSync(girdi, 'utf8'));
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: sb.genislik, height: sb.yukseklik } });
  p.on('pageerror', (e) => console.error('Sahne hatası:', e.message));
  await p.goto('file://' + path.join(__dirname, arg('sayfa', 'kapsul.html')), { waitUntil: 'load' });
  if (!(await p.evaluate(() => window.fontlar()))) console.warn('Uyarı: yazı tipleri yüklenemedi');
  const sure = await p.evaluate((s) => window.hazirla(s), sb);
  if (kareler) {
    for (const t of kareler.split(',').map(Number)) {
      const v = await p.evaluate((t) => window.kare(t), t);
      const yol = cikti.replace(/\.[^.]+$/, '') + '-' + t.toFixed(2) + '.jpg';
      fs.writeFileSync(yol, Buffer.from(v.slice(v.indexOf(',') + 1), 'base64')); console.log(yol);
    }
    await b.close(); return;
  }
  const ar = (arg('aralik', '') || '').split(',').filter(Boolean).map(Number);
  const i0 = ar.length ? Math.round(ar[0] * fps) : 0, n = ar.length ? Math.min(Math.round(sure * fps), Math.round(ar[1] * fps)) : Math.round(sure * fps), bas = Date.now();
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'noise=alls=4:allf=t', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-crf', '18', '-movflags', '+faststart', cikti], { stdio: ['pipe', 'inherit', 'inherit'] });
  const bitti = new Promise((ok, h) => ff.on('close', (k) => (k === 0 ? ok() : h(new Error('ffmpeg ' + k)))));
  for (let i = i0; i < n; i++) {
    const v = await p.evaluate((t) => window.kare(t), i / fps);
    if (!ff.stdin.write(Buffer.from(v.slice(v.indexOf(',') + 1), 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % (fps * 5) === 0) console.log(`kare ${i}/${n} (${((Date.now() - bas) / 1000).toFixed(0)} sn)`);
  }
  ff.stdin.end(); await bitti; await b.close();
  console.log(`${n} kare, ${sure.toFixed(2)} sn → ${cikti} (${((Date.now() - bas) / 1000).toFixed(0)} sn)`);
})().catch((e) => { console.error(e); process.exit(1); });
