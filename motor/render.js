#!/usr/bin/env node
/*
  Stil Defteri render motoru
  Kullanım:  node render.js <storyboard.json> <cikti.mp4> [seçenekler]

  Seçenekler:
    --fps 30             kare hızı
    --alt 8              hareket bulanıklığı için alt kare sayısı (1 = kapalı)
    --obturator 180      obtüratör açısı (derece); 180 = karenin yarısı boyunca pozlama
    --gren 6             film greni (0 = yok); verilmezse stilin kendi değeri
    --ses vo.mp3         seslendirme kaydı; müzik altında kısılır
    --sessiz             müzik ve efekt üretme
    --muziksiz           yalnızca efekt üret

  storyboard.json şeması için README.md'ye bakın.
  Akış: kareler (alt kare ortalamasıyla) → ffmpeg (H.264, gren) → sentez müzik + efekt (WebAudio)
        → seslendirmeyle karıştırma → iki geçişli loudnorm (-14 LUFS, -1 dBTP) → MP4.
*/
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

function arg(ad, v) { const i = process.argv.indexOf('--' + ad); return i > -1 ? process.argv[i + 1] : v; }
function bayrak(ad) { return process.argv.includes('--' + ad); }

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error('ffmpeg hatası:\n' + (r.stderr || '').split('\n').slice(-12).join('\n'));
  return r.stderr || '';
}

async function main() {
  const girdiler = process.argv.slice(2).filter((a, i, d) => !a.startsWith('--') && !(d[i - 1] || '').startsWith('--') || ['--sessiz', '--muziksiz', '--altyazi'].includes(d[i - 1]));
  const [girdi, cikti] = girdiler;
  if (!girdi || !cikti) {
    console.error('Kullanım: node render.js <storyboard.json> <cikti.mp4> [--fps 30] [--alt 8] [--gren 6] [--ses vo.mp3] [--sessiz] [--altyazi]');
    process.exit(1);
  }
  const fps = Number(arg('fps', 30));
  const alt = Math.max(1, Number(arg('alt', 8)));
  const obturator = Number(arg('obturator', 180)) / 360 / fps;
  const vo = arg('ses', null);
  const sb = JSON.parse(fs.readFileSync(girdi, 'utf8'));
  sb.genislik = sb.genislik || 1280;
  sb.yukseklik = sb.yukseklik || 720;
  sb.sesVar = !!vo;

  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.error('Playwright bulunamadı. Önce: npm install'); process.exit(1); }

  const tarayici = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const sayfa = await tarayici.newPage({ viewport: { width: Math.min(sb.genislik, 1920), height: Math.min(sb.yukseklik, 1920) } });
  sayfa.on('pageerror', (e) => console.error('Sahne hatası:', e.message));
  await sayfa.goto('file://' + path.join(__dirname, 'sahne.html'), { waitUntil: 'load' });
  if (!(await sayfa.evaluate(() => window.fontlar()))) console.warn('Uyarı: Google Fonts yüklenemedi, yedek yazı tipleri kullanılacak.');
  const bilgi = await sayfa.evaluate((id) => window.stilBilgi(id), sb.stil);
  if (!bilgi) { console.error('Bilinmeyen stil: ' + sb.stil); process.exit(1); }
  if (bilgi.rend === 'studyo' && !(await sayfa.evaluate(() => typeof THREE !== 'undefined'))) console.warn('Uyarı: three.js yüklenemedi; Stüdyo 3B düz yedek görünümle çizilecek.');
  const gren = Number(arg('gren', bilgi.gren));

  const sure = await sayfa.evaluate((s) => window.hazirla(s), Object.assign({}, sb, { altyazi: bayrak('altyazi') }));
  const srt = await sayfa.evaluate(() => window.srt());
  if (srt.trim()) { const srtYol = cikti.replace(/\.[^.\/]+$/, '') + '.srt'; fs.writeFileSync(srtYol, srt); console.log('Altyazı dosyası: ' + srtYol + (bayrak('altyazi') ? ' (videoya da yakıldı)' : ' (videoya yakmak için --altyazi)')); }
  const kareSayisi = Math.round(sure * fps);
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'stil-'));
  const video = path.join(gecici, 'video.mp4');

  /* 1. görüntü */
  const vf = gren > 0 ? ['-vf', `noise=alls=${Math.round(gren * .6)}:allf=t`] : [];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...vf,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-maxrate', Math.round(sb.genislik * sb.yukseklik * fps / 1e6 * .16) + 'M', '-bufsize', Math.round(sb.genislik * sb.yukseklik * fps / 1e6 * .32) + 'M', '-tune', 'film', '-movflags', '+faststart', video], { stdio: ['pipe', 'inherit', 'inherit'] });
  const bitis = new Promise((ok, hata) => ff.on('close', (k) => (k === 0 ? ok() : hata(new Error('ffmpeg çıkış kodu ' + k)))));
  const baslangic = Date.now();
  for (let i = 0; i < kareSayisi; i++) {
    const veri = await sayfa.evaluate(([t, a, o]) => window.kare(t, a, o), [i / fps, alt, obturator]);
    const tampon = Buffer.from(veri.slice(veri.indexOf(',') + 1), 'base64');
    if (!ff.stdin.write(tampon)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % fps === 0) process.stdout.write(`\r${sb.stil}: ${i}/${kareSayisi} kare`);
  }
  ff.stdin.end();
  await bitis;

  /* 2. ses */
  if (bayrak('sessiz') && !vo) {
    fs.copyFileSync(video, cikti);
  } else {
    let yatak = null;
    if (!bayrak('sessiz')) {
      const b64 = await sayfa.evaluate((s) => window.sesUret(s), Object.assign({}, sb, { muziksiz: bayrak('muziksiz') }));
      yatak = path.join(gecici, 'yatak.wav');
      fs.writeFileSync(yatak, Buffer.from(b64, 'base64'));
    }
    const karisim = path.join(gecici, 'karisim.wav');
    if (yatak && vo) ffmpeg(['-y', '-i', yatak, '-i', vo, '-filter_complex', '[0:a][1:a]amix=inputs=2:duration=first:weights=1 1.6:normalize=0[a]', '-map', '[a]', '-ar', '48000', karisim]);
    else ffmpeg(['-y', '-i', yatak || vo, '-ar', '48000', karisim]);
    /* iki geçişli loudnorm: -14 LUFS, -1 dBTP */
    const olcum = ffmpeg(['-hide_banner', '-i', karisim, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
    const j = JSON.parse(olcum.slice(olcum.lastIndexOf('{'), olcum.lastIndexOf('}') + 1));
    const ln = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
    ffmpeg(['-y', '-loglevel', 'error', '-i', video, '-i', karisim, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', ln + ',aresample=48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', cikti]);
  }
  await tarayici.close();
  fs.rmSync(gecici, { recursive: true, force: true });
  console.log(`\r${sb.stil}: ${kareSayisi} kare × ${alt} alt kare, ${sure.toFixed(1)} sn → ${cikti} (${((Date.now() - baslangic) / 1000).toFixed(0)} sn)`);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
