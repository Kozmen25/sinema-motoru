/* Stil Defteri ses sentezi: storyboard'dan müzik yatağı + olaylara bağlı efektler.
   Tamamen kodla üretilir (WebAudio OfflineAudioContext), dış dosya ya da lisans gerekmez.
   window.sesUret(sb) → base64 WAV (44.1 kHz, 16 bit, stereo) */
(function () {
  'use strict';
  function tohumlu(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  var MODLAR = {
    major: { ilerleme: [0, 7, 9, 5], kalite: ['M', 'M', 'm', 'M'] },
    minor: { ilerleme: [0, 8, 3, 10], kalite: ['m', 'M', 'M', 'M'] },
    dorian: { ilerleme: [0, 5, 0, 10], kalite: ['m', 'M', 'm', 'M'] },
    mikso: { ilerleme: [0, 10, 5, 0], kalite: ['M', 'M', 'M', 'M'] }
  };
  function akor(kok, kalite) { return kalite === 'm' ? [kok, kok + 3, kok + 7] : [kok, kok + 4, kok + 7]; }

  function wav(buf) {
    var n = buf.length, ch = buf.numberOfChannels, sr = buf.sampleRate, veri = new DataView(new ArrayBuffer(44 + n * ch * 2));
    function yazS(o, s) { for (var i = 0; i < s.length; i++) veri.setUint8(o + i, s.charCodeAt(i)); }
    yazS(0, 'RIFF'); veri.setUint32(4, 36 + n * ch * 2, true); yazS(8, 'WAVE'); yazS(12, 'fmt ');
    veri.setUint32(16, 16, true); veri.setUint16(20, 1, true); veri.setUint16(22, ch, true); veri.setUint32(24, sr, true);
    veri.setUint32(28, sr * ch * 2, true); veri.setUint16(32, ch * 2, true); veri.setUint16(34, 16, true); yazS(36, 'data'); veri.setUint32(40, n * ch * 2, true);
    var kanallar = []; for (var c = 0; c < ch; c++) kanallar.push(buf.getChannelData(c));
    var o = 44;
    for (var i = 0; i < n; i++) for (c = 0; c < ch; c++) { var v = Math.max(-1, Math.min(1, kanallar[c][i])); veri.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2; }
    var b = new Uint8Array(veri.buffer), s = '', parca = 0x8000;
    for (i = 0; i < b.length; i += parca) s += String.fromCharCode.apply(null, b.subarray(i, i + parca));
    return btoa(s);
  }

  window.sesUret = function (sb) {
    var S = STIL.STILLER.filter(function (x) { return x.id === sb.stil; })[0] || STIL.STILLER[0];
    var mz = (S.tema && S.tema.muzik) || { bpm: 96, kok: 60, mod: 'major', calgi: 'pad' };
    var sure = STIL.sureToplam(sb.sahneler), sr = 44100, ctx = new OfflineAudioContext(2, Math.ceil(sr * (sure + .5)), sr);
    var rnd = tohumlu(1234);
    var son = ctx.createDynamicsCompressor(); son.threshold.value = -14; son.ratio.value = 3; son.attack.value = .01; son.release.value = .25; son.connect(ctx.destination);
    var muzikBus = ctx.createGain(); muzikBus.gain.value = sb.sesVar ? .35 : .7;
    var sfxBus = ctx.createGain(); sfxBus.gain.value = .8;
    muzikBus.connect(son); sfxBus.connect(son);
    /* yankı: tohumlu gürültü dürtüsü */
    var yankiTampon = ctx.createBuffer(2, sr * 2.4, sr);
    for (var c = 0; c < 2; c++) { var d = yankiTampon.getChannelData(c); for (var i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    var yanki = ctx.createConvolver(); yanki.buffer = yankiTampon; var yankiG = ctx.createGain(); yankiG.gain.value = .28; yanki.connect(yankiG); yankiG.connect(son);
    var gurultu = ctx.createBuffer(1, sr * 2, sr), gd = gurultu.getChannelData(0); for (i = 0; i < gd.length; i++) gd[i] = rnd() * 2 - 1;

    function zarf(g, t0, a, tut, r, tepe) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(tepe, t0 + a); g.gain.setValueAtTime(tepe, t0 + a + tut); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + tut + r); }
    function nota(f, t0, uz, tip, tepe, hedef, kesim, sol) {
      var o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
      o.type = tip; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = kesim || 4000; pan.pan.value = sol || 0;
      o.connect(fl); fl.connect(g); g.connect(pan); pan.connect(hedef); pan.connect(yanki);
      return { o: o, g: g, bas: function (a, tut, r) { zarf(g, t0, a, tut, r, tepe); o.start(t0); o.stop(t0 + a + tut + r + .05); } };
    }
    var vurus = 60 / mz.bpm, olcu = vurus * 4, mod = MODLAR[mz.mod] || MODLAR.major, olcuSay = Math.ceil(sure / olcu) + 1;
    for (var b = 0; b < olcuSay; b++) {
      var t0 = b * olcu; if (t0 > sure) break;
      var kokN = mz.kok + mod.ilerleme[b % 4], notalar = akor(kokN, mod.kalite[b % 4]);
      /* pad: üç hafif ayarı kaçık testere, alçak geçiren süzgeç (MIDI 48 altına inmez) */
      notalar.forEach(function (n, j) { [-6, 6].forEach(function (det) { var x = nota(hz(n), t0, olcu, 'sawtooth', .022, muzikBus, 1400, (j - 1) * .3); x.o.detune.value = det; x.bas(.6, olcu - .9, 1.2); }); });
      /* bas: sinüs + 2. ve 3. harmonik, küçük hoparlörde duyulsun */
      [1, 2, 3].forEach(function (k, j) { var x = nota(hz(kokN - 12) * k, t0, olcu, 'sine', [.16, .05, .025][j], muzikBus, 900); x.bas(.02, olcu * .6, .4); });
      /* çalgı deseni */
      for (var v = 0; v < 8; v++) {
        var tv = t0 + v * vurus / 2; if (tv > sure) break;
        var n2 = notalar[[0, 1, 2, 1, 2, 0, 1, 2][v]] + 12;
        if (mz.calgi === 'marimba' && v % 2 === 0) nota(hz(n2), tv, .3, 'sine', .07, muzikBus, 5000, .2).bas(.003, .02, .35);
        else if (mz.calgi === 'pluck') nota(hz(n2), tv, .25, 'triangle', .05, muzikBus, 3000, -.2).bas(.004, .01, .3);
        else if (mz.calgi === 'piyano' && v % 2 === 0) { nota(hz(n2), tv, .6, 'triangle', .06, muzikBus, 2400, .1).bas(.005, .05, .9); }
        else if (mz.calgi === 'synth') nota(hz(n2 + (v % 4 === 3 ? 7 : 0)), tv, .2, 'square', .02, muzikBus, 1800, (v % 2 ? .3 : -.3)).bas(.005, .05, .15);
        else if (mz.calgi === 'nabiz' && v % 2 === 1) nota(hz(n2 - 12), tv, .2, 'square', .025, muzikBus, 1200, 0).bas(.005, .06, .12);
      }
      /* hafif ritim: hareketli stillerde vuruş */
      if (['nabiz', 'synth', 'marimba', 'pluck'].indexOf(mz.calgi) > -1) {
        for (var k2 = 0; k2 < 4; k2 += 2) { var tk = t0 + k2 * vurus; if (tk > sure) break; var ko = ctx.createOscillator(), kg = ctx.createGain(); ko.frequency.setValueAtTime(120, tk); ko.frequency.exponentialRampToValueAtTime(45, tk + .18); zarf(kg, tk, .003, .02, .22, .22); ko.connect(kg); kg.connect(muzikBus); ko.start(tk); ko.stop(tk + .3); }
      }
    }
    /* efektler: sahne olaylarından */
    function vinlama(t, uz, gal) {
      var src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = gurultu; fl.type = 'bandpass'; fl.Q.value = 1.4;
      fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(3200, t + uz * .7); fl.frequency.exponentialRampToValueAtTime(900, t + uz);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gal, t + uz * .6); g.gain.exponentialRampToValueAtTime(.0001, t + uz);
      src.connect(fl); fl.connect(g); g.connect(sfxBus); src.start(t, rnd()); src.stop(t + uz + .05);
    }
    function darbe(t, gal) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .35); zarf(g, t, .004, .03, .4, gal); o.connect(g); g.connect(sfxBus); g.connect(yanki); o.start(t); o.stop(t + .5); }
    function tik(t, f, gal) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; zarf(g, t, .002, .01, .06, gal); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + .1); }
    function can(t) { [1, 2.76, 5.4].forEach(function (k, j) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(mz.kok + 24) * k; zarf(g, t, .005, .02, 1.8 - j * .5, [.08, .03, .015][j]); o.connect(g); g.connect(sfxBus); g.connect(yanki); o.start(t); o.stop(t + 2); }); }
    var tb = 0;
    sb.sahneler.forEach(function (x, i) {
      var gecis = (S.tema && S.tema.gecis) || 'kaydir';
      if (i > 0) { if (gecis !== 'kes') vinlama(Math.max(0, tb - .15), .6, .16); darbe(tb + (gecis === 'kes' ? 0 : .45), .2); }
      if (x.tur === 'liste') { var L6 = Math.max(6, x.sure); (x.maddeler || []).slice(0, 4).forEach(function (_, j) { tik(tb + L6 * (.18 + j * .1), 1500 + j * 180, .05); }); }
      if (x.tur === 'sayi') { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(380, tb + .3); o.frequency.exponentialRampToValueAtTime(900, tb + 3); g.gain.setValueAtTime(0, tb + .3); g.gain.linearRampToValueAtTime(.025, tb + 1); g.gain.linearRampToValueAtTime(0, tb + 3); o.connect(g); g.connect(sfxBus); o.start(tb + .3); o.stop(tb + 3.1); }
      if (x.tur === 'akis') { var dg = (x.dugumler && x.dugumler.length ? x.dugumler : (S.akisOrnek || [1, 2, 3])); var L7 = Math.max(7, x.sure); dg.slice(0, 5).forEach(function (_, j) { tik(tb + L7 * (.06 + j * .13) + .2, 1100 + j * 160, .06); }); }
      if (x.tur === 'karsilastirma') { var K7 = Math.max(7, x.sure); darbe(tb + K7 * .05 + .2, .12); darbe(tb + K7 * .2 + .2, .12); [0, 1, 2].forEach(function (j) { tik(tb + K7 * (.32 + j * .08) + .2, 1700, .035); }); }
      if (x.tur === 'diyagram') { var D8 = Math.max(8, x.sure), nn = Math.min(8, (x.nesneler || [1, 2, 3, 4, 5]).length); for (var jj = 0; jj < nn; jj++) tik(tb + D8 * (.05 + jj * (.5 / nn)) + .2, 900 + jj * 140, .055); }
      if (x.tur === 'kapanis') can(tb + .5);
      tb += x.sure;
    });
    /* giriş ve çıkış: müziği aç ve kapat */
    muzikBus.gain.setValueAtTime(0, 0); muzikBus.gain.linearRampToValueAtTime(sb.sesVar ? .35 : .7, 1.2);
    muzikBus.gain.setValueAtTime(sb.sesVar ? .35 : .7, Math.max(1.3, sure - 1.8)); muzikBus.gain.linearRampToValueAtTime(0, sure + .3);
    return ctx.startRendering().then(wav);
  };
})();
