/* Stil Defteri — ortak çizerler.
   Hem sayfa (artifact) hem render motoru (motor/sahne.html) bu dosyayı kullanır.
   Her çizer: (ctx, genişlik, yükseklik, saniye, palet[], metin{}) — zamanın saf fonksiyonu. */
var STIL = (function () {
  'use strict';

  /* ============ yardımcılar ============ */
  function E(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function cl(x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.max(a, Math.min(b, x)); }
  function seg(p, a, b) { return cl((p - a) / (b - a)); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function egri(pts, n) {
    var o = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (var j = 0; j < n; j++) {
        var t = j / n, t2 = t * t, t3 = t2 * t;
        o.push([0, 1].map(function (k) {
          return .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        }));
      }
    }
    o.push(pts[pts.length - 1]);
    return o;
  }
  function kagitYol(c, pw, ph, seed) {
    var st = 9, m = Math.min(pw, ph) * .045;
    c.beginPath(); c.moveTo(-pw / 2, -ph / 2);
    function kenar(x0, y0, x1, y1, o) {
      for (var i = 1; i <= st; i++) {
        var f = i / st, j = (rnd(seed + o + i) - .5) * m * 2;
        c.lineTo(x0 + (x1 - x0) * f + (x0 === x1 ? j : 0), y0 + (y1 - y0) * f + (y0 === y1 ? j : 0));
      }
    }
    kenar(-pw / 2, -ph / 2, pw / 2, -ph / 2, 0); kenar(pw / 2, -ph / 2, pw / 2, ph / 2, 20);
    kenar(pw / 2, ph / 2, -pw / 2, ph / 2, 40); kenar(-pw / 2, ph / 2, -pw / 2, -ph / 2, 60);
    c.closePath();
  }
  function kutu(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  var BASLIK = '"Bricolage Grotesque", "Arial Narrow", sans-serif';
  var MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
  var SERIF = 'Georgia, "Times New Roman", serif';
  var EL = '"Caveat", "Segoe Print", "Comic Sans MS", cursive';

  /* metin alanları: verilmişse onu, yoksa varsayılanı kullan */
  function m(M, k, d) { var v = M && M[k]; return (typeof v === 'string' && v.trim()) || (typeof v === 'number' && isFinite(v)) ? String(v).trim() : d; }
  function dz(M, k, d) {
    var v = M && M[k];
    if (!Array.isArray(v)) return d.slice();
    return d.map(function (x, i) { var y = v[i]; return typeof y === 'string' && y.trim() ? y.trim() : x; });
  }
  function ust(s) { try { return s.toLocaleUpperCase('tr'); } catch (e) { return s.toUpperCase(); } }

  function duzen(w, h) {
    var s = Math.min(w, h), dik = h >= w * .8, pad = Math.max(s * .07, CERCEVE * .07);
    CW = w; CH = h;
    return { s: s, dik: dik, pad: pad, bw: dik ? w - pad * 2 : w * .42, ix: dik ? w / 2 : w * .67, iy: dik ? h * .56 : h * .52, ir: dik ? w * .34 : Math.min(h * .34, w * .25) };
  }
  var CW = 1280, CH = 720;
  /* yazı rengini zemine karşı en az 'hedef' kontrasta gelene dek koyulaştır ya da aç */
  function hexRgb(h) { var n = parseInt(String(h).replace('#', '').slice(0, 6), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function parlak(rgb) { var f = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(rgb[0]) + .7152 * f(rgb[1]) + .0722 * f(rgb[2]); }
  function kontrast(a, b) { var x = parlak(a), y = parlak(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  var OKUNUR = {};
  function okunur(renk, zemin, hedef) {
    hedef = hedef || 4.5; var k = renk + zemin + hedef; if (OKUNUR[k]) return OKUNUR[k];
    if (!/^#[0-9a-f]{6}/i.test(renk) || !/^#[0-9a-f]{6}/i.test(zemin)) return renk;
    var r0 = hexRgb(renk), z = hexRgb(zemin), koyu = parlak(z) > .35, c2 = r0;
    for (var i = 0; i <= 20 && kontrast(c2, z) < hedef; i++) { var f = i / 20; c2 = r0.map(function (v) { return Math.round(koyu ? v * (1 - f) : v + (255 - v) * f); }); }
    return (OKUNUR[k] = '#' + c2.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''));
  }
  var CERCEVE = 0; /* altyazı şeridi açıkken tam kadrajın kısa kenarı: güvenli pay kadraja göre */
  function guvenli() { return Math.max(Math.min(CW, CH), CERCEVE) * .056; }
  /* yazıyı x'ten itibaren hizaya göre kadrajın güvenli alanına sığdır; gereken boyutu döndürür */
  function sigYaz(c, metin, x, y, hiza, agirlik, fs, aile) {
    var g = guvenli(), alan = hiza === 'right' ? x - g : hiza === 'center' ? Math.min(x - g, CW - g - x) * 2 : CW - g - x;
    for (var i = 0; i < 16; i++) { c.font = agirlik + ' ' + fs + 'px ' + aile; if (c.measureText(metin).width <= Math.max(10, alan)) break; fs *= .9; }
    c.textAlign = hiza; c.fillText(metin, x, y);
    return fs;
  }
  function sar(c, metin, maxW) {
    var sat = [], cur = '';
    String(metin).split(' ').forEach(function (k) { var dene = cur ? cur + ' ' + k : k; if (c.measureText(dene).width > maxW && cur) { sat.push(cur); cur = k; } else cur = dene; });
    if (cur) sat.push(cur);
    return sat;
  }
  function yaz(c, metin, x, y, maxW, lh, oran) {
    var sat = sar(c, metin, maxW), dok = 0, n = oran === undefined ? 1e9 : Math.floor(String(metin).length * oran);
    sat.forEach(function (l, i) { var g = l.slice(0, Math.max(0, n - dok)); dok += l.length + 1; if (g) c.fillText(g, x, y + i * lh); });
    return y + sat.length * lh;
  }
  /* yazıyı kutuya sığacak boyuta küçült */
  function sigdir(c, metin, font, fs, maxW, maxSatir) {
    for (var i = 0; i < 16; i++) {
      c.font = font.replace('{fs}', fs);
      var sat = sar(c, metin, maxW), genis = 0;
      sat.forEach(function (l) { genis = Math.max(genis, c.measureText(l).width); });
      if (sat.length <= maxSatir && genis <= maxW) break;
      fs *= .92;
    }
    return fs;
  }
  function cip(c, metin, x, y, fs, font, zemin, renk) {
    c.font = font; var w = c.measureText(metin).width + fs * 1.1, h = fs * 1.7;
    c.fillStyle = zemin; kutu(c, x, y - h / 2, w, h, h / 2); c.fill();
    c.fillStyle = renk; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(metin, x + fs * .55, y + fs * .05);
    return w;
  }
  function not(c, x1, y1, x2, y2, metin, renk, fs, font) {
    c.strokeStyle = renk; c.fillStyle = renk; c.lineWidth = Math.max(1, fs * .07);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.beginPath(); c.arc(x1, y1, Math.max(1.5, fs * .16), 0, 7); c.fill();
    var mt = font.match(/^(\S+)\s+([\d.]+)px\s+(.*)$/);
    c.textBaseline = 'middle';
    if (mt) sigYaz(c, metin, x2 + (x2 >= x1 ? fs * .35 : -fs * .35), y2, x2 >= x1 ? 'left' : 'right', mt[1], Number(mt[2]), mt[3]);
    else { c.font = font; c.textAlign = x2 >= x1 ? 'left' : 'right'; c.fillText(metin, x2 + (x2 >= x1 ? fs * .35 : -fs * .35), y2); }
  }
  function adimlar(c, x, y, w, adlar, aktif, ilerleme, r) {
    var n = adlar.length, ara = w / (n - 1);
    c.lineWidth = Math.max(1.5, r.fs * .12);
    c.strokeStyle = r.cizgi; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
    c.strokeStyle = r.aktif; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ara * Math.min(n - 1, aktif + cl(ilerleme)), y); c.stroke();
    c.font = r.font; c.textAlign = 'center'; c.textBaseline = 'top';
    adlar.forEach(function (a, i) {
      var on = i <= aktif;
      c.fillStyle = on ? r.aktif : r.zemin; c.strokeStyle = on ? r.aktif : r.cizgi;
      c.beginPath(); c.arc(x + i * ara, y, r.fs * .45, 0, 7); c.fill(); c.stroke();
      c.fillStyle = on ? r.yazi : r.soluk;
      var lw = c.measureText(a).width / 2, g = guvenli() + 2, cx = Math.max(g + lw, Math.min(CW - g - lw, x + i * ara));
      c.fillText(a, cx, y + r.fs * .85);
    });
  }
  function altigen(c, r) { c.beginPath(); for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
  function lifler(c, w, h, s, renk) {
    c.strokeStyle = renk; c.lineWidth = 1;
    for (var i = 0; i < 46; i++) { var x = rnd(i) * w, y = rnd(i + 99) * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd(i + 7) * s * .14, y + (rnd(i + 3) - .5) * s * .03); c.stroke(); }
  }
  function tebesir(c, x1, y1, x2, y2, oran, renk, kal) {
    if (oran <= 0) return;
    var x = x1 + (x2 - x1) * oran, y = y1 + (y2 - y1) * oran, a0 = c.globalAlpha;
    c.lineCap = 'round'; c.strokeStyle = renk;
    for (var k = 0; k < 3; k++) { c.globalAlpha = a0 * .55; c.lineWidth = kal * (1 - k * .25); var j = (k - 1) * kal * .35; c.beginPath(); c.moveTo(x1 + j, y1 - j); c.lineTo(x + j * .5, y + j); c.stroke(); }
    c.globalAlpha = a0;
  }
  function boya(c, x, y, r, renk, tohum, gelis) {
    if (gelis <= 0) return;
    var rr = r * (.6 + .4 * E(gelis)), a0 = c.globalAlpha;
    c.fillStyle = renk; c.strokeStyle = renk;
    for (var k = 0; k < 4; k++) {
      c.globalAlpha = a0 * .2 * gelis; c.beginPath();
      for (var i = 0; i <= 44; i++) {
        var a = i / 44 * Math.PI * 2, n = 1 + .14 * Math.sin(a * 3 + tohum + k) + .08 * Math.sin(a * 7 + tohum * 2 - k);
        var px = x + Math.cos(a) * rr * n * (1 - k * .07), py = y + Math.sin(a) * rr * n * (1 - k * .07);
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath(); c.fill();
      if (k === 0) { c.globalAlpha = a0 * .35 * gelis; c.lineWidth = Math.max(1, r * .03); c.stroke(); }
    }
    c.globalAlpha = a0;
  }
  function noktala(c, w, h, g, yog, renk, dx, dy) {
    c.fillStyle = renk;
    for (var y = 0, sat = 0; y < h + g; y += g, sat++) for (var x = 0; x < w + g; x += g) {
      var xx = x + (sat % 2 ? g / 2 : 0), d = yog(xx, y); if (d <= .03) continue;
      c.beginPath(); c.arc(xx + dx, y + dy, g * .62 * Math.sqrt(Math.min(1, d)), 0, 7); c.fill();
    }
  }

  /* ============ imza sahneleri ============ */
  var R = {};

  R.kolaj = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, tt = Math.floor(t * 12) / 12, p = (tt % 10) / 10, ak = Math.min(3, Math.floor(p * 4)), il = p * 4 - ak, i;
    var bas = M && M.baslik && !Array.isArray(M.basliklar) ? [M.baslik, M.baslik, M.baslik, M.baslik] : dz(M, 'basliklar', ['Arı çiçekten nektar emer', 'Nektar bal midesinde değişir', 'Kovanda petek gözüne aktarılır', 'Su uçar, nektar bala dönüşür']);
    var ad = dz(M, 'adimlar', ['Çiçek', 'Bal midesi', 'Kovan', 'Petek']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    lifler(c, w, h, s, 'rgba(70,45,20,.09)');
    function golge(ciz) { c.save(); c.translate(s * .01, s * .014); c.fillStyle = 'rgba(50,30,10,.22)'; ciz(true); c.restore(); ciz(false); }
    var KK = konu(M);
    if (KK) konuYol(c, D, tt, p, P, tKonu(P), 'kesik', KK, M && simgeAdi(M.tasiyici));
    else {
    var ir = D.ir, fx = D.ix - ir * .62, fy = D.iy + ir * .3, hx = D.ix + ir * .6, hy = D.iy - ir * .05;
    c.strokeStyle = P[2]; c.lineWidth = s * .016; c.lineCap = 'round';
    c.beginPath(); c.moveTo(fx, fy); c.quadraticCurveTo(fx - ir * .12, fy + ir * .5, fx + ir * .05, fy + ir * 1.1); c.stroke();
    for (i = 0; i < 6; i++) {
      var a = i / 6 * Math.PI * 2 + Math.sin(tt) * .03;
      c.save(); c.translate(fx + Math.cos(a) * ir * .2, fy + Math.sin(a) * ir * .2); c.rotate(a);
      golge(function (g) { if (!g) c.fillStyle = P[1]; kagitYol(c, ir * .3, ir * .19, i * 13); c.fill(); }); c.restore();
    }
    c.save(); c.translate(fx, fy); golge(function (g) { if (!g) c.fillStyle = P[3]; c.beginPath(); c.arc(0, 0, ir * .13, 0, 7); c.fill(); }); c.restore();
    var hr = ir * .13, dolu = ak < 2 ? 0 : ak === 2 ? 1 : 1 + Math.floor(il * 6.99);
    [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]].forEach(function (q, j) {
      c.save(); c.translate(hx + q[0] * hr * 1.8, hy + q[1] * hr * 1.8);
      golge(function (g) { if (!g) c.fillStyle = j < dolu ? P[3] : P[2]; altigen(c, hr); c.fill(); }); c.restore();
    });
    var f = ak === 0 ? 0 : ak === 1 ? E(il) : 1, sx = fx, sy = fy - ir * .32, ex = hx - hr * 2.5, ey = hy - hr * 2.6;
    var bx = sx + (ex - sx) * f, by = sy + (ey - sy) * f - Math.sin(Math.PI * f) * ir * .35 + Math.sin(tt * 6) * ir * .02, kan = Math.floor(t * 12) % 2;
    c.save(); c.translate(bx, by); c.rotate(-.12 + f * .25);
    c.fillStyle = 'rgba(247,240,223,.88)';
    c.beginPath(); c.ellipse(-ir * .03, -ir * .12, ir * .1, ir * (kan ? .06 : .04), -.5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(ir * .08, -ir * .12, ir * .1, ir * (kan ? .04 : .06), .5, 0, 7); c.fill();
    golge(function (g) { if (!g) c.fillStyle = P[3]; c.beginPath(); c.ellipse(0, 0, ir * .16, ir * .1, 0, 0, 7); c.fill(); });
    c.save(); c.beginPath(); c.ellipse(0, 0, ir * .16, ir * .1, 0, 0, 7); c.clip();
    c.fillStyle = P[4]; for (i = -1; i <= 1; i++) c.fillRect(i * ir * .07 - ir * .015, -ir * .1, ir * .03, ir * .2); c.restore();
    c.fillStyle = P[4]; c.beginPath(); c.arc(ir * .17, -ir * .01, ir * .055, 0, 7); c.fill();
    c.restore();
    }
    cip(c, ust(m(M, 'etiket', 'Arılar bal nasıl yapar?')), D.pad, D.pad + s * .02, s * .026, '700 ' + (s * .026) + 'px ' + MONO, P[4], P[5]);
    c.fillStyle = P[4]; var fs = sigdir(c, bas[ak], '800 {fs}px ' + BASLIK, s * .066, D.bw, 3); c.textAlign = 'left'; c.textBaseline = 'top';
    yaz(c, bas[ak], D.pad, D.pad + s * .07, D.bw, fs * 1.12, seg(il, 0, .16));
    var sy2 = h - D.pad * 1.85;
    c.save(); c.translate(w / 2, sy2 + s * .015); c.fillStyle = P[5]; kagitYol(c, w - D.pad * 1.2, s * .14, 500); c.fill(); c.restore();
    adimlar(c, D.pad * 1.7, sy2 - s * .012, w - D.pad * 3.4, ad, ak, il,
      { cizgi: 'rgba(42,36,32,.3)', aktif: P[1], zemin: P[5], yazi: P[4], soluk: 'rgba(42,36,32,.5)', fs: s * .03, font: '600 ' + (s * .03) + 'px ' + BASLIK });
  };

  R.harita = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 7) / 7, g = s / 15, i;
    var duraklar = dz(M, 'adimlar', ['Liman', 'Han', 'Köprü', 'Geçit', 'Varış']), notu = dz(M, 'notlar', ['kervan burada dinlenir'])[0];
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(90,66,32,.38)';
    for (var x = g / 2; x < w; x += g) for (var y = g / 2; y < h; y += g) c.fillRect(x, y, 1.6, 1.6);
    var cx = w * .5, cy = h * .58, r = s * .29, sx = Math.min(1.55, w / h * .95 + .2);
    c.beginPath();
    for (i = 0; i <= 72; i++) { var a = i / 72 * Math.PI * 2, rr = r * (1 + .17 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 8)); var px = cx + Math.cos(a) * rr * sx, py = cy + Math.sin(a) * rr * .82; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.fillStyle = P[3] + '40'; c.fill(); c.strokeStyle = P[1]; c.lineWidth = Math.max(1.5, s * .006); c.stroke();
    c.fillStyle = P[1]; c.textAlign = 'left'; c.textBaseline = 'top';
    c.font = 'italic 400 ' + (s * .034) + 'px ' + SERIF; c.fillText(m(M, 'etiket', 'Fig. 2 — Kervan yolu'), D.pad, D.pad);
    var bas = m(M, 'baslik', 'İpek Yolu'), bmax = w - D.pad * 2 - s * .22, fs = sigdir(c, bas, '700 {fs}px ' + SERIF, s * .075, bmax, 2);
    var alt = yaz(c, bas, D.pad, D.pad + s * .045, bmax, fs * 1.1);
    c.fillRect(D.pad, alt + s * .012, s * .3, Math.max(1, s * .004));
    var kontrol = [[.2, .66], [.33, .46], [.5, .6], [.65, .42], [.8, .55]].map(function (q) { return [q[0] * w, q[1] * h]; });
    var yol = egri(kontrol, 22), sinir = Math.floor(seg(p, .08, .72) * (yol.length - 1)), sol = 1 - seg(p, .9, 1);
    c.globalAlpha = sol; c.strokeStyle = P[2]; c.lineWidth = Math.max(2, s * .009); c.setLineDash([s * .022, s * .016]);
    c.beginPath(); for (i = 0; i <= sinir; i++) i ? c.lineTo(yol[i][0], yol[i][1]) : c.moveTo(yol[i][0], yol[i][1]); c.stroke(); c.setLineDash([]);
    var KH = konu(M);
    kontrol.forEach(function (k, j) {
      if (sinir < j * 22) return;
      var ks = KH && KH[j];
      if (ks) { c.fillStyle = P[0]; c.beginPath(); c.arc(k[0], k[1], s * .045, 0, 7); c.fill(); simgeCiz(c, ks, k[0], k[1], s * .072, 'harita', P, tKonu(P), t, cl((sinir - j * 22) / 10 + .3), j); }
      else { c.fillStyle = P[0]; c.strokeStyle = P[1]; c.lineWidth = Math.max(1.5, s * .005); c.beginPath(); c.arc(k[0], k[1], s * .022, 0, 7); c.fill(); c.stroke(); }
      c.fillStyle = P[1]; c.font = 'italic 500 ' + (s * .042) + 'px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.fillText(duraklar[j], k[0], k[1] - s * (ks ? .062 : .035));
    });
    var uc = yol[sinir]; c.fillStyle = P[2]; c.beginPath(); c.arc(uc[0], uc[1], s * .016, 0, 7); c.fill();
    if (sinir >= 44) {
      var k2 = kontrol[2]; c.font = '600 ' + (s * .05) + 'px ' + EL; var nw = c.measureText(notu).width, yon = (w - k2[0] - s * .17 >= k2[0] - s * .17) || (k2[0] + s * .17 + nw < w - s * .05) ? 1 : -1;
      c.globalAlpha = sol * seg(p, .4, .5); c.strokeStyle = P[1]; c.lineWidth = Math.max(1, s * .004);
      c.beginPath(); c.moveTo(k2[0] + yon * s * .03, k2[1] + s * .03); c.quadraticCurveTo(k2[0] + yon * s * .07, k2[1] + s * .12, k2[0] + yon * s * .15, k2[1] + s * .12); c.stroke();
      c.fillStyle = P[1]; c.textBaseline = 'middle';
      sigYaz(c, notu, k2[0] + yon * s * .16, k2[1] + s * .12, yon > 0 ? 'left' : 'right', '600', s * .05, EL);
    }
    c.globalAlpha = 1;
    var kx = w - s * .15, ky = s * .17, kr = s * .065;
    c.strokeStyle = P[1]; c.lineWidth = Math.max(1, s * .004); c.beginPath(); c.arc(kx, ky, kr, 0, 7); c.stroke();
    c.save(); c.translate(kx, ky); c.rotate(Math.sin(t * .8) * .08); c.fillStyle = P[4];
    c.beginPath(); c.moveTo(0, -kr * .9); c.lineTo(kr * .22, 0); c.lineTo(0, kr * .9); c.lineTo(-kr * .22, 0); c.closePath(); c.fill(); c.restore();
    c.fillStyle = P[1]; c.font = '700 ' + (s * .04) + 'px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('K', kx, ky - kr - s * .006);
    var ox = w - D.pad - s * .38, oy = h - D.pad * .9;
    for (i = 0; i < 3; i++) { c.fillStyle = i % 2 ? P[0] : P[1]; c.fillRect(ox + i * s * .1, oy - s * .012, s * .1, s * .012); }
    c.strokeStyle = P[1]; c.lineWidth = 1; c.strokeRect(ox, oy - s * .012, s * .3, s * .012);
    c.fillStyle = P[1]; c.font = '500 ' + (s * .026) + 'px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'bottom';
    ['0', '250', '500 km'].forEach(function (l, j) { c.fillText(l, ox + j * s * .15, oy - s * .02); });
  };

  R.neon = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, i, x, y, nt = dz(M, 'notlar', ['çekirdek · cam', 'kaplama']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P[0]); g.addColorStop(1, P[3] + '44'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(73,240,255,.07)'; c.lineWidth = 1; var gg = s / 12;
    for (x = 0; x < w; x += gg) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (y = 0; y < h; y += gg) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    var et = ust(m(M, 'etiket', 'Fiber optik'));
    c.save(); c.strokeStyle = P[2]; c.lineWidth = Math.max(1, s * .004); c.font = '600 ' + (s * .026) + 'px ' + MONO;
    var cw = c.measureText(et).width + s * .03; kutu(c, D.pad, D.pad, cw, s * .045, s * .022); c.stroke();
    c.fillStyle = P[2]; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(et, D.pad + s * .015, D.pad + s * .024); c.restore();
    var bas = m(M, 'baslik', 'Işık, camın içinde sekerek yol alır'), bmax = D.dik ? D.bw : w * .62;
    c.save(); c.shadowColor = P[1]; c.shadowBlur = s * .02; c.fillStyle = '#e9fbff'; var fs = sigdir(c, bas, '800 {fs}px ' + BASLIK, s * .066, bmax, 3); c.textAlign = 'left'; c.textBaseline = 'top';
    yaz(c, bas, D.pad, D.pad + s * .075, bmax, fs * 1.12); c.restore();
    var x0 = D.pad, x1 = w - D.pad, cy = D.dik ? h * .62 : h * .66, kh = s * .2, ch = s * .09;
    c.save(); c.shadowColor = P[1]; c.shadowBlur = s * .03; c.strokeStyle = P[1]; c.lineWidth = Math.max(1.5, s * .006); kutu(c, x0, cy - kh / 2, x1 - x0, kh, kh / 2); c.stroke(); c.restore();
    var bas0 = x0 + kh * .25, uz = x1 - x0 - kh * .5;
    c.fillStyle = P[3] + '55'; kutu(c, bas0, cy - ch / 2, uz, ch, ch / 2); c.fill();
    var ust0 = cy - ch / 2 + s * .01, alt = cy + ch / 2 - s * .01, dalga = s * .15, bas2 = bas0 + ((t * .32) % 1.4) * uz, kuyruk = uz * .55;
    function yy(xx) { var f = ((xx - bas0) / dalga) % 2; if (f < 0) f += 2; return f < 1 ? ust0 + (alt - ust0) * f : alt - (alt - ust0) * (f - 1); }
    var bx = Math.max(bas0, bas2 - kuyruk), son = Math.min(bas0 + uz, bas2);
    if (son > bx) {
      c.save(); c.shadowColor = P[2]; c.shadowBlur = s * .03; c.lineWidth = Math.max(2, s * .008); c.lineJoin = 'round';
      var gr = c.createLinearGradient(bx, 0, son, 0); gr.addColorStop(0, P[2] + '00'); gr.addColorStop(1, P[2]); c.strokeStyle = gr;
      c.beginPath(); var adim = Math.max(1, s * .004);
      for (x = bx; x <= son; x += adim) { x === bx ? c.moveTo(x, yy(x)) : c.lineTo(x, yy(x)); } c.stroke();
      if (bas2 <= bas0 + uz) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(son, yy(son), s * .012, 0, 7); c.fill(); }
      c.restore();
    }
    var KN = konu(M);
    if (KN) KN.forEach(function (ad, j) {
      var ix = bas0 + uz * (KN.length === 1 ? .5 : .08 + .84 * j / (KN.length - 1)), yak = Math.max(0, 1 - Math.abs(son - ix) / (uz * .12));
      c.save(); c.fillStyle = P[0]; c.beginPath(); c.arc(ix, cy, kh * .44, 0, 7); c.fill();
      c.strokeStyle = P[1]; c.lineWidth = Math.max(1, s * .003); c.globalAlpha = .5 + .5 * yak; c.stroke();
      c.globalAlpha = .62 + .38 * yak; simgeCiz(c, ad, ix, cy, kh * .6 * (1 + yak * .08), 'neon', P, tKonu(P), t, 1, j); c.restore();
    });
    var nf = '500 ' + (s * .032) + 'px ' + MONO;
    not(c, bas0 + uz * .3, cy - ch / 2, bas0 + uz * .38, cy - kh * 1.05, nt[0], P[1], s * .032, nf);
    not(c, bas0 + uz * .72, cy + kh / 2, bas0 + uz * .64, cy + kh * 1.0, nt[1], P[1], s * .032, nf);
    var bit = Math.floor(t * 3) % 8, dizi = '10110100';
    c.font = '600 ' + (s * .036) + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'bottom';
    for (i = 0; i < 8; i++) { c.fillStyle = i === bit ? P[2] : 'rgba(233,251,255,.35)'; c.fillText(dizi[i], D.pad + i * s * .045, h - D.pad * 1.05); }
  };

  R.bauhaus = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 7) / 7, cik = 1 - E(seg(p, .92, 1)), nt = dz(M, 'notlar', ['talep', 'arz', 'denge', 'miktar', 'fiyat']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    if (!D.dik) {
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = P[1]; c.beginPath(); c.arc(w * .14, h * .9, s * .26, 0, 7); c.fill();
      c.fillStyle = P[3]; c.fillRect(w * .25, h * .6, s * .15, s * .15);
      c.globalCompositeOperation = 'source-over';
    }
    c.fillStyle = P[4]; c.font = '500 ' + (s * .028) + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(m(M, 'etiket', 'ekonomi · 01'), D.pad, D.pad);
    var bas = m(M, 'baslik', 'fiyat nerede durur?'), bmax = D.dik ? D.bw : w * .34, fs = sigdir(c, bas, '800 {fs}px ' + BASLIK, s * .078, bmax, 3);
    yaz(c, bas, D.pad, D.pad + s * .05, bmax, fs * 1.05);
    var x0 = D.dik ? D.pad * 1.8 : w * .46, y0 = h - D.pad * 1.5, x1 = w - D.pad, y1 = D.dik ? h * .36 : D.pad * 1.3, kal = Math.max(3, s * .016);
    c.fillStyle = P[4]; c.fillRect(x0, y1, kal, y0 - y1); c.fillRect(x0, y0 - kal, x1 - x0, kal);
    c.font = '500 ' + (s * .026) + 'px ' + MONO; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText(nt[3], x1, y0 + s * .012);
    c.save(); c.translate(x0 - s * .015, y1); c.rotate(-Math.PI / 2); c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(nt[4], 0, 0); c.restore();
    var W = x1 - x0, H = y0 - y1;
    function nk(fx, fy) { return [x0 + W * fx, y0 - H * fy]; }
    var d0 = nk(.1, .88), d1 = nk(.92, .12), s0 = nk(.1, .1), s1 = nk(.92, .86), e = nk(.5207, .49);
    var fd = E(seg(p, .08, .32)) * cik, fs2 = E(seg(p, .3, .54)) * cik, fe = E(seg(p, .56, .7)) * cik, fl = seg(p, .66, .8) * cik;
    c.lineCap = 'butt'; c.lineWidth = kal * 1.2;
    c.strokeStyle = P[1]; c.beginPath(); c.moveTo(d0[0], d0[1]); c.lineTo(d0[0] + (d1[0] - d0[0]) * fd, d0[1] + (d1[1] - d0[1]) * fd); c.stroke();
    c.strokeStyle = P[2]; c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(s0[0] + (s1[0] - s0[0]) * fs2, s0[1] + (s1[1] - s0[1]) * fs2); c.stroke();
    var KB = konu(M), TB = tKonu(P);
    if (fd > 0) { if (KB) simgeCiz(c, KB[0], d0[0], d0[1], s * .085, 'duz', P, TB, t, fd, 0); else { c.fillStyle = P[1]; c.beginPath(); c.arc(d0[0], d0[1], s * .028, 0, 7); c.fill(); } }
    if (fs2 > 0) { if (KB && KB[1]) simgeCiz(c, KB[1], s0[0], s0[1], s * .085, 'duz', P, TB, t, fs2, 1); else { c.fillStyle = P[2]; c.fillRect(s0[0] - s * .026, s0[1] - s * .026, s * .052, s * .052); } }
    if (fl > 0) {
      c.strokeStyle = P[4]; c.lineWidth = Math.max(1, s * .005); c.setLineDash([s * .015, s * .012]);
      c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[0] - (e[0] - x0) * fl, e[1]); c.moveTo(e[0], e[1]); c.lineTo(e[0], e[1] + (y0 - e[1]) * fl); c.stroke(); c.setLineDash([]);
    }
    if (fe > 0) { if (KB && KB[2]) simgeCiz(c, KB[2], e[0], e[1], s * .1, 'duz', P, TB, t, fe, 2); else { c.fillStyle = P[3]; c.beginPath(); c.arc(e[0], e[1], s * .05 * fe, 0, 7); c.fill(); c.strokeStyle = P[4]; c.lineWidth = Math.max(1.5, s * .006); c.stroke(); } }
    c.fillStyle = P[4]; c.font = '600 ' + (s * .036) + 'px ' + BASLIK; c.textBaseline = 'middle';
    if (fd > .95) { c.textAlign = 'right'; c.fillText(nt[0], d1[0], d1[1] - s * .045); }
    if (fs2 > .95) { c.textAlign = 'right'; c.fillText(nt[1], s1[0], s1[1] + s * .05); }
    if (fe > .9) { c.textAlign = 'left'; c.fillText(nt[2], e[0] + s * .065, e[1]); }
  };

  R.kinetik = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s;
    var kucukler = dz(M, 'basliklar', ['Alışkanlığı kuran şey', 'Seni ileri taşıyan', 'Her gün sadece', 'Küçük ama']);
    var buyukler = dz(M, 'adimlar', ['İRADE DEĞİL', 'TEKRAR', '%1', 'SÜREKLİ']).map(ust);
    var Dr = 2.0, i = Math.floor(t / Dr) % 4, q = (t % Dr) / Dr, tur = i % 2 === 1;
    var zemin = tur ? P[2] : P[0], yazi = tur ? P[0] : P[1], kucuk = tur ? P[0] : P[3], onZemin = tur ? P[0] : P[2];
    c.fillStyle = onZemin; c.fillRect(0, 0, w, h);
    var sil = E(seg(q, 0, .16)); c.fillStyle = zemin; c.fillRect(0, h * (1 - sil), w, h * sil + 1);
    c.fillStyle = sil > 1 - (D.pad + s * .03) / h ? kucuk : (tur ? P[3] : P[0]); c.font = '600 ' + (s * .028) + 'px ' + MONO; c.textBaseline = 'top';
    c.textAlign = 'left'; c.fillText(ust(m(M, 'etiket', 'Neden bırakıyoruz?')), D.pad, D.pad);
    var gir = E(seg(q, .15, .32)), cik = E(seg(q, .88, 1)), buyuk = buyukler[i], mw = w - D.pad * 2;
    var fs = Math.min(s * .3, mw / (buyuk.length * .62));
    c.font = '800 ' + fs + 'px ' + BASLIK; var bw = c.measureText(buyuk).width; if (bw > mw) fs *= mw / bw;
    var by = h * .52 + fs * .35;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.globalAlpha = seg(q, .02, .1) * (1 - seg(q, .92, .99)); c.fillStyle = kucuk; c.font = 'italic 400 ' + (s * .075) + 'px ' + SERIF; sigYaz(c, kucukler[i], D.pad, by - fs * .8 - s * .045, 'left', 'italic 400', s * .075, SERIF); c.globalAlpha = 1;
    var KK2 = konu(M);
    if (KK2) {
      var kad = KK2[i % KK2.length], kb = s * (D.dik ? .2 : .17), kyat = !D.dik, kx = kyat ? w - D.pad - kb / 2 : D.pad + kb / 2, ky = kyat ? by - fs * .8 - s * .075 - kb * .1 : by - fs * .8 - s * .14 - kb / 2;
      c.save(); c.globalAlpha = 1 - cik; simgeHat(c, kad, kx, ky + (1 - E(gir)) * s * .03, kb, yazi, Math.max(2.5, s * .014), E(seg(q, .12, .4))); c.restore();
    }
    c.save(); c.beginPath(); c.rect(0, by - fs * .92, w, fs * 1.08); c.clip();
    c.globalAlpha = (1 - cik) * Math.min(1, gir * 2.5); c.fillStyle = yazi; c.font = '800 ' + fs + 'px ' + BASLIK; c.fillText(buyuk, D.pad, by + (1 - gir) * fs); c.restore(); c.globalAlpha = 1;
  };

  R.risograf = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, g = s / 30, kay = Math.sin(t * 1.3) * s * .01;
    var bas = ust(m(M, 'baslik', 'Mahalle festivali')), bo = bas.indexOf(' '), s1 = bo > 0 ? bas.slice(0, bo) : bas, s2 = bo > 0 ? bas.slice(bo + 1) : '';
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    var kareR = D.dik && h < w * 1.3, gx = kareR ? w * .7 : D.dik ? w * .62 : w * .7, gy = (kareR ? h * .66 : D.dik ? h * .52 : h * .44) - Math.sin(t * .4) * s * .03, gr = kareR ? w * .24 : D.dik ? w * .32 : s * .3;
    c.globalCompositeOperation = 'multiply';
    noktala(c, w, h, g, function (x, y) { var d = Math.hypot(x - gx, y - gy) / gr; return d < 1 ? 1 - d * .55 : 0; }, P[1], kay, 0);
    noktala(c, w, h, g, function (x, y) { var tepe = h * .74 + Math.sin(x / w * 5 + t * .35) * s * .05 + Math.sin(x / w * 11) * s * .015; return y > tepe ? cl((y - tepe) / (s * .22)) * .9 + .1 : 0; }, P[2], -kay, kay * .5);
    c.globalCompositeOperation = 'source-over';
    var KR = konu(M); if (KR) simgeCiz(c, KR[0], gx, gy, gr * 1.1, 'yarimton', P, tKonu(P), t, 1, 0);
    var uzun = s1.length >= s2.length ? s1 : s2, fs = sigdir(c, uzun, '800 {fs}px ' + BASLIK, s * .14, D.dik ? w - D.pad * 2 : w * .55, 1);
    c.fillStyle = P[3]; c.textAlign = 'left'; c.textBaseline = 'top'; c.font = '800 ' + fs + 'px ' + BASLIK;
    c.fillText(s1, D.pad + kay * .3, D.pad); if (s2) c.fillText(s2, D.pad + kay * .3, D.pad + fs * 1.06);
    var yy = D.pad + fs * (s2 ? 2.2 : 1.12);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = P[1]; c.font = '800 ' + (fs * .5) + 'px ' + BASLIK; sigYaz(c, ust(m(M, 'etiket', '14—16 Haziran')), D.pad - kay, yy, 'left', '800', fs * .5, BASLIK); c.globalCompositeOperation = 'source-over';
    c.fillStyle = P[3]; c.font = '600 ' + (s * .03) + 'px ' + MONO; sigYaz(c, ust(dz(M, 'notlar', ['Canlı müzik · yemek · atölye'])[0]), D.pad, yy + fs * .75, 'left', '600', s * .03, MONO);
  };

  R.izometrik = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 10) / 10, ak = Math.min(3, Math.floor(p * 4)), il = p * 4 - ak, i;
    var bas = M && M.baslik && !Array.isArray(M.basliklar) ? [M.baslik, M.baslik, M.baslik, M.baslik] : dz(M, 'basliklar', ['Tarayıcı adresi sorar', 'DNS sunucuyu gösterir', 'İstek sunucuya gider', 'Sayfa geri döner']);
    var ad = dz(M, 'adimlar', ['Sor', 'Bul', 'Git', 'Dön']), bl = dz(M, 'notlar', ['Tarayıcı', 'DNS', 'Sunucu']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    var a = D.dik ? w * .12 : s * .105, cx = D.dik ? w * .45 : w * .6, cy = D.dik ? h * .42 : h * .3;
    function iso(x, y, z) { return [cx + (x - y) * a, cy + (x + y) * a * .5 - z]; }
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1;
    for (i = -1; i <= 4; i++) {
      var u = iso(i, -1, 0), v = iso(i, 4, 0); c.beginPath(); c.moveTo(u[0], u[1]); c.lineTo(v[0], v[1]); c.stroke();
      u = iso(-1, i, 0); v = iso(4, i, 0); c.beginPath(); c.moveTo(u[0], u[1]); c.lineTo(v[0], v[1]); c.stroke();
    }
    var B = [{ ad: bl[0], x: 0, y: 2.4, z: a * .5 }, { ad: bl[1], x: 2.4, y: 0, z: a }, { ad: bl[2], x: 2.6, y: 2.6, z: a * 2 }];
    function mz(b) { return [b.x + .5, b.y + .5]; }
    c.strokeStyle = P[4] + '66'; c.lineWidth = Math.max(1, s * .004); c.setLineDash([s * .012, s * .01]);
    [[0, 1], [0, 2]].forEach(function (k) { var A = mz(B[k[0]]), C = mz(B[k[1]]), q = iso(A[0], A[1], 0), r = iso(C[0], C[1], 0); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(r[0], r[1]); c.stroke(); });
    c.setLineDash([]);
    var yuk = E(seg(p, 0, .1)) * (1 - E(seg(p, .94, 1)));
    function yuz(pts, renk) { c.fillStyle = renk; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var j = 1; j < pts.length; j++) c.lineTo(pts[j][0], pts[j][1]); c.closePath(); c.fill(); }
    B.slice().sort(function (A, C) { return (A.x + A.y) - (C.x + C.y); }).forEach(function (b) {
      var x0 = b.x + .1, y0 = b.y + .1, d = .8, z = Math.max(1, b.z * yuk);
      yuz([iso(x0, y0 + d, 0), iso(x0 + d, y0 + d, 0), iso(x0 + d, y0 + d, z), iso(x0, y0 + d, z)], P[2]);
      yuz([iso(x0 + d, y0, 0), iso(x0 + d, y0 + d, 0), iso(x0 + d, y0 + d, z), iso(x0 + d, y0, z)], P[3]);
      yuz([iso(x0, y0, z), iso(x0 + d, y0, z), iso(x0 + d, y0 + d, z), iso(x0, y0 + d, z)], P[1]);
    });
    var cf = '600 ' + (s * .026) + 'px ' + MONO, KI = konu(M);
    B.forEach(function (b, bi) {
      var tp = iso(b.x + .5, b.y + .5, b.z * yuk), ki = KI && KI[bi], ly = tp[1] - s * (ki ? .15 : .075);
      if (ki) simgeCiz(c, ki, tp[0], tp[1] - s * .055, s * .075, 'iso', P, tKonu(P), t, yuk, bi);
      c.strokeStyle = P[4]; c.lineWidth = 1; c.beginPath(); c.moveTo(tp[0], tp[1]); c.lineTo(tp[0], ly); c.stroke();
      c.font = cf; var cw = c.measureText(b.ad).width + s * .026 * 1.1;
      cip(c, b.ad, tp[0] - cw / 2, ly, s * .026, cf, '#f4efe6', P[0]);
    });
    var yol = [[0, 1], [1, 0], [0, 2], [2, 0]][ak], A = mz(B[yol[0]]), C = mz(B[yol[1]]), f = E(seg(il, .1, .9));
    var pk = iso(A[0] + (C[0] - A[0]) * f, A[1] + (C[1] - A[1]) * f, a * .25 + Math.sin(Math.PI * f) * a * .5);
    c.save(); c.shadowColor = P[4]; c.shadowBlur = s * .04; c.fillStyle = P[4]; c.beginPath(); c.arc(pk[0], pk[1], s * .018, 0, 7); c.fill(); c.restore();
    cip(c, ust(m(M, 'etiket', 'İstek yola çıkar')), D.pad, D.pad + s * .02, s * .026, '600 ' + (s * .026) + 'px ' + MONO, P[4], P[0]);
    c.fillStyle = '#f4efe6'; var bmax = D.dik ? D.bw : w * .34, fs = sigdir(c, bas[ak], '800 {fs}px ' + BASLIK, s * .062, bmax, 3); c.textAlign = 'left'; c.textBaseline = 'top';
    yaz(c, bas[ak], D.pad, D.pad + s * .065, bmax, fs * 1.12, seg(il, 0, .14));
    adimlar(c, D.pad * 1.7, h - D.pad * 1.85, w - D.pad * 3.4, ad, ak, il,
      { cizgi: 'rgba(255,255,255,.2)', aktif: P[4], zemin: P[0], yazi: '#f4efe6', soluk: 'rgba(244,239,230,.5)', fs: s * .028, font: '600 ' + (s * .028) + 'px ' + MONO });
  };

  R.terminal = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, q = t % 8, fs = Math.max(9, s * (D.dik ? .042 : .05)), lh = fs * 1.6, x0 = D.pad, bar = D.pad + fs * 1.3, y = bar + fs * 1.2, i;
    var komut = '$ ' + m(M, 'baslik', 'git log --graph --oneline');
    var cikti = dz(M, 'notlar', ['* a3f9 (ana) menü eklendi', '| * 7c21 (deneme) yeni renkler', '|/', '* 19be ilk sürüm', '', '# dal = ana çizgiden ayrılan', '#       deneme yolu']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    c.fillStyle = P[2]; c.globalAlpha = .45; c.fillRect(0, 0, w, bar); c.globalAlpha = 1;
    [P[3], P[1], P[2]].forEach(function (r, j) { c.fillStyle = r; c.beginPath(); c.arc(D.pad * .6 + j * fs * .9, bar / 2, fs * .25, 0, 7); c.fill(); });
    c.font = '500 ' + (fs * .75) + 'px ' + MONO; c.fillStyle = 'rgba(232,255,233,.7)'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(m(M, 'etiket', '~/kafe-sitesi — zsh'), w / 2, bar / 2);
    c.font = '500 ' + fs + 'px ' + MONO; c.textBaseline = 'top'; c.textAlign = 'left';
    var maxK = Math.floor((w - x0 * 2) / (fs * .6));
    var sat = [[komut.slice(0, maxK), 0, 1.2, 'k']], bas = 1.5;
    cikti.forEach(function (l) { var tx = l.slice(0, maxK); sat.push([tx, bas, bas + Math.max(.1, tx.length * .018), tx.charAt(0) === '#' ? 'n' : 'g']); bas += Math.max(.2, tx.length * .018) + .15; });
    sat.forEach(function (l) {
      if (q < l[1]) return;
      var tx = l[0].slice(0, Math.floor(l[0].length * cl((q - l[1]) / Math.max(.01, l[2] - l[1]))));
      if (l[3] === 'g') { var on = (tx.match(/^[*|\/\\ ]+/) || [''])[0]; c.fillStyle = P[3]; c.fillText(on, x0, y); c.fillStyle = P[1]; c.fillText(tx.slice(on.length), x0 + c.measureText(on).width, y); }
      else { c.fillStyle = l[3] === 'k' ? P[3] : 'rgba(124,255,138,.6)'; c.fillText(tx, x0, y); }
      y += lh;
    });
    if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = P[1]; c.fillRect(x0, y + fs * .1, fs * .55, fs); }
    var KT2 = konu(M);
    if (KT2) {
      var afs = fs * (D.dik ? .5 : .48), sut = 30, art = simgeAscii(KT2[Math.floor(t / 8) % KT2.length], sut, 15), alh = afs * 1.0, acw = afs * .6;
      var enUzun = 0; sat.forEach(function (l) { enUzun = Math.max(enUzun, l[0].length); });
      var altta = D.dik || x0 + enUzun * fs * .6 > w - D.pad * .8 - sut * acw - acw * 2;
      if (altta) { var yson = bar + fs * 1.2 + sat.length * lh + fs * .4, yer = h - D.pad - yson; afs = Math.min(afs, yer / Math.max(1, art.length)); alh = afs; acw = afs * .6; }
      var ax = w - D.pad * .8 - sut * acw, ay = altta ? h - D.pad - art.length * alh : bar + fs * 1.2;
      if (afs < fs * .2) art = [];
      var abas = bas + .2, ag = Math.floor(cl((q - abas) / 1.6) * art.length);
      c.font = '600 ' + afs + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillStyle = P[0]; c.globalAlpha = .85; if (ag > 0) c.fillRect(ax - acw, ay - alh * .5, (sut + 2) * acw, ag * alh + alh); c.globalAlpha = 1;
      for (i = 0; i < ag; i++) { c.fillStyle = i === ag - 1 && ag < art.length ? P[3] : P[1]; c.fillText(art[i], ax, ay + i * alh); }
    }
    c.fillStyle = 'rgba(0,0,0,.28)'; for (i = 0; i < h; i += 3) c.fillRect(0, i, w, 1);
    var v = c.createRadialGradient(w / 2, h / 2, s * .3, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  };

  function sayiParca(metin) {
    var mt = String(metin).match(/^(\D*)(\d+(?:[.,]\d+)?)(.*)$/);
    if (!mt) return { on: '', n: 0, son: String(metin), ondalik: 0 };
    var n = parseFloat(mt[2].replace(',', '.')), ond = (mt[2].split(/[.,]/)[1] || '').length;
    return { on: mt[1], n: n, son: mt[3], ondalik: ond, ayrac: mt[2].indexOf(',') > -1 ? ',' : '.' };
  }
  function sayiYaz(sp, oran) { var v = (sp.n * oran).toFixed(sp.ondalik); if (sp.ayrac === ',') v = v.replace('.', ','); return sp.on + v + sp.son; }

  R.veri = function (c, w, h, t, P, M) {
    var dv = M && Array.isArray(M.degerler) ? M.degerler.map(Number).filter(function (x) { return isFinite(x) && x >= 0; }).slice(0, 6) : [];
    var D = duzen(w, h), s = D.s, p = (t % 6) / 6, d = dv.length === 6 && Math.max.apply(null, dv) > 0 ? dv.map(function (x) { return .12 + .78 * x / Math.max.apply(null, dv); }) : [.35, .52, .44, .68, .61, .86], ay = dz(M, 'adimlar', ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz']), n = 6, i;
    var sp = sayiParca(m(M, 'sayi', '%86'));
    var sol = D.pad * 1.2, sag = w - D.pad, taban = h - D.pad * 2.2, tavan = h * .42, bw = (sag - sol) / n, cik = 1 - E(seg(p, .9, 1));
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1;
    for (i = 0; i <= 4; i++) { var gy = taban - (taban - tavan) * i / 4; c.beginPath(); c.moveTo(sol, gy); c.lineTo(sag, gy); c.stroke(); }
    d.forEach(function (v, j) {
      var e = E(seg(p, .05 + j * .06, .3 + j * .06)) * cik, bh = (taban - tavan) * v * e, x = sol + j * bw + bw * .18;
      c.fillStyle = j === n - 1 ? P[2] : P[1]; c.globalAlpha = j === n - 1 ? 1 : .85; c.fillRect(x, taban - bh, bw * .64, bh); c.globalAlpha = 1;
      c.fillStyle = P[4]; c.font = '500 ' + (s * .026) + 'px ' + MONO; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(ay[j].slice(0, 6), x + bw * .32, taban + s * .014);
      if (j === n - 1 && e > .95) { c.fillStyle = P[2]; c.font = '700 ' + (s * .034) + 'px ' + MONO; c.textBaseline = 'bottom'; c.fillText(sayiYaz(sp, 1), x + bw * .32, taban - bh - s * .012); }
    });
    var lp = seg(p, .45, .75) * cik; c.strokeStyle = P[3]; c.lineWidth = Math.max(2, s * .008); c.beginPath();
    d.forEach(function (v, j) { if (j / (n - 1) > lp + 1e-6) return; var x = sol + j * bw + bw / 2, yy = taban - (taban - tavan) * v - s * .06; j ? c.lineTo(x, yy) : c.moveTo(x, yy); }); c.stroke();
    var son = sayiYaz(sp, 1);
    c.fillStyle = P[3]; var nfs = sigdir(c, son, '800 {fs}px ' + BASLIK, s * .15, w * .45, 1); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(sayiYaz(sp, E(seg(p, .1, .6)) * cik), sol, D.pad);
    var nw = c.measureText(son).width, bas = m(M, 'baslik', 'E-ticaret satışları 6 ayda büyüdü');
    c.font = '600 ' + (s * .042) + 'px ' + BASLIK;
    if (D.dik) yaz(c, bas, sol, D.pad + nfs * 1.12, w - sol * 2, s * .05);
    else yaz(c, bas, sol + nw + s * .04, D.pad + s * .03, Math.min(s * .7, sag - sol - nw - s * .04), s * .05);
    c.fillStyle = P[4]; c.font = '500 ' + (s * .022) + 'px ' + MONO; c.textAlign = 'right'; c.textBaseline = 'bottom'; sigYaz(c, dz(M, 'notlar', ['Kaynak: örnek veri'])[0], sag, h - D.pad * 1.0, 'right', '500', s * .022, MONO);
  };

  R.tahta = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 8) / 8, cik = 1 - E(seg(p, .93, 1)), i;
    var et = dz(M, 'adimlar', ['a = 3', 'b = 4', 'c = ?', 'c = 5']), fm = dz(M, 'notlar', ['a² + b² = c²', '9 + 16 = 25', 'c = 5']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    for (i = 0; i < 5; i++) {
      var gx = rnd(i + 3) * w, gy = rnd(i + 8) * h, gr = s * (.2 + rnd(i) * .3), rg = c.createRadialGradient(gx, gy, 0, gx, gy, gr);
      rg.addColorStop(0, 'rgba(255,255,255,.07)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = cik;
    var bas = m(M, 'baslik', 'Pisagor teoremi');
    c.fillStyle = P[1]; var fs = sigdir(c, bas, '700 {fs}px ' + EL, s * .085, w - D.pad * 2, 1); c.textAlign = 'left'; c.textBaseline = 'top';
    yaz(c, bas, D.pad, D.pad, w, 0, seg(p, 0, .15));
    var k = s * .009, bw0 = Math.min(c.measureText(bas).width, w - D.pad * 2);
    tebesir(c, D.pad, D.pad + fs * 1.15, D.pad + bw0, D.pad + fs * 1.2, seg(p, .12, .2), P[2], k * .8);
    var kare = D.dik && h < w * 1.3, bx = kare ? w * .5 : D.ix - D.ir * .7, by = kare ? h * .66 : D.iy + D.ir * .5, A = kare ? D.ir * .8 : D.ir, Bl = A * 1.33;
    var KT = konu(M), tcx = bx + Bl / 2, tcy = by - A / 2, tb = Math.min(A, Bl) * 1.12;
    if (KT) {
      simgeHat(c, KT[0], tcx, tcy, tb, P[1], k * 1.1, seg(p, .18, .5), k * .9);
      if (KT[1]) simgeHat(c, KT[1], tcx + tb * .62, tcy - tb * .42, tb * .3, P[3], k * .8, seg(p, .45, .6), k * .6);
    } else {
    tebesir(c, bx, by, bx + Bl, by, seg(p, .18, .3), P[1], k);
    tebesir(c, bx, by, bx, by - A, seg(p, .28, .4), P[1], k);
    tebesir(c, bx, by - A, bx + Bl, by, seg(p, .38, .52), P[3], k);
    if (p > .4) { c.strokeStyle = P[1]; c.lineWidth = k * .6; c.globalAlpha = .8 * cik; c.strokeRect(bx, by - s * .05, s * .05, s * .05); c.globalAlpha = cik; }
    }
    c.font = '700 ' + (s * .068) + 'px ' + EL; c.textBaseline = 'middle';
    if (p > .3) { c.fillStyle = P[1]; sigYaz(c, et[1], bx + Bl / 2, by + s * .07, 'center', '700', s * .068, EL); }
    if (p > .4) { c.fillStyle = P[1]; sigYaz(c, et[0], KT ? tcx - tb * .5 - s * .03 : bx - s * .05, by - A / 2, 'right', '700', s * .068, EL); }
    if (p > .52) { c.fillStyle = P[3]; sigYaz(c, p > .84 ? et[3] : et[2], KT ? tcx + tb * .5 + s * .03 : bx + Bl / 2 + s * .06, KT ? tcy + tb * .12 : by - A / 2 - s * .07, 'left', '700', s * .068, EL); }
    var fx = D.pad, fy = D.dik && !kare ? by + s * .14 : kare ? h * .3 : h * .4;
    var fmax = D.dik && !kare ? w - D.pad * 2 : bx - D.pad - s * .2, ffs = s * .075;
    fm.forEach(function (x) { ffs = Math.min(ffs, sigdir(c, x, '700 {fs}px ' + EL, s * .075, fmax, 1)); });
    c.font = '700 ' + ffs + 'px ' + EL; c.textAlign = 'left'; c.textBaseline = 'top';
    var ara = Math.max(s * .11, ffs * 1.75);
    c.fillStyle = P[1]; yaz(c, fm[0], fx, fy, 1e5, 0, seg(p, .55, .65));
    yaz(c, fm[1], fx, fy + ara, 1e5, 0, seg(p, .66, .76));
    c.fillStyle = P[2]; yaz(c, fm[2], fx, fy + ara * 2, 1e5, 0, seg(p, .78, .84));
    if (p > .84) { var ew = c.measureText(fm[2]).width; c.strokeStyle = P[2]; c.lineWidth = k * .7; c.beginPath(); c.ellipse(fx + ew / 2, fy + ara * 2 + ffs * .55, ew / 2 + s * .05, s * .06, -.05, 0, Math.PI * 2 * seg(p, .84, .9)); c.stroke(); }
    c.globalAlpha = 1;
  };

  R.mavikopya = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 8) / 8, cik = 1 - E(seg(p, .93, 1)), i, x, y;
    var nt = dz(M, 'notlar', ['kazan 93 °C', '9 bar', 'Ø 58 mm', 'su haznesi', '25 sn · 36 g', '300 mm']), tb = dz(M, 'adimlar', ['ESPRESSO MAKİNESİ', 'ÖLÇEK 1:5 · PAFTA 02']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    c.strokeStyle = P[2]; c.globalAlpha = .25; c.lineWidth = 1; var g = s / 20;
    for (x = 0; x < w; x += g) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (y = 0; y < h; y += g) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.globalAlpha = 1;
    c.fillStyle = P[1]; c.font = '600 ' + (s * .028) + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(ust(m(M, 'etiket', 'Kesit A–A')), D.pad, D.pad);
    var bas = m(M, 'baslik', 'Espresso 25 saniyede nasıl çıkar?'), bmax = D.dik ? D.bw : w * .34, fs = sigdir(c, bas, '800 {fs}px ' + BASLIK, s * .06, bmax, 3);
    var mkAlt = yaz(c, bas, D.pad, D.pad + s * .045, bmax, fs * 1.1);
    var kare = D.dik && h < w * 1.3, u = kare ? w * .0052 : D.dik ? w * .0065 : s * .0078;
    if (kare) u = Math.min(u, (h - D.pad - s * .11 - mkAlt - s * .05) / 104);
    var ox = (kare ? w * .46 : D.dik ? w * .5 : w * .66) - 30 * u, oy = Math.max(kare ? Math.max(mkAlt + s * .03 + 12 * u, Math.min(h * .33, h - D.pad - s * .11 - 96 * u)) : D.dik ? h * .3 : h * .14, guvenli() + 8 * u + s * .03);
    function N(px, py) { return [ox + px * u, oy + py * u]; }
    function dik(x0, y0, x1, y1) { var a = N(x0, y0), b = N(x1, y1); c.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    function cizgi(pts) { c.beginPath(); pts.forEach(function (q, j) { var a = N(q[0], q[1]); j ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }); c.stroke(); }
    c.globalAlpha = cik;
    var sx0 = N(-6, 0)[0], sx1 = N(68, 0)[0], sw = sx0 + (sx1 - sx0) * seg(p, .04, .42);
    c.save(); c.beginPath(); c.rect(0, 0, sw, h); c.clip();
    c.strokeStyle = P[1]; c.lineWidth = Math.max(1, s * .004);
    var KM = konu(M);
    if (KM) {
      var mm = N(30, 42); simgeHat(c, KM[0], mm[0], mm[1], 70 * u, P[1], Math.max(1.2, s * .0045), 1);
      c.globalAlpha = cik * .35; c.setLineDash([s * .008, s * .008]); c.beginPath(); c.moveTo(N(-6, 42)[0], mm[1]); c.lineTo(N(66, 42)[0], mm[1]); c.moveTo(mm[0], N(0, 4)[1]); c.lineTo(mm[0], N(0, 82)[1]); c.stroke(); c.setLineDash([]); c.globalAlpha = cik;
      if (KM[1]) { var dt = N(56, 74); c.beginPath(); c.arc(dt[0], dt[1], 9 * u, 0, 7); c.stroke(); simgeHat(c, KM[1], dt[0], dt[1], 12 * u, P[1], Math.max(1, s * .003), 1); }
    } else {
    dik(0, 0, 60, 80); dik(40, 6, 56, 50); dik(14, 46, 30, 52); dik(12, 52, 32, 57); cizgi([[32, 54.5], [50, 56]]); dik(-4, 80, 64, 86);
    var bc = N(22, 26); c.beginPath(); c.arc(bc[0], bc[1], 12 * u, 0, 7); c.stroke();
    c.globalAlpha = cik * .45; for (i = 0; i < 8; i++) cizgi([[40, 20 + i * 4], [56, 17 + i * 4]]); c.globalAlpha = cik;
    cizgi([[16, 66], [28, 66], [27, 78], [17, 78], [16, 66]]); var hc = N(28.5, 71); c.beginPath(); c.arc(hc[0], hc[1], 3 * u, -Math.PI / 2, Math.PI / 2); c.stroke();
    }
    c.strokeStyle = P[2]; cizgi([[0, -6], [60, -6]]); cizgi([[0, -8], [0, -3]]); cizgi([[60, -8], [60, -3]]);
    c.restore();
    if (sw < sx1 && cik > .99) { c.strokeStyle = P[3]; c.lineWidth = Math.max(1.5, s * .005); c.beginPath(); c.moveTo(sw, N(0, -10)[1]); c.lineTo(sw, N(0, 90)[1]); c.stroke(); }
    var mf = '500 ' + (s * (D.dik ? .024 : .026)) + 'px ' + MONO;
    if (p > .42) { c.globalAlpha = cik * seg(p, .42, .48); c.fillStyle = P[1]; c.font = mf; c.textAlign = 'center'; c.textBaseline = 'bottom'; var dm = N(30, -8); c.fillText(nt[5], dm[0], dm[1]); }
    if (p > .45 && !KM) {
      c.globalAlpha = cik; c.strokeStyle = P[3]; c.lineWidth = Math.max(1.5, s * .005); c.setLineDash([s * .012, s * .01]); c.lineDashOffset = -t * s * .06;
      cizgi([[48, 50], [48, 60], [38, 60], [38, 26], [34, 26]]); cizgi([[22, 38], [22, 46]]);
      if (p > .6) { c.lineWidth = Math.max(2, s * .008); cizgi([[22, 57], [22, 66]]); }
      c.setLineDash([]); c.lineDashOffset = 0;
    }
    (KM ? [[[6, 26], [-14, 20], nt[0], .36], [[3, 44], [-14, 44], nt[1], .39], [[8, 60], [-14, 60], nt[2], .42], [[54, 24], [70, 22], nt[3], .45], [[40, 70], [70, 82], nt[4], .48]]
      : [[[10, 26], [-14, 20], nt[0], .36], [[14, 49], [-14, 44], nt[1], .39], [[12, 55], [-14, 60], nt[2], .42], [[56, 28], [70, 22], nt[3], .45], [[28, 74], [70, 76], nt[4], .48]]).forEach(function (n) {
      if (p < n[3]) return; c.globalAlpha = cik * seg(p, n[3], n[3] + .05);
      var a = N(n[0][0], n[0][1]), b = N(n[1][0], n[1][1]); not(c, a[0], a[1], b[0], b[1], n[2], P[1], s * .026, mf);
    });
    c.globalAlpha = cik;
    var tbw = s * .44, tbh = s * .11, tx = w - D.pad - tbw, ty = h - D.pad - tbh;
    c.strokeStyle = P[1]; c.lineWidth = Math.max(1, s * .003); c.strokeRect(tx, ty, tbw, tbh); c.beginPath(); c.moveTo(tx, ty + tbh * .55); c.lineTo(tx + tbw, ty + tbh * .55); c.stroke();
    c.fillStyle = P[1]; var tfs = sigdir(c, ust(tb[0]), '700 {fs}px ' + MONO, s * .03, tbw - s * .03, 1); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(ust(tb[0]), tx + s * .015, ty + tbh * .28);
    sigdir(c, ust(tb[1]), '500 {fs}px ' + MONO, s * .022, tbw - s * .03, 1); c.fillText(ust(tb[1]), tx + s * .015, ty + tbh * .78);
    c.globalAlpha = 1;
  };

  R.suluboya = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 8) / 8, cik = 1 - E(seg(p, .92, 1));
    var nt = dz(M, 'notlar', ['ışık', 'su', 'CO₂', 'şeker + O₂']);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    lifler(c, w, h, s, 'rgba(120,100,70,.06)');
    var ir = D.ir, lx = D.ix, ly = D.iy + ir * .1;
    boya(c, lx + ir * .78, ly - ir * .85, ir * .32, P[3], 1, seg(p, .05, .2) * cik);
    boya(c, lx, ly, ir * .62, P[1], 4, seg(p, .15, .35) * cik);
    boya(c, lx - ir * .72, ly + ir * .78, ir * .18, P[2], 7, seg(p, .3, .42) * cik);
    boya(c, lx - ir * .45, ly + ir * .95, ir * .12, P[2], 9, seg(p, .34, .46) * cik);
    var ink = seg(p, .25, .5) * cik, KS = konu(M);
    if (KS) {
      c.globalAlpha = cik; simgeHat(c, KS[0], lx, ly, ir * 1.2, P[4], Math.max(1.6, s * .0065), ink);
      if (KS[1]) simgeHat(c, KS[1], lx + ir * .78, ly - ir * .85, ir * .36, P[4], Math.max(1.2, s * .0045), seg(p, .2, .4) * cik);
      c.globalAlpha = 1;
    } else if (ink > 0) {
      c.globalAlpha = cik; c.strokeStyle = P[4]; c.lineWidth = Math.max(1.2, s * .005); c.lineCap = 'round';
      var bx = lx - ir * .55, by = ly + ir * .45, tx = lx + ir * .55, ty = ly - ir * .45, L = ir * 3.4;
      c.setLineDash([L * ink, L * 2]); c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(lx - ir * .7, ly - ir * .6, tx, ty); c.quadraticCurveTo(lx + ir * .7, ly + ir * .6, bx, by); c.stroke();
      c.setLineDash([ir * 1.6 * ink, ir * 3]); c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - ir * .18 * ink, by + ir * .18 * ink); c.stroke();
    }
    function ok(x1, y1, x2, y2, metin, f, hiza, dy) {
      if (f <= 0) return;
      c.globalAlpha = cik * cl(f * 2); c.strokeStyle = P[4]; c.lineWidth = Math.max(1.2, s * .004);
      var e = E(f), x = x1 + (x2 - x1) * e, y = y1 + (y2 - y1) * e;
      c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x) / 2 + (y - y1) * .15, (y1 + y) / 2 - (x - x1) * .15, x, y); c.stroke();
      if (f >= 1) { var an = Math.atan2(y2 - y1, x2 - x1), l = s * .025; c.beginPath(); c.moveTo(x2 - Math.cos(an - .5) * l, y2 - Math.sin(an - .5) * l); c.lineTo(x2, y2); c.lineTo(x2 - Math.cos(an + .5) * l, y2 - Math.sin(an + .5) * l); c.stroke(); }
      c.fillStyle = P[4]; c.textBaseline = 'middle';
      sigYaz(c, metin, x1 + (hiza === 'left' ? s * .015 : -s * .015), y1 + (dy || 0), hiza, '700', s * .055, EL);
    }
    ok(lx + ir * .55, ly - ir * .62, lx + ir * .22, ly - ir * .22, nt[0], seg(p, .45, .55), 'left', -s * .03);
    ok(lx - ir * .72, ly + ir * .58, lx - ir * .36, ly + ir * .26, nt[1], seg(p, .52, .62), 'right');
    ok(lx - ir * 1.1, ly - ir * .3, lx - ir * .52, ly - ir * .1, nt[2], seg(p, .58, .68), 'right');
    ok(lx + ir * .62, ly + ir * .35, lx + ir * 1.0, ly + ir * .8, nt[3], seg(p, .66, .78), 'left', -s * .045);
    c.globalAlpha = cik;
    c.fillStyle = P[4]; c.font = '600 ' + (s * .026) + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(ust(m(M, 'etiket', 'Fotosentez')), D.pad, D.pad);
    var bas = m(M, 'baslik', 'Bitki ışığı yemeğe çevirir'), bmax = D.dik ? D.bw : w * .36, fs = sigdir(c, bas, '700 {fs}px ' + EL, s * .085, bmax, 3);
    yaz(c, bas, D.pad, D.pad + s * .04, bmax, fs, seg(p, 0, .2));
    c.globalAlpha = 1;
  };

  /* ---------- Stüdyo 3B: gerçek ışık, gölge ve mercek (three.js) ---------- */
  var GL = { cizer: {}, kur: null };
  function glKur() {
    if (GL.kur || typeof THREE === 'undefined') return GL.kur;
    var sahne3 = new THREE.Scene(), kam = new THREE.PerspectiveCamera(28, 16 / 9, .1, 100);
    sahne3.background = new THREE.Color(0xece6dc); sahne3.fog = new THREE.Fog(0xece6dc, 16, 34);
    var gok = new THREE.HemisphereLight(0xfff6ea, 0x6d7380, .55); sahne3.add(gok);
    var ana = new THREE.DirectionalLight(0xfff1de, 1.25); ana.position.set(-5, 9, 6); ana.castShadow = true;
    ana.shadow.mapSize.set(1024, 1024); ana.shadow.camera.left = -7; ana.shadow.camera.right = 7; ana.shadow.camera.top = 7; ana.shadow.camera.bottom = -7; ana.shadow.radius = 4; ana.shadow.bias = -.0006;
    sahne3.add(ana);
    var kenar = new THREE.DirectionalLight(0xbfd8ff, .55); kenar.position.set(6, 4, -7); sahne3.add(kenar);
    var zemin = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: .95 }));
    zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true; sahne3.add(zemin);
    var kaide = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, .35, 96), new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: .6 }));
    kaide.position.y = .175; kaide.castShadow = true; kaide.receiveShadow = true; sahne3.add(kaide);
    function yuvarlakKutu(g, d, r) {
      var sh = new THREE.Shape(), x = -g / 2, y = -d / 2;
      sh.moveTo(x + r, y); sh.lineTo(x + g - r, y); sh.quadraticCurveTo(x + g, y, x + g, y + r); sh.lineTo(x + g, y + d - r); sh.quadraticCurveTo(x + g, y + d, x + g - r, y + d);
      sh.lineTo(x + r, y + d); sh.quadraticCurveTo(x, y + d, x, y + d - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
      var geo = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 4, curveSegments: 10 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 0); return geo;
    }
    var sutunGeo = yuvarlakKutu(1.3, 1.3, .25), sutunlar = [];
    for (var i = 0; i < 3; i++) {
      var mt = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: .6, clearcoatRoughness: .25 });
      var s3 = new THREE.Mesh(sutunGeo, mt); s3.castShadow = true; s3.receiveShadow = true; s3.position.set((i - 1) * 2.3, .35, (i - 1) * -.4); sahne3.add(s3); sutunlar.push(s3);
    }
    var jeton = new THREE.Mesh(new THREE.SphereGeometry(.38, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x22252b, roughness: .18, metalness: .1, clearcoat: 1 }));
    jeton.castShadow = true; sahne3.add(jeton);
    GL.kur = { sahne: sahne3, kam: kam, zemin: zemin, kaide: kaide, sutunlar: sutunlar, jeton: jeton, ana: ana };
    return GL.kur;
  }
  function glCizer(w, h) {
    var k = w + 'x' + h;
    if (!GL.cizer[k]) {
      var ad = Object.keys(GL.cizer); if (ad.length > 3) { GL.cizer[ad[0]].dispose(); delete GL.cizer[ad[0]]; }
      var tv = document.createElement('canvas'), r3 = new THREE.WebGLRenderer({ canvas: tv, antialias: true, preserveDrawingBuffer: true });
      r3.setPixelRatio(1); r3.setSize(w, h, false); r3.shadowMap.enabled = true; r3.shadowMap.type = THREE.PCFSoftShadowMap;
      r3.outputEncoding = THREE.sRGBEncoding; r3.toneMapping = THREE.ACESFilmicToneMapping; r3.toneMappingExposure = 1.08;
      GL.cizer[k] = r3;
    }
    return GL.cizer[k];
  }
  R.studyo = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, p = (t % 8) / 8, i;
    var adlar = dz(M, 'adimlar', ['Fikir', 'Deneme', 'Ürün']), deger = dz(M, 'notlar', ['%20', '%55', '%90']);
    var kur = glKur(), boyW = Math.round(Math.min(w, 1920)), boyH = Math.round(Math.min(h, 1920));
    var yuk = [.42, .8, 1.18], ekranUst = [];
    if (kur) {
      function dog(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
      var zr = dog(P[0]); kur.zemin.material.color.copy(zr); kur.sahne.background.copy(zr); kur.sahne.fog.color.copy(zr); kur.kaide.material.color.copy(dog(P[5] || '#f6f2ea'));
      kur.jeton.material.color.copy(dog(P[4]));
      kur.sutunlar.forEach(function (sx, j) {
        sx.material.color.copy(dog(P[1 + j]));
        var b = seg(p, .08 + j * .1, .3 + j * .1), yay = b <= 0 ? 0 : 1 + Math.sin(b * Math.PI * 1.5) * Math.exp(-b * 4) * .25 * (b < 1 ? 1 : 0);
        var hy = Math.max(.02, yuk[j] * 2.6 * Math.min(1, E(b)) * yay) * (1 - E(seg(p, .94, 1)));
        sx.scale.set(1, hy, 1);
      });
      var hop = seg(p, .5, .88), seg3 = Math.min(2, Math.floor(hop * 2.999)), f = hop * 3 - seg3;
      var a3 = kur.sutunlar[Math.min(2, seg3)], b3 = kur.sutunlar[Math.min(2, seg3 + 1)];
      var ax = a3.position.x, az = a3.position.z, ay = .35 + a3.scale.y + .38, bx = b3.position.x, bz = b3.position.z, by = .35 + b3.scale.y + .38;
      var ff = E(Math.min(1, f * 1.4));
      kur.jeton.visible = hop > 0 && p < .94;
      kur.jeton.position.set(ax + (bx - ax) * ff, ay + (by - ay) * ff + Math.sin(Math.PI * ff) * 1.1, az + (bz - az) * ff);
      var asp = w / h, uz = asp < 1.3 ? 19 / Math.max(.5, asp) * .7 : 17;
      var aci = -.55 + Math.sin(t * .18) * .12 + p * .08;
      kur.kam.aspect = asp; kur.kam.fov = asp < 1 ? 34 : 28; kur.kam.updateProjectionMatrix();
      kur.kam.position.set(Math.sin(aci) * uz, 5.4 + Math.sin(t * .13) * .2, Math.cos(aci) * uz);
      kur.kam.lookAt(D.dik ? 0 : -.6, D.dik ? 2.3 : 1.7, 0);
      var r3 = glCizer(boyW, boyH); r3.render(kur.sahne, kur.kam);
      c.drawImage(r3.domElement, 0, 0, w, h);
      kur.sutunlar.forEach(function (sx) { var v = new THREE.Vector3(sx.position.x, .35 + sx.scale.y + .2, sx.position.z).project(kur.kam); var v2 = new THREE.Vector3(sx.position.x, .1, sx.position.z + .9).project(kur.kam); ekranUst.push([(v.x * .5 + .5) * w, (-v.y * .5 + .5) * h, (v2.x * .5 + .5) * w, (-v2.y * .5 + .5) * h]); });
    } else {
      /* three.js yoksa: aynı sahnenin düz kopyası */
      c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
      for (i = 0; i < 3; i++) {
        var bx2 = w * (.36 + i * .16), hh = s * .42 * yuk[i] / 1.45 * E(seg(p, .08 + i * .1, .3 + i * .1)), by2 = h * .82;
        c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(bx2 + s * .03, by2, s * .07, s * .02, 0, 0, 7); c.fill();
        c.fillStyle = P[1 + i]; kutu(c, bx2 - s * .05, by2 - hh, s * .1, hh, s * .02); c.fill();
        ekranUst.push([bx2, by2 - hh - s * .02, bx2, by2 + s * .05]);
      }
    }
    var et = ust(m(M, 'etiket', 'Üç adımda büyüme'));
    cip(c, et, D.pad, D.pad + s * .02, s * .026, '700 ' + (s * .026) + 'px ' + MONO, P[4], P[0]);
    var bas = m(M, 'baslik', 'Küçük bir fikir nasıl ürüne dönüşür?'), bmax = D.dik ? D.bw : w * .4;
    c.fillStyle = P[4]; var fs = sigdir(c, bas, '800 {fs}px ' + BASLIK, s * .064, bmax, 3); c.textAlign = 'left'; c.textBaseline = 'top';
    var basAlt = yaz(c, bas, D.pad, D.pad + s * .07, bmax, fs * 1.1, seg(p, 0, .12)) + s * .012;
    var KD = konu(M);
    ekranUst.forEach(function (e, j) {
      var b = seg(p, .22 + j * .1, .3 + j * .1) * (1 - seg(p, .92, .97)); if (b <= 0) return;
      var basAlti = e[0] - s * .12 < D.pad + bmax, dy = Math.max(e[1] - s * .01, basAlti ? basAlt + s * .055 : 0);
      if (KD && KD[j] && !(basAlti && dy - s * .15 < basAlt)) { c.save(); c.globalAlpha = b; simgeCiz(c, KD[j], e[0], dy - s * .105, s * .075, 'yumusak', P, tKonu(P), t, b, j); c.restore(); }
      c.globalAlpha = b; c.fillStyle = P[4]; c.textBaseline = 'bottom';
      sigYaz(c, deger[j], e[0], dy - (1 - E(b)) * s * .02, 'center', '800', s * .05, BASLIK);
      c.textBaseline = 'top'; c.fillStyle = P[4];
      sigYaz(c, adlar[j], e[2], Math.min(h - guvenli() - s * .04, e[3] + s * .01), 'center', '600', s * .03, MONO);
      c.globalAlpha = 1;
    });
  };

  R.ozel = function (c, w, h, t, P, M) {
    var D = duzen(w, h), s = D.s, KO = konu(M);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    if (KO) konuYol(c, D, t, (t % 8) / 8, P, tKonu(P), 'duz', KO, M && simgeAdi(M.tasiyici));
    else for (var i = 0; i < 7; i++) {
      var renk = P[1 + i % 3], x = w * (.12 + .76 * rnd(i + 1)) + Math.sin(t * .6 + i) * s * .06, y = h * (.18 + .64 * rnd(i + 11)) + Math.cos(t * .5 + i * 2) * s * .05, r = s * (.06 + .12 * rnd(i + 21));
      c.fillStyle = renk; c.globalAlpha = .92;
      if (i % 2) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      else { c.save(); c.translate(x, y); c.rotate(t * .3 + i); c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
    }
    c.globalAlpha = 1;
    if (M && M.baslik) { c.fillStyle = P[0]; var fs = sigdir(c, M.baslik, '800 {fs}px ' + BASLIK, s * .07, w - D.pad * 2, 3); c.globalAlpha = .85; kutu(c, D.pad * .6, D.pad * .6, Math.min(w - D.pad * 1.2, c.measureText(M.baslik).width + D.pad * .8), fs * 1.3 * Math.min(3, sar(c, M.baslik, w - D.pad * 2).length) + D.pad * .4, s * .02); c.fill(); c.globalAlpha = 1; c.fillStyle = P[1]; c.textAlign = 'left'; c.textBaseline = 'top'; yaz(c, M.baslik, D.pad, D.pad, w - D.pad * 2, fs * 1.2); }
  };

  /* ============ genel sahne türleri (her stilin kendi diliyle) ============ */
  var FONTLAR = { baslik: ['800', BASLIK], serif: ['700', SERIF], el: ['700', EL], mono: ['600', MONO] };
  function doku(c, w, h, s, t, tur, P, T) {
    var i, x, y;
    if (tur === 'kagit') lifler(c, w, h, s, 'rgba(70,45,20,.09)');
    else if (tur === 'nokta') { c.fillStyle = 'rgba(90,66,32,.35)'; var g = s / 15; for (x = g / 2; x < w; x += g) for (y = g / 2; y < h; y += g) c.fillRect(x, y, 1.6, 1.6); }
    else if (tur === 'izgara') { c.strokeStyle = T.vurgu; c.globalAlpha = .12; c.lineWidth = 1; var gg = s / 14; for (x = 0; x < w; x += gg) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (y = 0; y < h; y += gg) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.globalAlpha = 1; }
    else if (tur === 'tarama') { c.fillStyle = 'rgba(0,0,0,.28)'; for (i = 0; i < h; i += 3) c.fillRect(0, i, w, 1); var by = ((t * .18) % 1.2 - .1) * h, gb = c.createLinearGradient(0, by - h * .08, 0, by + h * .08); gb.addColorStop(0, 'rgba(124,255,138,0)'); gb.addColorStop(.5, 'rgba(124,255,138,.14)'); gb.addColorStop(1, 'rgba(124,255,138,0)'); c.fillStyle = gb; c.fillRect(0, by - h * .08, w, h * .16); }
    else if (tur === 'yarimton') { c.globalCompositeOperation = 'multiply'; noktala(c, w, h, s / 30, function (xx, yy) { var d = Math.hypot(xx - w, yy - h) / (s * .34); return d < 1 ? 1 - d : 0; }, P[2], Math.sin(t) * s * .006, 0); c.globalCompositeOperation = 'source-over'; }
    else if (tur === 'tebesir') { for (i = 0; i < 4; i++) { var gx = rnd(i + 3) * w, gy = rnd(i + 8) * h, gr = s * (.2 + rnd(i) * .3), rg = c.createRadialGradient(gx, gy, 0, gx, gy, gr); rg.addColorStop(0, 'rgba(255,255,255,.07)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, h); } }
    else if (tur === 'leke') { boya(c, w + s * .04, h + s * .02, s * .22, P[1], 3, 1); boya(c, -s * .03, -s * .03, s * .14, P[3] || P[2], 5, 1); }
    else if (tur === 'kare') { c.globalCompositeOperation = 'multiply'; c.fillStyle = P[1]; c.beginPath(); c.arc(w + s * .02, h + s * .02, s * .16, 0, 7); c.fill(); c.fillStyle = P[3] || P[2]; c.fillRect(w - s * .06, -s * .02, s * .1, s * .1); c.globalCompositeOperation = 'source-over'; }
  }
  function isaret(c, tur, x, y, r, renk) {
    c.fillStyle = renk; c.strokeStyle = renk;
    if (tur === 'daire') { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    else if (tur === 'tire') { c.fillRect(x - r, y - r * .25, r * 2, r * .5); }
    else if (tur === 'altigen') { c.save(); c.translate(x, y); altigen(c, r * 1.1); c.fill(); c.restore(); }
    else if (tur === 'yildiz') { c.font = (r * 3) + 'px ' + MONO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('*', x, y + r * .3); }
    else c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function genel(c, w, h, t, S, tur, M) {
    var P = S.palet.map(function (p) { return p[1]; }), T = S.tema || { font: 'baslik', yazi: P[P.length > 4 ? 4 : 1], vurgu: P[1], soluk: P[2], doku: 'yok', isaret: 'kare' };
    var D = duzen(w, h), s = D.s, L6 = (M && M.sure) || 6, q = (t % L6) / L6, gir = E(seg(q, 0, Math.min(.3, .16 * 6 / L6))), cik = E(seg(q, .92, 1)), F = FONTLAR[T.font] || FONTLAR.baslik;
    var tfont = function (fs) { return F[0] + ' ' + fs + 'px ' + F[1]; };
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    doku(c, w, h, s, t, T.doku, P, T);
    c.globalAlpha = 1 - cik;
    var et = m(M, 'etiket', S.ad), bas = m(M, 'baslik', S.kisa), alt = m(M, 'alt', ''), mw = w - D.pad * 2;
    c.fillStyle = okunur(T.vurgu, P[0]); c.font = '600 ' + (s * .028) + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(ust(et), D.pad, D.pad);
    if (tur === 'sayi') {
      var sp = sayiParca(m(M, 'sayi', '%72')), son = sayiYaz(sp, 1), nfs = sigdir(c, son, tfont('{fs}'), s * .34, mw, 1);
      c.fillStyle = T.yazi; c.font = tfont(nfs); c.textBaseline = 'alphabetic';
      var ny = h * .5 + nfs * .3; c.fillText(sayiYaz(sp, E(seg(q, .05, .5))), D.pad, ny + (1 - gir) * s * .04);
      c.fillStyle = T.vurgu; c.fillRect(D.pad, ny + s * .03, mw * .3 * E(seg(q, .2, .5)), Math.max(3, s * .014));
      c.fillStyle = T.yazi; var bfs = sigdir(c, bas, tfont('{fs}').replace(F[0], T.font === 'mono' ? '500' : F[0]), s * .055, mw, 2); c.textBaseline = 'top'; c.globalAlpha = (1 - cik) * seg(q, .25, .4);
      yaz(c, bas, D.pad, ny + s * .07, mw, bfs * 1.15);
    } else if (tur === 'liste') {
      var mad = (M && Array.isArray(M.maddeler) ? M.maddeler : ['Birinci nokta', 'İkinci nokta', 'Üçüncü nokta']).filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 4);
      var lfs = sigdir(c, bas, tfont('{fs}'), s * .07, mw, 2); c.fillStyle = T.yazi; c.textBaseline = 'top';
      var yy = yaz(c, bas, D.pad, D.pad + s * .06 + (1 - gir) * s * .03, mw, lfs * 1.1) + s * .05;
      var mfs = s * (D.dik ? .05 : .048);
      mad.forEach(function (x, i) {
        var a = seg(q, .18 + i * .1, .28 + i * .1); if (a <= 0) return;
        c.globalAlpha = (1 - cik) * a; isaret(c, T.isaret, D.pad + mfs * .35, yy + mfs * .55, mfs * .22, T.vurgu);
        c.fillStyle = T.yazi; c.font = (T.font === 'el' ? '700 ' : '500 ') + (T.font === 'el' ? mfs * 1.2 : mfs) + 'px ' + (T.font === 'el' ? EL : T.font === 'mono' ? MONO : T.font === 'serif' ? SERIF : BASLIK);
        c.textAlign = 'left'; c.textBaseline = 'top'; var by = yaz(c, x, D.pad + mfs * 1.1 + (1 - a) * s * .02, yy, mw - mfs * 1.1, mfs * 1.25); yy = by + mfs * .45;
      });
    } else if (tur === 'kapanis') {
      var kfs = sigdir(c, bas, tfont('{fs}'), s * .09, mw * .9, 3); c.fillStyle = T.yazi; c.textAlign = 'center'; c.textBaseline = 'top';
      var sat = sar(c, bas, mw * .9), toplam = sat.length * kfs * 1.12, y0 = h / 2 - toplam / 2 - s * .03;
      sat.forEach(function (l, i) { c.fillText(l, w / 2, y0 + i * kfs * 1.12 + (1 - gir) * s * .03); });
      var nab = .5 + .5 * Math.sin(t * 3); isaret(c, T.isaret, w / 2, y0 + toplam + s * .08, s * (.02 + .006 * nab), T.vurgu);
      if (alt) { c.fillStyle = okunur(T.soluk, P[0]); c.font = '500 ' + (s * .032) + 'px ' + MONO; c.textBaseline = 'top'; c.fillText(alt, w / 2, y0 + toplam + s * .13); }
    } else {
      var bfs2 = sigdir(c, bas, tfont('{fs}'), s * (T.font === 'el' ? .13 : .11), D.dik ? mw : w * .72, 3); c.fillStyle = T.yazi; c.textBaseline = 'top';
      var sat2 = sar(c, bas, D.dik ? mw : w * .72), h2 = sat2.length * bfs2 * 1.05, y1 = h * .5 - h2 / 2 - s * .02;
      sat2.forEach(function (l, i) { var a = seg(q, .04 + i * .06, .2 + i * .06); c.globalAlpha = (1 - cik) * a; c.fillText(l, D.pad, y1 + i * bfs2 * 1.05 + (1 - E(a)) * s * .04); });
      c.globalAlpha = 1 - cik; c.fillStyle = T.vurgu; c.fillRect(D.pad, y1 + h2 + s * .03, mw * .22 * E(seg(q, .2, .45)), Math.max(3, s * .014));
      if (alt) { c.fillStyle = okunur(T.soluk, P[0]); c.font = '500 ' + (s * .036) + 'px ' + (T.font === 'el' ? EL : BASLIK); c.textAlign = 'left'; c.textBaseline = 'top'; c.globalAlpha = (1 - cik) * seg(q, .12, .26); yaz(c, alt, D.pad, y1 + h2 + s * .07, mw, s * .045); }
    }
    c.globalAlpha = 1;
  }

  /* tek sahne çiz (imza ya da genel tür) */
  /* ============ simge kütüphanesi: birim karede (-.5..5) kodla çizilmiş piktogramlar ============ */
  function Kalem() { this.p = []; }
  Kalem.prototype.daire = function (x, y, r, dolu) { this.p.push({ t: 'd', x: x, y: y, r: r, dolu: dolu !== false }); return this; };
  Kalem.prototype.kutu = function (x, y, w, h, r, dolu) { this.p.push({ t: 'k', x: x, y: y, w: w, h: h, r: r || 0, dolu: dolu !== false }); return this; };
  Kalem.prototype.poli = function (pts, dolu) { this.p.push({ t: 'p', pts: pts, dolu: dolu !== false }); return this; };
  Kalem.prototype.cizgi = function (pts) { this.p.push({ t: 'c', pts: pts, dolu: false }); return this; };
  Kalem.prototype.yay = function (x, y, r, a0, a1) { this.p.push({ t: 'y', x: x, y: y, r: r, a0: a0, a1: a1, dolu: false }); return this; };
  function elips(cx, cy, rx, ry, n, don) { var o = []; for (var i = 0; i <= (n || 28); i++) { var a = i / (n || 28) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c2 = Math.cos(don || 0), s2 = Math.sin(don || 0); o.push([cx + x * c2 - y * s2, cy + x * s2 + y * c2]); } return o; }
  var SIMGELER = {
    disli: function (k) { var o = []; for (var i = 0; i < 32; i++) { var a = i / 32 * Math.PI * 2, r = (i % 4 < 2) ? .44 : .33; o.push([Math.cos(a) * r, Math.sin(a) * r]); } k.poli(o).daire(0, 0, .12, false); },
    damla: function (k) { var o = [[0, -.46]]; for (var i = 0; i <= 20; i++) { var a = -Math.PI * .15 + i / 20 * Math.PI * 1.3; o.push([Math.cos(a) * .3, .12 + Math.sin(a) * .3]); } o.push([0, -.46]); k.poli(o); },
    alev: function (k) { k.poli([[0, -.48], [.18, -.2], [.3, .05], [.28, .28], [.1, .45], [-.12, .45], [-.3, .28], [-.3, .02], [-.15, -.12], [-.08, .05], [-.02, -.22]]).poli([[0, .1], [.12, .25], [.08, .4], [-.08, .4], [-.12, .26]], true); },
    yaprak: function (k) { var o = []; for (var i = 0; i <= 16; i++) { var f = i / 16; o.push([-.4 + f * .8, -Math.sin(f * Math.PI) * .3 + f * -.1]); } for (i = 16; i >= 0; i--) { f = i / 16; o.push([-.4 + f * .8, Math.sin(f * Math.PI) * .18 + f * -.1]); } k.poli(o).cizgi([[-.42, .05], [.4, -.1]]); },
    gunes: function (k) { k.daire(0, 0, .2); for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; k.cizgi([[Math.cos(a) * .3, Math.sin(a) * .3], [Math.cos(a) * .45, Math.sin(a) * .45]]); } },
    simsek: function (k) { k.poli([[.12, -.48], [-.22, .06], [.0, .06], [-.12, .48], [.24, -.1], [.02, -.1], [.14, -.48]]); },
    insan: function (k) { k.daire(0, -.27, .14).kutu(-.22, -.08, .44, .5, .18); },
    ev: function (k) { k.poli([[-.44, -.02], [0, -.42], [.44, -.02]]).kutu(-.32, -.04, .64, .46).kutu(-.08, .16, .16, .26, 0, false); },
    sunucu: function (k) { for (var i = 0; i < 3; i++) k.kutu(-.36, -.42 + i * .29, .72, .23, .05); for (i = 0; i < 3; i++) k.daire(.22, -.305 + i * .29, .035, false); },
    telefon: function (k) { k.kutu(-.21, -.44, .42, .88, .08).cizgi([[-.06, .34], [.06, .34]]); },
    para: function (k) { for (var i = 2; i >= 0; i--) { k.poli(elips(0, .2 - i * .17, .38, .13).concat(elips(0, .2 - i * .17 + .09, .38, .13).reverse())); } k.poli(elips(0, -.14, .38, .13), false).poli(elips(0, -.14, .22, .07), false); },
    grafik: function (k) { k.kutu(-.34, .05, .16, .35).kutu(-.08, -.15, .16, .55).kutu(.18, -.36, .16, .76).cizgi([[-.44, .42], [.44, .42]]); },
    kitap: function (k) { k.poli([[-.44, -.32], [-.02, -.24], [-.02, .4], [-.44, .32]]).poli([[.44, -.32], [.02, -.24], [.02, .4], [.44, .32]]); },
    kalp: function (k) { var o = []; for (var i = 0; i <= 40; i++) { var a = i / 40 * Math.PI * 2, x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); o.push([x / 38, y / 38 - .02]); } k.poli(o); },
    fincan: function (k) { k.kutu(-.34, -.1, .5, .44, .08).yay(.2, .1, .13, -Math.PI / 2, Math.PI / 2).cizgi([[-.18, -.22], [-.12, -.32], [-.18, -.42]]).cizgi([[0, -.22], [.06, -.32], [0, -.42]]); },
    dunya: function (k) { k.daire(0, 0, .42, false).poli(elips(0, 0, .18, .42), false).cizgi([[-.42, 0], [.42, 0]]).cizgi([[-.36, -.2], [.36, -.2]]).cizgi([[-.36, .2], [.36, .2]]); },
    kamyon: function (k) { k.kutu(-.46, -.24, .56, .44, .04).poli([[.12, -.1], [.32, -.1], [.46, .06], [.46, .2], [.12, .2]]).daire(-.28, .26, .1).daire(.3, .26, .1); },
    fabrika: function (k) { k.poli([[-.46, .42], [-.46, -.05], [-.22, .1], [-.22, -.05], [.02, .1], [.02, -.05], [.26, .1], [.26, -.4], [.4, -.4], [.4, .42]]); },
    bulut: function (k) { k.daire(-.18, .04, .2).daire(.06, -.08, .26).daire(.26, .08, .18).kutu(-.36, .06, .62, .2, .1); },
    kilit: function (k) { k.yay(0, -.1, .2, Math.PI, 0).cizgi([[-.2, -.1], [-.2, .02]]).cizgi([[.2, -.1], [.2, .02]]).kutu(-.32, 0, .64, .44, .06); },
    saat: function (k) { k.daire(0, 0, .42, false).cizgi([[0, 0], [0, -.26]]).cizgi([[0, 0], [.18, .1]]).daire(0, 0, .04); },
    miknatis: function (k) { var o = [[-.36, -.38], [-.36, .05]], i, a; for (i = 0; i <= 16; i++) { a = Math.PI - Math.PI * i / 16; o.push([Math.cos(a) * .36, .05 + Math.sin(a) * .36]); } o.push([.36, -.38], [.16, -.38], [.16, .05]); for (i = 0; i <= 16; i++) { a = Math.PI * i / 16; o.push([Math.cos(a) * .16, .05 + Math.sin(a) * .16]); } o.push([-.16, -.38]); k.poli(o).cizgi([[-.36, -.24], [-.16, -.24]]).cizgi([[.16, -.24], [.36, -.24]]); },
    atom: function (k) { k.daire(0, 0, .09).poli(elips(0, 0, .44, .16, 32, 0), false).poli(elips(0, 0, .44, .16, 32, 1.05), false).poli(elips(0, 0, .44, .16, 32, -1.05), false); },
    hucre: function (k) { k.poli(elips(0, 0, .44, .36, 32, .3), false).daire(.06, -.02, .14).daire(-.22, .12, .04).daire(.24, .18, .03).daire(-.12, -.2, .035); },
    ari: function (k) { k.poli(elips(-.12, -.2, .17, .1, 24, -.6), false).poli(elips(.12, -.2, .17, .1, 24, .6), false).poli(elips(0, .1, .32, .2)).cizgi([[-.1, -.08], [-.1, .28]]).cizgi([[.08, -.08], [.08, .28]]).daire(.38, .04, .09).cizgi([[.42, -.04], [.48, -.16]]); },
    cicek: function (k) { for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; k.daire(Math.cos(a) * .19, -.12 + Math.sin(a) * .19, .12); } k.daire(0, -.12, .1).cizgi([[0, .08], [0, .46]]); },
    araba: function (k) { k.poli([[-.46, .16], [-.46, -.02], [-.26, -.04], [-.12, -.22], [.16, -.22], [.3, -.04], [.46, 0], [.46, .16]]).daire(-.24, .2, .1).daire(.24, .2, .1); },
    ampul: function (k) { k.daire(0, -.1, .3).kutu(-.13, .18, .26, .2, .04).cizgi([[-.1, .44], [.1, .44]]); },
    beyin: function (k) { k.poli(elips(-.15, -.02, .27, .36, 28, .2)).poli(elips(.15, -.02, .27, .36, 28, -.2)).cizgi([[0, -.36], [0, .34]]).cizgi([[-.3, -.1], [-.18, -.04], [-.24, .08], [-.12, .14]]).cizgi([[.3, -.1], [.18, -.04], [.24, .08], [.12, .14]]); },
    goz: function (k) { var o = []; for (var i = 0; i <= 16; i++) { var f = i / 16; o.push([-.46 + f * .92, -Math.sin(f * Math.PI) * .26]); } for (i = 16; i >= 0; i--) { f = i / 16; o.push([-.46 + f * .92, Math.sin(f * Math.PI) * .26]); } k.poli(o, false).daire(0, 0, .15); },
    mesaj: function (k) { k.kutu(-.44, -.34, .88, .56, .12).poli([[-.2, .2], [-.3, .42], [.02, .2]]); },
    dosya: function (k) { k.poli([[-.32, -.44], [.14, -.44], [.32, -.26], [.32, .44], [-.32, .44]]).cizgi([[-.18, -.06], [.18, -.06]]).cizgi([[-.18, .1], [.18, .1]]).cizgi([[-.18, .26], [.08, .26]]); },
    anahtar: function (k) { k.daire(-.24, 0, .2).kutu(-.06, -.06, .52, .12).kutu(.28, .04, .08, .14).kutu(.14, .04, .07, .1); },
    hedef: function (k) { k.daire(0, 0, .44, false).daire(0, 0, .29, false).daire(0, 0, .13); },
    terazi: function (k) { k.cizgi([[0, -.4], [0, .38]]).cizgi([[-.36, -.26], [.36, -.26]]).cizgi([[-.2, .4], [.2, .4]]).poli([[-.48, .06], [-.24, .06], [-.36, -.24]], false).poli([[.24, .06], [.48, .06], [.36, -.24]], false).yay(-.36, .06, .12, 0, Math.PI).yay(.36, .06, .12, 0, Math.PI); },
    agac: function (k) { k.daire(0, -.18, .26).daire(-.2, -.02, .18).daire(.2, -.02, .18).kutu(-.06, .1, .12, .34); },
    balik: function (k) { k.poli(elips(-.06, 0, .32, .2)).poli([[.22, 0], [.46, -.2], [.46, .2]]).daire(-.22, -.04, .035, false); },
    kumsaati: function (k) { k.cizgi([[-.3, -.44], [.3, -.44]]).cizgi([[-.3, .44], [.3, .44]]).poli([[-.24, -.4], [.24, -.4], [0, 0]]).poli([[0, 0], [.24, .4], [-.24, .4]], false); },
    yildiz: function (k) { var o = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .19 : .46; o.push([Math.cos(a) * r, Math.sin(a) * r]); } k.poli(o); },
    okul: function (k) { k.poli([[-.46, -.12], [0, -.38], [.46, -.12], [0, .12]]).poli([[-.26, 0], [-.26, .24], [0, .36], [.26, .24], [.26, 0], [0, .12]]).cizgi([[.38, -.08], [.38, .2]]); },
    sepet: function (k) { k.poli([[-.44, -.12], [.44, -.12], [.32, .38], [-.32, .38]]).yay(0, -.12, .26, Math.PI, 0); },
    kalkan: function (k) { k.poli([[0, -.46], [.38, -.3], [.34, .1], [0, .46], [-.34, .1], [-.38, -.3]]); }
  };
  var SIMGE_ADLARI = Object.keys(SIMGELER);
  var SIMGE_ACIKLAMA = 'Simge adı olarak şunlardan birini yaz: kendi simgelerimiz (' + Object.keys(SIMGELER).join(', ') + '), herhangi bir Lucide ikon adı (İngilizce, tireli: cloud-rain, rocket, hospital, tractor, microscope, ship, heart-pulse, graduation-cap…; 2400 ikon) ya da yaygın Türkçe ad (yağmur, roket, hastane, traktör, gemi). Konuyu en somut gösteren ikonu seç; tanınmayan ad yıldıza düşer.';
  /* Lucide (ISC): 2100'ü aşkın açık kaynak ikon; her işleme biçimiyle çizilir */
  var LUC = (typeof LUCIDE !== 'undefined') ? LUCIDE : (function () { try { return require('./lucide.js'); } catch (e) { return { yol: {}, es: {}, tr: {} }; } })();
  function katla(v) { return String(v || '').trim().toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/\s+/g, '-'); }
  /* bir adı çizilebilir simge adına çevir: kendi 42 simgemiz, Lucide adı, Lucide eş adı ya da Türkçe karşılık; bulunamazsa null */
  function simgeAdi(ad) {
    if (!ad) return null; var a = katla(ad), b = a.replace(/[^a-z0-9-]/g, '');
    if (SIMGELER[b]) return b;
    if (LUC.yol[b]) return b; if (LUC.es[b]) return LUC.es[b];
    var c2 = b.replace(/-/g, '');
    if (SIMGELER[c2]) return c2; if (LUC.tr[c2]) return LUC.tr[c2]; if (LUC.tr[b]) return LUC.tr[b];
    return null;
  }
  var LKOMUT = {};
  function lucideKomut(ad) {
    if (LKOMUT[ad]) return LKOMUT[ad];
    var d = LUC.yol[ad]; if (!d) return null;
    var tk = d.match(/[MLHVCQZ]|-?\d*\.?\d+/gi), ops = [], i = 0, kom = 'M', x = 0, y = 0, sx = 0, sy = 0;
    function n() { return (+tk[i++]) / 24 - .5; }
    while (i < tk.length) {
      if (/[A-Za-z]/.test(tk[i])) kom = tk[i++];
      if (kom === 'Z' || kom === 'z') { ops.push(['Z']); x = sx; y = sy; continue; }
      if (kom === 'M') { x = n(); y = n(); sx = x; sy = y; ops.push(['M', x, y]); kom = 'L'; }
      else if (kom === 'L') { x = n(); y = n(); ops.push(['L', x, y]); }
      else if (kom === 'H') { x = n(); ops.push(['L', x, y]); }
      else if (kom === 'V') { y = n(); ops.push(['L', x, y]); }
      else if (kom === 'C') { var a1 = n(), a2 = n(), b1 = n(), b2 = n(); x = n(); y = n(); ops.push(['C', a1, a2, b1, b2, x, y]); }
      else if (kom === 'Q') { var q1 = n(), q2 = n(); x = n(); y = n(); ops.push(['Q', q1, q2, x, y]); }
      else i++;
    }
    return (LKOMUT[ad] = ops);
  }
  Kalem.prototype.vektor = function (ops) { this.p.push({ t: 'v', ops: ops, dolu: false }); return this; };

  function yolKur(c, o) {
    c.beginPath();
    if (o.t === 'd') c.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    else if (o.t === 'k') { if (c.roundRect && o.r) c.roundRect(o.x, o.y, o.w, o.h, o.r); else c.rect(o.x, o.y, o.w, o.h); }
    else if (o.t === 'y') c.arc(o.x, o.y, o.r, o.a0, o.a1);
    else if (o.t === 'v') o.ops.forEach(function (q) { if (q[0] === 'M') c.moveTo(q[1], q[2]); else if (q[0] === 'L') c.lineTo(q[1], q[2]); else if (q[0] === 'C') c.bezierCurveTo(q[1], q[2], q[3], q[4], q[5], q[6]); else if (q[0] === 'Q') c.quadraticCurveTo(q[1], q[2], q[3], q[4]); else c.closePath(); });
    else { o.pts.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); if (o.t === 'p') c.closePath(); }
  }
  /* simgeyi ASCII sanatına çevir: sut x sat ızgara, kapsama oranına göre karakter */
  var ASCII = {};
  function simgeAscii(ad, sut, sat) {
    var k = ad + sut + 'x' + sat; if (ASCII[k]) return ASCII[k];
    if (typeof document === 'undefined') return [];
    var gc = 8, tv = document.createElement('canvas'); tv.width = sut * gc; tv.height = sat * gc * 2; var c = tv.getContext('2d', { willReadFrequently: true });
    var boy = Math.min(tv.width, tv.height) * .98;
    c.save(); c.translate(tv.width / 2, tv.height / 2); c.scale(tv.width / boy, tv.height / boy); c.restore();
    c.save(); c.translate(tv.width / 2, tv.height / 2); c.scale(tv.width * .98, tv.height * .98);
    var gad = simgeAdi(ad) || 'yildiz', kk = new Kalem(); if (SIMGELER[gad]) SIMGELER[gad](kk); else kk.vektor(lucideKomut(gad));
    c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = .075;
    kk.p.forEach(function (o) { yolKur(c, o); if (o.dolu) c.fill(); else c.stroke(); }); c.restore();
    var d = c.getImageData(0, 0, tv.width, tv.height).data, harf = ' .:-=+*#@', satirlar = [];
    for (var y = 0; y < sat; y++) { var l = ''; for (var x = 0; x < sut; x++) { var top = 0; for (var yy = 0; yy < gc * 2; yy++) for (var xx = 0; xx < gc; xx++) top += d[((y * gc * 2 + yy) * tv.width + x * gc + xx) * 4]; var o2 = top / (gc * gc * 2 * 255); l += harf[Math.min(harf.length - 1, Math.round(Math.min(1, o2 * 1.6) * (harf.length - 1)))]; } satirlar.push(l.replace(/\s+$/, '')); }
    while (satirlar.length && !satirlar[0].trim()) satirlar.shift(); while (satirlar.length && !satirlar[satirlar.length - 1].trim()) satirlar.pop();
    return (ASCII[k] = satirlar);
  }
  /* imzanın konu simgeleri: M.simgeler içindeki çizilebilir adlar (en çok 4) */
  function konu(M) { var a = M && Array.isArray(M.simgeler) ? M.simgeler : []; a = a.map(simgeAdi).filter(Boolean); return a.length ? a.slice(0, 4) : null; }
  function tKonu(P) { return { yazi: P[4] || P[1], vurgu: P[2] || P[1], soluk: 'rgba(128,128,128,.55)' }; }
  /* simgenin dış hattını kalemle çiz (dolgusuz); f 0..1 çizim ilerlemesi, kay > 0 tebeşir gibi çift geçiş */
  function simgeHat(c, ad, x, y, boy, renk, kal, f, kay) {
    if (f <= 0) return;
    var gad = simgeAdi(ad) || 'yildiz', k = new Kalem(); if (SIMGELER[gad]) SIMGELER[gad](k); else k.vektor(lucideKomut(gad));
    for (var g = 0; g < (kay ? 2 : 1); g++) {
      c.save(); c.translate(x + (kay ? (g - .5) * kay : 0), y + (kay ? (.5 - g) * kay * .8 : 0)); c.scale(boy, boy);
      c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = renk; c.lineWidth = kal / boy; if (kay) c.globalAlpha *= .8;
      if (f < 1) c.setLineDash([f * 3.2, 3.2]);
      k.p.forEach(function (o) { yolKur(c, o); c.stroke(); });
      c.restore();
    }
  }
  /* konu yolculuğu: simgeler bir yay üzerinde dizilir, stilin bağlantısı sırayla uzar, taşıyıcı simge yol alır */
  function konuYol(c, D, t, p, P, T, isl, K, tas) {
    var s = D.s, ir = D.ir, n = K.length, j, pts = [], boy = n <= 2 ? ir * .7 : n === 3 ? ir * .58 : ir * .5, span = Math.min(ir * 2, CW - D.pad * 2 - boy);
    for (j = 0; j < n; j++) pts.push(n === 1 ? [D.ix, D.iy] : [D.ix - span / 2 + span * j / (n - 1), D.iy + ir * .12 - Math.sin(Math.PI * j / (n - 1)) * ir * .38]);
    var yf = seg(p, .18, .86) * (n - 1);
    for (j = 0; j < n - 1; j++) {
      var a = pts[j], b = pts[j + 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), r = boy * .6;
      baglanti(c, a[0] + Math.cos(an) * r, a[1] + Math.sin(an) * r, b[0] - Math.cos(an) * r, b[1] - Math.sin(an) * r, cl(yf - j), isl, P, T, s, t);
    }
    for (j = 0; j < n; j++) {
      var gel = seg(p, .02 + j * .05, .14 + j * .05), var2 = n === 1 || yf >= j - .02, pop = j > 0 && yf >= j ? Math.exp(-(yf - j) * 5) * .16 : 0;
      c.save(); c.globalAlpha *= var2 ? 1 : .5; simgeCiz(c, K[j], pts[j][0], pts[j][1], boy * (1 + pop), isl, P, T, t, gel, j); c.restore();
    }
    if (tas && n > 1 && p > .16 && p < .9) {
      var k2 = Math.min(n - 2, Math.floor(yf)), f = E(cl(yf - k2)), A = pts[k2], B = pts[k2 + 1];
      simgeCiz(c, tas, A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f - Math.sin(Math.PI * f) * ir * .3 - boy * .55, boy * .5, isl, P, T, t, 1, 3);
    }
  }
  /* Lucide ikonunu işleme biçimine göre çiz (birim karede; ilk öğe varsa rozet) */
  function lucideCiz(c, pr, isl, P, T, t, boy, renk) {
    var roz = pr.length > 1 ? pr[0] : null, ik = pr[pr.length - 1], cizgiRenk, kal = .085;
    function karsit(zem) { var ad = [P[0], P[4], T.yazi, '#ffffff', '#15120f'].filter(function (x) { return /^#[0-9a-f]{6}/i.test(x || ''); }), en = ad[0], ek = 0; ad.forEach(function (x) { var k = kontrast(hexRgb(x), hexRgb(zem)); if (k > ek + .6) { ek = k; en = x; } }); return en; }
    if (roz) {
      if (isl === 'kesik') { c.save(); c.translate(.035, .045); yolKur(c, roz); c.fillStyle = 'rgba(40,25,10,.25)'; c.fill(); c.restore(); yolKur(c, roz); c.fillStyle = renk(0); c.fill(); cizgiRenk = karsit(renk(0)); }
      else if (isl === 'yarimton') { c.save(); c.globalCompositeOperation = 'multiply'; c.translate(.03 + Math.sin(t * 1.3) * .015, 0); yolKur(c, roz); c.fillStyle = P[1]; c.fill(); c.translate(-.06, .025); yolKur(c, roz); c.fillStyle = P[2]; c.globalAlpha *= .8; c.fill(); c.restore(); cizgiRenk = karsit('#' + hexRgb(P[1]).map(function (v, j) { return ('0' + Math.round(v * hexRgb(P[2])[j] / 255).toString(16)).slice(-2); }).join('')); }
      else if (isl === 'iso') { yolKur(c, roz); c.fillStyle = P[1]; c.fill(); c.strokeStyle = P[3]; c.lineWidth = .02; c.stroke(); cizgiRenk = karsit(P[1]); }
      else if (isl === 'yumusak') { c.save(); c.shadowColor = 'rgba(30,25,20,.28)'; c.shadowBlur = boy * .08; c.shadowOffsetY = boy * .05; yolKur(c, roz); var gr = c.createLinearGradient(0, -.5, 0, .5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, renk(0)); gr.addColorStop(1, renk(0)); c.fillStyle = gr; c.fill(); c.restore(); cizgiRenk = '#ffffff'; }
      else { yolKur(c, roz); c.fillStyle = renk(0); c.fill(); cizgiRenk = karsit(renk(0)); }
      c.save(); c.scale(.74, .74); yolKur(c, ik); c.strokeStyle = cizgiRenk; c.lineWidth = kal * 1.1; c.stroke(); c.restore();
      return;
    }
    if (isl === 'tebesir') { for (var g = 0; g < 2; g++) { c.save(); c.translate((g - .5) * .012, (g - .5) * -.01); yolKur(c, ik); c.strokeStyle = P[1]; c.globalAlpha *= .8; c.lineWidth = .06; c.stroke(); c.restore(); } }
    else if (isl === 'neon') { c.save(); c.shadowColor = P[1]; c.shadowBlur = boy * .12; yolKur(c, ik); c.strokeStyle = P[1]; c.lineWidth = .055; c.stroke(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .018; c.stroke(); c.restore(); }
    else if (isl === 'cizgi') { yolKur(c, ik); c.strokeStyle = P[1]; c.lineWidth = .045; c.stroke(); }
    else if (isl === 'harita') { yolKur(c, ik); c.strokeStyle = P[1]; c.lineWidth = .065; c.stroke(); }
    else if (isl === 'leke') { yolKur(c, ik); c.strokeStyle = P[4]; c.lineWidth = .07; c.stroke(); }
    else { yolKur(c, ik); c.strokeStyle = T.yazi; c.lineWidth = kal; c.stroke(); }
  }
  /* bir simgeyi stilin işleme biçimiyle çiz: x,y merkez, boy kenar uzunluğu (px), gel 0..1 belirme */
  /* anlamsal renk: gerçekte o renk olan nesneler (kalp kırmızı, oksijensiz kan mavi) stilin paletinden bağımsız */
  var ANLAM_RENK = { kirmizi: '#D7263D', bordo: '#9B1B30', koyukirmizi: '#9B1B30', mavi: '#2F6FDE', lacivert: '#1F3A93', acikmavi: '#5DA9E9', yesil: '#2E9E5B', koyuyesil: '#1E6B3E', sari: '#F2B705', turuncu: '#F28C28', mor: '#7B4FBF', pembe: '#EE7BA0', kahverengi: '#8B5A2B', kahve: '#8B5A2B', gri: '#8A8F98', siyah: '#222222', beyaz: '#F5F5F2', ten: '#E8B49A', altin: '#D4A017', turkuaz: '#1FB5A8', red: '#D7263D', blue: '#2F6FDE', green: '#2E9E5B', yellow: '#F2B705', orange: '#F28C28', purple: '#7B4FBF', pink: '#EE7BA0', brown: '#8B5A2B', gray: '#8A8F98', black: '#222222', white: '#F5F5F2' };
  function anlamRenk(v) { if (!v) return null; v = String(v).trim(); if (/^#[0-9a-f]{6}$/i.test(v)) return v; var k = katla(v).replace(/[^a-z]/g, ''); return ANLAM_RENK[k] || null; }
  function simgeCiz(c, ad, x, y, boy, isl, P, T, t, gel, sira, ozel) {
    if (gel <= 0) return;
    ozel = anlamRenk(ozel); if (ozel) { P = P.slice(); P[1] = P[2] = P[3] = ozel; }
    var gad = simgeAdi(ad) || 'yildiz', k = new Kalem(), luc = !SIMGELER[gad];
    if (luc) {
      /* çizgi ikon: dolgu kullanan işlemelerde arkasına stilin malzemesinden bir rozet, ikon onun üstünde */
      var dolgulu = !(isl === 'tebesir' || isl === 'cizgi' || isl === 'neon' || isl === 'harita' || isl === 'leke');
      if (dolgulu) k.daire(0, 0, .5);
      k.vektor(lucideKomut(gad));
    } else SIMGELER[gad](k);
    var olc = boy * (isl === 'tebesir' || isl === 'cizgi' || isl === 'neon' ? 1 : .6 + .4 * (1 - Math.pow(1 - Math.min(1, gel), 3)) + Math.sin(Math.min(1, gel) * Math.PI) * .06);
    var renk = function (i) { return P[1 + ((i + (sira || 0)) % 3)] || P[1]; };
    c.save(); c.translate(x, y + Math.sin(t * 1.7 + (sira || 0) * 1.3) * boy * .03 * Math.min(1, gel));
    if (isl === 'tebesir' || isl === 'cizgi' || isl === 'neon') { c.beginPath(); c.rect(-boy * .6, -boy * .6, boy * 1.2 * Math.min(1, gel * 1.3), boy * 1.2); c.clip(); }
    c.globalAlpha *= Math.min(1, gel * 2);
    if (isl === 'iso') { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, olc * .55, olc * .5, olc * .14, 0, 0, 7); c.fill(); c.fillStyle = P[3]; c.beginPath(); c.moveTo(-olc * .55, olc * .42); c.lineTo(0, olc * .64); c.lineTo(olc * .55, olc * .42); c.lineTo(0, olc * .2); c.closePath(); c.fill(); }
    if (isl === 'leke') boya(c, olc * .05, olc * .05, olc * .52, renk(0), (sira || 0) * 3 + 1, Math.min(1, gel * 1.5));
    if (isl === 'harita') { c.strokeStyle = P[1]; c.lineWidth = olc * .02; c.setLineDash([olc * .04, olc * .03]); c.beginPath(); c.arc(0, 0, olc * .62, 0, 7); c.stroke(); c.setLineDash([]); }
    c.scale(olc, olc); c.lineJoin = 'round'; c.lineCap = 'round';
    if (luc) { lucideCiz(c, k.p, isl, P, T, t, boy, renk); c.restore(); return; }
    k.p.forEach(function (o, i) {
      if (isl === 'kesik') {
        if (o.dolu) { c.save(); c.translate(.035, .045); yolKur(c, o); c.fillStyle = 'rgba(40,25,10,.25)'; c.fill(); c.restore(); yolKur(c, o); c.fillStyle = renk(i); c.fill(); }
        else { yolKur(c, o); c.strokeStyle = P[4]; c.lineWidth = .06; c.stroke(); }
      } else if (isl === 'tebesir') {
        for (var g = 0; g < 2; g++) { c.save(); c.translate((g - .5) * .012, (g - .5) * -.01); yolKur(c, o); c.strokeStyle = i === 0 ? P[2] : P[1]; c.globalAlpha *= .75; c.lineWidth = .045; c.stroke(); c.restore(); }
      } else if (isl === 'neon') {
        c.save(); c.shadowColor = i % 2 ? P[2] : P[1]; c.shadowBlur = boy * .12; yolKur(c, o); c.strokeStyle = i % 2 ? P[2] : P[1]; c.lineWidth = .04; c.stroke(); c.restore();
      } else if (isl === 'cizgi') {
        yolKur(c, o); if (o.dolu && i === 0) { c.fillStyle = P[1] + '1f'; c.fill(); } c.strokeStyle = P[1]; c.lineWidth = .028; c.stroke();
      } else if (isl === 'harita') {
        yolKur(c, o); if (o.dolu) { c.fillStyle = P[3] + '66'; c.fill(); } c.strokeStyle = P[1]; c.lineWidth = .04; c.stroke();
      } else if (isl === 'leke') {
        yolKur(c, o); c.strokeStyle = P[4]; c.lineWidth = .03; c.stroke();
      } else if (isl === 'yarimton') {
        if (o.dolu) { c.save(); c.globalCompositeOperation = 'multiply'; c.translate(.03 + Math.sin(t * 1.3) * .015, 0); yolKur(c, o); c.fillStyle = P[1]; c.fill(); c.translate(-.06, .025); yolKur(c, o); c.fillStyle = P[2]; c.globalAlpha *= .8; c.fill(); c.restore(); }
        else { yolKur(c, o); c.strokeStyle = P[3]; c.lineWidth = .05; c.stroke(); }
      } else if (isl === 'iso') {
        yolKur(c, o); if (o.dolu) { c.fillStyle = i === 0 ? P[1] : P[2]; c.fill(); c.strokeStyle = P[3]; c.lineWidth = .02; c.stroke(); } else { c.strokeStyle = P[4]; c.lineWidth = .05; c.stroke(); }
      } else if (isl === 'yumusak') {
        if (o.dolu) { c.save(); c.shadowColor = 'rgba(30,25,20,.28)'; c.shadowBlur = boy * .08; c.shadowOffsetY = boy * .05; yolKur(c, o); var gr = c.createLinearGradient(0, -.5, 0, .5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, renk(i)); gr.addColorStop(1, renk(i)); c.fillStyle = gr; c.fill(); c.restore(); }
        else { yolKur(c, o); c.strokeStyle = P[4]; c.lineWidth = .05; c.stroke(); }
      } else {
        yolKur(c, o); if (o.dolu) { c.fillStyle = renk(i); c.fill(); } else { c.strokeStyle = T.yazi; c.lineWidth = .06; c.stroke(); }
      }
    });
    c.restore();
  }

  /* ---------- bağlantı: iki nokta arasında stilin diliyle ok ve akan nokta ---------- */
  function baglanti(c, x1, y1, x2, y2, f, isl, P, T, s, t) {
    if (f <= 0) return;
    var x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f, an = Math.atan2(y2 - y1, x2 - x1), uc = s * .022;
    c.save(); c.lineCap = 'round';
    if (isl === 'tebesir') tebesir(c, x1, y1, x2, y2, f, P[1], s * .007);
    else {
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x, y);
      if (isl === 'neon') { c.shadowColor = P[1]; c.shadowBlur = s * .03; c.strokeStyle = P[1]; c.lineWidth = s * .006; }
      else if (isl === 'cizgi') { c.setLineDash([s * .014, s * .01]); c.lineDashOffset = -t * s * .06; c.strokeStyle = P[3]; c.lineWidth = s * .005; }
      else if (isl === 'harita') { c.setLineDash([s * .02, s * .014]); c.strokeStyle = P[2]; c.lineWidth = s * .007; }
      else if (isl === 'kesik') { c.strokeStyle = P[4]; c.lineWidth = s * .008; }
      else if (isl === 'yarimton') { c.globalCompositeOperation = 'multiply'; c.strokeStyle = P[1]; c.lineWidth = s * .012; }
      else if (isl === 'iso' || isl === 'yumusak') { c.strokeStyle = T.soluk; c.lineWidth = s * .006; }
      else { c.strokeStyle = T.vurgu; c.lineWidth = s * .009; }
      c.stroke(); c.setLineDash([]);
    }
    if (f >= 1) {
      c.fillStyle = isl === 'tebesir' ? P[1] : isl === 'neon' ? P[1] : isl === 'cizgi' ? P[3] : isl === 'harita' ? P[2] : isl === 'kesik' ? P[4] : isl === 'yarimton' ? P[1] : isl === 'iso' || isl === 'yumusak' ? T.soluk : T.vurgu;
      c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - Math.cos(an - .45) * uc, y2 - Math.sin(an - .45) * uc); c.lineTo(x2 - Math.cos(an + .45) * uc, y2 - Math.sin(an + .45) * uc); c.closePath(); c.fill();
      var d = (t * .55) % 1, nx = x1 + (x2 - x1) * d, ny = y1 + (y2 - y1) * d;
      c.globalAlpha *= Math.sin(d * Math.PI); c.fillStyle = isl === 'neon' ? P[2] : T.vurgu; if (isl === 'neon') { c.shadowColor = P[2]; c.shadowBlur = s * .04; }
      c.beginPath(); c.arc(nx, ny, s * .009, 0, 7); c.fill();
    }
    c.restore();
  }

  function zeminCiz(c, w, h, s, t, S, P, T) {
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    if (S.id === 'neon') { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P[0]); g.addColorStop(1, P[3] + '44'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    if (S.id === 'studyo') { var r = c.createRadialGradient(w * .5, h * .35, 0, w * .5, h * .5, Math.max(w, h) * .8); r.addColorStop(0, '#fbf8f3'); r.addColorStop(1, P[0]); c.fillStyle = r; c.fillRect(0, 0, w, h); }
    doku(c, w, h, s, t, T.doku, P, T);
  }
  function fontAd(T, agirlik) { var F = FONTLAR[T.font] || FONTLAR.baslik; return [agirlik || F[0], F[1]]; }
  function ustBaslik(c, w, h, D, S, T, M, q, varsBaslik) {
    var s = D.s, et = m(M, 'etiket', S.ad), bas = m(M, 'baslik', varsBaslik), mw = w - D.pad * 2, F = fontAd(T);
    c.fillStyle = okunur(T.vurgu, S.palet[0][1]); c.textBaseline = 'top'; sigYaz(c, ust(et), D.pad, D.pad, 'left', '600', s * .028, MONO);
    c.fillStyle = T.yazi; c.textBaseline = 'top';
    var fs = sigdir(c, bas, F[0] + ' {fs}px ' + F[1], s * (T.font === 'el' ? .078 : .064), D.dik ? mw : w * .7, 2);
    c.textAlign = 'left'; var alt = yaz(c, bas, D.pad, D.pad + s * .055, D.dik ? mw : w * .7, fs * 1.1, .35 + .65 * seg(q, 0, .1));
    return alt;
  }

  /* ---------- Akış sahnesi: 2-5 adımlı süreç, konuya göre simgeler ---------- */
  function akis(c, w, h, t, S, M) {
    var P = S.palet.map(function (p) { return p[1]; }), T = S.tema, D = duzen(w, h), s = D.s, L7 = (M && M.sure) || 7, q = (t % L7) / L7, isl = T.isleme || 'duz';
    var dug = (M && Array.isArray(M.dugumler) && M.dugumler.length >= 2 ? M.dugumler : (S.akisOrnek || [{ ad: 'Girdi', simge: 'dosya' }, { ad: 'İşlem', simge: 'disli' }, { ad: 'Sonuç', simge: 'yildiz' }])).slice(0, 5);
    var cik = 1 - E(seg(q, .94, 1));
    zeminCiz(c, w, h, s, t, S, P, T);
    c.globalAlpha = cik;
    var alt = ustBaslik(c, w, h, D, S, T, M, q, (S.akisBaslik || 'Adım adım nasıl işler?'));
    var n = dug.length, uzun = D.dik && h > w * 1.3, ust0 = alt + s * .05, alt0 = h - D.pad * 1.3;
    var pos = [], boy;
    if (isl === 'ascii' || isl === 'tipo') { akisYazi(c, w, h, t, S, P, T, D, dug, ust0, alt0, q, isl); c.globalAlpha = 1; return; }
    if (uzun) { boy = Math.min(s * .26, (alt0 - ust0) / n * .55); for (var i = 0; i < n; i++) pos.push([w / 2 + (i % 2 ? 1 : -1) * w * .17, ust0 + (alt0 - ust0) * (i + .38) / n]); }
    else { boy = Math.min(s * .27, (w - D.pad * 2) / n * .56, (alt0 - ust0) * .5); var cy = ust0 + (alt0 - ust0) * .44; for (i = 0; i < n; i++) pos.push([D.pad + boy * .75 + (w - D.pad * 2 - boy * 1.5) * (n === 1 ? .5 : i / (n - 1)), cy + (i % 2 ? 1 : -1) * s * .04]); }
    var F = fontAd(T, T.font === 'el' ? '700' : '600'), etFs = s * (T.font === 'el' ? .05 : .037), aralik = uzun ? w * .5 : (w - D.pad * 2) / n * .95;
    for (i = 0; i < n - 1; i++) {
      var a = pos[i], b = pos[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, r = boy * .62;
      baglanti(c, a[0] + ux * r, a[1] + uy * r, b[0] - ux * r, b[1] - uy * r, E(seg(q, .14 + i * .13, .24 + i * .13)), isl, P, T, s, t);
    }
    dug.forEach(function (d, j) {
      var g = seg(q, .06 + j * .13, .2 + j * .13); if (g <= 0) return;
      var p = pos[j];
      simgeCiz(c, String(d.simge || 'yildiz'), p[0], p[1], boy, isl, P, T, t, g, j, d.renk);
      c.globalAlpha = cik * Math.min(1, g * 1.5); c.fillStyle = T.yazi; c.textBaseline = 'top';
      var etY = p[1] + boy * .66, fsz = etFs;
      c.font = F[0] + ' ' + fsz + 'px ' + F[1]; var ad = String(d.ad || ''); while (c.measureText(ad).width > aralik && fsz > s * .018) { fsz *= .92; c.font = F[0] + ' ' + fsz + 'px ' + F[1]; }
      sigYaz(c, ad, p[0], etY, 'center', F[0], fsz, F[1]);
      if (d.not) { c.fillStyle = okunur(T.vurgu, P[0]); c.textBaseline = 'bottom'; sigYaz(c, String(d.not), p[0], p[1] - boy * .64, 'center', '600', s * .026, MONO); }
      c.globalAlpha = cik;
    });
    c.globalAlpha = 1;
  }
  /* yazı temelli stiller için akış: terminal (ASCII) ve kinetik (dev kelimeler) */
  function akisYazi(c, w, h, t, S, P, T, D, dug, ust0, alt0, q, isl) {
    var s = D.s, n = dug.length;
    if (isl === 'ascii') {
      var birim = 0; dug.forEach(function (d) { birim += d.not ? 2.7 : 1.8; });
      var fs = Math.min(s * .042, (alt0 - ust0) / (birim * 1.6)), lh = fs * 1.6, y = ust0;
      c.font = '500 ' + fs + 'px ' + MONO; c.textBaseline = 'top'; c.textAlign = 'left';
      dug.forEach(function (d, j) {
        var g = seg(q, j * .13, .1 + j * .13); if (g <= 0) return;
        var satir = '[' + (j + 1) + '] ' + String(d.ad || ''), not = d.not ? '    └─ ' + d.not : '';
        c.fillStyle = P[3]; c.fillText(satir.slice(0, Math.ceil(satir.length * g)), D.pad, y);
        if (not && g >= 1) { c.fillStyle = P[1]; c.fillText(not, D.pad, y + lh * .9); }
        if (j < n - 1 && g >= 1) { c.fillStyle = 'rgba(124,255,138,.55)'; c.fillText('    │', D.pad, y + lh * (not ? 1.8 : .9)); }
        y += lh * (not ? 2.7 : 1.8);
      });
      if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = P[1]; c.fillRect(D.pad, y, fs * .55, fs); }
      c.fillStyle = 'rgba(0,0,0,.28)'; for (var i = 0; i < h; i += 3) c.fillRect(0, i, w, 1);
      return;
    }
    var aktif = Math.min(n - 1, Math.floor(seg(q, .06, .9) * n)), mw = w - D.pad * 2, fsMax = Math.min(s * .12, (alt0 - ust0) / (n * 1.2));
    dug.forEach(function (d, j) { fsMax = Math.min(fsMax, sigdir(c, ust(String(d.ad || '')), '800 {fs}px ' + BASLIK, s * .12, mw, 1)); });
    var lh = fsMax * 1.12, toplam = lh * n, y0 = Math.max(ust0, (ust0 + alt0) / 2 - toplam / 2);
    dug.forEach(function (d, j) {
      var g = seg(q, .06 + j * .1, .16 + j * .1); if (g <= 0) return;
      var y = y0 + j * lh;
      c.globalAlpha = Math.min(1, g * 2) * (j === aktif ? 1 : .35);
      if (j === aktif) { c.fillStyle = P[2]; c.fillRect(D.pad - s * .015, y - lh * .06, Math.min(mw + s * .03, (c.measureText(ust(String(d.ad))).width || 0) + s * .03), lh * .98); }
      c.fillStyle = j === aktif ? P[0] : P[1]; c.font = '800 ' + fsMax + 'px ' + BASLIK; c.textBaseline = 'top'; c.textAlign = 'left';
      c.fillText(ust(String(d.ad || '')), D.pad + (1 - E(g)) * s * .05, y);
    });
    c.globalAlpha = 1;
  }

  /* ---------- Karşılaştırma sahnesi: A ya da B ---------- */
  function karsilastirma(c, w, h, t, S, M) {
    var P = S.palet.map(function (p) { return p[1]; }), T = S.tema, D = duzen(w, h), s = D.s, L7 = (M && M.sure) || 7, q = (t % L7) / L7, isl = T.isleme || 'duz';
    var ornek = S.karsiOrnek || { sol: { ad: 'Önce', simge: 'saat', maddeler: ['Yavaş', 'Elle yapılır'] }, sag: { ad: 'Sonra', simge: 'simsek', maddeler: ['Hızlı', 'Otomatik'] } };
    var sol = (M && M.sol && M.sol.ad) ? M.sol : ornek.sol, sag = (M && M.sag && M.sag.ad) ? M.sag : ornek.sag;
    var cik = 1 - E(seg(q, .94, 1));
    zeminCiz(c, w, h, s, t, S, P, T);
    c.globalAlpha = cik;
    var alt = ustBaslik(c, w, h, D, S, T, M, q, S.karsiBaslik || 'Hangisi, ne zaman?'), uzun = D.dik && h > w * 1.3, F = fontAd(T);
    var ust0 = alt + s * .05, alt0 = h - D.pad * 1.2;
    var taraflar = [sol, sag], kutular = uzun ? [[D.pad, ust0, w - D.pad * 2, (alt0 - ust0) / 2 - s * .03], [D.pad, ust0 + (alt0 - ust0) / 2 + s * .03, w - D.pad * 2, (alt0 - ust0) / 2 - s * .03]]
      : [[D.pad, ust0, (w - D.pad * 2) / 2 - s * .04, alt0 - ust0], [w / 2 + s * .04, ust0, (w - D.pad * 2) / 2 - s * .04, alt0 - ust0]];
    /* ayraç */
    var ag = E(seg(q, .1, .25));
    c.strokeStyle = T.soluk; c.lineWidth = Math.max(1, s * .004);
    if (uzun) { c.beginPath(); c.moveTo(D.pad, (ust0 + alt0) / 2); c.lineTo(D.pad + (w - D.pad * 2) * ag, (ust0 + alt0) / 2); c.stroke(); }
    else { c.beginPath(); c.moveTo(w / 2, ust0); c.lineTo(w / 2, ust0 + (alt0 - ust0) * ag); c.stroke(); }
    if (ag > .9) { var mx = uzun ? w / 2 : w / 2, my = (ust0 + alt0) / 2; c.fillStyle = P[0]; c.beginPath(); c.arc(mx, my, s * .045, 0, 7); c.fill(); c.strokeStyle = T.vurgu; c.stroke(); c.fillStyle = okunur(T.vurgu, P[0]); c.textBaseline = 'middle'; sigYaz(c, 'ya da', mx, my, 'center', '600', s * .022, MONO); }
    taraflar.forEach(function (x, j) {
      var k = kutular[j], g = (isl === 'ascii' || isl === 'tipo') ? seg(q, j * .12, .1 + j * .12) : seg(q, .05 + j * .15, .2 + j * .15); if (g <= 0) return;
      var adFs0 = s * (T.font === 'el' ? .068 : .056), mfs0 = s * (T.font === 'el' ? .05 : .038);
      var boy = Math.min(s * .26, k[3] * .42, k[2] * .5), blokH = uzun ? Math.max(boy * 1.3, boy * .5 + 3 * mfs0 * 1.6) : boy * 1.15 + adFs0 * 1.7 + 3 * mfs0 * 1.6;
      var ust1 = k[1] + Math.max(0, (k[3] - blokH) / 2), ix = k[0] + (uzun ? boy * .7 : k[2] / 2), iy = ust1 + boy * .55;
      if (isl === 'ascii' || isl === 'tipo') {
        c.globalAlpha = cik * Math.min(1, g * 2); c.fillStyle = okunur(j ? (isl === 'ascii' ? P[3] : P[2]) : P[1], P[0], 3);
        var fs = sigdir(c, ust(String(x.ad)), (isl === 'ascii' ? '600 {fs}px ' + MONO : '800 {fs}px ' + BASLIK), s * .1, k[2] * .9, 1);
        c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(ust(String(x.ad)), k[0], k[1]);
        iy = k[1] + fs * 1.3; ix = k[0];
      } else {
        simgeCiz(c, String(x.simge || 'yildiz'), ix, iy, boy, isl, P, T, t, g, j * 2, x.renk);
        c.globalAlpha = cik * Math.min(1, g * 2); c.fillStyle = T.yazi; c.textBaseline = 'top';
        var adFs = adFs0;
        if (uzun) sigYaz(c, String(x.ad), ix + boy * .75, iy - adFs * .6, 'left', F[0], adFs, F[1]);
        else sigYaz(c, String(x.ad), ix, iy + boy * .62, 'center', F[0], adFs, F[1]);
      }
      var mad = (Array.isArray(x.maddeler) ? x.maddeler : []).filter(function (z) { return typeof z === 'string' && z.trim(); }).slice(0, 3);
      var my2 = uzun ? iy + adFs0 * .7 : (isl === 'ascii' || isl === 'tipo') ? iy : iy + boy * .62 + adFs0 * 1.6, mfs = mfs0, mx2 = uzun ? ix + boy * .75 : k[0] + s * .02;
      mad.forEach(function (z, i) {
        var a = seg(q, .32 + i * .08 + j * .04, .4 + i * .08 + j * .04); if (a <= 0) return;
        c.globalAlpha = cik * a; isaret(c, T.isaret, mx2 + mfs * .3, my2 + mfs * .55, mfs * .2, j ? P[2] : T.vurgu);
        c.fillStyle = T.yazi; c.textBaseline = 'top';
        sigYazKutu(c, z, mx2 + mfs * 1.1, my2, k[0] + k[2] - (mx2 + mfs * 1.1), (T.font === 'el' ? '700' : '500'), mfs, T.font === 'el' ? EL : T.font === 'mono' ? MONO : T.font === 'serif' ? SERIF : BASLIK);
        my2 += mfs * 1.55;
      });
      c.globalAlpha = cik;
    });
    c.globalAlpha = 1;
  }
  /* yazıyı verilen genişliğe sığacak boyutta tek satır yaz */
  function sigYazKutu(c, metin, x, y, gen, agirlik, fs, aile) {
    for (var i = 0; i < 16; i++) { c.font = agirlik + ' ' + fs + 'px ' + aile; if (c.measureText(metin).width <= gen) break; fs *= .92; }
    c.textAlign = 'left'; c.fillText(metin, x, y);
  }

  /* ---------- Diyagram sahnesi: Claude'un konuya göre kurduğu serbest şema ----------
     M = { etiket, baslik, nesneler: [{id, ad, simge, x, y, boy: 'k'|'o'|'b', not}], baglantilar: [{a, b, etiket}], vurgu: id }
     x, y: şema alanında 0..1 konum. Çakışmalar otomatik çözülür. */
  function varsayilanDiyagram(S) {
    var d = (S.akisOrnek || [{ ad: 'Girdi', simge: 'dosya' }, { ad: 'İşlem', simge: 'disli' }, { ad: 'Sonuç', simge: 'yildiz' }]).slice(0, 5), n = d.length;
    /* varsayılan: adımları bir döngü olarak göster */
    return {
      nesneler: d.map(function (x, i) { var a = -Math.PI / 2 + i / n * Math.PI * 2; return { id: 'n' + i, ad: x.ad, simge: x.simge, not: x.not, x: .5 + Math.cos(a) * .5, y: .5 + Math.sin(a) * .5, boy: 'o' }; }),
      baglantilar: d.map(function (x, i) { return { a: 'n' + i, b: 'n' + ((i + 1) % n) }; }), vurgu: 'n' + (n - 1)
    };
  }
  /* ============ beden: konuyu bir insan ya da hayvan bedeninin üstünde anlatır ============ */
  var BEDEN_ALAN = '{"etiket": "en çok 24 karakter", "baslik": "en çok 40 karakter", "govde": "insan | kopek | kedi | bitki | yaprak | hucre | dunya | motor", "parcalar": [{"id": "kalp", "ad": "en çok 14 karakter", "organ": "insan/hayvan: kalp, akciger, beyin, mide, karaciger, bobrek, bagirsak (kalbe yakınlaşınca kesit açılır; odacık etiketleri için sagkulakcik, sagkarincik, solkulakcik, solkarincik, kapakcik); bitki: cicek, yaprak, govde, kok, toprak; tek büyük yaprak (govde yaprak): sap, anadamar, yandamar, kilcal, gozenek, kenar; hücre: cekirdek, mitokondri, kloroplast, koful, ribozom, zar; Dünya: kabuk, manto, discekirdek, iccekirdek; motor: buji, emme, egzoz, yanma, silindir, piston, biyel, krank (yoksa simge)", "simge": "organ yoksa simge adı", "renk": "anlamsal renk: kirmizi, mavi, yesil... ya da #hex", "x": "isteğe bağlı 0-1 (gövde kutusunda)", "y": "isteğe bağlı 0-1", "not": "en çok 16 karakter"}], "akislar": [{"yol": ["kalp", "akciger", "kalp"], "renk": "kirmizi | mavi | sari...", "etiket": "en çok 18 karakter"}], "vurgu": "atan / yakınlaşılan parçanın id\'si", "ritim": "isteğe bağlı: vurgulanan organın dakikadaki atışı (insan 72, köpek 100)", "yakinlas": "true, false ya da yakınlaşma katı (2-6; gözenek gibi mikroskobik ayrıntı için 4-5)"}';
  /* gövde kutusunda organların varsayılan yerleri (x: -0.5..0.5 kutu genişliği, y: 0..1 yükseklik) */
  var GOVDE = {
    insan: { oran: .5, yer: { sagkulakcik: [.0, .296], sagkarincik: [.025, .335], solkulakcik: [.12, .295], solkarincik: [.105, .337], kapakcik: [.1, .313], beyin: [0, .062], akciger: [0, .285], kalp: [.06, .31], karaciger: [-.07, .405], mide: [.08, .41], bobrek: [0, .455], bagirsak: [0, .51], sagel: [-.43, .53], solel: [.43, .53], sagayak: [-.12, .96], solayak: [.12, .96], bacak: [.12, .78], kol: [.36, .38], bas: [0, .07] } },
    kopek: { oran: 1.55, yer: { beyin: [.36, .2], akciger: [.13, .45], kalp: [.17, .55], karaciger: [.02, .55], mide: [-.06, .5], bobrek: [-.18, .42], bagirsak: [-.15, .56], bas: [.38, .22], onbacak: [.18, .92], arkabacak: [-.3, .92], kuyruk: [-.48, .3] } }
  };
  GOVDE.kedi = GOVDE.kopek;
  GOVDE.bitki = { oran: .9, yer: { cicek: [0, .1], yaprak: [.17, .34], govde: [0, .55], kok: [0, .87], toprak: [-.32, .8], hava: [.46, .3], gunes: [.42, .05], ustyaprak: [-.2, .26] } };
  GOVDE.yaprak = { oran: 1.5, yer: { sap: [-.46, .5], anadamar: [-.05, .5], yandamar: [.1, .32], kilcal: [.2, .66], gozenek: [.06, .7], kenar: [.3, .3], uc: [.47, .5], hava: [.3, .98], gunes: [.2, .02] } };
  GOVDE.hucre = { oran: 1.45, yer: { cekirdek: [-.06, .47], mitokondri: [.24, .3], kloroplast: [.22, .68], koful: [-.26, .66], ribozom: [-.25, .28], zar: [.47, .5], disari: [.62, .5] } };
  GOVDE.motor = { oran: .82, yer: { buji: [0, .045], emme: [-.24, .13], egzoz: [.24, .13], yanma: [0, .2], silindir: [-.19, .4], piston: [0, .42], biyel: [.05, .62], krank: [0, .84], karter: [-.25, .9], disari: [.5, .1], hava: [-.5, .1] } };
  /* dört zamanlı motorun anlık durumu: krank açısı t'ye bağlı, bir çevrim 4 sn */
  function motorDurum(t) { var th = (t * Math.PI) % (Math.PI * 4), z = Math.floor(th / Math.PI); return { th: th, zaman: z, ad: ['1 · Emme', '2 · Sıkıştırma', '3 · Ateşleme', '4 · Egzoz'][z], f: th / Math.PI - z }; }
  GOVDE.dunya = { oran: 1, yer: { kabuk: [.332, .168], manto: [.26, .24], discekirdek: [.152, .348], iccekirdek: [.05, .45], yuzey: [-.3, .2], uzay: [.45, .02] } };
  /* gövdenin kendisinin çizdiği parçalar (bitki, Dünya katmanları): ayrıca çizilmez, yalnızca etiketlenir */
  var GOVDE_PARCA = { sagkulakcik: 1, sagkarincik: 1, solkulakcik: 1, solkarincik: 1, kapakcik: 1, sap: 1, anadamar: 1, yandamar: 1, kilcal: 1, gozenek: 1, kenar: 1, buji: 1, emme: 1, egzoz: 1, yanma: 1, silindir: 1, piston: 1, biyel: 1, krank: 1, karter: 1, cicek: 1, yaprak: 1, kok: 1, govde: 1, toprak: 1, kabuk: 1, manto: 1, discekirdek: 1, iccekirdek: 1, zar: 1 };
  function govdeCiz(c, tur, X, Y, Wd, Hd, ten, cizgi, kal, t) {
    function P2(x, y) { return [X + x * Wd, Y + y * Hd]; }
    function yol(pts, kapali) { c.beginPath(); pts.forEach(function (q, i) { var a = P2(q[0], q[1]); i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }); if (kapali) c.closePath(); }
    function egriYol(pts) { var e = egri(pts.map(function (q) { return P2(q[0], q[1]); }), 8); c.beginPath(); e.forEach(function (q, i) { i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); }
    var parcalar = [];
    if (tur === 'bitki' || tur === 'hucre' || tur === 'dunya' || tur === 'motor' || tur === 'yaprak') { ozelGovde(c, tur, P2, Wd, Hd, cizgi, kal, t || 0); return; }
    if (tur === 'insan') {
      var sag = [[.06, .16], [.27, .195], [.31, .25], [.26, .4], [.22, .47], [.26, .55], [.22, .75], [.17, .955], [.2, .985], [.05, .985], [.04, .74], [0, .57]];
      var tam = sag.concat(sag.slice(0, -1).reverse().map(function (q) { return [-q[0], q[1]]; }));
      parcalar.push(function () { egriYol(tam); return 0; });
      parcalar.push(function () { var a = P2(0, .072); c.beginPath(); c.ellipse(a[0], a[1], Wd * .12, Hd * .072, 0, 0, 7); return 0; });
      parcalar.push(function () { var a = P2(-.06, .12), b = P2(.06, .19); c.beginPath(); c.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); return 0; });
      [1, -1].forEach(function (y2) { parcalar.push(function () { c.beginPath(); var a = P2(.29 * y2, .21), b = P2(.37 * y2, .37), d = P2(.42 * y2, .52); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], d[0], d[1]); return Wd * .13; }); });
    } else {
      parcalar.push(function () { egriYol([[-.42, .3], [-.2, .22], [.1, .24], [.26, .2], [.3, .36], [.28, .58], [.1, .66], [-.2, .64], [-.4, .55]]); return 0; });
      parcalar.push(function () { egriYol([[.24, .26], [.32, .1], [.42, .08], [.5, .2], [.6, .27], [.56, .34], [.42, .36], [.3, .38]]); return 0; });
      parcalar.push(function () { yol([[.34, .12], [.31, .0], [.4, .08]], true); return 0; });
      [[.2, 1], [.08, 1], [-.27, 1], [-.37, 1]].forEach(function (b) { parcalar.push(function () { var a = P2(b[0], .55), d = P2(b[0] + .01, .97); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); return Wd * .065; }); });
      parcalar.push(function () { var a = P2(-.41, .33), b = P2(-.55, .2), d = P2(-.6, .05); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], d[0], d[1]); return Wd * .035; });
    }
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    /* önce kalın dış hat, sonra dolgu: iç birleşim çizgileri dolgunun altında kalır */
    parcalar.forEach(function (f) { var lw = f(); c.strokeStyle = cizgi; c.lineWidth = lw + kal * 2; c.stroke(); });
    parcalar.forEach(function (f) { var lw = f(); if (lw > 0) { c.strokeStyle = ten; c.lineWidth = lw; c.stroke(); } else { c.fillStyle = ten; c.fill(); } });
    c.restore();
  }
  /* ============ ayrıntılı yaprak: damar hiyerarşisi, kılcal ağ, gözenekler, akan su ve şeker ============ */
  function yaprakGen(u) { return u <= 0 || u >= 1 ? 0 : .3 * Math.pow(Math.sin(Math.PI * Math.pow(u, .82)), 1.05) * (1 - .12 * u); }
  var YAPRAK_AG = null, YAKIN = 1, ZAMAN = 0, ATIM_HZ = 1.2;
  function yaprakAg() {
    if (YAPRAK_AG) return YAPRAK_AG;
    /* yan damarlar: orta damardan kenara kavisli */
    var yan = [], i, j;
    for (i = 0; i < 8; i++) [1, -1].forEach(function (y2) { var u0 = .08 + i * .105 + (y2 < 0 ? .045 : 0); if (u0 > .9) return; var u1 = Math.min(.97, u0 + .17); yan.push({ u0: u0, u1: u1, y: y2, kx: u0 + .06, ky: y2 * yaprakGen(u0 + .06) * .55, ex: u1, ey: y2 * yaprakGen(u1) * .9 }); });
    /* kılcal ağ: yaprak içinde sarsılmış ızgara, her nokta en yakın komşularına bağlanır */
    var nok = [];
    for (i = 0; i < 46; i++) for (j = 0; j < 16; j++) { var u = .03 + i / 46 * .95 + (rnd(i * 31 + j) - .5) * .018, v = (j / 15 - .5) * 2 + (rnd(i * 17 + j * 3) - .5) * .1, gw = yaprakGen(u); if (Math.abs(v) < .92 && gw > .015) nok.push([u, v * gw]); }
    var ag = [];
    nok.forEach(function (a, ai) {
      var en = nok.map(function (b, bi) { return [bi, (a[0] - b[0]) * (a[0] - b[0]) * 1.2 + (a[1] - b[1]) * (a[1] - b[1])]; }).filter(function (x) { return x[0] !== ai; }).sort(function (x, y) { return x[1] - y[1]; }).slice(0, 3);
      en.forEach(function (x) { if (x[0] > ai) ag.push([a, nok[x[0]]]); });
    });
    /* gözenekler (alt yüzeyde görünür kabul edilir) */
    var goz = []; for (i = 0; i < 160; i++) { var gu = .1 + rnd(i * 7 + 1) * .82, gv = (rnd(i * 11 + 5) - .5) * 1.7 * yaprakGen(gu); goz.push([gu, gv, rnd(i * 13) * 3.14]); }
    return (YAPRAK_AG = { yan: yan, ag: ag, goz: goz });
  }
  /* base (x,y), uzunluk L px, açı (radyan); detay 0..1; t zaman */
  function yaprakCiz(c, x, y, L, aci, t, detay, cizgi, kal) {
    var A = yaprakAg(), i;
    c.save(); c.translate(x, y); c.rotate(aci); c.lineJoin = 'round'; c.lineCap = 'round';
    function kenar(yon) { for (var k = 0; k <= 80; k++) { var u = k / 80, w = yaprakGen(u) * (1 + (detay > .5 ? .035 * Math.max(0, Math.sin(u * 70)) : 0)); var px = u * L, py = yon * w * L; k ? c.lineTo(px, py) : c.moveTo(px, py); } }
    c.beginPath(); kenar(-1); for (var k2 = 80; k2 >= 0; k2--) { var u2 = k2 / 80, w2 = yaprakGen(u2) * (1 + (detay > .5 ? .035 * Math.max(0, Math.sin(u2 * 70)) : 0)); c.lineTo(u2 * L, w2 * L); } c.closePath();
    var g = c.createLinearGradient(0, -L * .3, L * .2, L * .3); g.addColorStop(0, '#86D16F'); g.addColorStop(.55, '#3E9B45'); g.addColorStop(1, '#2A7436'); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    /* kılcal ağ ve hücre dokusu */
    if (detay > .3) {
      c.strokeStyle = 'rgba(210,245,190,' + (.22 + .2 * detay) + ')'; c.lineWidth = Math.max(.6, L * .0025); c.beginPath();
      A.ag.forEach(function (s2) { c.moveTo(s2[0][0] * L, s2[0][1] * L); c.lineTo(s2[1][0] * L, s2[1][1] * L); }); c.stroke();
    }
    /* parlaklık */
    var p2 = c.createLinearGradient(0, -L * .3, 0, L * .05); p2.addColorStop(0, 'rgba(255,255,255,.22)'); p2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = p2; c.fillRect(0, -L * .4, L, L * .4);
    /* gözenekler: iki bekçi hücresi ve açılıp kapanan delik */
    var gG = detay > .75 ? cl((YAKIN - 1.6) / 1.2) : 0;
    if (gG > 0) {
      var ac = .5 + .5 * Math.sin(t * 1.3); c.globalAlpha *= gG;
      A.goz.forEach(function (o) { var gx = o[0] * L, gy = o[1] * L, r = L * .0055; c.save(); c.translate(gx, gy); c.rotate(o[2]);
        c.fillStyle = '#9BD98A'; c.strokeStyle = 'rgba(20,70,30,.7)'; c.lineWidth = Math.max(.5, r * .15);
        c.beginPath(); c.ellipse(0, -r * .42, r, r * .5, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, r * .42, r, r * .5, 0, 0, 7); c.fill(); c.stroke();
        c.fillStyle = '#163D1F'; c.beginPath(); c.ellipse(0, 0, r * .7, r * .1 + r * .25 * ac, 0, 0, 7); c.fill(); c.restore(); });
      /* kılcal geçiş: su ağ boyunca hücrelere dağılır, karbondioksit gözeneğe girer */
      c.fillStyle = '#2F6FDE';
      A.ag.forEach(function (s2, si) { if (si % 3) return; var f = (t * .5 + rnd(si) ) % 1; c.beginPath(); c.arc((s2[0][0] + (s2[1][0] - s2[0][0]) * f) * L, (s2[0][1] + (s2[1][1] - s2[0][1]) * f) * L, L * .0022, 0, 7); c.fill(); });
      c.fillStyle = 'rgba(110,112,119,.9)';
      A.goz.forEach(function (o, oi) { if (oi % 2) return; var f = (t * .6 + rnd(oi + 99)) % 1, d = (1 - f) * L * .02; c.globalAlpha = gG * Math.sin(f * Math.PI); c.beginPath(); c.arc(o[0] * L + Math.cos(o[2] + 1.57) * d, o[1] * L + Math.sin(o[2] + 1.57) * d, L * .0018, 0, 7); c.fill(); });
      c.globalAlpha /= gG;
    }
    c.restore();
    c.beginPath(); kenar(-1); for (var k3 = 80; k3 >= 0; k3--) { var u3 = k3 / 80, w3 = yaprakGen(u3) * (1 + (detay > .5 ? .035 * Math.max(0, Math.sin(u3 * 70)) : 0)); c.lineTo(u3 * L, w3 * L); } c.closePath(); c.strokeStyle = cizgi; c.lineWidth = kal; c.stroke();
    /* yan damarlar ve orta damar */
    c.strokeStyle = 'rgba(225,250,205,.85)';
    A.yan.forEach(function (d) { c.lineWidth = Math.max(.8, L * (.006 - d.u0 * .003)); c.beginPath(); c.moveTo(d.u0 * L, 0); c.quadraticCurveTo(d.kx * L, d.ky * L, d.ex * L, d.ey * L); c.stroke(); });
    c.beginPath(); c.moveTo(-L * .1, 0); c.lineTo(L * .98, 0); c.strokeStyle = '#E3F5CF'; c.lineWidth = Math.max(1.5, L * .016); c.stroke();
    c.strokeStyle = 'rgba(40,110,50,.5)'; c.lineWidth = Math.max(.5, L * .004); c.beginPath(); c.moveTo(-L * .1, 0); c.lineTo(L * .98, 0); c.stroke();
    /* akış: su (mavi) sapdan uca ve yan damarlara, şeker (turuncu) geri */
    if (detay > .2) {
      var r2 = Math.max(1.2, L * (.006 + .004 * detay));
      for (i = 0; i < 7; i++) { var f = (t * .25 + i / 7) % 1; c.fillStyle = '#2F6FDE'; c.beginPath(); c.arc((-.1 + f * 1.05) * L, -L * .004, r2, 0, 7); c.fill(); var f2 = 1 - ((t * .18 + i / 7 + .05) % 1); c.fillStyle = '#F28C28'; c.beginPath(); c.arc((-.1 + f2 * 1.05) * L, L * .005, r2 * .85, 0, 7); c.fill(); }
      if (detay > .5) A.yan.forEach(function (d, di) { var f3 = (t * .35 + di * .13) % 1, q0 = 1 - f3, px = q0 * q0 * d.u0 + 2 * q0 * f3 * d.kx + f3 * f3 * d.ex, py = 2 * q0 * f3 * d.ky + f3 * f3 * d.ey; c.fillStyle = '#2F6FDE'; c.globalAlpha = Math.sin(f3 * Math.PI); c.beginPath(); c.arc(px * L, py * L, r2 * .8, 0, 7); c.fill(); c.globalAlpha = 1; });
    }
    c.restore();
  }
  function ozelGovde(c, tur, P2, Wd, Hd, cizgi, kal, t) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    function dol(renk, a) { var g = c.createLinearGradient(a[0] - Wd * .45, a[1] - Hd * .45, a[0] + Wd * .45, a[1] + Hd * .45); g.addColorStop(0, '#8FB8F5'); g.addColorStop(.2, renk); g.addColorStop(1, renk); return g; }
    if (tur === 'bitki') {
      var t0 = P2(-.5, .7), t1 = P2(.5, 1); c.fillStyle = '#8B5A2B'; c.fillRect(t0[0], t0[1], t1[0] - t0[0], t1[1] - t0[1]);
      c.fillStyle = 'rgba(60,35,15,.35)'; for (var i = 0; i < 60; i++) { var r0 = P2(-.5 + rnd(i) , .72 + rnd(i + 70) * .27); c.beginPath(); c.arc(r0[0], r0[1], Math.max(1, Wd * .006 * (1 + rnd(i + 5))), 0, 7); c.fill(); }
      c.strokeStyle = '#3C8D3A'; c.lineWidth = Math.max(2, Hd * .012); c.beginPath(); c.moveTo(t0[0], t0[1]); c.lineTo(t1[0], t0[1]); c.stroke();
      c.strokeStyle = '#D9C3A0'; [[0, .7, 0, .97, .014], [0, .78, -.2, .88, .008], [0, .8, .22, .9, .008], [-.2, .88, -.32, .98, .005], [.22, .9, .3, .99, .005], [0, .86, -.1, .95, .006], [0, .88, .12, .97, .006]].forEach(function (k) { var a = P2(k[0], k[1]), b = P2(k[2], k[3]); c.lineWidth = Math.max(1.5, Hd * k[4]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2 + Wd * .03, (a[1] + b[1]) / 2, b[0], b[1]); c.stroke(); });
      var g0 = P2(0, .7), g1 = P2(.02, .4), g2 = P2(0, .14); c.strokeStyle = cizgi; c.lineWidth = Wd * .05 + kal * 2; c.beginPath(); c.moveTo(g0[0], g0[1]); c.quadraticCurveTo(g1[0], g1[1], g2[0], g2[1]); c.stroke(); c.strokeStyle = '#3C8D3A'; c.lineWidth = Wd * .05; c.stroke();
      /* gövde içi taşıma boruları: ksilem (su, mavi) ve floem (şeker, turuncu) */
      var gx0 = P2(0, .7), gy1 = P2(0, .14), bw = Wd * .012;
      c.strokeStyle = 'rgba(47,111,222,.55)'; c.lineWidth = Math.max(1, bw * .9); c.beginPath(); c.moveTo(gx0[0] - bw, gx0[1]); c.lineTo(gy1[0] - bw, gy1[1]); c.stroke();
      c.strokeStyle = 'rgba(242,140,40,.6)'; c.beginPath(); c.moveTo(gx0[0] + bw, gx0[1]); c.lineTo(gy1[0] + bw, gy1[1]); c.stroke();
      for (var pk = 0; pk < 8; pk++) { var fu = (t * .3 + pk / 8) % 1, fd = 1 - ((t * .22 + pk / 8) % 1); c.fillStyle = '#2F6FDE'; c.beginPath(); c.arc(gx0[0] - bw, gx0[1] + (gy1[1] - gx0[1]) * fu, bw * 1.1, 0, 7); c.fill(); c.fillStyle = '#F28C28'; c.beginPath(); c.arc(gx0[0] + bw, gx0[1] + (gy1[1] - gx0[1]) * fd, bw * .95, 0, 7); c.fill(); }
      [[.03, .42, -.55, 1], [-.03, .28, Math.PI + .6, .85], [.03, .22, -.75, .7], [-.03, .5, Math.PI + .4, .9]].forEach(function (y2) {
        var a = P2(y2[0], y2[1]); yaprakCiz(c, a[0], a[1], Wd * .34 * y2[3], y2[2], t, .6, cizgi, kal);
      });
      /* kök tüyleri: suyu emen ince uzantılar */
      c.strokeStyle = 'rgba(240,225,200,.8)'; c.lineWidth = Math.max(.6, kal * .45);
      [[-.32, .98], [.3, .99], [-.1, .95], [.12, .97], [0, .97]].forEach(function (k) { var a = P2(k[0], k[1]); for (var h4 = 0; h4 < 7; h4++) { var an4 = h4 / 7 * Math.PI * 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + Math.cos(an4) * Wd * .03, a[1] + Math.sin(an4) * Wd * .02); c.stroke(); } });
      var f = P2(0, .1), fr = Wd * .07; for (var j = 0; j < 6; j++) { var an2 = j / 6 * Math.PI * 2; c.beginPath(); c.ellipse(f[0] + Math.cos(an2) * fr, f[1] + Math.sin(an2) * fr, fr * .75, fr * .48, an2, 0, 7); c.fillStyle = '#F28CB1'; c.fill(); c.strokeStyle = cizgi; c.lineWidth = kal * .8; c.stroke(); }
      c.beginPath(); c.arc(f[0], f[1], fr * .55, 0, 7); c.fillStyle = '#F2B705'; c.fill(); c.stroke();
    } else if (tur === 'hucre') {
      var m = P2(0, .5); c.beginPath(); c.ellipse(m[0], m[1], Wd * .49, Hd * .48, 0, 0, 7); c.fillStyle = '#5E9E4A'; c.fill(); c.strokeStyle = cizgi; c.lineWidth = kal; c.stroke();
      c.beginPath(); c.ellipse(m[0], m[1], Wd * .465, Hd * .455, 0, 0, 7); c.fillStyle = '#F6EFD6'; c.fill(); c.strokeStyle = '#8FC27A'; c.lineWidth = Math.max(1.5, Hd * .01); c.stroke();
      c.fillStyle = 'rgba(176,58,46,.6)'; for (var k = 0; k < 70; k++) { var an3 = rnd(k) * 7, rr = Math.sqrt(rnd(k + 40)) * .42; c.beginPath(); c.arc(m[0] + Math.cos(an3) * rr * Wd, m[1] + Math.sin(an3) * rr * Hd, Math.max(1, Hd * .005), 0, 7); c.fill(); }
    } else if (tur === 'yaprak') {
      var yb = P2(-.43, .5); yaprakCiz(c, yb[0], yb[1], Wd * .9, 0, t, 1, cizgi, kal);
      var sp = P2(-.5, .5); c.strokeStyle = '#3C8D3A'; c.lineWidth = Hd * .025; c.beginPath(); c.moveTo(sp[0], sp[1]); c.lineTo(yb[0] + Wd * .02, yb[1]); c.stroke();
    } else if (tur === 'motor') {
      var md = motorDurum(t), th = md.th, U = Hd, ox = P2(0, 0)[0], oy = P2(0, 0)[1];
      function Q(x, y) { return [ox + x * U, oy + y * U]; }
      function dk(x0, y0, x1, y1, renk) { var a = Q(x0, y0), b = Q(x1, y1); c.fillStyle = renk; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.strokeStyle = cizgi; c.lineWidth = kal; c.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      var rc = .12, l = .3, cy = .84, pinY = cy - rc * Math.cos(th), pinX = rc * Math.sin(th), pistY = pinY - Math.sqrt(l * l - pinX * pinX);
      /* karter ve blok */
      var kc = Q(0, cy); c.beginPath(); c.arc(kc[0], kc[1], .2 * U, 0, 7); c.fillStyle = '#5E6168'; c.fill(); c.strokeStyle = cizgi; c.lineWidth = kal; c.stroke();
      dk(-.3, .1, -.18, .66, '#8A8F98'); dk(.18, .1, .3, .66, '#8A8F98');
      for (var su = 0; su < 4; su++) { var sa = Q(-.3, .2 + su * .12), sb = Q(-.18, .2 + su * .12); c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(sa[0], sa[1]); c.lineTo(sb[0], sb[1]); c.stroke(); var sc2 = Q(.18, .2 + su * .12), sd = Q(.3, .2 + su * .12); c.beginPath(); c.moveTo(sc2[0], sc2[1]); c.lineTo(sd[0], sd[1]); c.stroke(); }
      dk(-.18, .14, .18, .66, '#E9E4DA');
      /* yanma: ateşleme zamanının başında patlama */
      if (md.zaman === 2) { var yf = 1 - md.f, a1 = Q(-.18, .14), a2 = Q(.18, pistY - .06); var gr = c.createRadialGradient(Q(0, .15)[0], Q(0, .15)[1], 0, Q(0, .15)[0], Q(0, .15)[1], .3 * U); gr.addColorStop(0, 'rgba(255,240,120,' + (.95 * yf) + ')'); gr.addColorStop(.5, 'rgba(242,140,40,' + (.85 * yf) + ')'); gr.addColorStop(1, 'rgba(215,38,61,' + (.4 * yf) + ')'); c.fillStyle = gr; c.fillRect(a1[0], a1[1], a2[0] - a1[0], a2[1] - a1[1]); }
      if (md.zaman === 0 || md.zaman === 1) { var b1 = Q(-.18, .14), b2 = Q(.18, pistY - .06); c.fillStyle = 'rgba(47,111,222,' + (md.zaman === 0 ? .18 * md.f : .18 + .2 * md.f) + ')'; c.fillRect(b1[0], b1[1], b2[0] - b1[0], b2[1] - b1[1]); }
      if (md.zaman === 3) { var e1 = Q(-.18, .14), e2 = Q(.18, pistY - .06); c.fillStyle = 'rgba(110,112,119,' + (.45 * (1 - md.f)) + ')'; c.fillRect(e1[0], e1[1], e2[0] - e1[0], e2[1] - e1[1]); }
      /* silindir kapağı, emme ve egzoz kanalları */
      dk(-.5, .02, -.1, .1, '#7A8090'); dk(.1, .02, .5, .1, '#7A8090'); dk(-.1, .0, .1, .1, '#8A8F98');
      dk(-.5, .045, -.14, .085, md.zaman === 0 ? '#9CC0F5' : '#C9CED6'); dk(.14, .045, .5, .085, md.zaman === 3 ? '#B5B8BE' : '#C9CED6');
      /* supaplar */
      [[-.1, 0], [.1, 3]].forEach(function (v) { var ac = md.zaman === v[1] ? Math.sin(md.f * Math.PI) * .045 : 0, x0 = v[0]; var s1 = Q(x0, .0 + ac), s2 = Q(x0, .1 + ac); c.strokeStyle = '#3F434B'; c.lineWidth = .014 * U; c.beginPath(); c.moveTo(s1[0], s1[1]); c.lineTo(s2[0], s2[1]); c.stroke(); var s3 = Q(x0 - .05, .1 + ac), s4 = Q(x0 + .05, .1 + ac); c.lineWidth = .022 * U; c.beginPath(); c.moveTo(s3[0], s3[1]); c.lineTo(s4[0], s4[1]); c.stroke(); });
      /* buji ve kıvılcım */
      dk(-.022, -.04, .022, .11, '#D8DCE2'); var bu = Q(0, .12);
      if (md.zaman === 2 && md.f < .12) { c.strokeStyle = '#F2B705'; c.lineWidth = .008 * U; c.beginPath(); for (var kv = 0; kv < 6; kv++) { var a7 = kv / 6 * 7; c.moveTo(bu[0], bu[1]); c.lineTo(bu[0] + Math.cos(a7) * .05 * U, bu[1] + Math.sin(a7) * .05 * U); } c.stroke(); }
      /* piston, biyel, krank */
      var pt = Q(-.175, pistY - .06), pb = Q(.175, pistY + .06); c.fillStyle = '#B8BCC4'; c.fillRect(pt[0], pt[1], pb[0] - pt[0], pb[1] - pt[1]); c.strokeStyle = cizgi; c.lineWidth = kal; c.strokeRect(pt[0], pt[1], pb[0] - pt[0], pb[1] - pt[1]);
      c.strokeStyle = '#6E7077'; c.lineWidth = Math.max(1, kal * .8); for (var rg = 0; rg < 3; rg++) { var r1 = Q(-.175, pistY - .045 + rg * .02), r2 = Q(.175, pistY - .045 + rg * .02); c.beginPath(); c.moveTo(r1[0], r1[1]); c.lineTo(r2[0], r2[1]); c.stroke(); }
      var pp = Q(0, pistY), kp = Q(pinX, pinY); c.strokeStyle = '#4A4E56'; c.lineWidth = .04 * U; c.beginPath(); c.moveTo(pp[0], pp[1]); c.lineTo(kp[0], kp[1]); c.stroke();
      c.strokeStyle = '#3F434B'; c.lineWidth = .05 * U; c.beginPath(); c.moveTo(kc[0], kc[1]); c.lineTo(kp[0], kp[1]); c.stroke();
      var kw = Q(-pinX * .8, cy + rc * .8 * Math.cos(th)); c.fillStyle = '#3F434B'; c.beginPath(); c.arc(kw[0], kw[1], .06 * U, 0, 7); c.fill();
      [pp, kp, kc].forEach(function (k) { c.fillStyle = '#D8DCE2'; c.beginPath(); c.arc(k[0], k[1], .018 * U, 0, 7); c.fill(); });
      /* emme ve egzoz akışı */
      for (var pa = 0; pa < 7; pa++) { var u = (t * .9 + pa / 7) % 1;
        if (md.zaman === 0) { var g1 = Q(-.5 + u * .4, .065 + Math.sin(u * 9 + pa) * .006); c.fillStyle = '#2F6FDE'; c.beginPath(); c.arc(g1[0], g1[1], .012 * U, 0, 7); c.fill(); }
        if (md.zaman === 3) { var g2 = Q(.12 + u * .38, .065 + Math.sin(u * 9 + pa) * .006); c.fillStyle = '#6E7077'; c.beginPath(); c.arc(g2[0], g2[1], .014 * U, 0, 7); c.fill(); } }
    } else if (tur === 'dunya') {
      var o = P2(0, .5), R = Hd * .48;
      c.beginPath(); c.arc(o[0], o[1], R, 0, 7); c.fillStyle = dol('#2F6FDE', o); c.fill();
      c.save(); c.clip(); c.fillStyle = '#3C9A4B'; [[-.2, .3, .16], [-.05, .62, .2], [-.3, .66, .1], [.15, .78, .12]].forEach(function (k) { var a = P2(k[0], k[1]); c.beginPath(); c.ellipse(a[0], a[1], Hd * k[2], Hd * k[2] * .6, k[0] * 3, 0, 7); c.fill(); }); c.restore();
      [[.48, '#8B5A2B'], [.46, '#D9542B'], [.27, '#F28C28'], [.16, '#F7D774']].forEach(function (k) { c.beginPath(); c.moveTo(o[0], o[1]); c.arc(o[0], o[1], Hd * k[0], -Math.PI / 2, 0); c.closePath(); c.fillStyle = k[1]; c.fill(); });
      c.strokeStyle = cizgi; c.lineWidth = kal; c.beginPath(); c.arc(o[0], o[1], R, 0, 7); c.stroke(); c.beginPath(); c.moveTo(o[0], o[1] - R); c.lineTo(o[0], o[1]); c.lineTo(o[0] + R, o[1]); c.stroke();
    }
    c.restore();
  }
  /* organ çizimleri: gerçek renkleriyle, b = kutu boyu (px) */
  var ORGAN_RENK = { sagkulakcik: '#3E63C9', sagkarincik: '#2F55BD', solkulakcik: '#D7263D', solkarincik: '#C21530', kapakcik: '#F5F0EA', sap: '#3C8D3A', anadamar: '#E3F5CF', yandamar: '#CFEFB8', kilcal: '#A8D98F', gozenek: '#163D1F', kenar: '#2A7436', buji: '#F2B705', emme: '#2F6FDE', egzoz: '#6E7077', yanma: '#F28C28', silindir: '#8A8F98', piston: '#B8BCC4', biyel: '#4A4E56', krank: '#3F434B', karter: '#5E6168', cicek: '#F28CB1', yaprak: '#3C8D3A', kok: '#B89B72', govde: '#3C8D3A', toprak: '#8B5A2B', kabuk: '#8B5A2B', manto: '#D9542B', discekirdek: '#F28C28', iccekirdek: '#E8B923', zar: '#5E9E4A', cekirdek: '#7B4FBF', mitokondri: '#F28C28', kloroplast: '#3FA34D', koful: '#8FCBEA', ribozom: '#B03A2E', kalp: '#C8102E', akciger: '#E8879A', beyin: '#E9A2B0', mide: '#E2876B', karaciger: '#8E2F24', bobrek: '#8A2433', bagirsak: '#E5A08A' };
  function organCiz(c, ad, x, y, b, kalinlik, cizgi, atim) {
    var r = ORGAN_RENK[ad]; if (!r) return false;
    if (GOVDE_PARCA[ad]) return true;
    c.save(); c.translate(x, y); var k = 1 + (atim || 0); c.scale(b * k, b * k); c.lineJoin = 'round'; c.lineCap = 'round';
    var lw = kalinlik / b;
    function dolgu(renk) { var g = c.createLinearGradient(-.4, -.45, .35, .45); g.addColorStop(0, '#ffffff'); g.addColorStop(.18, renk); g.addColorStop(1, renk); c.fillStyle = g; c.fill(); c.strokeStyle = cizgi; c.lineWidth = lw; c.stroke(); }
    if (ad === 'kalp') {
      c.beginPath(); c.moveTo(-.04, -.08); c.bezierCurveTo(-.04, -.3, .06, -.44, .18, -.44); c.bezierCurveTo(.3, -.44, .34, -.34, .3, -.24); c.strokeStyle = '#A50F26'; c.lineWidth = .13; c.stroke();
      c.beginPath(); c.moveTo(-.2, -.12); c.lineTo(-.26, -.46); c.strokeStyle = '#2F5FC4'; c.lineWidth = .1; c.stroke();
      c.beginPath(); c.moveTo(.06, -.12); c.lineTo(-.06, -.4); c.strokeStyle = '#3B6FD8'; c.lineWidth = .09; c.stroke();
      c.beginPath(); c.moveTo(-.08, -.2); c.bezierCurveTo(-.36, -.26, -.48, -.02, -.4, .14); c.bezierCurveTo(-.3, .34, -.06, .44, .1, .5); c.bezierCurveTo(.26, .34, .42, .14, .4, -.06); c.bezierCurveTo(.38, -.26, .16, -.28, .04, -.2); c.closePath(); dolgu(r);
      var kesit = cl((YAKIN - 1.5) / .8);
      if (kesit > 0) {
        /* kesit: dört odacık, bölme duvarı, atışla açılıp kapanan kapakçıklar, odacıklarda dolaşan kan */
        c.save(); c.beginPath(); c.moveTo(-.08, -.2); c.bezierCurveTo(-.36, -.26, -.48, -.02, -.4, .14); c.bezierCurveTo(-.3, .34, -.06, .44, .1, .5); c.bezierCurveTo(.26, .34, .42, .14, .4, -.06); c.bezierCurveTo(.38, -.26, .16, -.28, .04, -.2); c.closePath(); c.clip();
        c.globalAlpha *= kesit; c.fillStyle = '#F2C9C2'; c.fillRect(-.6, -.6, 1.2, 1.2);
        var ff = (ZAMAN * ATIM_HZ) % 1, kas = Math.exp(-Math.pow((ff - .08) / .08, 2)), kul = Math.exp(-Math.pow((ff - .85) / .08, 2));
        var oda = [[-.22, -.1, .13 - .015 * kul, .085, '#3E63C9'], [-.13, .19, .16 - .025 * kas, .19 - .03 * kas, '#2F55BD'], [.23, -.11, .11 - .015 * kul, .08, '#D7263D'], [.19, .18, .15 - .025 * kas, .21 - .03 * kas, '#C21530']];
        oda.forEach(function (o) { c.beginPath(); c.ellipse(o[0], o[1], o[2], o[3], 0, 0, 7); c.fillStyle = o[4]; c.fill(); c.strokeStyle = 'rgba(120,20,30,.55)'; c.lineWidth = .012; c.stroke(); });
        c.beginPath(); c.moveTo(.02, -.2); c.bezierCurveTo(-.01, .02, .03, .24, .08, .44); c.strokeStyle = '#E9A9A0'; c.lineWidth = .05; c.stroke();
        /* kapakçıklar: kulakçık kasılınca açılır, karıncık kasılınca kapanır */
        var acik = Math.max(kul, 1 - kas) * .9;
        [[-.18, .015, '#F5F0EA'], [.21, .01, '#F5F0EA']].forEach(function (k) { [-1, 1].forEach(function (y2) { c.save(); c.translate(k[0] + y2 * .055, k[1]); c.rotate(y2 * (.1 + acik * .9)); c.beginPath(); c.moveTo(0, 0); c.lineTo(-y2 * .05, .045); c.strokeStyle = k[2]; c.lineWidth = .018; c.stroke(); c.restore(); }); });
        /* kan parçacıkları: sağda oksijensiz, solda oksijenli */
        for (var kp2 = 0; kp2 < 14; kp2++) { var yan2 = kp2 % 2, f5 = (ZAMAN * .7 + kp2 / 14) % 1, ox2 = yan2 ? .2 : -.17, a8 = f5 * Math.PI * 2; c.fillStyle = yan2 ? '#FF7A8A' : '#9DB7FF'; c.beginPath(); c.arc(ox2 + Math.cos(a8) * .07, .05 + Math.sin(a8) * .16, .018, 0, 7); c.fill(); }
        c.restore();
      } else {
      c.beginPath(); c.moveTo(.02, -.16); c.bezierCurveTo(-.06, .04, .02, .24, .08, .42); c.strokeStyle = '#8E0C20'; c.lineWidth = .025; c.stroke();
      c.beginPath(); c.ellipse(-.2, -.06, .07, .035, -.6, 0, 7); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill();
      }
    } else if (ad === 'akciger') {
      c.beginPath(); c.moveTo(0, -.5); c.lineTo(0, -.2); c.strokeStyle = '#C9C2BC'; c.lineWidth = .07; c.stroke();
      [-1, 1].forEach(function (y2) {
        c.save(); c.scale(y2, 1);
        c.beginPath(); c.moveTo(.06, -.3); c.bezierCurveTo(.2, -.44, .36, -.3, .42, -.05); c.bezierCurveTo(.48, .2, .46, .42, .36, .46); c.bezierCurveTo(.24, .5, .12, .44, .08, .32); c.bezierCurveTo(.05, .1, .05, -.1, .06, -.3); c.closePath(); dolgu(r);
        c.strokeStyle = 'rgba(140,40,60,.55)'; c.lineWidth = .025; c.beginPath(); c.moveTo(0, -.2); c.lineTo(.14, -.08); c.lineTo(.24, .08); c.moveTo(.14, -.08); c.lineTo(.3, -.12); c.moveTo(.24, .08); c.lineTo(.22, .28); c.moveTo(.24, .08); c.lineTo(.36, .2); c.stroke();
        c.restore();
      });
    } else if (ad === 'beyin') {
      c.beginPath(); c.ellipse(0, 0, .46, .34, 0, 0, 7); dolgu(r);
      c.strokeStyle = 'rgba(150,60,80,.55)'; c.lineWidth = .03; c.beginPath();
      for (var i = 0; i < 4; i++) { var yy = -.2 + i * .13; c.moveTo(-.36, yy); for (var xx = -.36; xx <= .36; xx += .08) c.quadraticCurveTo(xx + .04, yy + (i % 2 ? .06 : -.06), xx + .08, yy); }
      c.stroke(); c.beginPath(); c.moveTo(0, -.34); c.lineTo(0, .3); c.strokeStyle = 'rgba(150,60,80,.7)'; c.stroke();
    } else if (ad === 'mide') {
      c.beginPath(); c.moveTo(-.1, -.46); c.bezierCurveTo(-.1, -.2, -.38, -.1, -.36, .18); c.bezierCurveTo(-.32, .46, .1, .5, .3, .3); c.bezierCurveTo(.44, .16, .36, -.12, .16, -.14); c.bezierCurveTo(.06, -.16, .06, -.3, .08, -.46); c.closePath(); dolgu(r);
    } else if (ad === 'karaciger') {
      c.beginPath(); c.moveTo(-.48, -.1); c.bezierCurveTo(-.4, -.34, .2, -.36, .46, -.2); c.bezierCurveTo(.4, .02, .1, .3, -.3, .3); c.bezierCurveTo(-.46, .24, -.5, .06, -.48, -.1); c.closePath(); dolgu(r);
    } else if (ad === 'bobrek') {
      [-1, 1].forEach(function (y2) { c.save(); c.translate(y2 * .28, 0); c.scale(y2, 1); c.beginPath(); c.moveTo(-.05, -.32); c.bezierCurveTo(.22, -.4, .28, .36, .0, .32); c.bezierCurveTo(-.12, .3, -.06, .1, -.1, .04); c.bezierCurveTo(-.06, -.04, -.14, -.28, -.05, -.32); c.closePath(); dolgu(r); c.restore(); });
    } else if (ad === 'cekirdek') {
      c.beginPath(); c.arc(0, 0, .44, 0, 7); dolgu(r); c.beginPath(); c.arc(.08, -.06, .15, 0, 7); c.fillStyle = '#4A2A80'; c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; for (var q2 = 0; q2 < 10; q2++) { var a5 = q2 / 10 * 7; c.beginPath(); c.arc(Math.cos(a5) * .4, Math.sin(a5) * .4, .025, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(60,30,110,.5)'; c.lineWidth = .02; c.beginPath(); c.moveTo(-.25, .1); c.bezierCurveTo(-.1, -.15, .05, .25, .25, .05); c.moveTo(-.2, -.2); c.bezierCurveTo(-.05, -.05, .1, -.3, .2, -.18); c.stroke();
    } else if (ad === 'mitokondri') {
      c.beginPath(); c.ellipse(0, 0, .48, .26, .3, 0, 7); dolgu(r); c.save(); c.rotate(.3); c.beginPath(); c.moveTo(-.38, 0); for (var z = 0; z < 7; z++) { c.lineTo(-.32 + z * .1, z % 2 ? -.16 : .16); } c.strokeStyle = '#A64B10'; c.lineWidth = .035; c.stroke(); c.restore();
    } else if (ad === 'kloroplast') {
      c.beginPath(); c.ellipse(0, 0, .48, .3, -.2, 0, 7); dolgu(r); c.save(); c.rotate(-.2); c.fillStyle = '#1E6B3E'; for (var g3 = 0; g3 < 4; g3++) for (var h3 = 0; h3 < 3; h3++) { c.beginPath(); c.ellipse(-.27 + g3 * .18, -.1 + h3 * .09, .07, .03, 0, 0, 7); c.fill(); } c.restore();
    } else if (ad === 'koful') {
      c.beginPath(); c.moveTo(-.45, -.1); c.bezierCurveTo(-.4, -.45, .3, -.45, .44, -.05); c.bezierCurveTo(.5, .3, .1, .45, -.2, .38); c.bezierCurveTo(-.45, .3, -.48, .1, -.45, -.1); c.closePath(); c.globalAlpha *= .85; dolgu(r);
    } else if (ad === 'ribozom') {
      c.fillStyle = r; for (var rb = 0; rb < 9; rb++) { c.beginPath(); c.arc(Math.cos(rb * 2.4) * .3 * (rb % 3 + 1) / 3, Math.sin(rb * 2.4) * .3 * (rb % 3 + 1) / 3, .07, 0, 7); c.fill(); }
    } else if (ad === 'bagirsak') {
      c.beginPath(); c.roundRect ? c.roundRect(-.44, -.36, .88, .72, .2) : c.rect(-.44, -.36, .88, .72); dolgu(r);
      c.strokeStyle = 'rgba(150,70,50,.6)'; c.lineWidth = .04; c.beginPath(); for (var j = 0; j < 4; j++) { var y3 = -.22 + j * .15; c.moveTo(-.3, y3); c.bezierCurveTo(-.1, y3 - .08, .1, y3 + .08, .3, y3); } c.stroke();
    }
    c.restore(); return true;
  }
  var ORGAN_BOY = { sagkulakcik: .03, sagkarincik: .04, solkulakcik: .03, solkarincik: .04, kapakcik: .02, sap: .08, anadamar: .1, yandamar: .1, kilcal: .08, gozenek: .05, kenar: .08, buji: .08, emme: .08, egzoz: .08, yanma: .14, silindir: .12, piston: .14, biyel: .1, krank: .2, karter: .2, cicek: .14, yaprak: .2, kok: .22, govde: .2, toprak: .2, kabuk: .06, manto: .16, discekirdek: .17, iccekirdek: .14, zar: .08, cekirdek: .24, mitokondri: .16, kloroplast: .17, koful: .24, ribozom: .1, kalp: .135, akciger: .225, beyin: .135, mide: .12, karaciger: .145, bobrek: .125, bagirsak: .16 };
  function beden(c, w, h, t, S, M) {
    var P = S.palet.map(function (p) { return p[1]; }), T = S.tema, D = duzen(w, h), s = D.s, L = (M && M.sure) || 9, q = (t % L) / L, isl = T.isleme || 'duz';
    if (isl === 'ascii' || isl === 'tipo') isl = 'duz';
    var veri = M && Array.isArray(M.parcalar) && M.parcalar.length ? M : { govde: 'insan', vurgu: 'kalp', parcalar: [{ id: 'kalp', ad: 'Kalp', organ: 'kalp', not: 'pompa' }, { id: 'akciger', ad: 'Akciğer', organ: 'akciger' }, { id: 'beyin', ad: 'Beyin', organ: 'beyin' }], akislar: [{ yol: ['kalp', 'akciger', 'kalp'], renk: 'mavi', etiket: 'oksijensiz kan' }, { yol: ['kalp', 'beyin', 'kalp'], renk: 'kirmizi', etiket: 'oksijenli kan' }] };
    var tur = GOVDE[veri.govde] ? veri.govde : 'insan', G = GOVDE[tur], cik = 1 - E(seg(q, .95, 1));
    zeminCiz(c, w, h, s, t, S, P, T);
    c.globalAlpha = cik;
    var alt = ustBaslik(c, w, h, D, S, T, M, q, 'Beden nasıl çalışır?');
    var ay = alt + s * .03, ah = h - D.pad * .9 - ay, kenar = D.dik ? w * .27 : w * .24, yer0 = D.dik ? w * .06 : w * .17;
    var Hd = Math.min(ah, (w - D.pad * 2 - yer0 * 2) / G.oran), Wd = Hd * G.oran, X = w / 2, Y = ay + (ah - Hd) / 2;
    /* koyu zeminde açık, açık zeminde ten rengine yakın gövde */
    var koyuZ = parlak(hexRgb(P[0])) < .3, ten = koyuZ ? 'rgba(235,225,215,.16)' : '#F1DDD0', cizgi = koyuZ ? 'rgba(235,225,215,.7)' : (T.yazi && /^#/.test(T.yazi) ? T.yazi : '#3a302a'), kal = Math.max(1.2, s * .004);
    /* parçaların ekran konumu */
    var yer = {};
    var par = veri.parcalar.slice(0, 7).map(function (o, i) {
      var org = ORGAN_RENK[o.organ] ? o.organ : null, v = G.yer[org || o.id] || [0, .3 + i * .1];
      var px = o.x != null && isFinite(o.x) ? Number(o.x) - .5 : v[0], py = o.y != null && isFinite(o.y) ? Number(o.y) : v[1];
      var b = Hd * (org ? ORGAN_BOY[org] : .085) * (o.boy === 'b' ? 1.25 : o.boy === 'k' ? .8 : 1) * (tur === 'kopek' || tur === 'kedi' ? 1.5 : 1);
      var p = { o: o, org: org, x: X + px * Wd, y: Y + py * Hd, b: b, gel: E(seg(q, .06 + i * .045, .16 + i * .045)) };
      yer[o.id] = p; return p;
    });
    if (tur === 'motor') { var mdu = motorDurum(t), rc2 = .12, pinY2 = .84 - rc2 * Math.cos(mdu.th), pinX2 = rc2 * Math.sin(mdu.th), pistY2 = pinY2 - Math.sqrt(.09 - pinX2 * pinX2); par.forEach(function (p) { if (p.org === 'piston') p.y = Y + pistY2 * Hd; if (p.org === 'biyel') p.y = Y + (pistY2 + pinY2) / 2 * Hd; }); }
    Object.keys(G.yer).forEach(function (k) { if (!yer[k]) yer[k] = { x: X + G.yer[k][0] * Wd, y: Y + G.yer[k][1] * Hd, b: Hd * .05, sanal: true }; });
    /* yakınlaşma: vurgulanan parçaya */
    /* başlangıç kadrajı: insanda baştan kalçaya (organlar büyük görünür), hayvanda bütün gövde */
    var MX = w / 2, MY = ay + ah / 2, Z0 = tur === 'insan' ? Math.min(D.dik ? 1.5 : 1.85, Math.max(1, (w - D.pad * 2 - yer0 * 2) / (Wd * 1.05))) : 1, C0x = X, C0y = tur === 'insan' ? Y + Hd * .3 : MY;
    var hedef = yer[veri.vurgu], zoom = Z0, CX = C0x, CY = C0y;
    if (tur === 'insan') { var ust = MY - (C0y - Y + Hd * .01) * Z0; if (ust > ay) C0y = Y + Hd * .01 + (MY - ay) / Z0, CY = C0y; }
    if (hedef && !hedef.sanal && veri.yakinlas !== false) {
      var zf = E(seg(q, .5, .62)), Z = typeof veri.yakinlas === 'number' && veri.yakinlas > 1 ? Z0 * Math.min(6, veri.yakinlas) : Math.max(Z0, Math.min(Z0 * 1.9, ah * .5 / Math.max(hedef.b, 1)));
      if (D.dik) { Z = Math.max(Z0, Math.min(Z, w * .46 / Math.max(hedef.b, 1))); MX = w / 2 + w * .14 * zf; }
      zoom = Z0 + (Z - Z0) * zf; CX = C0x + (hedef.x - C0x) * zf; CY = C0y + (hedef.y - C0y) * zf;
    }
    function ekran(p) { return [MX + (p.x - CX) * zoom, MY + (p.y - CY) * zoom]; }
    var hz = (Number(veri.ritim) > 20 && Number(veri.ritim) < 700 ? Number(veri.ritim) : 72) / 60;
    var atim = function (p) { if (!veri.vurgu || p.o.id !== veri.vurgu) return 0; var f = (t * hz) % 1; return .1 * Math.exp(-Math.pow((f - .05) / .05, 2)) + .06 * Math.exp(-Math.pow((f - .24) / .05, 2)); };
    c.save(); c.beginPath(); c.rect(0, ay - s * .01, w, h - ay + s * .01); c.clip();
    c.translate(MX, MY); c.scale(zoom, zoom); c.translate(-CX, -CY);
    c.globalAlpha = cik * E(seg(q, 0, .1));
    YAKIN = zoom / Z0; govdeCiz(c, tur, X, Y, Wd, Hd, ten, cizgi, kal / zoom, t); YAKIN = 1;
    c.globalAlpha = cik;
    /* akışlar: damarda akan kan */
    var ak = (veri.akislar || []).slice(0, 4);
    ak.forEach(function (a, k) {
      var noktalar = (a.yol || []).map(function (id) { var y2 = yer[id]; if (y2 && y2.org === 'akciger') { var kalpY = yer.kalp || { x: X }; return { x: y2.x + (kalpY.x >= y2.x ? -1 : 1) * y2.b * .27, y: y2.y + y2.b * .05 }; } return y2; }).filter(Boolean); if (noktalar.length < 2) return;
      var renk = anlamRenk(a.renk) || P[2], bas = .16 + k * .14, f = seg(q, bas, bas + .14); if (f <= 0) return;
      var pts = [], i;
      for (i = 0; i < noktalar.length; i++) { var A = noktalar[i]; pts.push([A.x, A.y]); var B = noktalar[i + 1]; if (B) { var sap = (k % 2 ? 1 : -1) * Wd * (tur === 'insan' ? .05 : tur === 'bitki' ? .012 : .08); pts.push([(A.x + B.x) / 2 + sap, (A.y + B.y) / 2]); } }
      if (tur === 'yaprak') return;
      var e = egri(pts, 14), n = Math.max(2, Math.floor(e.length * f));
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      c.globalAlpha = cik * .35; c.strokeStyle = renk; c.lineWidth = s * .022 / zoom; c.beginPath(); for (i = 0; i < n; i++) i ? c.lineTo(e[i][0], e[i][1]) : c.moveTo(e[i][0], e[i][1]); c.stroke();
      c.globalAlpha = cik; c.lineWidth = s * .006 / zoom; c.stroke();
      if (f >= 1) { for (var d = 0; d < 9; d++) { var u = ((t * .22 + d / 9) % 1) * (e.length - 1), j2 = Math.floor(u), fr = u - j2, Q = e[j2], R2 = e[Math.min(e.length - 1, j2 + 1)]; c.fillStyle = renk; c.beginPath(); c.arc(Q[0] + (R2[0] - Q[0]) * fr, Q[1] + (R2[1] - Q[1]) * fr, s * .011 / zoom, 0, 7); c.fill(); } }
      c.restore();
    });
    /* organlar: akciğer arkada, vurgulanan en önde */
    var sira = par.slice().sort(function (a, b) { var r = function (p) { return p.o.id === veri.vurgu ? 3 : p.org === 'akciger' ? 0 : 1; }; return r(a) - r(b); });
    YAKIN = zoom / Z0; ZAMAN = t; ATIM_HZ = hz;
    sira.forEach(function (p) { var i = par.indexOf(p);
      if (p.gel <= 0) return;
      c.save(); c.globalAlpha = cik * Math.min(1, p.gel * 1.5);
      if (p.o.id === veri.vurgu && q > .62) { var hal = (t * hz) % 1; c.strokeStyle = anlamRenk(p.o.renk) || ORGAN_RENK[p.org] || P[2]; c.globalAlpha = cik * (1 - hal) * .6; c.lineWidth = s * .004 / zoom; c.beginPath(); c.arc(p.x, p.y, p.b * (.6 + hal * .6), 0, 7); c.stroke(); c.globalAlpha = cik; }
      if (!(p.org && organCiz(c, p.org, p.x, p.y, p.b * (.7 + .3 * p.gel), kal / zoom, cizgi, atim(p)))) simgeCiz(c, p.o.simge || p.o.organ || 'yildiz', p.x, p.y, p.b, isl, P, T, t, p.gel, i, p.o.renk);
      c.restore();
    });
    c.restore();
    YAKIN = 1;
    /* etiketler: anatomi şeması gibi iki sütun, ekran uzayında (yakınlaşmada büyümez) */
    var F = fontAd(T, T.font === 'el' ? '700' : '700'), fsz = s * (T.font === 'el' ? .06 : .045), nfs = s * .03;
    var sol = [], sag2 = [];
    par.forEach(function (p) { if (!p.o.ad) return; var e2 = ekran(p); p.ex = e2[0]; p.ey = e2[1]; p.eb = p.b * zoom; (p.x < CX - Wd * .01 || (p.x <= CX + Wd * .01 && sol.length <= sag2.length) ? sol : sag2).push(p); });
    var lejant = ak.filter(function (a) { return a.etiket; });
    if (tur === 'motor') lejant = lejant.concat([{ etiket: motorDurum(t).ad, renk: ['mavi', 'mor', 'turuncu', 'gri'][motorDurum(t).zaman], sabit: true }]);
    var ustSinir = ay + (lejant.length ? lejant.length * s * .05 + s * .02 : 0);
    [sol, sag2].forEach(function (kol, ki) {
      kol.sort(function (a, b) { return a.ey - b.ey; });
      var araT = fsz * 1.3 + nfs * 1.4 + s * .02, ust2 = (ki ? ustSinir : ay) + fsz * .7, alt2 = h - guvenli() - fsz * .95 - nfs * .9, n2 = kol.length;
      var kk = n2 > 1 ? Math.min(1, (alt2 - ust2) / ((n2 - 1) * araT)) : 1, ara = araT * kk;
      kol.forEach(function (p, i) { p.ly = Math.max(p.ey, i ? kol[i - 1].ly + ara : ust2); });
      for (var i3 = n2 - 1; i3 >= 0; i3--) kol[i3].ly = Math.min(kol[i3].ly, i3 === n2 - 1 ? alt2 : kol[i3 + 1].ly - ara);
      kol.forEach(function (p) { p.ly = Math.max(p.ly, ust2); });
      var fszK = fsz * Math.max(.6, kk), nfsK = nfs * Math.max(.6, kk);
      kol.forEach(function (p) {
        var fsz = fszK, nfs = nfsK;
        var g = p.gel * E(seg(q, .1, .2)), gorunur = p.ex > 0 && p.ex < w && p.ey > ay && p.ey < h;
        if (g <= 0 || !gorunur) return;
        var lx = ki ? w - D.pad : D.pad, ux = p.ex + (ki ? 1 : -1) * p.eb * .45;
        c.font = F[0] + ' ' + fsz + 'px ' + F[1]; var adW = Math.min(c.measureText(String(p.o.ad)).width, kenar), uc = lx + (ki ? -1 : 1) * (adW + s * .03);
        c.save(); c.globalAlpha = cik * g; c.strokeStyle = cizgi; c.lineWidth = Math.max(1, s * .0025);
        c.beginPath(); c.moveTo(ux, p.ey); c.lineTo(uc + (ki ? -1 : 1) * s * .05, p.ly); c.lineTo(uc, p.ly); c.stroke();
        c.fillStyle = anlamRenk(p.o.renk) || ORGAN_RENK[p.org] || P[2]; c.beginPath(); c.arc(ux, p.ey, s * .006, 0, 7); c.fill();
        c.textBaseline = 'middle'; c.font = F[0] + ' ' + fsz + 'px ' + F[1];
        var etW = Math.max(c.measureText(String(p.o.ad)).width, p.o.not ? (c.font = '500 ' + nfs + 'px ' + MONO, c.measureText(String(p.o.not)).width) : 0); c.font = F[0] + ' ' + fsz + 'px ' + F[1];
        c.save(); c.globalAlpha *= .94; c.fillStyle = P[0]; kutu(c, ki ? lx - etW - s * .012 : lx - s * .012, p.ly - fsz * .7, etW + s * .024, fsz * 1.3 + (p.o.not ? nfs * 1.25 : 0), s * .01); c.fill(); c.restore();
        c.fillStyle = T.yazi; sigYaz(c, String(p.o.ad), lx, p.ly, ki ? 'right' : 'left', F[0], fsz, F[1]);
        if (p.o.not) { c.fillStyle = okunur(T.soluk && /^#/.test(T.soluk) ? T.soluk : P[2], P[0], 5.5); sigYaz(c, String(p.o.not), lx, p.ly + fsz * .95, ki ? 'right' : 'left', '500', nfs, MONO); }
        c.restore();
      });
    });
    /* lejant: akışların renkleri */
    lejant.forEach(function (a, k) {
      var g = a.sabit ? E(seg(q, .05, .15)) : E(seg(q, .16 + ak.indexOf(a) * .14, .26 + ak.indexOf(a) * .14)); if (g <= 0) return;
      var ly = ay + k * s * .05 + s * .02, renk = anlamRenk(a.renk) || P[2];
      c.save(); c.globalAlpha = cik * g; c.font = '600 ' + nfs * 1.1 + 'px ' + MONO; c.textBaseline = 'middle';
      var tw = Math.min(c.measureText(String(a.etiket)).width, kenar);
      c.save(); c.globalAlpha *= .85; c.fillStyle = P[0]; kutu(c, w - D.pad - tw - s * .045, ly - nfs * .85, tw + s * .055, nfs * 1.7, s * .008); c.fill(); c.restore();
      c.fillStyle = renk; c.beginPath(); c.arc(w - D.pad - tw - s * .025, ly, s * .011, 0, 7); c.fill();
      c.fillStyle = T.yazi; sigYaz(c, String(a.etiket), w - D.pad, ly, 'right', '600', nfs * 1.1, MONO); c.restore();
    });
    c.globalAlpha = 1;
  }
  function diyagram(c, w, h, t, S, M) {
    var P = S.palet.map(function (p) { return p[1]; }), T = S.tema, D = duzen(w, h), s = D.s, L = (M && M.sure) || 8, q = (t % L) / L, isl = T.isleme || 'duz';
    if (isl === 'ascii' || isl === 'tipo') isl = 'duz';
    var veri = M && Array.isArray(M.nesneler) && M.nesneler.length >= 2 ? M : varsayilanDiyagram(S);
    var nes = veri.nesneler.slice(0, 8), bag = (veri.baglantilar || []).slice(0, 12), cik = 1 - E(seg(q, .95, 1));
    zeminCiz(c, w, h, s, t, S, P, T);
    c.globalAlpha = cik;
    var alt = ustBaslik(c, w, h, D, S, T, M, q, S.diyagramBaslik || 'Parçalar nasıl bağlanır?');
    var ax = D.pad, ay = alt + s * .04, aw = w - D.pad * 2, ah = h - D.pad * 1.1 - ay;
    var olcek = { k: .15, o: .21, b: .31 }, n = nes.length, temel0 = Math.min(s * 1.0, aw, ah * 1.25) * (n > 5 ? .8 : 1), pts, kalan = 1;
    for (var deneme = 0; deneme < 4 && kalan > 0; deneme++) {
    var temel = temel0 * Math.pow(.84, deneme);
    pts = nes.map(function (o) { var b = temel * (olcek[o.boy] || olcek.o); return { o: o, b: b, x: ax + b * .7 + cl(Number(o.x) || .5) * (aw - b * 1.4), y: ay + b * .6 + cl(Number(o.y) || .5) * (ah - b * 1.5) }; });
    /* çakışma çözümü: her nesnenin etiketli kutusu (simge + ad + not) birbirine binmesin */
    var F0 = fontAd(T, T.font === 'el' ? '700' : '600');
    pts.forEach(function (p) {
      var fsz = s * (T.font === 'el' ? .046 : .034) * (p.o.boy === 'b' ? 1.15 : p.o.boy === 'k' ? .85 : 1);
      c.font = F0[0] + ' ' + fsz + 'px ' + F0[1];
      p.kw = Math.max(p.b * 1.3, c.measureText(String(p.o.ad || '')).width + s * .03) / 2;
      p.ku = p.b * .62 + (p.o.not ? s * .04 : 0); p.ka = p.b * .64 + fsz * 1.35;
    });
    for (var it = 0; it < 120; it++) {
      for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
        var A = pts[i], B = pts[j];
        var ox = Math.min(A.x + A.kw, B.x + B.kw) - Math.max(A.x - A.kw, B.x - B.kw) + s * .02;
        var oy = Math.min(A.y + A.ka, B.y + B.ka) - Math.max(A.y - A.ku, B.y - B.ku) + s * .02;
        if (ox > 0 && oy > 0) {
          if (ox < oy) { var yx = (B.x >= A.x ? 1 : -1) * ox / 2; A.x -= yx; B.x += yx; }
          else { var yy2 = (B.y >= A.y ? 1 : -1) * oy / 2; A.y -= yy2; B.y += yy2; }
        }
      }
      pts.forEach(function (p) { p.x = Math.max(ax + p.kw, Math.min(ax + aw - p.kw, p.x)); p.y = Math.max(ay + p.ku, Math.min(ay + ah - p.ka, p.y)); });
    }
    kalan = 0;
    for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
      var A2 = pts[i], B2 = pts[j];
      if (Math.min(A2.x + A2.kw, B2.x + B2.kw) - Math.max(A2.x - A2.kw, B2.x - B2.kw) > 1 && Math.min(A2.y + A2.ka, B2.y + B2.ka) - Math.max(A2.y - A2.ku, B2.y - B2.ku) > 1) kalan++;
    }
    }
    var bul = {}; pts.forEach(function (p, i) { bul[String(p.o.id || i)] = p; p.sira = i; });
    var gelis = function (i) { return seg(q, .05 + i * (.5 / Math.max(1, n)), .17 + i * (.5 / Math.max(1, n))); };
    /* bağlantılar */
    bag.forEach(function (bg, k) {
      var A = bul[String(bg.a)], B = bul[String(bg.b)]; if (!A || !B || A === B) return;
      var bas = Math.max(gelis(A.sira), 0) >= 1 && gelis(B.sira) >= 1 ? 1 : 0, f = bas ? E(seg(q, .12 + Math.max(A.sira, B.sira) * (.5 / n) + .06, .26 + Math.max(A.sira, B.sira) * (.5 / n) + .06)) : 0;
      if (f <= 0) return;
      var dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
      /* çizgiyi her düğümün etiketli kutusunun dışında başlat ve bitir */
      var kutuCik = function (p, yx, yy) {
        var yarimW = Math.max(p.b * .62, s * .09), ust = p.b * .62 + (p.o.not ? s * .035 : 0), alt = p.b * .64 + s * .05, tt = 1e9;
        if (yx > 0) tt = Math.min(tt, yarimW / yx); if (yx < 0) tt = Math.min(tt, -yarimW / yx);
        if (yy > 0) tt = Math.min(tt, alt / yy); if (yy < 0) tt = Math.min(tt, -ust / yy);
        return tt + s * .012;
      };
      var ta = kutuCik(A, ux, uy), tb = kutuCik(B, -ux, -uy);
      if (ta + tb >= d - s * .02) return;
      baglanti(c, A.x + ux * ta, A.y + uy * ta, B.x - ux * tb, B.y - uy * tb, f, isl, P, T, s, t + k * .37);
      var mx0 = A.x + ux * (ta + (d - ta - tb) / 2), my0 = A.y + uy * (ta + (d - ta - tb) / 2);
      var carpar = pts.some(function (p) { return Math.abs(p.x - mx0) < p.kw + s * .06 && my0 > p.y - p.ku - s * .02 && my0 < p.y + p.ka + s * .02; });
      if (bg.etiket && f >= 1 && !carpar) {
        var mx = A.x + ux * (ta + (d - ta - tb) / 2), my = A.y + uy * (ta + (d - ta - tb) / 2), et = String(bg.etiket).slice(0, 18), fs = s * .024;
        c.font = '600 ' + fs + 'px ' + MONO; var ew = c.measureText(et).width + fs;
        c.fillStyle = P[0]; c.globalAlpha = cik * .92; kutu(c, mx - ew / 2, my - fs * .85, ew, fs * 1.7, fs * .85); c.fill(); c.globalAlpha = cik;
        c.fillStyle = okunur(T.vurgu, P[0]); c.textBaseline = 'middle'; sigYaz(c, et, mx, my, 'center', '600', fs, MONO);
      }
    });
    /* nesneler */
    var F = fontAd(T, T.font === 'el' ? '700' : '600');
    pts.forEach(function (p) {
      var g = gelis(p.sira); if (g <= 0) return;
      var vurgu = String(veri.vurgu) === String(p.o.id) && q > .65;
      if (vurgu) { var nab = .5 + .5 * Math.sin(t * 4); c.save(); c.globalAlpha = cik * (.25 + .25 * nab); c.strokeStyle = T.vurgu; c.lineWidth = s * .008; c.beginPath(); c.arc(p.x, p.y, p.b * (.72 + .06 * nab), 0, 7); c.stroke(); c.restore(); }
      simgeCiz(c, String(p.o.simge || 'yildiz'), p.x, p.y, p.b, isl, P, T, t, g, p.sira, p.o.renk);
      c.globalAlpha = cik * Math.min(1, g * 1.5); c.fillStyle = T.yazi; c.textBaseline = 'top';
      var fsz = s * (T.font === 'el' ? .046 : .034) * (p.o.boy === 'b' ? 1.15 : p.o.boy === 'k' ? .85 : 1);
      sigYaz(c, String(p.o.ad || ''), p.x, p.y + p.b * .64, 'center', F[0], fsz, F[1]);
      if (p.o.not) { c.fillStyle = okunur(T.vurgu, P[0]); c.textBaseline = 'bottom'; sigYaz(c, String(p.o.not).slice(0, 14), p.x, p.y - p.b * .64, 'center', '600', s * .025, MONO); }
      c.globalAlpha = cik;
    });
    c.globalAlpha = 1;
  }
  var DIYAGRAM_ALAN = '{"etiket": "en çok 24 karakter", "baslik": "en çok 36 karakter", "nesneler": [{"id": "kısa kimlik", "ad": "en çok 12 karakter", "simge": "simge listesinden", "renk": "isteğe bağlı anlamsal renk (kirmizi, mavi, yesil, sari, turuncu, kahverengi… ya da #hex)", "x": 0-1, "y": 0-1, "boy": "k|o|b", "not": "isteğe bağlı, en çok 10 karakter"}], "baglantilar": [{"a": "id", "b": "id", "etiket": "isteğe bağlı, en çok 14 karakter"}], "vurgu": "en önemli nesnenin id\'si"} (3-7 nesne; konumları gerçek ilişkiyi yansıtsın: merkez-çevre, yukarı-aşağı akış, sol-sağ zıtlık)';

  /* sinema katmanı: her stilin kamerası ve tek ışık mantığı */
  function kamera(c, w, h, t, T) {
    var k = T.kamera || 'itme';
    if (k === 'sabit') return;
    var nefes = .5 - .5 * Math.cos(Math.PI * 2 * t / 18);
    var z = 1.004 * Math.pow(k === 'itme' ? 1.018 : 1.01, nefes);
    var dx = k === 'kayma' ? (nefes - .5) * w * .008 : Math.sin(t * .31) * w * .0015, dy = Math.cos(t * .23) * h * .0015;
    c.translate(w / 2 + dx, h / 2 + dy); c.scale(z, z); c.translate(-w / 2, -h / 2);
  }
  function isikla(c, w, h, T) {
    var L = T.isik || { x: .25, y: .12, guc: .12, vin: .22 }, cap = Math.max(w, h);
    c.save();
    c.globalCompositeOperation = 'soft-light';
    var g = c.createRadialGradient(w * L.x, h * L.y, 0, w * L.x, h * L.y, cap * 1.05);
    g.addColorStop(0, 'rgba(255,248,235,' + (L.guc * 2.2) + ')'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (L.guc * 1.6) + ')');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'multiply';
    var v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, cap * .78);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + L.vin + ')');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
    c.restore();
  }
  function sahne(c, w, h, t, S, tur, M, ciplak) {
    var T = S.tema || {};
    c.save();
    if (!ciplak) kamera(c, w, h, t, T);
    if (!tur || tur === 'imza') R[S.rend](c, w, h, t, S.palet.map(function (p) { return p[1]; }), M || null);
    else if (tur === 'akis') akis(c, w, h, t, S, M);
    else if (tur === 'karsilastirma') karsilastirma(c, w, h, t, S, M);
    else if (tur === 'diyagram') diyagram(c, w, h, t, S, M);
    else if (tur === 'beden') beden(c, w, h, t, S, M);
    else genel(c, w, h, t, S, tur, M);
    c.restore();
    if (!ciplak) isikla(c, w, h, T);
  }
  /* storyboard oynat: sahneler [{tur, sure, imza:{}, baslik, ...}] — dönen değer o anki sahne sırası */
  /* ============ altyazı: seslendirmeden kelime zamanlı parçalar ============ */
  var ALTYAZI_ON = {};
  function altyaziParca(sahneler, enKar) {
    var anahtar = (enKar || 40) + '|' + sahneler.map(function (x) { return x.sure + ':' + (x.seslendirme || '') + (x.kelimeZaman ? ':z' + x.kelimeZaman.length : ''); }).join('|');
    if (ALTYAZI_ON[anahtar]) return ALTYAZI_ON[anahtar];
    var cikti = [], bas = 0;
    sahneler.forEach(function (x) {
      var metin = String(x.seslendirme || '').replace(/\s+/g, ' ').trim();
      if (metin) {
        var kel = metin.split(' '), t0 = bas + .15, t1 = bas + x.sure - .3, agirlik = kel.map(function (k) { return k.length + 1 + (/[.!?]$/.test(k) ? 4 : /[,;:]$/.test(k) ? 2 : 0); }), top = agirlik.reduce(function (a, b) { return a + b; }, 0), z = t0;
        /* gerçek kelime zamanları (seslendirmeden yazıya dökülmüş) varsa onlar, yoksa uzunluğa göre tahmin */
        var zz = Array.isArray(x.kelimeZaman) && x.kelimeZaman.length === kel.length ? x.kelimeZaman : null;
        var kz = kel.map(function (k, j) { if (zz) return { k: k, bas: Number(zz[j][0]), son: Number(zz[j][1]) }; var d = (t1 - t0) * agirlik[j] / top, o = { k: k, bas: z, son: z + d * (k.length + 1) / agirlik[j] }; z += d; return o; });
        /* cümlelere ayır, her cümleyi eşit uzunlukta parçalara böl (tek kelime yalnız kalmasın) */
        var cumle = [], c0 = [];
        kz.forEach(function (o) { c0.push(o); if (/[.!?]$/.test(o.k)) { cumle.push(c0); c0 = []; } }); if (c0.length) cumle.push(c0);
        cumle.forEach(function (cm) {
          var uz = cm.reduce(function (a, o) { return a + o.k.length + 1; }, 0), n = Math.max(1, Math.ceil(uz / (enKar || 40))), hedef = uz / n, parca = null, say = 0;
          cm.forEach(function (o, j) {
            if (!parca || (say + o.k.length / 2 > hedef && cm.length - j >= 2 && parca.kelimeler.length >= 2)) { parca = { bas: o.bas, son: o.son, kelimeler: [], metin: '' }; cikti.push(parca); say = 0; }
            parca.kelimeler.push(o); parca.metin += (parca.metin ? ' ' : '') + o.k; parca.son = o.son; say += o.k.length + 1;
          });
        });
      }
      bas += x.sure;
    });
    cikti.forEach(function (p, i) { var sonraki = cikti[i + 1]; p.goster = sonraki ? Math.min(sonraki.bas, p.son + .7) : p.son + .7; });
    return (ALTYAZI_ON[anahtar] = cikti);
  }
  function srtZaman(t) { var ms = Math.round(t * 1000), h2 = Math.floor(ms / 3600000), m2 = Math.floor(ms / 60000) % 60, s2 = Math.floor(ms / 1000) % 60; return ('0' + h2).slice(-2) + ':' + ('0' + m2).slice(-2) + ':' + ('0' + s2).slice(-2) + ',' + ('00' + ms % 1000).slice(-3); }
  function altyaziSRT(sahneler) { return altyaziParca(sahneler, 42).map(function (p, i) { return (i + 1) + '\n' + srtZaman(p.bas) + ' --> ' + srtZaman(p.goster) + '\n' + p.metin + '\n'; }).join('\n'); }
  function altyaziBant(w, h) { return Math.round(Math.min(w, h) * (h > w * 1.3 ? .2 : .17)); }
  /* altyazı şeridi: stilin en koyu ve en açık renkleri, konuşulan kelime vurgu renginde */
  function altyaziCiz(c, w, h, t, S, sahneler) {
    var P = S.palet.map(function (p) { return p[1]; }), T = S.tema || {}, band = altyaziBant(w, h), y0 = h - band, s = Math.min(w, h);
    var sirali = P.filter(function (x) { return /^#[0-9a-f]{6}/i.test(x); }).slice().sort(function (a, b) { return parlak(hexRgb(a)) - parlak(hexRgb(b)); });
    var koyu = sirali[0], acik = sirali[sirali.length - 1];
    if (kontrast(hexRgb(koyu), hexRgb(acik)) < 7) acik = parlak(hexRgb(koyu)) > .4 ? '#15120f' : '#fbf7ef';
    var vur = okunur(T.vurgu && /^#/.test(T.vurgu) ? T.vurgu : P[2], koyu, 4.5);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = koyu; c.fillRect(0, y0, w, band);
    c.fillStyle = vur; c.globalAlpha = .9; c.fillRect(0, y0, w, Math.max(2, s * .004)); c.globalAlpha = 1;
    var top = sureToplam(sahneler), tt = ((t % top) + top) % top, dik = h > w * 1.3, enKar = dik ? 30 : 46, L = altyaziParca(sahneler, enKar), p = null;
    for (var i = 0; i < L.length; i++) if (tt >= L[i].bas - .05 && tt < L[i].goster) { p = L[i]; break; }
    if (p) {
      var F = (FONTLAR[T.font] || FONTLAR.baslik), aile = F[1], fs = s * (dik ? .043 : .04) * (T.font === 'el' ? 1.3 : 1), mw = w - guvenli() * 2.4;
      c.font = '700 ' + fs + 'px ' + aile; c.textBaseline = 'middle';
      var satirlar = [[]], gen = 0, bosluk = c.measureText(' ').width;
      p.kelimeler.forEach(function (k) { var kw = c.measureText(k.k).width; if (satirlar[satirlar.length - 1].length && gen + bosluk + kw > mw) { satirlar.push([]); gen = 0; } satirlar[satirlar.length - 1].push({ k: k, w: kw }); gen += (gen ? bosluk : 0) + kw; });
      if (satirlar.length > 2) { var olc = 2 / satirlar.length; fs *= Math.max(.7, olc); }
      var ic0 = y0 + s * .012, ic1 = h - guvenli() * .78, lh = fs * 1.28;
      if (satirlar.length * lh > ic1 - ic0) { fs *= (ic1 - ic0) / (satirlar.length * lh); lh = fs * 1.28; }
      var ys = (ic0 + ic1) / 2 - (satirlar.length - 1) * lh / 2, gir = E(cl((tt - p.bas + .05) / .18));
      c.font = '700 ' + fs + 'px ' + aile; bosluk = c.measureText(' ').width;
      var simdiki = null; p.kelimeler.forEach(function (k) { if (tt >= k.bas) simdiki = k; }); if (simdiki && tt > simdiki.son + .3) simdiki = null;
      satirlar.forEach(function (sat, si) {
        var sw = sat.reduce(function (a, b, j) { return a + b.w + (j ? bosluk : 0); }, 0), x = w / 2 - sw / 2;
        sat.forEach(function (o) {
          var simdi = o.k === simdiki, gecti = tt >= o.k.bas;
          c.globalAlpha = gir * (gecti ? 1 : .5); c.fillStyle = simdi ? vur : acik; c.textAlign = 'left';
          c.fillText(o.k.k, x, ys + si * lh + (1 - gir) * fs * .3); x += o.w + bosluk;
        });
      });
    }
    c.restore();
  }
  function storyboard(c, w, h, t, S, sahneler, ayar) {
    if (ayar && ayar.altyazi) {
      var band = altyaziBant(w, h);
      CERCEVE = Math.min(w, h); c.save(); c.beginPath(); c.rect(0, 0, w, h - band); c.clip(); var r; try { r = storyboard(c, w, h - band, t, S, sahneler); } finally { c.restore(); CERCEVE = 0; }
      CW = w; CH = h; altyaziCiz(c, w, h, t, S, sahneler); return r;
    }
    var top = 0, i; sahneler.forEach(function (x) { top += x.sure; });
    if (!top) return -1;
    var tt = ((t % top) + top) % top, bas = 0;
    for (i = 0; i < sahneler.length; i++) { if (tt < bas + sahneler[i].sure) break; bas += sahneler[i].sure; }
    i = Math.min(i, sahneler.length - 1);
    var x = sahneler[i], lt = tt - bas, G = (S.tema && S.tema.gecis) || 'kaydir', GS = G === 'kes' ? 0 : .55;
    if (GS && lt < GS && i > 0) {
      /* kaydırma: iki çekim aynı anda ekranda, A çıkarken B girer (motorda hareket bulanıklığıyla süzülür) */
      var on = sahneler[i - 1], f = E(lt / GS), dik = G === 'yukari';
      c.save(); c.translate(dik ? 0 : -f * w, dik ? -f * h : 0); sahne(c, w, h, on.sure + lt, S, on.tur, on.tur === 'imza' ? on.imza : on); c.restore();
      c.save(); c.translate(dik ? 0 : (1 - f) * w, dik ? (1 - f) * h : 0); c.beginPath(); c.rect(0, 0, w, h); c.clip(); sahne(c, w, h, lt, S, x.tur, x.tur === 'imza' ? x.imza : x); c.restore();
    } else sahne(c, w, h, lt, S, x.tur, x.tur === 'imza' ? x.imza : x);
    return i;
  }
  function gecisteMi(t, S, sahneler) {
    var top = sureToplam(sahneler), tt = ((t % top) + top) % top, bas = 0, G = (S.tema && S.tema.gecis) || 'kaydir';
    if (G === 'kes') return false;
    for (var i = 0; i < sahneler.length; i++) { if (tt < bas + sahneler[i].sure) return i > 0 && tt - bas < .6; bas += sahneler[i].sure; }
    return false;
  }
  function sureToplam(sahneler) { var t = 0; sahneler.forEach(function (x) { t += x.sure; }); return t; }

  /* ============ katalog ============ */
  var STILLER = [
    { id: 'kolaj', rend: 'kolaj', ad: 'Kâğıt Kolaj', etiket: 'Sıcak', dongu: 10, ornek: 'Arılar balı nasıl yapar?',
      kisa: 'Elle kesilmiş, katman katman renkli karton.', iyi: 'Süreç anlatımı, aile içerikleri, samimi hikâyeler',
      palet: [['Kraft zemin', '#eadbbd', 'zemin, yaklaşık %45'], ['Kiremit', '#d4553a', 'ana parça'], ['Petrol', '#2c6e6b', 'karşı parça'], ['Hardal', '#e0a83a', 'küçük vurgular'], ['Mürekkep', '#2a2420', 'yazı ve gölge'], ['Krem', '#f7f0df', 'şerit ve kanat']],
      tema: { font: 'baslik', yazi: '#2a2420', vurgu: '#d4553a', soluk: '#6b5b4a', doku: 'kagit', isaret: 'altigen' },
      anahtar: ['süreç', 'nasıl', 'doğa', 'çocuk', 'aile', 'arı', 'hayvan', 'yemek', 'tarif', 'el yapımı', 'hikâye', 'bitki'],
      alan: '{"etiket": "en çok 28 karakter, konu sorusu", "basliklar": ["4 adımın her biri için en çok 34 karakterlik cümle"], "adimlar": ["4 adımın en çok 11 karakterlik adı"], "simgeler": ["isteğe bağlı: arı-çiçek-kovan yerine konunun 2-4 durağının simgesi (Lucide adı ya da Türkçe ad)"], "tasiyici": "isteğe bağlı: duraklar arasında taşınan şeyin simgesi"}',
      yazi: 'Yuvarlak hatlı, kalın bir başlık yazısı; etiketler küçük, koyu zemin üstünde hap biçiminde. Adımlar alttaki kâğıt şeritte.',
      hareket: ['Stop-motion hissi: hareket saniyede 12 kare adımlarla ilerler.', 'Parçalar kenardan kayarak gelir, yerine oturunca hafifçe sallanır.', 'Alttaki adım şeridi hikâyenin neresinde olduğunu gösterir.'],
      imza: ['Yırtık, lifli kenarlar', 'Katmanlar arası gölge', 'Kâğıt şeritte adım çizgisi', 'Stop-motion ritmi'],
      kacin: ['Parlak gradyanlar', 'Kusursuz vektör kenarlar', 'Akışkan kamera hareketi'] },
    { id: 'kinetik', rend: 'kinetik', ad: 'Kinetik Tipo', etiket: 'Düz', dongu: 8, ornek: 'Neden alışkanlıklarımızı bırakıyoruz?',
      kisa: 'İtalik giriş, ekranı dolduran kelime, sert ritim.', iyi: 'Alıntılar, manifestolar, kısa güçlü mesajlar',
      palet: [['Kömür', '#111216', 'zemin'], ['Kemik', '#f2efe8', 'kelimeler'], ['Turuncu', '#ff6a3d', 'ikinci zemin'], ['Duman', '#9a9ea8', 'giriş cümlesi ve sayaç']],
      tema: { font: 'baslik', yazi: '#f2efe8', vurgu: '#ff6a3d', soluk: '#9a9ea8', doku: 'yok', isaret: 'kare' },
      anahtar: ['motivasyon', 'alıntı', 'söz', 'manifesto', 'alışkanlık', 'neden', 'ilham', 'kişisel gelişim', 'verimlilik', 'mesaj', 'slogan'],
      alan: '{"etiket": "en çok 26 karakter, soru", "basliklar": ["4 kısa italik giriş, her biri en çok 26 karakter"], "adimlar": ["4 dev kelime, her biri en çok 12 karakter, girişi tamamlar"], "simgeler": ["isteğe bağlı: her dev kelimenin yanında çizilen 1-4 simge (sırayla)"]}',
      yazi: 'Küçük italik serif giriş cümlesi, ardından çok kalın grotesk dev kelime. Sayaç ve etiketler monospace.',
      hareket: ['İtalik giriş belirir, dev kelime maskeden yukarı kayarak gelir.', 'Zemin rengi her vurguda alttan silinerek değişir.', 'Ritim seslendirmeye kilitlenir: her vurgu bir kelime.'],
      imza: ['İtalik giriş + dev kelime', 'Renk değiştiren zemin', 'Maskeli kayma', 'Köşede sayaç'],
      kacin: ['İllüstrasyon', 'Aynı anda iki fikir', 'Yavaş solmalar'] },
    { id: 'mavikopya', rend: 'mavikopya', ad: 'Mavi Kopya', etiket: 'Teknik', dongu: 8, ornek: 'Espresso makinesi nasıl çalışır?',
      kisa: 'Teknik çizim, ölçü çizgileri, pafta kutusu.', iyi: 'Mühendislik, ürün anatomisi, mekanizmalar',
      palet: [['Mavi', '#123a6b', 'zemin'], ['Çizgi', '#e6f0ff', 'çizim ve yazı'], ['Soluk çizgi', '#5c82b8', 'ızgara ve ölçü'], ['Vurgu', '#ffd166', 'akış ve tarama']],
      tema: { font: 'baslik', yazi: '#e6f0ff', vurgu: '#ffd166', soluk: '#9fb9df', doku: 'izgara', isaret: 'kare' },
      anahtar: ['makine', 'motor', 'mekanizma', 'mühendislik', 'nasıl çalışır', 'cihaz', 'ürün', 'parça', 'tasarım', 'fizik', 'araba', 'kahve'],
      alan: '{"etiket": "en çok 14 karakter, kesit adı", "baslik": "en çok 40 karakter", "notlar": ["5 parça notu, her biri en çok 14 karakter", "...", "...", "...", "...", "üstteki ölçü, en çok 8 karakter"], "adimlar": ["pafta adı, en çok 20 karakter", "ölçek satırı, en çok 22 karakter"], "simgeler": ["isteğe bağlı: espresso makinesi yerine kesiti çizilecek ana nesnenin simgesi", "isteğe bağlı: detay dairesindeki parça simgesi"]}',
      yazi: 'Teknik monospace etiketler, büyük harf; başlıklar sade grotesk.',
      hareket: ['Çizim, plotter gibi soldan sağa taranarak ortaya çıkar.', 'Akışlar kesikli sarı çizgilerle hareket eder.', 'Ölçü ve notlar çizim bittikten sonra sırayla belirir.'],
      imza: ['Ölçü çizgileri', 'Kesit görünüş', 'Pafta kutusu', 'Tarayan plotter çizgisi'],
      kacin: ['Gölge ve doku', 'Dolgu renkler', 'Perspektif'] },
    { id: 'harita', rend: 'harita', ad: 'Eski Harita', etiket: 'Sıcak', dongu: 7, ornek: 'İpek Yolu nasıl işledi?',
      kisa: 'El çizimi rotalar, pusula ve kenar notları.', iyi: 'Yolculuk, tarih, tedarik zinciri, adım adım süreçler',
      palet: [['Parşömen', '#e9d8b2', 'zemin'], ['Sepya', '#5a4220', 'çizgi ve yazı'], ['Mühür kırmızısı', '#b0412a', 'rota ve işaret'], ['Deniz', '#7c9a8e', 'kara ve su alanları'], ['Altın', '#c79a3a', 'pusula iğnesi']],
      tema: { font: 'serif', yazi: '#5a4220', vurgu: '#b0412a', soluk: '#7a6440', doku: 'nokta', isaret: 'daire' },
      anahtar: ['tarih', 'yolculuk', 'rota', 'göç', 'ticaret', 'savaş', 'imparatorluk', 'keşif', 'harita', 'tedarik', 'lojistik', 'seyahat'],
      alan: '{"etiket": "en çok 28 karakter, Fig. satırı", "baslik": "en çok 26 karakter", "adimlar": ["5 durak adı, her biri en çok 10 karakter"], "notlar": ["el yazısı kenar notu, en çok 24 karakter"], "simgeler": ["isteğe bağlı: ilk 4 durağın damga simgesi"]}',
      yazi: 'Klasik serif; yer adları italik, başlık kalın. Kenar notları el yazısı.',
      hareket: ['Rotalar kesik çizgi olarak yavaşça çizilir.', 'Durak noktaları mühür gibi basılır, adı üstünde belirir.', 'El yazısı notlar ok ile ilgili yere bağlanır.'],
      imza: ['Noktalı ızgara zemin', 'Kesik çizgili rota', 'Pusula ve ölçek çubuğu', 'El yazısı kenar notu'],
      kacin: ['Modern düz ikonlar', 'Neon renkler', 'Hızlı kesmeler'] },
    { id: 'neon', rend: 'neon', ad: 'Neon Gece', etiket: 'Karanlık', dongu: 0, ornek: 'Fiber internet veriyi nasıl taşır?',
      kisa: 'Koyu zemin, parlayan çizgiler ve ışık izleri.', iyi: 'Teknoloji, veri, oyun, hızlı tanıtımlar',
      palet: [['Gece', '#070912', 'zemin'], ['Camgöbeği', '#49f0ff', 'çizgi ve etiket'], ['Pembe', '#ff3ea5', 'ışık ve vurgu'], ['Mor', '#7b5cff', 'zemin geçişi ve dolgu']],
      tema: { font: 'baslik', yazi: '#e9fbff', vurgu: '#ff3ea5', soluk: '#49f0ff', doku: 'izgara', isaret: 'daire' },
      anahtar: ['internet', 'teknoloji', 'yapay zeka', 'oyun', 'veri', 'ağ', 'siber', 'elektrik', 'ışık', 'kripto', 'uygulama', 'yazılım'],
      alan: '{"etiket": "en çok 16 karakter", "baslik": "en çok 44 karakter", "notlar": ["üstteki parça etiketi, en çok 16 karakter", "alttaki parça etiketi, en çok 12 karakter"], "simgeler": ["isteğe bağlı: ışığın sırayla uğradığı 1-4 istasyonun simgesi"]}',
      yazi: 'Kalın grotesk başlık, hafif ışık saçarak; etiketler ve veriler monospace.',
      hareket: ['Işık darbeleri yol boyunca koşar, arkasında iz bırakır.', 'Etiketler ince çizgilerle nesnelere bağlanır.', 'Geçiş: kısa parlama ve hafif renk kayması.'],
      imza: ['Parlayan çizgiler', 'İz bırakan ışık darbesi', 'İnce ızgara zemin', 'Neon çerçeveli etiket'],
      kacin: ['Açık zemin', 'Kalabalık metin', 'Pastel tonlar'] },
    { id: 'bauhaus', rend: 'bauhaus', ad: 'Bauhaus Blok', etiket: 'Düz', dongu: 7, ornek: 'Arz ve talep fiyatı nasıl belirler?',
      kisa: 'Daire, kare, üçgen; birincil renkler.', iyi: 'Kavram anlatımı, grafik, karşılaştırma',
      palet: [['Kâğıt', '#f3efe6', 'zemin'], ['Kırmızı', '#e23b32', 'birinci çizgi ve daire'], ['Mavi', '#1f3f8f', 'ikinci çizgi ve kare'], ['Sarı', '#f2b90f', 'sonuç'], ['Siyah', '#141414', 'eksen ve yazı']],
      tema: { font: 'baslik', yazi: '#141414', vurgu: '#e23b32', soluk: '#1f3f8f', doku: 'kare', isaret: 'daire' },
      anahtar: ['ekonomi', 'kavram', 'karşılaştırma', 'fark', 'denge', 'piyasa', 'fiyat', 'tasarım', 'sanat', 'mimari', 'sosyoloji', 'teori'],
      alan: '{"etiket": "en çok 18 karakter, küçük harf", "baslik": "en çok 30 karakter, küçük harf", "notlar": ["düşen çizginin adı (en çok 10)", "yükselen çizginin adı (en çok 10)", "kesişim noktasının adı (en çok 10)", "yatay eksen (en çok 10)", "dikey eksen (en çok 10)"], "simgeler": ["isteğe bağlı: düşen çizginin başındaki simge", "yükselen çizginin başındaki simge", "kesişim noktasındaki simge"]}',
      yazi: 'Geometrik grotesk, küçük harf; başlıklar tek ağırlıkta, sıkı aralıklı.',
      hareket: ['Çizgiler ve şekiller tek tek, kararlı biçimde kurulur.', 'Grafikler bile daire, kare ve üçgenle anlatılır.', 'Renkler üst üste binince çarpma ile karışır.'],
      imza: ['Daire, kare, üçgen üçlüsü', 'Birincil renkler', 'Kalın siyah eksen', 'Asimetrik denge'],
      kacin: ['Gradyan', 'Gölge', 'Süslü yazı'] },
    { id: 'suluboya', rend: 'suluboya', ad: 'Sulu Boya', etiket: 'Sıcak', dongu: 8, ornek: 'Fotosentez nasıl olur?',
      kisa: 'Yayılan boya lekeleri, mürekkep çizgi, el yazısı.', iyi: 'Doğa, biyoloji, çocuk içerikleri',
      palet: [['Kâğıt', '#fbf7ef', 'zemin'], ['Yaprak', '#6aa56b', 'ana leke'], ['Gök', '#7fb7d9', 'su ve hava'], ['Güneş', '#f2b84b', 'ışık'], ['Mürekkep', '#3b3a36', 'çizgi ve yazı']],
      tema: { font: 'el', yazi: '#3b3a36', vurgu: '#6aa56b', soluk: '#6f6c63', doku: 'leke', isaret: 'daire' },
      anahtar: ['doğa', 'biyoloji', 'bitki', 'hayvan', 'çevre', 'iklim', 'su', 'beden', 'sağlık', 'çocuk', 'masal', 'mevsim'],
      alan: '{"etiket": "en çok 16 karakter", "baslik": "en çok 32 karakter", "notlar": ["sağ üstten gelen girdi, en çok 10", "sol alttan gelen girdi, en çok 10", "soldan gelen girdi, en çok 10", "sağ alta giden çıktı, en çok 14"], "simgeler": ["isteğe bağlı: yaprak yerine okların yöneldiği ana nesnenin simgesi", "isteğe bağlı: sağ üstteki kaynak simgesi"]}',
      yazi: 'El yazısı başlık ve notlar; çizgiler ince mürekkep kalem.',
      hareket: ['Boya lekeleri kâğıtta yayılarak büyür, kenarları koyulaşır.', 'Mürekkep çizgisi lekenin üstünden kalemle çizilir.', 'Oklar el çizimi, ucunda kısa not.'],
      imza: ['Kenarı koyulaşan leke', 'Leke üstünde mürekkep çizgi', 'El yazısı notlar', 'Kâğıt dokusu'],
      kacin: ['Keskin vektör dolgular', 'Neon renkler', 'Hızlı kesmeler'] },
    { id: 'izometrik', rend: 'izometrik', ad: 'İzometrik Maket', etiket: 'Teknik', dongu: 10, ornek: 'Bir web sitesi nasıl açılır?',
      kisa: 'Yükselen bloklar, etiket çipleri, gezen paketler.', iyi: 'Sistemler, altyapı, iş akışları',
      palet: [['Petrol', '#17282d', 'zemin'], ['Kum', '#f6b26b', 'üst yüzler'], ['Bakır', '#d98a3d', 'sol yüzler'], ['Kahve', '#b86d2b', 'sağ yüzler'], ['Su', '#5fd3c4', 'paket, yol ve vurgu']],
      tema: { font: 'baslik', yazi: '#f4efe6', vurgu: '#5fd3c4', soluk: '#f6b26b', doku: 'izgara', isaret: 'kare' },
      anahtar: ['sistem', 'altyapı', 'sunucu', 'ağ', 'iş akışı', 'süreç', 'şirket', 'organizasyon', 'web', 'bulut', 'fabrika', 'lojistik'],
      alan: '{"etiket": "en çok 20 karakter", "basliklar": ["4 adım cümlesi, her biri en çok 30 karakter"], "adimlar": ["4 adım adı, her biri en çok 6 karakter"], "notlar": ["3 blok adı, her biri en çok 10 karakter (birinci bloktan ikinciye, sonra üçüncüye gidilir)"], "simgeler": ["isteğe bağlı: 3 bloğun üstündeki simge"]}',
      yazi: 'Kalın grotesk başlık; nesne adları açık renk hap biçimli çiplerde, monospace.',
      hareket: ['Bloklar yerden yükselir, etiket çipleri üstlerinde belirir.', 'Veri paketi bloklar arasında kavis çizerek gider.', 'Altta adım çizgisi hikâyenin neresinde olduğunu gösterir.'],
      imza: ['30° izometrik açı', 'Üç tonlu yüz gölgesi', 'Etiket çipleri', 'Parlayan paket'],
      kacin: ['Perspektif bozulması', 'Gerçekçi doku', 'Kalabalık etiket'] },
    { id: 'risograf', rend: 'risograf', ad: 'Risograf', etiket: 'Sıcak', dongu: 0, ornek: 'Mahalle festivali tanıtımı',
      kisa: 'İki mürekkep, yarım ton, kaymış baskı.', iyi: 'Etkinlik, sanat, bağımsız markalar',
      palet: [['Krem', '#f4ecdc', 'kâğıt'], ['Floresan pembe', '#ff4fa3', 'birinci mürekkep'], ['Turkuaz', '#00a0a8', 'ikinci mürekkep'], ['Mürekkep', '#23202a', 'yazı']],
      tema: { font: 'baslik', yazi: '#23202a', vurgu: '#ff4fa3', soluk: '#00a0a8', doku: 'yarimton', isaret: 'daire' },
      anahtar: ['etkinlik', 'festival', 'konser', 'sergi', 'tanıtım', 'duyuru', 'marka', 'kafe', 'müzik', 'sanat', 'kampanya', 'davet'],
      alan: '{"baslik": "iki kelimelik afiş başlığı, toplam en çok 22 karakter", "etiket": "tarih ya da kısa bilgi, en çok 18 karakter", "notlar": ["alt satır, en çok 32 karakter"], "simgeler": ["isteğe bağlı: güneş yerine afişin ana simgesi"]}',
      yazi: 'Çok kalın grotesk, büyük harf; afiş gibi sola yaslı, tarih ikinci mürekkeple.',
      hareket: ['İki mürekkep katmanı ayrı ayrı nefes alır, hizası hafifçe kayar.', 'Yarım ton noktalar büyüyüp küçülerek şekil kurar.', 'Geçiş: yeni renk ayrı bir baskı geçişi gibi üstten basılır.'],
      imza: ['Yarım ton nokta deseni', 'Hizası kaymış iki renk', 'Çarpmayla oluşan üçüncü renk', 'Afiş tipografisi'],
      kacin: ['İkiden fazla mürekkep', 'Keskin dijital gölge', 'Fotoğraf'] },
    { id: 'tahta', rend: 'tahta', ad: 'Kara Tahta', etiket: 'Karanlık', dongu: 8, ornek: 'Pisagor teoremi nedir?',
      kisa: 'Tebeşirle çizilen şekiller, el yazısı formüller.', iyi: 'Matematik, fen, ders anlatımları',
      palet: [['Tahta', '#1f3a32', 'zemin'], ['Tebeşir', '#f1efe6', 'çizgi ve yazı'], ['Sarı tebeşir', '#f4d35e', 'sonuç ve vurgu'], ['Pembe tebeşir', '#f28fad', 'bilinmeyen'], ['Silgi izi', '#2c4a41', 'doku']],
      tema: { font: 'el', yazi: '#f1efe6', vurgu: '#f4d35e', soluk: '#f28fad', doku: 'tebesir', isaret: 'tire' },
      anahtar: ['matematik', 'formül', 'denklem', 'geometri', 'fizik', 'kimya', 'ders', 'sınav', 'teorem', 'hesap', 'okul', 'öğrenci'],
      alan: '{"baslik": "en çok 24 karakter", "adimlar": ["dikey kenar etiketi (en çok 8)", "yatay kenar etiketi (en çok 8)", "bilinmeyen (en çok 8)", "sonuç (en çok 8)"], "notlar": ["formül satırı (en çok 16)", "ara adım (en çok 16)", "sonuç (en çok 12)"], "simgeler": ["isteğe bağlı: üçgen yerine tahtaya çizilecek ana şekil", "isteğe bağlı: yanındaki küçük simge"]}',
      yazi: 'El yazısı; formüller büyük, notlar küçük. Her şey elle yazılıyormuş gibi harf harf belirir.',
      hareket: ['Çizgiler tebeşir gibi pürüzlü, birkaç geçişle çizilir.', 'Formüller harf harf yazılır; sonuç sarıyla daire içine alınır.', 'Geçiş: tahta silinir, silgi izi kalır.'],
      imza: ['Pürüzlü tebeşir çizgisi', 'Silgi izleri', 'Daire içine alınan sonuç', 'El yazısı formül'],
      kacin: ['Düz dijital çizgiler', 'Parlak renkler', 'Fotoğraf'] },
    { id: 'terminal', rend: 'terminal', ad: 'Terminal', etiket: 'Teknik', dongu: 8, ornek: 'Git branch nedir?',
      kisa: 'Fosfor yeşili satırlar, yanıp sönen imleç.', iyi: 'Kod, geliştirici ipuçları, teknik özetler',
      palet: [['Siyah', '#060a07', 'ekran'], ['Fosfor', '#7cff8a', 'metin'], ['Koyu yeşil', '#2c5a33', 'pencere çubuğu'], ['Kehribar', '#ffcf6a', 'komut ve grafik']],
      tema: { font: 'mono', yazi: '#7cff8a', vurgu: '#ffcf6a', soluk: '#4fae5c', doku: 'tarama', isaret: 'yildiz' },
      anahtar: ['kod', 'git', 'programlama', 'yazılım', 'terminal', 'komut', 'linux', 'python', 'javascript', 'geliştirici', 'api', 'hata'],
      alan: '{"etiket": "pencere başlığı, en çok 24 karakter", "baslik": "komut, en çok 30 karakter, $ olmadan", "notlar": ["7 çıktı satırı, her biri en çok 30 karakter; açıklama satırları # ile başlar"], "simgeler": ["isteğe bağlı: çıktının yanında ASCII sanatı olarak basılan simge (birden çoksa 8 saniyede bir değişir)"]}',
      yazi: 'Yalnızca monospace; tek boyut, geniş satır aralığı. Vurgu için renk kullanılır, kalınlık değil.',
      hareket: ['Metin harf harf yazılır, imleç yanıp söner.', 'Grafik karakterleri (*, |, /) kehribar renkte çizilir.', 'Geçiş: ekran temizlenir, yeni komut satırı gelir.'],
      imza: ['Yanıp sönen imleç', 'Tarama çizgileri', 'Köşe kararması', 'ASCII grafik'],
      kacin: ['Çok renkli sözdizimi', 'Fotoğraf ve ikon', 'Uzun paragraflar'] },
    { id: 'veri', rend: 'veri', ad: 'Veri Hikâyesi', etiket: 'Veri', dongu: 6, ornek: 'Türkiye\'de e-ticaret nasıl büyüdü?',
      kisa: 'Büyüyen çubuklar, sayan rakamlar.', iyi: 'Raporlar, büyüme hikâyeleri, istatistik',
      palet: [['Lacivert', '#0e1a2b', 'zemin'], ['Gök', '#4cc3ff', 'çubuklar'], ['Altın', '#ffcf4a', 'öne çıkan değer'], ['Kar', '#e8eef6', 'çizgi ve büyük sayı'], ['Sis', '#7f8ea3', 'eksen ve notlar']],
      tema: { font: 'baslik', yazi: '#e8eef6', vurgu: '#ffcf4a', soluk: '#7f8ea3', doku: 'yok', isaret: 'kare' },
      anahtar: ['veri', 'istatistik', 'rapor', 'büyüme', 'oran', 'yüzde', 'anket', 'pazar', 'satış', 'nüfus', 'ekonomi', 'finans'],
      alan: '{"baslik": "en çok 40 karakter", "sayi": "öne çıkan değer, örn. %86 ya da 3,2 milyon (en çok 10 karakter)", "adimlar": ["6 dönem etiketi, her biri en çok 5 karakter"], "notlar": ["kaynak notu, en çok 28 karakter"], "degerler": ["isteğe bağlı: 6 dönemin gerçek sayısal değeri"]}',
      yazi: 'Sıkı grotesk büyük rakamlar; eksen ve notlar küçük monospace.',
      hareket: ['Çubuklar sırayla büyür, çizgi grafiği üstten çizilir.', 'Büyük sayı sıfırdan sayarak hedefe ulaşır.', 'Her sahnede tek sayı öne çıkar, diğerleri soluklaşır.'],
      imza: ['Sayan büyük rakam', 'Vurgulanan son çubuk', 'Dönem etiketleri', 'Köşede kaynak notu'],
      kacin: ['3B grafik', 'Çok dilimli pasta', 'Ölçeksiz çizim'] }
  ];

  /* ============ sanat yönetimi, hareket sözlüğü, kamera, ses ============ */
  STILLER.push({ id: 'studyo', rend: 'studyo', ad: 'Stüdyo 3B', etiket: '3B', dongu: 8, ornek: 'Bir girişim nasıl büyür?',
    kisa: 'Gerçek ışıklı 3B stüdyo, yumuşak gölgeler, dar mercek.', iyi: 'Ürün, büyüme, karşılaştırma, premium tanıtımlar',
    palet: [['Stüdyo', '#ece6dc', 'zemin ve ortam'], ['Mercan', '#e8604c', 'birinci nesne'], ['Deniz', '#2a9d8f', 'ikinci nesne'], ['Safran', '#e9c46a', 'üçüncü nesne'], ['Mürekkep', '#22252b', 'yazı ve jeton'], ['Kaide', '#f6f2ea', 'kaide']],
    tema: { font: 'baslik', yazi: '#22252b', vurgu: '#e8604c', soluk: '#5f6670', doku: 'yok', isaret: 'daire' },
    anahtar: ['büyüme', 'girişim', 'ürün', 'şirket', 'başarı', 'karşılaştırma', 'adım', 'strateji', 'pazarlama', 'satış', 'marka', 'yatırım'],
    alan: '{"etiket": "en çok 24 karakter", "baslik": "en çok 40 karakter", "adimlar": ["3 nesne adı, her biri en çok 10 karakter"], "notlar": ["3 değer, her biri en çok 6 karakter (örn. %20, 3x, 1 ay)"], "simgeler": ["isteğe bağlı: 3 sütunun üstündeki simge"]}',
    yazi: 'Kalın grotesk başlık; değerler nesnelerin üstünde büyük, adlar altında küçük monospace.',
    hareket: ['Nesneler yay gibi esneyerek yükselir.', 'Parlak jeton nesneden nesneye zıplar, gölgesi temas anında sıkışır.', 'Kamera dar açıyla yavaşça döner ve yaklaşır.'],
    imza: ['Gerçek yumuşak gölgeler', 'Yuvarlatılmış parlak plastik', 'Dar açılı mercek', 'Kenar ışığı'],
    kacin: ['Gri varsayılan malzeme', 'Sebepsiz dönen logo', 'Bloom ve mercek parlaması'] });

  var EK = {
    kolaj: { tema: { kamera: 'itme', gecis: 'yukari', isik: { x: .2, y: .1, guc: .14, vin: .22 }, gren: 7, muzik: { bpm: 92, kok: 60, mod: 'major', calgi: 'marimba' } },
      yon: 'Masa üstünde, sol üstten ışık alan bir karton dünya. Her parça elle kesilmiş gibi hafif yamuk; katmanlar arasında yumuşak gölge var. Zemin kraft kâğıdı, üstünde lif dokusu. Renkler basılı karton gibi düz ama ışık yönlü.',
      sozluk: ['Kayarak giriş: parça kadraj dışından kayar, yerinde iki kare sallanıp durur.', 'Katlanma: parça ortadan katlanıp yeni yüzünü gösterir.', 'Üst üste kapanma: yeni katman eskinin üstüne serilir, eski altta gölge olarak kalır.', 'Şerit ilerlemesi: alttaki kâğıt şeritte adım noktası dolar.'],
      ses: 'Kâğıt hışırtısı, makas, yumuşak tahta vuruşu; müzikte marimba ve hafif el çırpma.' },
    kinetik: { tema: { kamera: 'sabit', gecis: 'kes', isik: { x: .3, y: .2, guc: .05, vin: .14 }, gren: 4, muzik: { bpm: 118, kok: 57, mod: 'minor', calgi: 'nabiz' } },
      yon: 'Tipografinin kendisi sahne. Kömür ve turuncu iki zemin arasında sert geçişler; kelimeler kadrajı kenardan kenara doldurur. Süs yok; ritim boşluktan ve ölçek zıtlığından gelir.',
      sozluk: ['Maskeden çıkış: kelime görünmez bir çizginin altından yukarı kayar.', 'Zemin silme: yeni renk alttan süpürür, kelime tam o anda gelir.', 'Ölçek vuruşu: vurgulanan kelime bir kare büyük gelip oturur.', 'Bağlam + yumruk: önce küçük italik giriş, sonra dev kelime.'],
      ses: 'Kuru tık ve kick vuruşları kelimelere kilitli; müzikte nabız gibi bas ve kesik synth.' },
    mavikopya: { tema: { kamera: 'kayma', gecis: 'kaydir', isik: { x: .3, y: 0, guc: .12, vin: .3 }, gren: 6, muzik: { bpm: 84, kok: 55, mod: 'minor', calgi: 'pad' } },
      yon: 'Mühendislik paftası: lacivert zemin, beyaz çizgi, ince ızgara. Çizim o an bir plotter tarafından çiziliyor gibi ortaya çıkar. Sarı yalnızca akışlar ve tarama çizgisi için.',
      sozluk: ['Plotter taraması: dikey sarı çizgi soldan sağa geçer, arkasında çizim kalır.', 'Patlatılmış görünüş: parçalar eksen boyunca ayrılır, ölçülerle etiketlenir.', 'Akış: kesikli sarı çizgi boru içinde ilerler.', 'Ölçü belirmesi: ok uçları önce, sayı sonra gelir.'],
      ses: 'Kalem cızırtısı, plotter motoru, ince mekanik tık; müzikte düşük, sabit bir pad.' },
    harita: { tema: { kamera: 'kayma', gecis: 'kaydir', isik: { x: .15, y: .1, guc: .16, vin: .35 }, gren: 9, muzik: { bpm: 76, kok: 62, mod: 'dorian', calgi: 'pluck' } },
      yon: 'Eski bir seyahat defterinin sayfası: parşömen, mürekkep, solmuş renk. Kamera haritanın üstünde yavaşça kayar; rota çizildikçe yer adları mühür gibi basılır.',
      sozluk: ['Rota çizimi: kesikli çizgi uçtaki noktayı izleyerek ilerler.', 'Mühür basma: durak noktası bir kare büyük gelip oturur.', 'Kenar notu: el yazısı not ve ok sonradan eklenir.', 'Pusula salınımı: iğne hafifçe titreyip kuzeye döner.'],
      ses: 'Dolma kalem, kâğıt çevirme, mühür vuruşu; müzikte telli çalgı ve uzun bir drone.' },
    neon: { tema: { kamera: 'itme', gecis: 'kaydir', isik: { x: .5, y: .62, guc: .1, vin: .4 }, gren: 8, muzik: { bpm: 110, kok: 52, mod: 'minor', calgi: 'synth' } },
      yon: 'Gece; ışığın kendisi bilgi taşır. Zemin koyu ve hafif mor geçişli; her çizgi kendi ışığını yayar. Işık darbeleri yol boyunca koşar ve arkasında sönen bir iz bırakır.',
      sozluk: ['Işık koşusu: parlak baş, sönen kuyruk.', 'Yanma: çizgi bir uçtan diğerine yanarak belirir.', 'Titreşim: önemli anda tek bir kısa parlama.', 'Etiket bağlama: ince çizgi nesneden etikete uzanır.'],
      ses: 'Elektrik vızıltısı, yükselen sweep, kısa zap; müzikte arpejli synth ve derin bas.' },
    bauhaus: { tema: { kamera: 'itme', gecis: 'kaydir', isik: { x: .2, y: .1, guc: .08, vin: .16 }, gren: 5, muzik: { bpm: 100, kok: 60, mod: 'major', calgi: 'piyano' } },
      yon: 'Basılı afiş düzlüğü: kâğıt zemin, birincil renkler, kalın siyah çizgiler. Fikirler bile geometriyle anlatılır; grafikler daire, kare ve üçgenden kurulur.',
      sozluk: ['Kurulma: çizgi bir noktadan uzar, şekil yerine kararlı oturur.', 'Çarpma karışımı: renkler üst üste gelince üçüncü renk doğar.', 'Dönüş: kare 45° döner ve elmas olur.', 'Denge noktası: iki çizginin kesiştiği yerde sarı daire büyür.'],
      ses: 'Tahta blok, kuru piyano notası, kâğıt kesme; müzikte yürüyen piyano ve kontrbas.' },
    suluboya: { tema: { kamera: 'itme', gecis: 'yukari', isik: { x: .78, y: .08, guc: .12, vin: .2 }, gren: 8, muzik: { bpm: 72, kok: 64, mod: 'major', calgi: 'piyano' } },
      yon: 'Islak kâğıt üstünde boya: lekeler yayılır, kenarları koyulaşır, renkler birbirine geçer. Mürekkep kalem lekelerin üstünden ayrıntıyı çizer. El yazısı notlar defter sıcaklığı verir.',
      sozluk: ['Yayılma: leke küçük başlar, düzensiz kenarla büyür.', 'Kalem çizgisi: mürekkep çizgi yavaşça izlenir.', 'Ok ve not: el çizimi okun ucunda kısa not.', 'Renk geçişi: iki leke birleşince karışım görünür.'],
      ses: 'Fırça, su damlası, kalem sürtünmesi; müzikte yumuşak piyano ve ince tınılar.' },
    izometrik: { tema: { kamera: 'itme', gecis: 'kaydir', isik: { x: .3, y: .1, guc: .12, vin: .3 }, gren: 6, muzik: { bpm: 96, kok: 57, mod: 'major', calgi: 'pluck' } },
      yon: 'Küçük bir maket dünya: 30° izometrik açı, üç tonlu yüz gölgesi, koyu petrol zemin. Bloklar yükselir, aralarında parlayan veri paketleri dolaşır.',
      sozluk: ['Yükselme: blok yerden büyür, hafif esneyip oturur.', 'Paket yolculuğu: parlak nokta kavis çizerek bloklar arasında gider.', 'Etiket çipi: blok tamamlanınca üstünde açılır.', 'Adım çizgisi: alttaki çizgi ilerledikçe sahne değişir.'],
      ses: 'Mekanik oturma sesi, kısa bip, akış vınlaması; müzikte pluck arpej ve hafif nabız.' },
    risograf: { tema: { kamera: 'kayma', gecis: 'yukari', isik: { x: .2, y: .1, guc: .08, vin: .2 }, gren: 12, muzik: { bpm: 104, kok: 62, mod: 'mikso', calgi: 'marimba' } },
      yon: 'İki mürekkepli baskı atölyesi: krem kâğıt, floresan pembe ve turkuaz. Renkler üst üste binince üçüncü renk doğar; hiza biraz kaymış, doku bilerek kusurlu.',
      sozluk: ['Baskı geçişi: yeni renk ikinci bir baskı gibi üstten basılır.', 'Nokta nefesi: yarım ton noktalar büyüyüp küçülür.', 'Kayık hiza: iki katman ayrı ayrı salınır.', 'Afiş düzeni: başlık sola yaslı, büyük ve sıkışık.'],
      ses: 'Baskı makinesi ritmi, kâğıt çekme, merdane; müzikte neşeli marimba ve tef.' },
    tahta: { tema: { kamera: 'itme', gecis: 'kaydir', isik: { x: .3, y: .2, guc: .1, vin: .3 }, gren: 10, muzik: { bpm: 80, kok: 60, mod: 'major', calgi: 'piyano' } },
      yon: 'Sınıfın kara tahtası: koyu yeşil, silgi izleri, pürüzlü tebeşir. Her şey o an elle yazılıyor; sonuç sarı tebeşirle daire içine alınır.',
      sozluk: ['Tebeşir çizgisi: birkaç geçişli, pürüzlü çizgi uçtan uca ilerler.', 'Harf harf yazım: formül soldan sağa yazılır.', 'Daire içine alma: sonuç sarıyla çevrelenir.', 'Silme: tahta silinir, silgi izi kalır.'],
      ses: 'Tebeşir sürtünmesi, tahtaya tık, silgi; müzikte hafif piyano.' },
    terminal: { tema: { kamera: 'sabit', gecis: 'kes', isik: { x: .5, y: .5, guc: .05, vin: .35 }, gren: 10, muzik: { bpm: 90, kok: 50, mod: 'minor', calgi: 'synth' } },
      yon: 'Eski bir fosfor ekranı: siyah zemin, yeşil satırlar, tarama çizgileri ve köşelerde kararma. Bilgi komut ve çıktı ritmiyle akar.',
      sozluk: ['Yazım: karakterler sabit hızda belirir, imleç önden gider.', 'Çıktı akışı: satırlar alt alta dolar.', 'ASCII grafik: dallar ve çubuklar karakterlerle çizilir.', 'Temizleme: ekran bir anda boşalır, yeni komut gelir.'],
      ses: 'Klavye tıkırtısı, kısa sistem bip, CRT vızıltısı; müzikte düşük synth.' },
    veri: { tema: { kamera: 'itme', gecis: 'kaydir', isik: { x: .5, y: 0, guc: .1, vin: .3 }, gren: 6, muzik: { bpm: 98, kok: 55, mod: 'major', calgi: 'pluck' } },
      yon: 'Gece mavisi bir veri stüdyosu: grafikler sahnenin nesnesi. Her sahnede tek bir sayı öne çıkar; geri kalan soluklaşır. Kaynak notu köşede küçük ama okunur.',
      sozluk: ['Çubuk büyümesi: çubuklar sırayla, hafif esneyerek büyür.', 'Çizgi çizimi: çizgi grafiği soldan sağa çizilir, uç noktası parlar.', 'Sayaç: büyük sayı sıfırdan hedefe sayar.', 'Vurgu: öne çıkan değer altına geçer, diğerleri solar.'],
      ses: 'Yumuşak tık, yükselen ton, onay çanı; müzikte pluck arpej ve hafif davul.' },
    studyo: { tema: { kamera: 'sabit', gecis: 'kaydir', isik: { x: .25, y: .1, guc: .06, vin: .2 }, gren: 5, muzik: { bpm: 96, kok: 60, mod: 'major', calgi: 'pad' } },
      yon: 'Gerçek ışıklı bir 3B stüdyo: açık sıcak gri zemin, yumuşak ana ışık, kenar ışığı ve temas gölgeleri. Nesneler yuvarlatılmış kenarlı, hafif parlak plastik; kamera dar açılı bir mercekle yavaşça döner.',
      sozluk: ['Yükselme: sütun yay gibi esneyerek büyür ve yerine oturur.', 'Jeton: parlak küre sütundan sütuna zıplar, temas anında gölgesi sıkışır.', 'Dolly: kamera yavaşça yaklaşır ve yana kayar; paralaks derinlik verir.', 'Etiket: sütun tamamlanınca değeri üstünde belirir.'],
      ses: 'Yumuşak plastik vuruş, süzülme, temiz onay tınısı; müzikte sıcak pad ve hafif perküsyon.' }
  };
  STILLER.forEach(function (S) {
    var e = EK[S.id]; if (!e) return;
    Object.keys(e.tema).forEach(function (k) { S.tema[k] = e.tema[k]; });
    S.yon = e.yon; S.sozluk = e.sozluk; S.sesPalet = e.ses;
  });


  /* akış ve karşılaştırma sahnelerinin işleme biçimi ve konuya uygun varsayılanları */
  var EK2 = {
    kolaj: { isleme: 'kesik', akisBaslik: 'Bal kavanoza nasıl gelir?', akis: [['Çiçek', 'cicek', 'nektar'], ['Arı', 'ari', 'taşır'], ['Kovan', 'ev', '35 °C'], ['Bal', 'damla', 'olgun']], karsiBaslik: 'Bal mı, şeker mi?', karsi: [['Bal', 'damla', ['Doğal enzimler', 'Yavaş yükselir']], ['Şeker', 'kumsaati', ['İşlenmiş', 'Hızlı yükselir']]] },
    kinetik: { isleme: 'tipo', akisBaslik: 'Alışkanlık döngüsü', akis: [['İşaret', 'goz'], ['İstek', 'kalp'], ['Davranış', 'simsek'], ['Ödül', 'yildiz']], karsiBaslik: 'Hangisi kalıcı?', karsi: [['İrade', 'simsek', ['Çabuk tükenir', 'Güne bağlı']], ['Sistem', 'disli', ['Kendi döner', 'Her gün aynı']]] },
    mavikopya: { isleme: 'cizgi', akisBaslik: 'Suyun makinedeki yolu', akis: [['Hazne', 'damla', 'soğuk'], ['Kazan', 'alev', '93 °C'], ['Pompa', 'disli', '9 bar'], ['Fincan', 'fincan', '36 g']], karsiBaslik: 'Espresso mu, filtre mi?', karsi: [['Espresso', 'disli', ['9 bar basınç', '25 saniye']], ['Filtre', 'damla', ['Yer çekimi', '4 dakika']]] },
    harita: { isleme: 'harita', akisBaslik: 'Bir ipek topunun yolculuğu', akis: [['Çin', 'agac', 'üretim'], ['Kervan', 'kamyon', 'aylar'], ['Han', 'ev', 'mola'], ['Pazar', 'para', 'satış']], karsiBaslik: 'Kara yolu mu, deniz mi?', karsi: [['Kara', 'kamyon', ['Güvenli hanlar', 'Çok yavaş']], ['Deniz', 'balik', ['Daha çok yük', 'Fırtına riski']]] },
    neon: { isleme: 'neon', akisBaslik: 'Bir mesajın yolculuğu', akis: [['Telefon', 'telefon'], ['Kablo', 'simsek', 'ışık'], ['Sunucu', 'sunucu'], ['Alıcı', 'mesaj']], karsiBaslik: 'Bakır mı, fiber mi?', karsi: [['Bakır', 'miknatis', ['Elektrik sinyali', 'Mesafede zayıflar']], ['Fiber', 'simsek', ['Işık sinyali', 'Uzak mesafede güçlü']]] },
    bauhaus: { isleme: 'duz', akisBaslik: 'fiyat nasıl oluşur?', akis: [['üretici', 'fabrika'], ['arz', 'sepet'], ['pazar', 'terazi'], ['fiyat', 'para']], karsiBaslik: 'kıtlık mı, bolluk mu?', karsi: [['kıtlık', 'kumsaati', ['talep yüksek', 'fiyat artar']], ['bolluk', 'sepet', ['arz yüksek', 'fiyat düşer']]] },
    suluboya: { isleme: 'leke', akisBaslik: 'Yaprağın içinde ne olur?', akis: [['Işık', 'gunes'], ['Su', 'damla'], ['Yaprak', 'yaprak', 'klorofil'], ['Şeker', 'cicek', '+ oksijen']], karsiBaslik: 'Gündüz mü, gece mi?', karsi: [['Gündüz', 'gunes', ['Fotosentez yapar', 'Oksijen verir']], ['Gece', 'yildiz', ['Yalnızca solur', 'Şeker harcar']]] },
    izometrik: { isleme: 'iso', akisBaslik: 'Adresten sayfaya', akis: [['Tarayıcı', 'telefon'], ['DNS', 'dunya', 'adres'], ['Sunucu', 'sunucu'], ['Sayfa', 'dosya']], karsiBaslik: 'Önbellek mi, sunucu mu?', karsi: [['Önbellek', 'kilit', ['Anında gelir', 'Eski olabilir']], ['Sunucu', 'sunucu', ['Her zaman güncel', 'Biraz bekletir']]] },
    risograf: { isleme: 'yarimton', akisBaslik: 'Festival günü', akis: [['Kapılar', 'ev', '10:00'], ['Atölye', 'disli', '13:00'], ['Yemek', 'fincan', '17:00'], ['Konser', 'yildiz', '20:00']], karsiBaslik: 'Gündüz mü, gece mi?', karsi: [['Gündüz', 'gunes', ['Atölyeler', 'Çocuk alanı']], ['Gece', 'yildiz', ['Konserler', 'Işık gösterisi']]] },
    tahta: { isleme: 'tebesir', akisBaslik: 'Bir problemi çözme adımları', akis: [['Oku', 'kitap'], ['Çiz', 'dosya'], ['Formül', 'terazi'], ['Sonuç', 'hedef']], karsiBaslik: 'Ezber mi, anlamak mı?', karsi: [['Ezber', 'kitap', ['Çabuk unutulur', 'Tek soruya yeter']], ['Anlamak', 'beyin', ['Kalıcıdır', 'Her soruya uyar']]] },
    terminal: { isleme: 'ascii', akisBaslik: 'Bir özelliğin yolu', akis: [['dal aç', 'anahtar', 'git switch -c'], ['kod yaz', 'dosya', 'commit'], ['incele', 'goz', 'pull request'], ['birleştir', 'disli', 'merge']], karsiBaslik: 'merge mi, rebase mi?', karsi: [['merge', 'disli', ['Geçmişi korur', 'Birleşme izi kalır']], ['rebase', 'ok', ['Düz geçmiş', 'Geçmişi yeniden yazar']]] },
    veri: { isleme: 'duz', akisBaslik: 'Bir siparişin yolu', akis: [['Arama', 'goz'], ['Sepet', 'sepet'], ['Ödeme', 'para'], ['Kargo', 'kamyon']], karsiBaslik: 'Mağaza mı, internet mi?', karsi: [['Mağaza', 'ev', ['Hemen al', 'Dene ve gör']], ['İnternet', 'telefon', ['7/24 açık', 'Kapına gelir']]] },
    studyo: { isleme: 'yumusak', akisBaslik: 'Fikirden pazara', akis: [['Fikir', 'ampul'], ['Deneme', 'disli', '10 kişi'], ['Ürün', 'kalkan', '1000+'], ['Büyüme', 'grafik']], karsiBaslik: 'Hızlı mı, kusursuz mu?', karsi: [['Hızlı', 'simsek', ['Erken geri bildirim', 'Hata payı yüksek']], ['Kusursuz', 'hedef', ['Cilalı ilk izlenim', 'Geç pazara çıkar']]] }
  };
  STILLER.forEach(function (S) {
    var e = EK2[S.id]; if (!e) return;
    S.tema.isleme = e.isleme; S.akisBaslik = e.akisBaslik; S.karsiBaslik = e.karsiBaslik;
    S.akisOrnek = e.akis.map(function (x) { return { ad: x[0], simge: x[1], not: x[2] || '' }; });
    S.karsiOrnek = { sol: { ad: e.karsi[0][0], simge: e.karsi[0][1], maddeler: e.karsi[0][2] }, sag: { ad: e.karsi[1][0], simge: e.karsi[1][1], maddeler: e.karsi[1][2] } };
  });
  var AKIS_ALAN = '{"etiket": "en çok 24 karakter", "baslik": "en çok 36 karakter", "dugumler": [{"ad": "en çok 12 karakter", "simge": "simge listesinden biri", "renk": "isteğe bağlı anlamsal renk", "not": "isteğe bağlı, en çok 10 karakter"}]} (2-5 düğüm)';
  var KARSI_ALAN = '{"etiket": "en çok 24 karakter", "baslik": "en çok 36 karakter", "sol": {"ad": "en çok 12 karakter", "simge": "simge listesinden biri", "renk": "isteğe bağlı anlamsal renk", "maddeler": ["en çok 3 madde, her biri en çok 22 karakter"]}, "sag": {aynı biçim}}';
  /* ============ USTA İLKELER: bütün promptların ortak çekirdeği ============ */
  var USTA_ILKELER = [
    ['Gerçek bağlam', 'Konuyu gerçek taşıyıcısının üstünde göster, boşlukta yüzen ikonla değil. Organ ve beden konuları insan ya da hayvan bedeninde, organ yerinde ("beden" sahnesi: govde insan, kopek, kedi); bitki konuları bitkinin üstünde (govde bitki), hücre konuları hücrenin içinde (govde hucre), yer bilimi Dünya kesitinde (govde dunya), motor ve makine konuları çalışan kesitte (govde motor: piston iner çıkar, supaplar açılır, buji ateşler). Makine kendi kesitinde, yolculuk haritada, süreç kendi nesneleriyle. İnsan ve hayvan örneğiyle anlat: "senin kalbin", "bir köpeğin kalbi".'],
    ['Gerçek renk', 'Gerçekte belirli bir rengi olan her şey o renkte görünür: kalp ve oksijenli kan kırmızı, oksijensiz kan mavi, yaprak yeşil, su mavi, ateş turuncu, altın sarı, toprak kahverengi. Stil paleti zemin, yazı ve süs içindir; anlam taşıyan nesneyi boyamaz. Motorda her simge ve parça için "renk" alanını doldur.'],
    ['Büyük kahraman', 'Her sahnenin ana nesnesi kadrajın en az üçte birini kaplar. Küçük ikon sıraları yerine tek büyük, ayrıntılı nesne. Ayrıntı gereken yerde kamera yakınlaşır ("yakinlas"), sonra geri çekilir.'],
    ['İşlevi hareketle göster', 'Hareket anlatılan işlevin kendisidir: kalp atar, kan damarda akar, dişli döner, su buharlaşıp yükselir. Her sahnede işlevi gösteren en az bir hareket olsun; süs hareketi tek başına yetmez.'],
    ['Ayrıntı katmanı', 'Ana nesnenin parçalarını adlarıyla göster: anatomi ya da teknik şema gibi, parçadan kenardaki etikete giden bağlantı çizgisi. En önemli parçaya kısa bir not ekle (pompa, oksijen alır). İzleyici her sahnede en az bir yeni ayrıntı öğrenir.'],
    ['Ölçek ve kıyas', 'Boyutları ve sayıları tanıdık şeylerle kıyasla: yumruk büyüklüğünde, bir futbol sahası kadar, günde 100.000 kez.'],
    ['Doğruluk', 'Yalnızca genel kabul görmüş bilgi. İstisnaları dürüstçe belirt ("çoğunlukla"); emin olmadığın sayıyı yazma.'],
    ['Sıradanlık yasak', 'Tek renkli pastel ikon dizileri, boşlukta yüzen semboller, slayt düzeni ve her sahnede aynı kompozisyon yok. Sahne türlerini çeşitlendir: beden, diyagram, akış, karşılaştırma, imza ve sayı birbirini izlesin.']
  ];
  /* ============ ANLATI YAPISI: giriş, gelişme, sonuç (her video için zorunlu) ============ */
  var ANLATI = [
    ['giris', 'Giriş', 'sürenin %15-20\'si, 1-2 sahne', 'Önce kanca: ilk 3 saniyede bir soru ya da şaşırtıcı bir gerçek. Sonra tanıtım: konuyu adlandır ve bütününü geniş planda göster (kalbin göğüsteki yeri, motorun arabadaki yeri, bitkinin tamamı); izleyiciye bu videoda ne öğreneceğini tek cümleyle söyle. Mekanizmanın ortasından başlama: izleyici neye baktığını bilmeden ayrıntıya ya da yakın plana girme.'],
    ['gelisme', 'Gelişme', 'sürenin %55-65\'i, 2-8 sahne', 'Mekanizmayı adım adım, genelden özele anlat: önce bütün, sonra yakın plan, sonra ayrıntı. Her sahne tek bir adım; sahneler neden-sonuçla bağlanır ("Peki kan sonra nereye gider?"). Gelişmenin içinde bir somut örnek ya da güvenilir sayı ve varsa yaygın yanılgının düzeltilmesi (karşılaştırma) yer alır.'],
    ['sonuc', 'Sonuç', 'sürenin %15-20\'si, 1-2 sahne', 'Kamera geri çekilir: bütün sistem bir arada çalışırken gösterilen adımlar tek cümlede özetlenir (bir özet sahnesi: tüm akışlarla geniş plan, akış ya da diyagram). Ardından akılda kalacak cümleyle kapanış. Son sahne en az 3 sn, son kare 1-1,5 sn tutulur; video aniden bitmez.']
  ];
  function anlatiMetin(md) { return ANLATI.map(function (x) { return md ? '- **' + x[1] + '** (' + x[2] + '): ' + x[3] : '- ' + ust(x[1]) + ' (' + x[2] + '): ' + x[3]; }).join('\n') + (md ? '\n- Her sahnenin `bolum` alanı `giris`, `gelisme` ya da `sonuc` olur ve bu sırayla dizilir; seslendirmenin ilk cümlesi konuyu adlandırır, son cümleleri özetler.' : '\n- Her sahneye "bolum": "giris" | "gelisme" | "sonuc" yaz, bu sırayla diz. Seslendirmenin ilk cümlesi konuyu adlandırır, son cümleleri özetler.'); }
  /* sahne sayısını bölümlere dağıt */
  function anlatiDagit(n) { var g = n <= 4 ? 1 : 2, so = n >= 9 ? 2 : 1; return { giris: g, gelisme: Math.max(1, n - g - so), sonuc: so }; }
  function ustaMetin(md) { return USTA_ILKELER.map(function (x, i) { return md ? (i + 1) + '. **' + x[0] + ':** ' + x[1] : (i + 1) + ') ' + x[0] + ': ' + x[1]; }).join('\n'); }

  /* konudan stil önerisi: anahtar kelime puanı */
  function oner(konu, liste) {
    var k = (konu || '').toLocaleLowerCase('tr');
    if (!k.trim()) return [];
    return (liste || STILLER).map(function (s) {
      var p = 0; (s.anahtar || []).forEach(function (a) { if (k.indexOf(a) > -1) p += a.length > 6 ? 2 : 1; });
      return { s: s, p: p };
    }).filter(function (x) { return x.p > 0; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 3).map(function (x) { return x.s; });
  }

  /* stil kartını markdown olarak yaz (skill paketi ve prompt için) */
  function kartMd(S) {
    var L = ['# Stil kartı: ' + S.ad, '', S.kisa, '', 'Neye iyi: ' + S.iyi, 'Motor kimliği: `' + S.id + '`', '', '## Palet (başka renk kullanma)'];
    S.palet.forEach(function (p) { L.push('- ' + p[0] + ' `' + p[1].toUpperCase() + '`: ' + p[2]); });
    if (S.tarif) { L.push('', '## Görsel dil', S.tarif); }
    if (S.yon) { L.push('', '## Sanat yönetimi', S.yon); }
    if (S.yazi) { L.push('', '## Yazı', S.yazi); }
    if (S.sozluk && S.sozluk.length) { L.push('', '## Hareket sözlüğü'); S.sozluk.forEach(function (x) { L.push('- ' + x); }); }
    if (S.tema) { L.push('', '## Kamera, geçiş, ışık', '- Kamera: ' + ({ itme: 'yavaş, log ölçekli içeri itme (dolly)', kayma: 'yavaş yatay kayma, hafif paralaks', sabit: 'sabit; hareket nesnelerden gelir' }[S.tema.kamera] || 'yavaş içeri itme'), '- Geçiş: ' + ({ kaydir: 'kaydırma: iki çekim aynı anda ekranda, A çıkarken B girer', yukari: 'dikey kaydırma: yeni sahne alttan gelir', kes: 'sert kesme, vuruşa denk' }[S.tema.gecis] || 'kaydırma'), '- Işık: tek ana ışık (' + (S.tema.isik ? Math.round(S.tema.isik.x * 100) + '% / ' + Math.round(S.tema.isik.y * 100) + '% konumundan' : 'sol üstten') + '), kenarlara doğru düşüş, hafif köşe kararması'); }
    if (S.sesPalet) { L.push('', '## Ses paleti', S.sesPalet); }
    if (S.hareket && S.hareket.length) { L.push('', '## Hareket'); S.hareket.forEach(function (x) { L.push('- ' + x); }); }
    if (S.imza && S.imza.length) { L.push('', '## İmza öğeler (her sahnede en az biri görünsün)'); S.imza.forEach(function (x) { L.push('- ' + x); }); }
    if (S.kacin && S.kacin.length) { L.push('', '## Kaçın'); S.kacin.forEach(function (x) { L.push('- ' + x); }); }
    L.push('', '## Anlatı yapısı (her videoda zorunlu)', anlatiMetin(true));
    L.push('', '## Usta ilkeler (her sahnede uygula)', ustaMetin(true));
    if (S.alan) { L.push('', '## Metin alanları (imza sahnesi)', 'Storyboard\'daki "imza" nesnesi bu biçimde olur; sınırlara uy:', '```json', S.alan, '```'); }
    L.push('', '## Sahne türleri',
      '- imza: stilin kendine özgü anlatım sahnesi (yukarıdaki imza öğeleriyle).',
      '- baslik: büyük başlık + vurgu çizgisi + isteğe bağlı alt satır.',
      '- sayi: sıfırdan sayan dev rakam + açıklama.',
      '- akis: 2-5 adımlı süreç; her adım bir simge (stilin işleme biçimiyle çizilir), ad ve isteğe bağlı not. Biçim: ' + AKIS_ALAN,
      '- karsilastirma: iki taraf (A ya da B); her tarafta simge, ad ve en çok 3 madde. Biçim: ' + KARSI_ALAN,
      '- diyagram: konuya özgü serbest şema; nesneler alanda konumlanır, bağlantılar etiketlenir, en önemli nesne vurgulanır. Biçim: ' + DIYAGRAM_ALAN,
      '- beden: konu bir canlının, bitkinin, hücrenin ya da Dünya\'nın içinde geçiyorsa (govde: insan, kopek, kedi, bitki, hucre, dunya); organlar yerinde ve gerçek renkleriyle, kan ve benzeri akışlar damarda akar, vurgulanan organ atar ve kamera ona yakınlaşır, etiketler anatomi şeması gibi kenarda. Biçim: ' + BEDEN_ALAN,
      '- Simgeler: ' + SIMGE_ACIKLAMA + ' Doğru adı bulmak için: `node motor/simge.js ara <kelime>`.',
      '- liste: başlık + en çok 4 madde, sırayla belirir.',
      '- kapanis: ortalanmış tek cümle + küçük işaret; en az 3 sn.');
    return L.join('\n');
  }

  return { okunur: okunur, kontrastOrani: function (a, b) { return kontrast(hexRgb(a), hexRgb(b)); }, DIYAGRAM_ALAN: DIYAGRAM_ALAN, BEDEN_ALAN: BEDEN_ALAN, USTA_ILKELER: USTA_ILKELER, ustaMetin: ustaMetin, ANLATI: ANLATI, anlatiMetin: anlatiMetin, anlatiDagit: anlatiDagit, ANLAM_RENK: ANLAM_RENK, anlamRenk: anlamRenk, AKIS_ALAN: AKIS_ALAN, KARSI_ALAN: KARSI_ALAN, R: R, STILLER: STILLER, SIMGE_ADLARI: SIMGE_ADLARI, SIMGE_ACIKLAMA: SIMGE_ACIKLAMA, simgeAdi: simgeAdi, LUCIDE_SAYI: Object.keys(LUC.yol).length + Object.keys(LUC.es).length, simgeCiz: simgeCiz, sahne: sahne, genel: genel, storyboard: storyboard, altyaziSRT: altyaziSRT, altyaziParca: altyaziParca, sureToplam: sureToplam, gecisteMi: gecisteMi, oner: oner, kartMd: kartMd, E: E, cl: cl, seg: seg, kutu: kutu, renkler: function (S) { return S.palet.map(function (p) { return p[1]; }); } };
})();
if (typeof module !== 'undefined') module.exports = STIL;
