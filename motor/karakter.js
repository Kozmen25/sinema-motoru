/*
  Stil Defteri — Ömer karakteri (@omershowr anlatıcısı)
  three.js (r128) ile kodla kurulan, yeniden kullanılabilir 3B anlatıcı.
  Onaylı karakter kartına göre: 24 yaş, açık sıcak buğday ten, kalın kemerli koyu kaşlar,
  badem koyu kahve gözler, küçük burun, kısa kirli sakal + ince bıyık, yanları fade üstü
  kaldırılmış koyu saç, koyu çikolata kahve sweatshirt, boynunda siyah kulaklık, sol bilekte saat.

  Kullanım (tarayıcıda, THREE yüklüyken):
    var K = KARAKTER.kur(genislik, yukseklik, { isiklar: 'neon' | 'studyo' });
    K.ciz({ t, agiz: 0-1, poz: 'konus'|'isaret'|'sasir'|'say'|'el'|'dusun', pozGecis: 0-1, onPoz, bak: {x,y} });
    ctx.drawImage(K.tuval, x, y);
*/
(function (kok) {
  'use strict';
  var T = null;
  function M(renk, o) {
    o = o || {};
    var m = new T.MeshStandardMaterial({ color: renk, roughness: o.p != null ? o.p : .6, metalness: o.m || 0 });
    m.color.convertSRGBToLinear();
    if (o.emis) { m.emissive = new T.Color(o.emis).convertSRGBToLinear(); m.emissiveIntensity = o.ei || .12; }
    if (o.saydam != null) { m.transparent = true; m.opacity = o.saydam; m.depthWrite = false; }
    if (o.harita) m.map = o.harita;
    return m;
  }
  function mesh(g, m, x, y, z) { var a = new T.Mesh(g, m); a.position.set(x || 0, y || 0, z || 0); return a; }
  function kure(r, m, x, y, z, sx, sy, sz) { var a = mesh(new T.SphereGeometry(r, 48, 32), m, x, y, z); a.scale.set(sx || 1, sy || 1, sz || 1); return a; }
  function tup(noktalar, r, m, seg) { var e = new T.CatmullRomCurve3(noktalar.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })); return new T.Mesh(new T.TubeGeometry(e, seg || 32, r, 12, false), m); }
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function karis(a, b, f) { return a + (b - a) * f; }
  function yum(f) { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }

  /* kirli sakal dokusu: koyu noktalar, üst kenarda yumuşak geçiş */
  function sakalDokusu() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256; var x = c.getContext('2d');
    x.clearRect(0, 0, 512, 256);
    var rnd = 7; function r() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
    var g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(34,22,15,0)'); g.addColorStop(.14, 'rgba(34,22,15,.42)'); g.addColorStop(.4, 'rgba(34,22,15,.66)'); g.addColorStop(1, 'rgba(34,22,15,.74)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 30000; i++) {
      var u = r() * 512, v = r() * 256, ust = v / 256; /* v: 0 üst kenar → 1 alt */
      var a = Math.min(1, Math.max(0, (ust - .06) / .25)) * .85;
      if (r() > a) continue;
      x.fillStyle = 'rgba(18,11,8,' + (.25 + r() * .3) + ')'; x.fillRect(u, v, 1.2 + r(), 1.2 + r());
    }
    g = x.createLinearGradient(0, 0, 0, 1); 
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    var t = new T.CanvasTexture(c); t.flipY = true; t.encoding = T.sRGBEncoding; return t;
  }
  /* örgü kumaş dokusu (sweatshirt) */
  function kumasDokusu(hex) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    x.fillStyle = hex; x.fillRect(0, 0, 256, 256);
    for (var j = 0; j < 256; j += 4) for (var i = 0; i < 256; i += 3) { x.fillStyle = 'rgba(255,240,225,' + (((i * 7 + j * 13) % 11) / 11 * .05) + ')'; x.fillRect(i, j, 2, 3); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6); t.encoding = T.sRGBEncoding; return t;
  }

  function kur(w, h, ayar) {
    T = window.THREE; ayar = ayar || {};
    var sahne = new T.Scene();
    var kam = new T.PerspectiveCamera(24, w / h, .1, 50);
    kam.position.set(0, 1.55, 6.0); kam.lookAt(0, 1.42, 0);
    var tuval = document.createElement('canvas');
    var r3 = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r3.setPixelRatio(1); r3.setSize(w, h, false); r3.setClearColor(0x000000, 0);
    r3.outputEncoding = T.sRGBEncoding; r3.toneMapping = T.ACESFilmicToneMapping; r3.toneMappingExposure = 1.0;

    /* ışık: sıcak ana ışık soldan önden, serin dolgu, iki renkli kenar ışığı */
    var neon = ayar.isiklar === 'neon';
    sahne.add(new T.HemisphereLight(0xfff3e6, neon ? 0x3a2a5a : 0x6d6a70, .3));
    (function () { /* yansımalar için yumuşak kutulu stüdyo ortamı */
      var pm = new T.PMREMGenerator(r3), oda = new T.Scene();
      oda.add(new T.Mesh(new T.BoxGeometry(12, 12, 12), new T.MeshBasicMaterial({ color: 0x2a2630, side: T.BackSide })));
      function pnl(x, y, z, w, h, renk, yog) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(renk).multiplyScalar(yog), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); oda.add(m); }
      pnl(-3.5, 3, 4.5, 4.5, 3.5, 0xfff0e2, 2.6); pnl(4.5, 1, 3.5, 2, 4, 0xd8e6ff, .9); pnl(0, 5.5, 0, 5, 5, 0xffffff, .7);
      pnl(-4.5, 2, -3.5, 2, 5, neon ? 0xff3ea5 : 0xffd2a8, 1.8); pnl(4.5, 2, -3.5, 2, 5, neon ? 0x35e0ff : 0xc6dcff, 1.6);
      sahne.environment = pm.fromScene(oda, .035).texture;
    })();
    var ana = new T.DirectionalLight(0xffe7d0, 1.25); ana.position.set(-3, 4, 5); sahne.add(ana);
    var dolgu = new T.DirectionalLight(0xcfe0ff, .45); dolgu.position.set(4, 1.5, 4); sahne.add(dolgu);
    var kenar1 = new T.DirectionalLight(neon ? 0xff4fb0 : 0xffd9b0, neon ? 1.25 : .7); kenar1.position.set(-4, 3, -4); sahne.add(kenar1);
    var kenar2 = new T.DirectionalLight(neon ? 0x35e0ff : 0xbfd8ff, neon ? 1.1 : .55); kenar2.position.set(4, 2.5, -4); sahne.add(kenar2);

    /* malzemeler */
    var TEN = 0xbf7f58;
    var ten = M(TEN, { p: .58, emis: 0x5a1e0c, ei: .14 });
    var tenKoyu = M(0xa86a48, { p: .6, emis: 0x4a160a, ei: .1 });
    var sac = M(0x1b120d, { p: .42 });
    var sacFade = M(0x3a2a21, { p: .95 });
    var kas = M(0x1a110b, { p: .85 });
    var gozBeyaz = M(0xf7f3ee, { p: .25 });
    var iris = M(0x5a3219, { p: .3 });
    var bebek = M(0x0b0604, { p: .2 });
    var parilti = new T.MeshBasicMaterial({ color: 0xffffff });
    var agizIc = M(0x5a1f1d, { p: .7 });
    var dudak = M(0xb86f5c, { p: .5 });
    var dis = M(0xf4efe8, { p: .35 });
    var sakal = new T.MeshStandardMaterial({ map: sakalDokusu(), transparent: true, depthWrite: false, roughness: .9, color: 0xffffff });
    var biyik = M(0x24170f, { p: .9, saydam: .78 });
    var kazak = M(0xffffff, { p: .88, harita: kumasDokusu('#3f2519') });
    var kazakRib = M(0x4a2a1c, { p: .9 });
    var siyah = M(0x141414, { p: .45 });
    var siyahMat = M(0x1d1d1f, { p: .75 });
    var saatEkran = M(0x0a0f14, { p: .15 });

    var govde = new T.Group(); sahne.add(govde);           /* nefes ve sallanma */
    var bas = new T.Group(); bas.position.set(0, 1.36, 0); govde.add(bas); /* boyun eklemi */
    var Y = .2; /* baş merkezi boyun ekleminin üstünde */

    /* ================= v3: gerçekçi kafa =================
       Tek parça, radyal olarak şekillendirilmiş kafa yüzeyi + boyalı cilt dokusu (kaş, kirli sakal, dudak, kızarıklık),
       gerçek oranlı gözler (lifli iris, kornea parıltısı, kapak, kirpik), çene açılarak konuşma. */
    var HR = .44, HC = new T.Vector3(0, Y + .2, 0);
    function gs(d, cx, cy, cz, sx, sy, sz) { var a = (d.x - cx) / sx, b = (d.y - cy) / sy, c = (d.z - cz) / sz; return Math.exp(-(a * a + b * b + c * c)); }
    function sst(a, b, x) { var f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); }
    var AGIZ_Y = -.452;
    function sekil(d) {
      var x = d.x, y = d.y, z = d.z, r = 1;
      r += .045 * gs(d, 0, .34, .9, .5, .07, .35);                                            /* kaş kemeri */
      r -= .07 * (gs(d, -.33, .19, .9, .15, .1, .3) + gs(d, .33, .19, .9, .15, .1, .3));     /* göz çukurları */
      r += .05 * (gs(d, -.5, -.02, .75, .14, .13, .3) + gs(d, .5, -.02, .75, .14, .13, .3));  /* elmacık */
      r -= .02 * (gs(d, -.46, -.33, .75, .12, .12, .3) + gs(d, .46, -.33, .75, .12, .12, .3)); /* yanak çukuru */
      var kopru = Math.exp(-Math.pow(x / .062, 2)) * sst(.26, .08, y) * sst(-.3, -.12, y) * sst(.5, .85, z);
      r += kopru * (.015 + .055 * sst(.2, -.16, y));                                          /* burun köprüsü: kısa */
      r += .042 * gs(d, 0, -.16, .98, .085, .072, .3);                                         /* burun ucu: küçük */
      r += .026 * (gs(d, -.09, -.21, .93, .05, .045, .3) + gs(d, .09, -.21, .93, .05, .045, .3)); /* kanatlar */
      r -= .012 * gs(d, 0, -.33, .95, .03, .045, .3);                                         /* filtrum */
      r += .03 * gs(d, 0, -.405, .93, .19, .04, .3);                                          /* üst dudak */
      r += .036 * gs(d, 0, -.5, .9, .17, .048, .3);                                           /* alt dudak */
      r -= .02 * gs(d, 0, AGIZ_Y, .93, .21, .014, .3);                                        /* ağız çizgisi */
      r -= .02 * (gs(d, -.2, -.455, .85, .035, .04, .3) + gs(d, .2, -.455, .85, .035, .04, .3));
      r -= .02 * gs(d, 0, -.6, .9, .14, .04, .3);                                             /* dudak altı */
      r += .06 * gs(d, 0, -.8, .55, .2, .12, .3);                                             /* çene ucu */
      r += .05 * (gs(d, -.62, -.55, .2, .12, .14, .3) + gs(d, .62, -.55, .2, .12, .14, .3));  /* çene köşeleri */
      var p = new T.Vector3(x * r, y * r, z * r);
      p.x *= .9; p.y *= 1.06; p.z *= .97;
      var alt = sst(0, -1, y);
      p.x *= 1 - .2 * Math.pow(alt, 1.4);
      p.y -= .07 * sst(-.55, -1, y);
      p.x *= 1 - .05 * sst(.4, 1, y);
      if (z < 0) p.z *= 1 - .3 * alt;
      if (y > .25 && z > 0) p.z *= 1 - .04 * sst(.25, .7, y);
      return p;
    }
    function yonUV(u, v) { var ph = u * Math.PI * 2, th = v * Math.PI; return { x: -Math.cos(ph) * Math.sin(th), y: Math.cos(th), z: Math.sin(ph) * Math.sin(th) }; }
    function uvYon(x, y, z) { var l = Math.sqrt(x * x + y * y + z * z); x /= l; y /= l; z /= l; var ph = Math.atan2(z, -x); if (ph < 0) ph += Math.PI * 2; return { u: ph / (Math.PI * 2), v: Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI }; }

    /* --- cilt dokusu (eşdikdörtgen, küre UV'siyle birebir) --- */
    var TW = 2048, TH = 1024;
    var tenTuval = document.createElement('canvas'); tenTuval.width = TW; tenTuval.height = TH;
    (function () {
      var x = tenTuval.getContext('2d'), im = x.createImageData(TW, TH), D = im.data;
      var tohum = 11; function r() { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; }
      function gurultu(u, v) { return Math.sin(u * 91.3 + Math.sin(v * 37.1) * 2) * .5 + Math.sin(v * 143.7 + u * 21.4) * .3 + Math.sin((u + v) * 311.9) * .2; }
      for (var j = 0; j < TH; j++) for (var i = 0; i < TW; i++) {
        var d = yonUV(i / TW, j / TH), k = (j * TW + i) * 4, ax = Math.abs(d.x);
        var R = 192, G = 132, B = 96, n = gurultu(i / TW, j / TH) * 4 + (r() - .5) * 6;
        R += n; G += n * .8; B += n * .7;
        /* kızarıklık: yanak, burun, kulak tarafı */
        var kiz = .55 * (gs(d, -.5, -.1, .8, .2, .16, .4) + gs(d, .5, -.1, .8, .2, .16, .4)) + .6 * gs(d, 0, -.15, 1, .1, .1, .3) + .4 * sst(.8, .98, ax);
        R += kiz * 10; G -= kiz * 12; B -= kiz * 8;
        /* göz çevresi hafif koyu */
        var gc = gs(d, -.33, .19, .9, .16, .11, .3) + gs(d, .33, .19, .9, .16, .11, .3);
        R -= gc * 18; G -= gc * 20; B -= gc * 12;
        /* dudaklar */
        var dud = Math.min(1, 1.3 * (gs(d, 0, -.405, .93, .17, .032, .3) + gs(d, 0, -.5, .9, .155, .042, .3)));
        R = R * (1 - dud) + 168 * dud; G = G * (1 - dud) + 92 * dud; B = B * (1 - dud) + 80 * dud;
        /* ağız bandı: üstte dişler, altta koyu iç (çene açılınca gerilerek görünür) */
        if (ax < .19 && d.z > .5) {
          var bant = (AGIZ_Y + .011 - d.y) / .024;
          if (bant > 0 && bant < 1) { var dis = bant < .3 && ax < .14; R = dis ? 214 : 58; G = dis ? 204 : 20; B = dis ? 190 : 18; }
        }
        /* kirli sakal ve bıyık */
        var cizgi = -.46 + .42 * sst(.2, .95, ax) + .25 * sst(.86, .98, ax), sak = sst(cizgi + .02, cizgi - .08, d.y) * sst(-.35, -.15, d.z);
        var biy = gs(d, 0, -.355, .95, .22, .035, .3) * sst(-.27, -.31, d.y);
        sak = Math.max(sak, biy * 1.1, sst(-.72, -.82, d.y) * sst(-.4, 0, d.z));
        sak *= 1 - Math.min(1, dud * 1.4);
        if (ax < .19 && d.y < AGIZ_Y + .012 && d.y > AGIZ_Y - .013) sak = 0;
        if (sak > 0) {
          var gol = sak * .16; R -= R * gol; G -= G * gol * 1.05; B -= B * gol * .9;  /* traş gölgesi */
          if (r() < sak * .5) { var q = .55 + r() * .35; R = R * (1 - q) + 22 * q; G = G * (1 - q) + 15 * q; B = B * (1 - q) + 11 * q; }
        }
        /* kafa derisi: kısa saç (fade); ön saç çizgisi */
        var sacCizgi = .6 - .55 * sst(.3, .95, ax) - .5 * sst(.3, -.6, d.z);
        var sacA = sst(sacCizgi - .03, sacCizgi + .05, d.y);
        if (sacA > 0) {
          var sg = sacA * .86; R -= R * sg; G -= G * sg; B -= B * sg * .95;
          if (r() < sacA * .95) { var q2 = .7 + r() * .25; R = R * (1 - q2) + 26 * q2; G = G * (1 - q2) + 18 * q2; B = B * (1 - q2) + 13 * q2; }
        }
        D[k] = Math.max(0, Math.min(255, R)); D[k + 1] = Math.max(0, Math.min(255, G)); D[k + 2] = Math.max(0, Math.min(255, B)); D[k + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      /* kaşlar: tel tel, iç başlangıç kalın ve dik, dış uç ince ve yana yatık */
      [-1, 1].forEach(function (s) {
        for (var n = 0; n < 1900; n++) {
          var f = r(), ax2 = .07 + f * .43, ym = .335 + .06 * Math.sin(Math.PI * Math.min(1, (ax2 - .05) / .5)) - .012 * f;
          var kal = .075 * (1 - f) + .03 * f, yy = ym + (r() - .5) * kal;
          var bx = s * ax2, bz = Math.sqrt(Math.max(0, 1 - bx * bx - yy * yy));
          var uv = uvYon(bx, yy, bz), px = uv.u * TW, py = uv.v * TH;
          var aci = (1 - f) * -1.25 + f * -.25 + (r() - .5) * .35;   /* iç: yukarı, dış: yana */
          var L = 7 + r() * 8;
          x.strokeStyle = 'rgba(' + (24 + r() * 14 | 0) + ',' + (15 + r() * 8 | 0) + ',10,' + (.55 + r() * .4) + ')';
          x.lineWidth = .9 + r() * .9; x.beginPath(); x.moveTo(px, py);
          x.lineTo(px + Math.cos(aci) * L * s * (s < 0 ? -1 : 1) * (s < 0 ? -1 : 1), py + Math.sin(aci) * L);
          x.stroke();
        }
      });
    })();
    var tenTex = new T.CanvasTexture(tenTuval); tenTex.encoding = T.sRGBEncoding; tenTex.anisotropy = 4;
    var gozenek = (function () {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d'), im = x.createImageData(1024, 512), D = im.data, t = 5;
      for (var i = 0; i < D.length; i += 4) { t = (t * 16807) % 2147483647; var v = 128 + (t / 2147483647 - .5) * 70; D[i] = D[i + 1] = D[i + 2] = v; D[i + 3] = 255; }
      x.putImageData(im, 0, 0); return new T.CanvasTexture(c);
    })();
    var tenM = new T.MeshPhysicalMaterial({ map: tenTex, bumpMap: gozenek, bumpScale: .0025, roughness: .5, clearcoat: .06, clearcoatRoughness: .5 });
    tenM.emissive = new T.Color(0x3a1206).convertSRGBToLinear(); tenM.emissiveIntensity = .08;
    ten.color.set(0xc68c6a).convertSRGBToLinear(); tenKoyu.color.set(0xb47a5c).convertSRGBToLinear();

    var bGeo = new T.SphereGeometry(1, 200, 150), bPos = bGeo.attributes.position, N = bPos.count;
    var taban = new Float32Array(N * 3), wCene = new Float32Array(N), wUst = new Float32Array(N), wKasS = new Float32Array(N), wKasL = new Float32Array(N), wGulus = new Float32Array(N);
    (function () {
      var vv = new T.Vector3();
      for (var i = 0; i < N; i++) {
        vv.fromBufferAttribute(bPos, i).normalize();
        var p = sekil(vv); taban[i * 3] = p.x; taban[i * 3 + 1] = p.y; taban[i * 3 + 2] = p.z;
        wCene[i] = sst(AGIZ_Y + .006, AGIZ_Y - .01, vv.y) * sst(-.4, .2, vv.z) * (1 - sst(.6, .9, Math.abs(vv.x)) * sst(-.45, -.15, vv.y));
        wUst[i] = gs(vv, 0, -.41, .93, .2, .05, .3);
        wKasS[i] = gs(vv, -.28, .38, .9, .24, .1, .35); wKasL[i] = gs(vv, .28, .38, .9, .24, .1, .35);
        wGulus[i] = gs(vv, -.2, -.45, .85, .07, .07, .3) + gs(vv, .2, -.45, .85, .07, .07, .3);
        bPos.setXYZ(i, p.x, p.y, p.z);
      }
    })();
    bGeo.computeVertexNormals();
    var kafa = new T.Mesh(bGeo, tenM); kafa.position.copy(HC); kafa.scale.setScalar(HR); bas.add(kafa);
    var sonYuz = '';
    function yuzGuncelle(acik, kasS, kasL, gulus) {
      var anahtar = acik.toFixed(3) + kasS.toFixed(3) + kasL.toFixed(3) + gulus.toFixed(3);
      if (anahtar === sonYuz) return; sonYuz = anahtar;
      var a = acik * .2, ca = Math.cos(a), sa = Math.sin(a), hy = -.05, hz = -.2;
      for (var i = 0; i < N; i++) {
        var x = taban[i * 3], y = taban[i * 3 + 1], z = taban[i * 3 + 2], w = wCene[i];
        if (w > 0) { var yy = hy + (y - hy) * ca - (z - hz) * sa, zz = hz + (y - hy) * sa + (z - hz) * ca; y += (yy - y) * w; z += (zz - z) * w; }
        y += acik * .016 * wUst[i];
        y += kasS * .035 * wKasS[i] + kasL * .035 * wKasL[i];
        y += gulus * .02 * wGulus[i]; x *= 1 + gulus * .02 * wGulus[i];
        bPos.setXYZ(i, x, y, z);
      }
      bPos.needsUpdate = true; bGeo.computeVertexNormals();
    }

    /* --- kulaklar --- */
    [-1, 1].forEach(function (s) {
      var k = new T.Group(); k.position.set(s * .345, HC.y - .015, -.03); k.rotation.set(0, s * -.25, s * -.08); bas.add(k);
      var dis = kure(.07, ten, 0, 0, 0, .38, 1, .72); k.add(dis);
      var ic = kure(.045, tenKoyu, s * .012, -.005, .012, .3, .8, .55); k.add(ic);
      var mem = kure(.022, ten, 0, -.055, 0, .5, .9, .7); k.add(mem);
    });

    /* --- gözler --- */
    function irisDokusu() {
      var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), t = 3;
      function r() { t = (t * 16807) % 2147483647; return t / 2147483647; }
      var g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#050302'); g.addColorStop(.34, '#060403'); g.addColorStop(.37, '#24140a'); g.addColorStop(.6, '#43280f'); g.addColorStop(.86, '#2c1909'); g.addColorStop(.93, '#1d120a'); g.addColorStop(.97, '#e9e1da'); g.addColorStop(1, '#efe8e2');
      x.fillStyle = g; x.fillRect(0, 0, 256, 128);
      for (var i = 0; i < 700; i++) { var px = r() * 256, y0 = 46 + r() * 20; x.strokeStyle = 'rgba(' + (r() < .5 ? '100,66,36,' : '20,12,6,') + (.25 + r() * .35) + ')'; x.lineWidth = .6 + r(); x.beginPath(); x.moveTo(px, y0); x.lineTo(px + (r() - .5) * 2, y0 + 20 + r() * 40); x.stroke(); }
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; return tx;
    }
    var irisM = new T.MeshPhysicalMaterial({ map: irisDokusu(), roughness: .35 });
    var skleraM = new T.MeshPhysicalMaterial({ color: new T.Color(0xece4dc).convertSRGBToLinear(), roughness: .25 });
    var korneaM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: .18, depthWrite: false });
    var kirpikM = M(0x120a06, { p: .8 });
    var kapakM = M(0xbf8263, { p: .55, emis: 0x3a1206, ei: .08 });
    var gozler = [], kapaklar = [], altKapaklar = [], GR = .049;
    [-1, 1].forEach(function (s) {
      var sp = sekil(new T.Vector3(s * .33, .19, .9).normalize()).multiplyScalar(HR).add(HC);
      var g = new T.Group(); g.position.set(sp.x, sp.y, sp.z - GR * .5); bas.add(g);
      var top = new T.Group(); g.add(top);
      top.add(mesh(new T.SphereGeometry(GR, 48, 32), skleraM));
      var ir = mesh(new T.SphereGeometry(GR * 1.006, 48, 24, 0, Math.PI * 2, 0, .66), irisM); ir.rotation.x = Math.PI / 2; top.add(ir);
      var kor = mesh(new T.SphereGeometry(GR * 1.04, 48, 24, 0, Math.PI * 2, 0, .7), korneaM); kor.rotation.x = Math.PI / 2; top.add(kor);
      gozler.push(top);
      var ust = new T.Group(); g.add(ust);
      ust.add(mesh(new T.SphereGeometry(GR * 1.09, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), kapakM));
      var kir = mesh(new T.TorusGeometry(GR * 1.095, GR * .045, 6, 48, Math.PI * .7), kirpikM); kir.rotation.set(Math.PI / 2, 0, Math.PI * .15); kir.position.y = -.001; kir.scale.set(1, 1, 1); ust.add(kir);
      kapaklar.push(ust);
      var alt = new T.Group(); g.add(alt);
      alt.add(mesh(new T.SphereGeometry(GR * 1.07, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kapakM));
      altKapaklar.push(alt);
    });
    var kaslar = [{ position: { y: 0 }, rotation: {} }, { position: { y: 0 }, rotation: {} }]; /* kaşlar dokuda, yüzey deformasyonuyla oynar */

    /* --- saç: yana taranmış, tel dokulu; yanlar kısa (dokuda) --- */
    function telDokusu() {
      var c = document.createElement('canvas'); c.width = 512; c.height = 256; var x = c.getContext('2d'), t = 9;
      function r() { t = (t * 16807) % 2147483647; return t / 2147483647; }
      x.fillStyle = '#1c130e'; x.fillRect(0, 0, 512, 256);
      for (var i = 0; i < 2600; i++) { var px = r() * 512; x.strokeStyle = r() < .3 ? 'rgba(92,64,44,' + (.25 + r() * .35) + ')' : 'rgba(8,5,3,' + (.3 + r() * .4) + ')'; x.lineWidth = .7 + r() * 1.4; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + (r() - .5) * 20, 80, px + (r() - .5) * 20, 170, px + (r() - .5) * 26, 256); x.stroke(); }
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; return tx;
    }
    var telT = telDokusu();
    var sacM = new T.MeshPhysicalMaterial({ map: telT, bumpMap: telT, bumpScale: .004, roughness: .42, clearcoat: .25, clearcoatRoughness: .45 });
    function tutam(px, py, pz, sx, L, th, rx, ry, rz) {
      var d = new T.Group(); d.position.set(px, py, pz); d.rotation.set(rx, ry, rz);
      var m = mesh(new T.SphereGeometry(1, 64, 40), sacM); m.rotation.x = Math.PI / 2; m.scale.set(sx, L, th); d.add(m); bas.add(d); return d;
    }
    /* ana kütle kafatasını sarar; ön kısım kaldırılmış ve yana süpürülmüş */
    var kep = mesh(new T.SphereGeometry(HR * 1.025, 96, 48, 0, Math.PI * 2, 0, Math.PI * .36), sacM, 0, HC.y + .0, -.01);
    kep.scale.set(.89, 1.07, 1.0); kep.rotation.x = -.34; bas.add(kep);
    tutam(.02, HC.y + .38, .03, .33, .32, .09, -.28, 0, -.08);
    tutam(-.04, HC.y + .37, .26, .27, .13, .08, -.55, .12, -.14);
    tutam(.13, HC.y + .345, .24, .17, .12, .066, -.5, -.18, -.3);
    tutam(.2, HC.y + .31, .05, .14, .28, .064, -.2, 0, -.55);
    tutam(-.17, HC.y + .32, .12, .13, .26, .064, -.25, 0, .35);

    /* --- boyun --- */
    var boyun = mesh(new T.CylinderGeometry(.145, .165, .3, 32), ten, 0, 1.27, -.015); govde.add(boyun);

    /* --- gövde (sweatshirt) --- */
    var profil = [[0, -.2], [.43, -.2], [.46, .3], [.475, .7], [.47, .9], [.44, 1.0], [.36, 1.08], [.24, 1.13], [.165, 1.16], [0, 1.16]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var gov = mesh(new T.LatheGeometry(profil, 64), kazak, 0, 0, 0); gov.scale.set(1, 1, .58); govde.add(gov);
    var yaka = mesh(new T.TorusGeometry(.162, .032, 16, 48), kazakRib, 0, 1.155, 0); yaka.rotation.x = Math.PI / 2; yaka.scale.set(1, .62, 1); govde.add(yaka);

    /* --- kulaklık: boyunda; bant ensede, kulaklıklar köprücük kemiklerinde --- */
    var kulak = new T.Group(); kulak.position.set(0, 1.17, 0); govde.add(kulak);
    var band = mesh(new T.TorusGeometry(.2, .022, 12, 64, Math.PI), siyahMat); band.rotation.set(Math.PI / 2 - .25, 0, Math.PI); band.position.set(0, .02, -.02); kulak.add(band);
    [-1, 1].forEach(function (s) {
      var kup = new T.Group(); kup.position.set(s * .2, -.035, .09); kup.rotation.set(-.9, s * .35, 0); kulak.add(kup);
      var dis1 = mesh(new T.CylinderGeometry(.088, .092, .065, 40), siyah); kup.add(dis1);
      var kapak = mesh(new T.CylinderGeometry(.06, .06, .012, 32), siyahMat, 0, .036, 0); kup.add(kapak);
      var yastik = mesh(new T.CylinderGeometry(.084, .08, .04, 32), siyahMat, 0, -.05, 0); kup.add(yastik);
    });

    /* --- kollar --- */
    function kolKur(s) {
      var omuz = new T.Group(); omuz.position.set(s * .43, .96, 0); govde.add(omuz);
      omuz.add(kure(.12, kazak, 0, 0, 0, 1, 1, .9));
      var ust = mesh(new T.CylinderGeometry(.105, .095, .5, 24), kazak, 0, -.25, 0); omuz.add(ust);
      var dirsek = new T.Group(); dirsek.position.set(0, -.5, 0); omuz.add(dirsek);
      dirsek.add(kure(.095, kazak, 0, 0, 0));
      var alt = mesh(new T.CylinderGeometry(.092, .085, .42, 24), kazak, 0, -.21, 0); dirsek.add(alt);
      var manset = mesh(new T.CylinderGeometry(.088, .088, .06, 24), kazakRib, 0, -.42, 0); dirsek.add(manset);
      var bilek = new T.Group(); bilek.position.set(0, -.46, 0); dirsek.add(bilek);
      var el = new T.Group(); el.scale.set(1.45, 1.45, 1.45); el.position.y = .02; bilek.add(el);
      el.add(kure(.05, ten, 0, -.065, 0, 1.05, 1.25, .5));                     /* avuç */
      var parmak = [];
      [-.034, -.011, .012, .034].forEach(function (x, k) {
        var kok = new T.Group(); kok.position.set(s * x, -.118, 0); el.add(kok);
        var u1 = [.054, .058, .055, .045][k];
        kok.add(mesh(new T.CylinderGeometry(.0125, .0135, u1, 10), ten, 0, -u1 / 2, 0));
        kok.add(kure(.0132, ten, 0, 0, 0));
        var orta = new T.Group(); orta.position.set(0, -u1, 0); kok.add(orta);
        orta.add(kure(.0125, ten, 0, 0, 0));
        orta.add(mesh(new T.CylinderGeometry(.0112, .0122, u1 * .85, 10), ten, 0, -u1 * .42, 0));
        orta.add(kure(.0112, ten, 0, -u1 * .85, 0));
        parmak.push({ kok: kok, orta: orta });
      });
      var bp = new T.Group(); bp.position.set(s * -.05, -.05, .018); bp.rotation.set(.3, 0, s * -.75); el.add(bp);
      bp.add(mesh(new T.CylinderGeometry(.014, .016, .045, 10), ten, 0, -.022, 0));
      var bp2 = new T.Group(); bp2.position.set(0, -.045, 0); bp.add(bp2);
      bp2.add(kure(.014, ten, 0, 0, 0)); bp2.add(mesh(new T.CylinderGeometry(.0125, .014, .035, 10), ten, 0, -.017, 0)); bp2.add(kure(.0125, ten, 0, -.035, 0));
      var isaret = parmak[0].kok, parmaklar = { scale: { set: function () {} } };
      if (s === 1) { /* sol bilekte akıllı saat */
        var kayis = mesh(new T.CylinderGeometry(.09, .09, .04, 24), siyah, 0, -.39, 0); dirsek.add(kayis);
        var ekran = mesh(new T.BoxGeometry(.075, .05, .03), saatEkran, 0, -.39, .085); dirsek.add(ekran);
      }
      return { omuz: omuz, dirsek: dirsek, bilek: bilek, isaret: isaret, parmaklar: parmaklar, parmak: parmak, bp: bp2, el: el };
    }
    var sag = kolKur(-1), sol = kolKur(1); /* izleyiciye göre: sag = ekranın solu */

    /* --- pozlar: kol açıları (omuz x/z, dirsek x, bilek), baş, kaş, göz --- */
    var POZ = {
      konus:  { sO: [-.05, .1], sD: -.5, lO: [-.05, .1], lD: -.5, basX: 0, basY: 0, basZ: 0, kas: 0, goz: 0, isaret: 0 , kivrim: 0.55, kivrim2: 0.55 , gulus: 0.2 },
      isaret: { sO: [-.6, -.05], sD: -2.35, lO: [-.05, .1], lD: -.55, basX: -.14, basY: -.16, basZ: .05, kas: .35, goz: .3, isaret: 1, kivrim: 1.35, kivrim2: .6 , gulus: 0.35 },
      sasir:  { sO: [-.75, -.25], sD: -1.75, lO: [-.75, -.25], lD: -1.75, basX: -.1, basY: 0, basZ: 0, kas: 1, goz: .9, isaret: 0 , kivrim: 0.12, kivrim2: 0.12 , gulus: 0 },
      say:    { sO: [-.6, .05], sD: -1.2, lO: [-.45, .05], lD: -1.35, basX: .04, basY: .08, basZ: -.04, kas: .25, goz: .2, isaret: .7 , kivrim: 0.35, kivrim2: 0.4 , gulus: 0.3 },
      el:     { sO: [-1.85, .7], sD: -.85, lO: [-.05, .1], lD: -.5, basX: 0, basY: -.06, basZ: .06, kas: .45, goz: .3, isaret: 0 , kivrim: .1, kivrim2: .55 , gulus: 0.4 },
      dusun:  { sO: [-.55, -.15], sD: -2.2, lO: [-.35, -.2], lD: -1.5, basX: .06, basY: .14, basZ: -.08, kas: -.3, goz: -.1, isaret: .9 , kivrim: 1.1, kivrim2: 0.7 , gulus: -0.05 }
    };
    function pozKaris(a, b, f) {
      var A = POZ[a] || POZ.konus, B = POZ[b] || POZ.konus, o = {};
      Object.keys(A).forEach(function (k) { o[k] = Array.isArray(A[k]) ? [karis(A[k][0], B[k][0], f), karis(A[k][1], B[k][1], f)] : karis(A[k], B[k], f); });
      return o;
    }

    function ciz(d) {
      d = d || {}; var t = d.t || 0, ag = Math.max(0, Math.min(1, d.agiz || 0));
      var P = pozKaris(d.onPoz || d.poz || 'konus', d.poz || 'konus', yum(d.pozGecis == null ? 1 : d.pozGecis));
      /* nefes, sallanma */
      var nefes = Math.sin(t * 2.1) * .5 + .5;
      govde.position.y = nefes * .012 + (d.ziplama || 0);
      govde.rotation.y = Math.sin(t * .7) * .05 + (d.donus || 0);
      govde.rotation.z = Math.sin(t * .9 + 1) * .012;
      /* baş: konuşmaya bağlı başı sallama */
      bas.rotation.x = P.basX + Math.sin(t * 3.3) * .025 * (.3 + ag) - ag * .04;
      bas.rotation.y = P.basY + Math.sin(t * 1.1 + .4) * .06;
      bas.rotation.z = P.basZ + Math.sin(t * .8) * .025;
      /* göz kırpma: ~3,5 sn'de bir */
      var kp = (t + 1.3) % 3.6, kirp = kp < .14 ? Math.sin(kp / .14 * Math.PI) : 0;
      if (d.kirp != null) kirp = d.kirp;
      kapaklar.forEach(function (k) { k.rotation.x = karis(-.5 - P.goz * .28, .32, kirp); });
      altKapaklar.forEach(function (k) { k.rotation.x = karis(.6 + P.goz * .1, .12, kirp * .6); });
      var b = d.bak || { x: Math.sin(t * .6) * .08, y: 0 };
      gozler.forEach(function (g) { g.rotation.y = b.x * .45; g.rotation.x = -b.y * .4; });
      /* çene, dudak, kaş ve gülümseme yüzey deformasyonu */
      var acil = Math.min(1, ag * (1 + P.goz * .3)), kasY = P.kas + ag * .18;
      yuzGuncelle(acil, kasY, kasY, P.gulus != null ? P.gulus : .15);
      /* kollar */
      function kol(k, O, D, s, ek) {
        var yon = s ? 1 : -1; k.omuz.rotation.x = O[0] + Math.sin(t * 1.7 + s) * .03; k.omuz.rotation.z = yon * O[1];
        k.dirsek.rotation.x = D + (ek || 0); k.bilek.rotation.x = 0;
      }
      kol(sag, P.sO, P.sD, 0, d.poz === 'el' ? 0 : Math.sin(t * 4.1) * .05 * ag);
      kol(sol, P.lO, P.lD, 1, Math.sin(t * 3.7 + 1) * .05 * ag);
      if (d.poz === 'el') sag.bilek.rotation.z = Math.sin(t * 9) * .45 * (d.pozGecis == null ? 1 : yum(d.pozGecis));
      else sag.bilek.rotation.z = 0;
      /* işaret parmağı uzar, diğerleri bükülür */
      function elPoz(k, kivrim, isaretDuz) {
        k.parmak.forEach(function (f, j) {
          var c = j === 0 ? karis(kivrim, 0, isaretDuz) : kivrim + j * .08;
          f.kok.rotation.x = c * 1.0; f.orta.rotation.x = c * 1.15;
        });
        k.bp.rotation.x = kivrim * .5;
        k.el.rotation.y = 0;
      }
      elPoz(sag, P.kivrim + Math.sin(t * 2.3) * .05, P.isaret);
      elPoz(sol, P.kivrim2 != null ? P.kivrim2 : P.kivrim, 0);
      r3.render(sahne, kam);
      return tuval;
    }
    return { tuval: tuval, ciz: ciz, POZLAR: Object.keys(POZ), kamera: kam, sahne: sahne };
  }
  kok.KARAKTER = { kur: kur };
})(typeof window !== 'undefined' ? window : this);
