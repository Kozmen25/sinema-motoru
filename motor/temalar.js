/* Temalar: her video için ayrı ortam seti (karakterler aynı). Ortam adı: <tema>_oda | _pc | _para | _sahne | _kutu
   sinema.html içindeki global yardımcıları kullanır (T, mat, mesh, C, isik, zeminEkle, arkaPlan, bokeh, tuvalDoku, hash, cik, ORT). */
function temalariKur() {
  function gradDoku(a, b, c3) { return tuvalDoku(16, 512, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(.6, b); g.addColorStop(1, c3 || b); x.fillStyle = g; x.fillRect(0, 0, w, h); }); }
  function kt(s, w, h, d, renk, x, y, z, o) { var m = mesh(new T.BoxGeometry(w, h, d), mat(renk, o), x, y, z); s.add(m); return m; }
  function sil(s, r, h, renk, x, y, z, o, seg) { var m = mesh(new T.CylinderGeometry(r, r, h, seg || 24), mat(renk, o), x, y, z); s.add(m); return m; }
  function kre(s, r, renk, x, y, z, o) { var m = mesh(new T.SphereGeometry(r, 32, 20), mat(renk, o), x, y, z); s.add(m); return m; }
  function kume(geo, mt, N, renkler) { var im = new T.InstancedMesh(geo, mt, N); im.castShadow = true; for (var i = 0; i < N; i++) im.setColorAt(i, C(renkler[i % renkler.length])); im.instanceColor.needsUpdate = true; return im; }
  function akis(im, N, o) {
    var dum = new T.Object3D();
    return function (t) {
      for (var i = 0; i < N; i++) {
        var a = hash(i + o.s) * 6.283 + t * (o.don || .1), r = o.r0 + hash(i * 3 + o.s) * (o.r1 - o.r0);
        var f = (hash(i * 7 + o.s) + o.yon * t * (o.hiz * (.5 + hash(i * 5 + o.s))) / o.h) % 1; if (f < 0) f += 1;
        dum.position.set(Math.cos(a) * r, f * o.h + o.y0, Math.sin(a) * r * (o.zs || .7) + o.zc);
        dum.rotation.set(t * (1 + hash(i * 2)) * (o.sp || 1) + i, t * .7 * (o.sp || 1) + i, 0);
        dum.scale.setScalar((o.sc || 1) * (.6 + hash(i * 11) * .8)); dum.updateMatrix(); im.setMatrixAt(i, dum.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    };
  }
  function taban(cfg, zeminYok) {
    var s = new T.Scene(); s.background = gradDoku(cfg.bg[0], cfg.bg[1], cfg.bg[2]); s.fog = new T.Fog(C(cfg.sis), cfg.sisA || 10, cfg.sisB || 26);
    isik(s, cfg.isik);
    (cfg.noktalar || []).forEach(function (p) { var l = new T.PointLight(C(p[0]), p[1], p[2] || 7); l.position.set(p[3], p[4], p[5]); s.add(l); });
    if (!zeminYok) zeminEkle(s, cfg.zemin, cfg.zp || .7);
    if (cfg.bokeh) arkaPlan(s, bokeh(1024, 1024, cfg.bokeh.t, cfg.bokeh.r, cfg.bokeh.z), -10.5, 36, 22, 7);
    return s;
  }
  function reg(ad, s, ek) {
    var o = { s: s, omer: { p: [-.35, 1.15, 1.2], ry: .3 }, robot: { p: [1.0, 1.75, 1.0], ry: -.5 } };
    if (ek) for (var k in ek) o[k] = ek[k]; ORT[ad] = o;
  }
  function ekranKur(s, cfg) {
    kt(s, 2.4, 1.5, .12, 0x15151b, 0, 2.3, -.1, { p: .25, cc: .6 });
    var ek = document.createElement('canvas'); ek.width = 768; ek.height = 448;
    var ekT = new T.CanvasTexture(ek); ekT.encoding = T.sRGBEncoding;
    var ekran = new T.Mesh(new T.PlaneGeometry(2.25, 1.34), new T.MeshBasicMaterial({ map: ekT, toneMapped: false })); ekran.position.set(0, 2.3, -.03); s.add(ekran);
    var isk = new T.PointLight(C(0xff3355), 0, 5); isk.position.set(0, 2.3, 1); s.add(isk);
    return function (t, lt, c) {
      var x = ek.getContext('2d'), w = 768, h = 448, ob = (c && c.ozel) || {}, esik = ob.tYok || 1.0;
      x.fillStyle = cfg.ekBg; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
      if (lt < esik) {
        var bas = ob.pcBas || 'PC', fs = 150; x.fillStyle = cfg.ekFg;
        do { x.font = '800 ' + fs + 'px "Bricolage Grotesque"'; fs -= 6; } while (x.measureText(bas).width > w - 60 && fs > 40);
        x.fillText(bas, w / 2, h / 2 - 20); x.font = '600 40px Inter'; x.fillText(ob.pcAlt || 'açık kaynak · GitHub', w / 2, h / 2 + 90); isk.intensity = 0;
      } else {
        x.fillStyle = '#2a0610'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff3355'; x.font = '800 118px "Bricolage Grotesque"';
        x.fillText(ob.pcHata || 'KONTROL ET', w / 2, h / 2); isk.intensity = 2.5;
        var gk = Math.floor(t * 24);
        for (var i = 0; i < 9; i++) { var y = hash(gk + i) * h, hh = 6 + hash(gk * 3 + i) * 30, dx = (hash(gk + i * 5) - .5) * 70 * (lt < esik + .6 ? 1 : .35); var d = x.getImageData(0, y, w, hh); x.putImageData(d, dx, y); }
      }
      ekT.needsUpdate = true;
    };
  }
  function kur(ad, cfg, A, B, Cc, P) {
    /* oda: A düzeni, sahne: B düzeni (spot), kutu: C düzeni + hareketli parçacıklar, pc: A + ekran, para: yalnız parçacık (zemin yok) */
    var s1 = taban(cfg); A(s1); reg(ad + '_oda', s1);
    var s2 = taban(cfg); var sp = new T.SpotLight(C(cfg.spot || 0xfff0d0), 4, 14, .5, .6, 1); sp.position.set(0, 8, 3); sp.target.position.set(0, 1, 0); sp.castShadow = true; s2.add(sp); s2.add(sp.target);
    var g2 = B(s2) || null; reg(ad + '_sahne', s2, g2 ? { guncelle: g2 } : null);
    var s3 = taban(cfg); var g3 = Cc(s3) || null; reg(ad + '_kutu', s3, g3 ? { guncelle: g3 } : null);
    var s4 = taban(cfg); A(s4); var g4 = ekranKur(s4, cfg); reg(ad + '_pc', s4, { guncelle: g4 });
    var s5 = taban(cfg, true); var g5 = P(s5); reg(ad + '_para', s5, { omer: { p: [0, 0, 0], ry: 0 }, robot: { p: [.9, 1.5, 1.2], ry: -.4 }, guncelle: g5 });
  }

  /* ---------- 1) KÜTÜPHANE: sıcak ışıklı arşiv (claude-mem) ---------- */
  function raf(s, x, z, w, kat) {
    var yuk = kat * .9 + .2, renkler = [0xb0402a, 0x2f5d8a, 0xd8a93a, 0x3e7a55, 0x7a3a6a, 0xe8dcc0];
    kt(s, w, yuk, .5, 0x2a1a10, x, yuk / 2, z);
    for (var k = 0; k < kat; k++) {
      kt(s, w, .05, .52, 0x3a2616, x, .15 + k * .9, z + .01); var cx = -w / 2 + .15, i = 0;
      while (cx < w / 2 - .2) { var bw = .1 + hash(x * 7 + k * 13 + i) * .12, bh = .5 + hash(x + k * 5 + i * 3) * .3; kt(s, bw, bh, .34, renkler[(i + k) % 6], x + cx + bw / 2, .18 + k * .9 + bh / 2, z + .1); cx += bw + .02; i++; }
    }
  }
  function zlamba(s, x, z, renk) {
    sil(s, .025, 2.3, 0x1c1c1c, x, 1.15, z); sil(s, .2, .05, 0x1c1c1c, x, .03, z);
    var ab = mesh(new T.ConeGeometry(.32, .42, 24, 1, true), mat(renk || 0xffd9a0, { e: 0xffb060, ei: 1.2 }), x, 2.35, z); ab.material.side = T.DoubleSide; s.add(ab);
    kre(s, .06, 0xffe0b0, x, 2.28, z, { e: 0xffc070, ei: 3 });
  }
  kur('kutuphane', { bg: ['#120a06', '#2a170c', '#1a0e07'], sis: 0x1a0e07, zemin: 0x3a2616, zp: .6, spot: 0xffe2b0,
      isik: { ana: 0xffd9a0, anaG: 1.2, hem: .4, kenar1: 0xffa050, kenar2: 0x7a9bff, k1G: .6, k2G: .5 },
      noktalar: [[0xffb060, 2.4, 8, -2, 3, 1.5], [0xffe0a8, 1.6, 7, 2.5, 3, 2]],
      bokeh: { t: 5, r: ['rgba(255,190,110,A)', 'rgba(255,150,70,A)', 'rgba(255,230,170,A)'], z: ['#0a0604', '#1c1008', '#120a06'] }, ekBg: '#1b1008', ekFg: '#ffd9a0' },
    function (s) { raf(s, -2.6, -3.2, 2.4, 5); raf(s, 0, -3.5, 2.4, 5); raf(s, 2.6, -3.2, 2.4, 5); sil(s, 2.4, .03, 0x7a2a2a, 0, .015, .6, { p: .95 }, 48); zlamba(s, -2.2, .8); },
    function (s) {
      raf(s, -1.6, -3.4, 2.8, 5); raf(s, 1.6, -3.4, 2.8, 5);
      kt(s, 2.6, .12, 1.1, 0x4a3020, 0, 1.0, -.9); [-1.2, 1.2].forEach(function (k) { kt(s, .1, 1.0, .9, 0x3a2416, k, .5, -.9); });
      var a = kt(s, 1.0, .05, .7, 0xfff3d0, -.52, 1.08, -.9, { e: 0xffd890, ei: .6 }); a.rotation.z = .06; var b = kt(s, 1.0, .05, .7, 0xfff3d0, .52, 1.08, -.9, { e: 0xffd890, ei: .6 }); b.rotation.z = -.06;
      kt(s, .8, .5, .6, 0x7a3a2a, -1.0, 1.31, -.9); kt(s, .7, .4, .55, 0x2f5d8a, -1.0, 1.76, -.9);
      [-1.4, 1.4].forEach(function (k) { sil(s, .01, 2.2, 0x222222, k, 5.9, -1.5); var c = mesh(new T.ConeGeometry(.35, .4, 24, 1, true), mat(0xffd9a0, { e: 0xffb060, ei: 1.2 }), k, 4.7, -1.5); c.material.side = T.DoubleSide; s.add(c); });
    },
    function (s) {
      raf(s, -2.4, -3.8, 2.4, 5); raf(s, 2.4, -3.8, 2.4, 5);
      var N = 150, im = kume(new T.BoxGeometry(.36, .5, .09), mat(0xffffff, { p: .5 }), N, [0xb0402a, 0x2f5d8a, 0xd8a93a, 0x3e7a55, 0x7a3a6a, 0xe8dcc0]); s.add(im);
      return akis(im, N, { s: 3, yon: 1, hiz: .6, r0: 1.3, r1: 4.2, h: 8, y0: -1, zc: -1.5, zs: .6, don: .12 });
    },
    function (s) { var N = 120, im = kume(new T.BoxGeometry(.3, .4, .02), mat(0xffffff, { p: .6 }), N, [0xfff3d0, 0xffe6b0, 0xf4d9a0]); s.add(im); s.add(new T.HemisphereLight(C(0xffe6c0), C(0x402010), .5)); return akis(im, N, { s: 9, yon: -1, hiz: .5, r0: 1, r1: 4.5, h: 8, y0: -3, zc: -1.5, zs: .7, sp: 1.4 }); });

  /* ---------- 2) GECE ORMANI: ateşböcekleri (Scrapling) ---------- */
  function agac(s, x, z, h, r) { sil(s, r * .12, h, 0x2a1d14, x, h / 2, z, { p: .9 }, 10); [0, 1, 2].forEach(function (k) { var c = mesh(new T.ConeGeometry(r * (1 - k * .22), h * .45, 12), mat(0x143a24, { p: .9 }), x, h * (.5 + k * .22), z); s.add(c); }); }
  function atesBocek(s, N, r1) { var im = kume(new T.SphereGeometry(.05, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), N, [0xfff08a, 0xb8ff7a, 0x8affd8]); s.add(im); return akis(im, N, { s: 17, yon: 1, hiz: .25, r0: .8, r1: r1 || 5, h: 5, y0: .2, zc: -1, zs: .8, don: .25, sc: 1.2, sp: .2 }); }
  function ates(s, x, z) { [0, 1, 2].forEach(function (k) { var c = mesh(new T.ConeGeometry(.2 - k * .05, .5 + k * .15, 10), mat(k ? 0xffa030 : 0xff5a20, { e: k ? 0xff8a20 : 0xff3a10, ei: 2 }), x + (k - 1) * .06, .3 + k * .1, z); s.add(c); });[0, 1, 2, 3].forEach(function (k) { var l = mesh(new T.CylinderGeometry(.05, .05, .6, 8), mat(0x3a2418), x, .08, z); l.rotation.z = 1.4; l.rotation.y = k * .8; s.add(l); }); }
  kur('orman', { bg: ['#050b1a', '#0a1d2a', '#06140f'], sis: 0x07140f, sisA: 8, sisB: 24, zemin: 0x0f2418, zp: .95, spot: 0xb8d8ff,
      isik: { ana: 0xaac8ff, anaG: .8, hem: .4, gok: 0x4a6aa8, yer: 0x10281a, kenar1: 0x44ffb0, kenar2: 0x6a8aff, k1G: .5, k2G: .7 },
      noktalar: [[0xffa84a, 2.4, 8, .3, 1.4, 1.0]],
      bokeh: { t: 11, r: ['rgba(120,255,170,A)', 'rgba(255,240,140,A)', 'rgba(90,150,255,A)'], z: ['#040a14', '#08202a', '#05110c'] }, ekBg: '#06160f', ekFg: '#9affc4' },
    function (s) { [[-3, -3, 5, 1.2], [-1.6, -4.2, 6, 1.4], [1.4, -4, 5.5, 1.3], [3, -2.8, 4.8, 1.1], [0, -5.5, 7, 1.6]].forEach(function (a) { agac(s, a[0], a[1], a[2], a[3]); }); ates(s, 1.9, -.4); kre(s, 1.0, 0xfff6d0, 2.6, 6, -9, { e: 0xfff0c0, ei: 1.4 }); },
    function (s) {
      agac(s, -3.2, -3, 5.5, 1.3); agac(s, 3.2, -3, 5.5, 1.3); sil(s, .5, 6.5, 0x3a281a, 0, 3.25, -3.5, { p: .9 }, 12);
      sil(s, .008, 2.2, 0x777777, 0, 5.4, -2.8); var l = kt(s, .3, .4, .3, 0x333333, 0, 4.2, -2.8); kre(s, .14, 0xffe8a0, 0, 4.2, -2.8, { e: 0xffc060, ei: 3 });
      var pl = new T.PointLight(C(0xffc070), 2.4, 7); pl.position.set(0, 4.2, -2.2); s.add(pl);
      [[-1.2, .5], [1.4, .8], [-2.2, 1.6]].forEach(function (m) { sil(s, .04, .3, 0xe8e0d0, m[0], .15, m[1]); var c = mesh(new T.SphereGeometry(.16, 16, 10, 0, 6.283, 0, 1.57), mat(0xff6a5a, { e: 0xff3a30, ei: .6 }), m[0], .3, m[1]); s.add(c); });
      return atesBocek(s, 70, 4);
    },
    function (s) {
      agac(s, -3.4, -3.5, 6, 1.3); agac(s, 3.4, -3.5, 6, 1.3);
      var ag = new T.Group(); ag.position.set(0, 3.2, -3.4); s.add(ag); var em = mat(0xd8f0ff, { e: 0x9ad0ff, ei: .9 });
      [.4, .9, 1.4, 1.9, 2.4].forEach(function (r) { var tr = mesh(new T.TorusGeometry(r, .012, 6, 40), em); ag.add(tr); });
      for (var k = 0; k < 12; k++) { var ln = mesh(new T.CylinderGeometry(.01, .01, 5, 6), em); ln.rotation.z = k * Math.PI / 12; ag.add(ln); }
      var ors = mesh(new T.SphereGeometry(.16, 20, 14), mat(0x111111, { p: .3 }), .5, .3, .1); ag.add(ors);
      return atesBocek(s, 90, 5);
    },
    function (s) { return atesBocek(s, 140, 4.5); });

  /* ---------- 3) UZAY İSTASYONU (RustDesk) ---------- */
  function gezegen(s, x, y, z, r, renk, halka) { kre(s, r, renk, x, y, z, { p: .7 }); if (halka) { var h = mesh(new T.RingGeometry(r * 1.4, r * 1.9, 64), new T.MeshBasicMaterial({ color: C(halka), side: T.DoubleSide, transparent: true, opacity: .55 }), x, y, z); h.rotation.x = 1.2; h.rotation.y = .3; s.add(h); } }
  function ekPanel(s, x, y, z, ry, renk) { var p = kt(s, 1.3, .8, .06, 0x0c0e1c, x, y, z, { p: .3 }); p.rotation.y = ry; var e = mesh(new T.PlaneGeometry(1.2, .7), new T.MeshBasicMaterial({ color: C(renk), toneMapped: false, transparent: true, opacity: .85 }), x, y, z); e.rotation.y = ry; e.translateZ(.04); s.add(e); }
  kur('uzay', { bg: ['#02030a', '#0a0c24', '#150a2a'], sis: 0x05061a, sisA: 14, sisB: 40, zemin: 0x0b0d1c, zp: .3, spot: 0xcfe0ff,
      isik: { ana: 0xdfe8ff, anaG: 1.1, hem: .35, kenar1: 0xff6ad5, kenar2: 0x4fd8ff },
      bokeh: { t: 23, r: ['rgba(255,255,255,A)', 'rgba(150,190,255,A)', 'rgba(255,170,230,A)'], z: ['#02030a', '#080a20', '#0e0820'] }, ekBg: '#06102a', ekFg: '#7fd0ff' },
    function (s) { var g = new T.GridHelper(40, 40, C(0x4fd8ff), C(0x1a2458)); g.position.y = .01; s.add(g); gezegen(s, 2.2, 4.2, -6, 2.6, 0x4a6ad8, 0xc8b8ff); gezegen(s, -3.4, 6.5, -8, .8, 0xd86a4a); sil(s, 3.0, .04, 0x4fd8ff, 0, .03, .5, { e: 0x2a88ff, ei: 1.4 }, 64).material.opacity = .9; },
    function (s) {
      sil(s, 3.2, .3, 0x1a1e34, 0, .15, .5, { p: .35, m: .7 }, 6); sil(s, 3.0, .04, 0x7fd8ff, 0, .32, .5, { e: 0x4fb8ff, ei: 1.6 }, 6);
      sil(s, .03, 3.2, 0x8890a8, 2.4, 1.9, -1.4); var dish = mesh(new T.SphereGeometry(.7, 24, 12, 0, 6.283, 0, 1.2), mat(0xd8dcec, { p: .3, m: .6 }), 2.4, 3.5, -1.4); dish.rotation.x = 2.3; dish.material.side = T.DoubleSide; s.add(dish);
      gezegen(s, -2.6, 5.5, -7, 2.2, 0xd88a4a); kre(s, .5, 0xcfd2dc, -1.2, 7, -9, { p: .9 });
    },
    function (s) {
      [[-2.6, 2.0], [-1.3, 3.2], [1.3, 3.4], [2.6, 2.1], [0, 4.4], [0, 1.6]].forEach(function (p, i) { ekPanel(s, p[0], p[1], -3 - (i % 2), p[0] * -.15, [0x4fd8ff, 0xff6ad5, 0x7fff9a, 0xffd84a][i % 4]); });
      var N = 110, im = kume(new T.IcosahedronGeometry(.1, 0), mat(0xffffff, { p: .6 }), N, [0x8890a8, 0xa89888, 0x7080a0]); s.add(im);
      return akis(im, N, { s: 29, yon: -1, hiz: .4, r0: 1.5, r1: 5, h: 8, y0: -2, zc: -2, zs: .6, don: .06, sp: .5 });
    },
    function (s) { var N = 150, im = kume(new T.IcosahedronGeometry(.1, 0), mat(0xffffff, { p: .5 }), N, [0x8890a8, 0xe8d8c8, 0x7fd0ff, 0xff9ad8]); s.add(im); gezegen(s, 2.4, 2.2, -6, 1.6, 0x4a6ad8, 0xc8b8ff); return akis(im, N, { s: 31, yon: 1, hiz: .8, r0: 1, r1: 5, h: 8, y0: -3, zc: -2, zs: .7, don: .2, sp: .6 }); });

  /* ---------- 4) SES STÜDYOSU: neon eşitleyici (VoiceStudio) ---------- */
  function koepuk(s, x, y, z, w, h, renk) { for (var i = 0; i < w; i++) for (var j = 0; j < h; j++) { var b = kt(s, .5, .5, .22, renk, x + i * .55 - w * .275, y + j * .55, z, { p: .95 }); b.rotation.z = ((i + j) % 2) * .0; var w2 = mesh(new T.ConeGeometry(.28, .22, 4), mat(renk, { p: .95 }), x + i * .55 - w * .275, y + j * .55, z + .17); w2.rotation.x = 1.57; w2.rotation.y = .785; s.add(w2); } }
  function mikrofon(s, x, z) { sil(s, .025, 1.5, 0x222226, x, .75, z); sil(s, .2, .04, 0x222226, x, .02, z); var m = kre(s, .12, 0x1c1c20, x, 1.62, z, { p: .35, m: .7 }); m.scale.y = 1.3; var halka = mesh(new T.TorusGeometry(.2, .012, 8, 32), mat(0xd8d8e0, { m: 1, p: .3 }), x, 1.62, z - .12); s.add(halka); }
  function hoparlor(s, x, z) { kt(s, 1.0, 1.7, .8, 0x15151c, x, .85, z, { p: .5 }); [[1.2, .32], [.5, .2]].forEach(function (a) { var c = mesh(new T.CylinderGeometry(a[1], a[1], .06, 28), mat(0x2a2a34, { p: .4 }), x, a[0], z + .42); c.rotation.x = 1.57; s.add(c); var ic = mesh(new T.CylinderGeometry(a[1] * .5, a[1] * .5, .08, 24), mat(0x0a0a10, { p: .3 }), x, a[0], z + .43); ic.rotation.x = 1.57; s.add(ic); }); }
  kur('studyo', { bg: ['#09040f', '#160a24', '#0b0614'], sis: 0x0b0614, zemin: 0x120c1a, zp: .35, spot: 0xffd0f0,
      isik: { ana: 0xffd0f0, anaG: .9, hem: .3, kenar1: 0xff3ea5, kenar2: 0x35e0ff, k1G: 1.3, k2G: 1.3 },
      noktalar: [[0xff3ea5, 1.6, 7, -2.5, 2, 1], [0x35e0ff, 1.6, 7, 2.5, 2, 1]],
      bokeh: { t: 37, r: ['rgba(255,62,165,A)', 'rgba(53,224,255,A)', 'rgba(150,100,255,A)'], z: ['#07030c', '#12081e', '#0a0510'] }, ekBg: '#120824', ekFg: '#ff8fd0' },
    function (s) { koepuk(s, -2.3, 0, -3.4, 5, 8, 0x2a2438); koepuk(s, 2.3, 0, -3.4, 5, 8, 0x2a2438); kt(s, .08, 5, .08, 0xff3ea5, 0, 2.5, -3.2, { e: 0xff3ea5, ei: 2 }); mikrofon(s, -2.0, -.4); },
    function (s) {
      koepuk(s, 0, 0, -4, 10, 9, 0x241e32);
      var N = 15, bars = []; for (var i = 0; i < N; i++) { var b = kt(s, .28, 1, .28, i % 2 ? 0xff3ea5 : 0x35e0ff, (i - 7) * .42, .5, -2.2, { e: i % 2 ? 0xff3ea5 : 0x35e0ff, ei: 1.1 }); bars.push(b); }
      return function (t) { bars.forEach(function (b, i) { var h = .4 + (Math.sin(t * 3 + i * .7) * .5 + .5) * 1.6 + (Math.sin(t * 7.3 + i) * .5 + .5) * .5; b.scale.y = h; b.position.y = h / 2; }); };
    },
    function (s) {
      hoparlor(s, -2.4, -2); hoparlor(s, 2.4, -2); koepuk(s, 0, 0, -4.2, 10, 9, 0x241e32);
      var rings = []; for (var i = 0; i < 4; i++) { var r = mesh(new T.TorusGeometry(1, .02, 6, 48), new T.MeshBasicMaterial({ color: C(i % 2 ? 0xff3ea5 : 0x35e0ff), transparent: true }), 0, 2.2, -2.5); s.add(r); rings.push(r); }
      return function (t) { rings.forEach(function (r, i) { var f = ((t * .45 + i / 4) % 1); r.scale.setScalar(.6 + f * 4); r.material.opacity = (1 - f) * .8; }); };
    },
    function (s) { var N = 100, im = kume(new T.SphereGeometry(.09, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff }), N, [0xff3ea5, 0x35e0ff, 0xb08aff, 0xffffff]); s.add(im); var N2 = 22, im2 = kume(new T.BoxGeometry(.08, .5, .08), new T.MeshBasicMaterial({ color: 0xffffff }), N2, [0xff3ea5, 0x35e0ff]); s.add(im2); var g1 = akis(im, N, { s: 41, yon: 1, hiz: .5, r0: 1, r1: 4.5, h: 7, y0: -2, zc: -1.5, zs: .7, don: .2, sp: .4 }), g2 = akis(im2, N2, { s: 45, yon: 1, hiz: .35, r0: 1.4, r1: 3.5, h: 7, y0: -2, zc: -1.8, zs: .6, don: -.15, sp: .2 }); return function (t) { g1(t); g2(t); }; });

  /* ---------- 5) SİNEMA SALONU (yt-dlp) ---------- */
  function perde(s, x, w) { for (var i = 0; i < 7; i++) { var p = kt(s, w / 7, 8, .3, i % 2 ? 0x8a1020 : 0x6a0c18, x - w / 2 + (i + .5) * w / 7, 4, -3.6 + (i % 2) * .18, { p: .9 }); } }
  function koltuk(s, x, z) { kt(s, .7, .25, .65, 0x7a1020, x, .45, z, { p: .8 }); kt(s, .7, .9, .18, 0x7a1020, x, .95, z - .3, { p: .8 }); kt(s, .08, .5, .65, 0x4a0a14, x - .38, .65, z); kt(s, .08, .5, .65, 0x4a0a14, x + .38, .65, z); }
  function makara(s, x, y, z, r) { var m = new T.Group(); m.position.set(x, y, z); s.add(m); var d = mesh(new T.CylinderGeometry(r, r, .12, 40), mat(0x2a2a30, { p: .35, m: .6 })); d.rotation.x = 1.57; m.add(d); for (var k = 0; k < 6; k++) { var a = k * 1.047; var h = mesh(new T.CylinderGeometry(r * .18, r * .18, .14, 16), mat(0x08080a), Math.cos(a) * r * .6, Math.sin(a) * r * .6, 0); h.rotation.x = 1.57; m.add(h); } return m; }
  kur('sinema', { bg: ['#0c0305', '#2a0a10', '#12050a'], sis: 0x12050a, zemin: 0x2a0a10, zp: .95, spot: 0xffe2b8,
      isik: { ana: 0xffe2b8, anaG: .9, hem: .3, kenar1: 0xff4a4a, kenar2: 0xffb04a },
      noktalar: [[0xffe8c0, 2.2, 9, 0, 4, -1.5]],
      bokeh: { t: 53, r: ['rgba(255,80,80,A)', 'rgba(255,190,90,A)', 'rgba(255,230,190,A)'], z: ['#080204', '#1c060b', '#0e0408'] }, ekBg: '#16060a', ekFg: '#ffd0a0' },
    function (s) { perde(s, -2.6, 2.6); perde(s, 2.6, 2.6); kt(s, 3.2, 4.4, .08, 0x2a3550, 0, 3.0, -4, { e: 0x5a78b8, ei: .55, p: .4 }); },
    function (s) { kt(s, 5, 3.4, .08, 0x2a3550, 0, 3.6, -4, { e: 0x5a78b8, ei: .55, p: .4 }); perde(s, -3.4, 2.4); perde(s, 3.4, 2.4); [-1.7, -.85, 0, .85, 1.7].forEach(function (x) { koltuk(s, x * 1.2, -1.2); }); var iz = new T.Mesh(new T.ConeGeometry(2.2, 9, 32, 1, true), new T.MeshBasicMaterial({ color: C(0xfff0d0), transparent: true, opacity: .05, side: T.DoubleSide, depthWrite: false })); iz.position.set(0, 5.5, 3); iz.rotation.x = -.7; s.add(iz); },
    function (s) {
      perde(s, -2.8, 2.4); perde(s, 2.8, 2.4); var m1 = makara(s, -1.5, 3.6, -2.6, 1.15), m2 = makara(s, 1.5, 3.6, -2.6, 1.15);
      var N = 130, im = kume(new T.BoxGeometry(.3, .38, .02), mat(0xffffff, { p: .6 }), N, [0xe8d8b0, 0x1c1c20, 0xffc84a]); s.add(im);
      var ak = akis(im, N, { s: 57, yon: 1, hiz: .35, r0: 1.2, r1: 4.2, h: 8, y0: -1, zc: -1.2, zs: .6, don: .1, sp: .8 });
      return function (t) { m1.rotation.z = -t * .6; m2.rotation.z = t * .6; ak(t); };
    },
    function (s) { var N = 110, im = kume(new T.SphereGeometry(.08, 10, 8), mat(0xffffff, { p: .8 }), N, [0xfff2c8, 0xffe39a, 0xf8d070]); s.add(im); s.add(new T.HemisphereLight(C(0xffe0c0), C(0x401018), .5)); return akis(im, N, { s: 61, yon: -1, hiz: .6, r0: 1, r1: 4.5, h: 8, y0: -3, zc: -1.5, zs: .7, don: .15, sp: 1.6 }); });

  /* ---------- 6) SANAT ATÖLYESİ: boya, sehpa, heykel (ArtCraft) ---------- */
  function sehpa(s, x, z, renk, ry) { var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; s.add(g); [-.5, 0, .5].forEach(function (k, i) { var b = mesh(new T.CylinderGeometry(.025, .025, 2.4, 8), mat(0x6a4a2c), k * .8, 1.2, i === 1 ? -.35 : 0); b.rotation.z = -k * .12; b.rotation.x = i === 1 ? .12 : 0; g.add(b); }); var tv = mesh(new T.BoxGeometry(1.1, 1.4, .06), mat(renk, { p: .7 }), 0, 1.7, .05); g.add(tv); var iz = mesh(new T.BoxGeometry(.5, .35, .02), mat(0xffffff, { p: .6 }), -.15, 1.8, .1); iz.rotation.z = .3; g.add(iz); var ib = mesh(new T.BoxGeometry(.3, .5, .02), mat(0xffd84a, { p: .6 }), .2, 1.5, .09); g.add(ib); }
  kur('atolye', { bg: ['#2b5d6b', '#3f7f86', '#1d3f4a'], sis: 0x2f6a76, sisA: 12, sisB: 30, zemin: 0xc9b08a, zp: .6, spot: 0xfff4e0,
      isik: { ana: 0xfff4e0, anaG: 1.6, hem: .8, gok: 0xe8f4ff, yer: 0x8a7a5a, kenar1: 0xffa0c0, kenar2: 0xa0d8ff, k1G: .6, k2G: .6 },
      bokeh: { t: 71, r: ['rgba(255,214,120,A)', 'rgba(255,150,170,A)', 'rgba(160,230,255,A)'], z: ['#1c4450', '#2c6068', '#14303a'] }, ekBg: '#17384a', ekFg: '#ffe6a0' },
    function (s) { sehpa(s, -2.4, -2.4, 0xe8604a, .3); sehpa(s, 0, -3.4, 0x4a8ae8, 0); sehpa(s, 2.4, -2.4, 0xf2c14e, -.3); },
    function (s) {
      sil(s, .75, 1.0, 0xeee8dc, 0, .5, -1.2, { p: .5 }, 40); var tk = mesh(new T.TorusKnotGeometry(.5, .17, 120, 16), mat(0xe8604a, { p: .25, cc: .6 }), 0, 1.9, -1.2); s.add(tk);
      sehpa(s, -3.0, -3.0, 0x4a8ae8, .4); sehpa(s, 3.0, -3.0, 0xf2c14e, -.4);
      return function (t) { tk.rotation.y = t * .6; tk.rotation.x = t * .3; };
    },
    function (s) {
      sehpa(s, -3.0, -3.4, 0xe8604a, .4); sehpa(s, 3.0, -3.4, 0x4a8ae8, -.4);
      var geos = [new T.BoxGeometry(.35, .35, .35), new T.SphereGeometry(.22, 20, 14), new T.ConeGeometry(.22, .45, 4), new T.TorusGeometry(.2, .07, 10, 24)];
      var uz = [], ak = []; geos.forEach(function (g, i) { var im = kume(g, mat(0xffffff, { p: .45, cc: .3 }), 30, [0xe8604a, 0x4a8ae8, 0xf2c14e, 0xffffff, 0x7fd8a0]); s.add(im); uz.push(im); ak.push(akis(im, 30, { s: 73 + i * 5, yon: 1, hiz: .4, r0: 1.2, r1: 4.2, h: 8, y0: -1, zc: -1.4, zs: .6, don: .1 + i * .03, sp: .9 })); });
      return function (t) { ak.forEach(function (f) { f(t); }); };
    },
    function (s) { var N = 140, im = kume(new T.SphereGeometry(.09, 12, 8), mat(0xffffff, { p: .4 }), N, [0xe8604a, 0x4a8ae8, 0xf2c14e, 0xff9ad8, 0x7fd8a0]); s.add(im); s.add(new T.HemisphereLight(C(0xffffff), C(0x305060), .6)); return akis(im, N, { s: 85, yon: -1, hiz: .5, r0: 1, r1: 4.5, h: 8, y0: -3, zc: -1.5, zs: .7, don: .15, sp: .6 }); });
}
