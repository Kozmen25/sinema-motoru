/*
  Stil Defteri — @omershowr anlatıcısı, v2: Ömer'in fotoğraf referansına göre yeniden tasarım
  (oval yüz, belirgin çene, kirli sakal + bıyık, koyu kalın düz kaş, dolgun düz burun, gözlüksüz,
  üstü kaldırılmış kısa siyah saç, gri polo yaka tişört, koyu kot).
  Eski sürüm notu: (referans videodaki karakter yapısı)
  Referans: büyük yuvarlak kafa, yuvarlak koyu burun, ince çizgi ağız, küçük kulaklar, beyaz tişört,
  lacivert pantolon, mat malzemeler. Ömer'e göre değişenler: kalın kemerli koyu kaşlar, badem koyu kahve
  gözler (hafif ağır kapak), yanları kısa üstü kaldırılmış koyu saç. Gözlük yok.
  API: KARAKTER_REF.kur(w, h, { harici: true }) → { kok, bas, ciz(d) }
*/
(function (kok) {
  'use strict';
  var T = null;
  function C(h) { return new T.Color(h).convertSRGBToLinear(); }
  function M(h, o) { o = o || {}; var m = new T.MeshStandardMaterial({ color: C(h), roughness: o.p != null ? o.p : .78, metalness: 0 }); if (o.harita) { m.map = o.harita; m.color.set(0xffffff); } return m; }
  function mesh(g, m, x, y, z) { var a = new T.Mesh(g, m); a.position.set(x || 0, y || 0, z || 0); a.castShadow = a.receiveShadow = true; return a; }
  function kure(r, m, x, y, z, sx, sy, sz) { var a = mesh(new T.SphereGeometry(r, 48, 32), m, x, y, z); a.scale.set(sx || 1, sy || 1, sz || 1); return a; }
  function tup(n, r, m) { var e = new T.CatmullRomCurve3(n.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })); return mesh(new T.TubeGeometry(e, 32, r, 12, false), m); }
  function yuvarlakKutu(w, h, d, r, m) {
    var s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + ww, y - r); s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y); s.lineTo(x + ww + r, y + hh); s.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
    s.lineTo(x, y + hh + r); s.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    var g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * .98, bevelSegments: 8, curveSegments: 16 });
    g.translate(0, 0, -(d - 2 * r) / 2); return mesh(g, m);
  }
  function karis(a, b, f) { return a + (b - a) * f; }
  function yum(f) { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }
  function kumas(hex, kirisik) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, 256, 256);
    var t = 3; function r() { t = (t * 16807) % 2147483647; return t / 2147483647; }
    for (var i = 0; i < (kirisik ? 60 : 0); i++) { x.strokeStyle = 'rgba(0,0,0,' + (.012 + r() * .015) + ')'; x.lineWidth = 3 + r() * 6; x.beginPath(); var y = r() * 256; x.moveTo(0, y); x.bezierCurveTo(80, y + (r() - .5) * 30, 170, y + (r() - .5) * 30, 256, y + (r() - .5) * 20); x.stroke(); }
    for (var j = 0; j < 9000; j++) { x.fillStyle = 'rgba(' + (r() < .5 ? '255,255,255,' : '0,0,0,') + (r() * .035) + ')'; x.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx;
  }

  function kur(w, h, ayar) {
    T = window.THREE; ayar = ayar || {};
    var sahne = new T.Group();
    var ten = M(0xdcab89, { p: .6 }), tenKoyu = M(0xc08f70, { p: .65 }), burunM = M(0xd39c7b, { p: .6 }), gozAlti = M(0xc99577, { p: .75 });
    var tisort = M(0xa8a1ab, { p: .92, harita: kumas('#a8a1ab', false) }), pantolon = M(0x4a494c, { p: .88, harita: kumas('#4a494c', true) }), dugme = M(0xe9e7e0, { p: .35 });
    var ayakkabi = M(0xe9e7e3, { p: .6 }), taban = M(0xc9c6c0, { p: .7 });
    var sac = M(0x0d0907, { p: .5 }), sacKisa = M(0x1c1511, { p: .92 }), kasM = M(0x0e0907, { p: .8 });
    var beyaz = new T.MeshStandardMaterial({ color: C(0xf3efe9), roughness: .25 }), iris = new T.MeshStandardMaterial({ color: C(0x4a2812), roughness: .12 }), bebek = new T.MeshStandardMaterial({ color: C(0x080503), roughness: .1 });
    var parilti = new T.MeshBasicMaterial({ color: 0xffffff }), agizM = M(0x4a1e1a, { p: .7 }), cizgiM = M(0x5a2a22, { p: .7 });

    var govde = new T.Group(); sahne.add(govde);
    /* --- gövde: beyaz tişört, yuvarlatılmış blok --- */
    /* fit gövde: geniş omuz, dar bel (V), tişört hafif oturan */
    var prof = [[0, -.12], [.3, -.12], [.31, .05], [.34, .3], [.42, .58], [.47, .8], [.46, .9], [.38, .98], [.24, 1.03], [.15, 1.05], [0, 1.05]].map(function (q) { return new T.Vector2(q[0], q[1]); });
    var gov = mesh(new T.LatheGeometry(prof, 64), tisort); gov.scale.set(1.12, 1, .64); govde.add(gov);
    var etek = mesh(new T.TorusGeometry(.31, .025, 10, 48), tisort, 0, -.1, 0); etek.rotation.x = Math.PI / 2; etek.scale.set(1.12, .64, 1); govde.add(etek);
    var kalca = mesh(new T.SphereGeometry(.33, 48, 24), pantolon, 0, -.2, 0); kalca.scale.set(1.04, .44, .64); govde.add(kalca);
    var bacaklar = [];
    [-1, 1].forEach(function (s) {
      var kb = new T.Group(); kb.position.set(s * .16, -.24, 0); govde.add(kb);
      kb.add(mesh(new T.CylinderGeometry(.165, .14, .56, 24), pantolon, 0, -.28, 0));
      var diz = new T.Group(); diz.position.set(0, -.56, 0); kb.add(diz); diz.add(kure(.14, pantolon, 0, 0, 0));
      diz.add(mesh(new T.CylinderGeometry(.135, .115, .54, 24), pantolon, 0, -.27, 0));
      var a = yuvarlakKutu(.2, .13, .36, .06, ayakkabi); a.position.set(0, -.57, .06); diz.add(a);
      var tb = yuvarlakKutu(.21, .04, .38, .015, taban); tb.position.set(0, -.635, .06); diz.add(tb);
      bacaklar.push({ kalca: kb, diz: diz });
    });
    /* --- baş: oval, belirgin çene; kısa kalın boyun; polo yaka --- */
    var bas = new T.Group(); bas.position.set(0, 1.14, 0); bas.scale.set(.76, .76, .76); govde.add(bas);
    govde.add(mesh(new T.CylinderGeometry(.17, .19, .3, 28), ten, 0, 1.08, 0));
    var yaka = mesh(new T.TorusGeometry(.185, .026, 10, 40), tisort, 0, 1.03, -.01); yaka.rotation.x = Math.PI / 2; yaka.scale.set(1, .85, 1); govde.add(yaka);
    [-1, 1].forEach(function (s) {
      var kanat = mesh(new T.BoxGeometry(.13, .075, .02), tisort, s * .1, 1.02, .2); kanat.rotation.set(-.35, s * -.35, s * -.5); govde.add(kanat);
    });
    var plaket = yuvarlakKutu(.06, .2, .026, .008, tisort); plaket.position.set(0, .835, .286); plaket.rotation.x = -.08; govde.add(plaket);
    [.885, .825].forEach(function (y) { govde.add(kure(.012, dugme, 0, y, .30, 1, 1, .6)); });
    var BY = .5; /* baş merkezi (yüz: BY) */
    (function () {
      var n = [], R = .192;
      for (var i = 0; i < 40; i++) {
        var f = i / 40 * Math.PI * 2, on = Math.max(0, Math.cos(f)), cok = Math.pow(on, 3.2);
        n.push([Math.sin(f) * (R + .012 * cok), 1.088 - .118 * cok, Math.cos(f) * (R * .92 + .082 * cok)]);
      }
      var zc = new T.CatmullRomCurve3(n.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }), true);
      govde.add(new T.Mesh(new T.TubeGeometry(zc, 160, .0068, 8, true), gumus));
      govde.add(kure(.016, gumus, 0, .948, .266, 1, 1.4, .55));  /* kolye ucu */
    })();
    var gumus = new T.MeshStandardMaterial({ color: C(0xb4b8bd), roughness: .34, metalness: .65 });
    var HY = BY + .03; /* kafa küresinin merkezi */
    function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    /* tek parça oval kafa: üstü küre, altı uzayıp daralan (kare çeneli) */
    function kafaGeo() {
      var g = new T.SphereGeometry(1, 128, 96), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.max(0, -y);
        var nx = 1 - .17 * Math.pow(t, 2.0) + .03 * Math.sin(Math.min(1, t) * Math.PI), nz = 1 - .03 * t;
        p.setXYZ(i, x * .54 * nx, y * .55 * (y < 0 ? 1.0 : 1), z * .505 * nz);
      }
      g.computeVertexNormals(); return g;
    }
    var kafa = mesh(kafaGeo(), ten, 0, HY, 0); bas.add(kafa);
    [-1, 1].forEach(function (s) { bas.add(kure(.1, tenKoyu, s * .515, BY - .02, -.01, .42, .85, .65)); });  /* kulak */
    /* burun: düz sırt, dolgun uç, belirgin kanat */
    bas.add(tup([[0, BY + .09, .445], [0, BY + .0, .482], [0, BY - .06, .51]], .021, burunM));
    bas.add(kure(.04, burunM, 0, BY - .07, .512, 1.12, .9, .92));
    [-1, 1].forEach(function (s) { bas.add(kure(.021, burunM, s * .033, BY - .08, .486, 1, .85, .8)); });
    /* ağız: ince çizgi; alt dudak dolgun; konuşurken koyu iç açılır */
    var agiz = new T.Group(); agiz.position.set(0, BY - .265, .421); bas.add(agiz);
    var cizgi = tup([[-.105, .02, -.036], [-.05, -.004, .004], [.05, -.004, .004], [.105, .02, -.036]], .0105, cizgiM); agiz.add(cizgi);
    agiz.add(kure(.05, M(0xb06b58, { p: .6 }), 0, -.024, -.012, 1.25, .38, .5));
    var ic = kure(.06, agizM, 0, -.012, -.01, 1.3, .15, .4); agiz.add(ic);
    /* gözler (Ömer): iri badem, çok koyu kahve, derin oturmuş, hafif ağır üst kapak */
    var gozler = [], kapaklar = [], kaslar = [];
    [-1, 1].forEach(function (s) {
      var g = new T.Group(); g.position.set(s * .2, BY + .085, .44); g.rotation.y = s * .36; bas.add(g);
      var sk = kure(.098, beyaz, 0, 0, 0, 1.18, .88, .55); g.add(sk);
      var ir = new T.Group(); g.add(ir);
      ir.add(kure(.066, iris, 0, -.004, .031, 1, 1, .45)); ir.add(kure(.034, bebek, 0, -.004, .05, 1, 1, .4)); ir.add(kure(.015, parilti, -.02, .02, .057, 1, 1, .4));
      gozler.push(ir);
      ir.add(kure(.044, M(0x7a4a22, { p: .3 }), 0, -.004, .0395, 1, 1, .3));
      ir.add(kure(.008, parilti, .022, -.025, .056, 1, 1, .4));
      var kp = mesh(new T.SphereGeometry(.118, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), ten); kp.scale.set(1.0, .95, .62); g.add(kp); kapaklar.push(kp);
      /* kaş (Ömer): kalın, çok koyu, düz ve göze yakın */
      var kg = new T.Group(); kg.position.set(s * .2, BY + .085, .44); kg.rotation.y = s * .36; bas.add(kg);
      var kt = tup([[s * -.105, .122, .03], [s * -.05, .146, .042], [s * .04, .152, .036], [s * .125, .128, -.01]], .0185, kasM); kt.scale.set(1, 1, .55); kg.add(kt);
      kaslar.push(kg);
    });
    /* saç: tek parça kabuk; yanlar kısa (fade), üst dokulu ve öne-yukarı süpürülmüş; şakaklar hafif geri çekilmiş */
    (function () {
      var g = new T.SphereGeometry(1, 160, 96, 0, Math.PI * 2, 0, Math.PI * .66), p = g.attributes.position, col = new Float32Array(p.count * 3);
      var hat = [[0, .52], [25, .52], [45, .47], [60, .38], [75, .26], [100, .14], [130, .0], [180, -.1]];
      function hairline(az, sgn) { az = az + (sgn > 0 ? -10 : 12); if (az < 0) az = 0; for (var i = 1; i < hat.length; i++) if (az <= hat[i][0]) { var f = (az - hat[i - 1][0]) / (hat[i][0] - hat[i - 1][0]); return hat[i - 1][1] + (hat[i][1] - hat[i - 1][1]) * f; } return hat[hat.length - 1][1]; }
      var rnd = 9; function r() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
      var kisa = C(0x3a2f2a), uzun = C(0x080605);
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i), az = Math.abs(Math.atan2(x, z)) * 180 / Math.PI, hl = hairline(az, x);
        if (y < hl) { var hr = Math.sqrt(Math.max(1e-6, x * x + z * z)), nr = Math.sqrt(1 - hl * hl); x = x / hr * nr; z = z / hr * nr; y = hl; }
        var rad = 1.012, up = sm(.25, .75, y), on = sm(-.15, .8, z) * sm(.4, .9, y);
        rad += .018 * up * up;
        var px = x * .54 * rad, py = y * .55 * rad, pz = z * .505 * rad;
        on *= sm(hl - .02, hl + .26, y); pz += .02 * on; py += .03 * on; px += .035 * on * sm(.1, .9, y);                                         /* ön tepe: yukarı-öne kaldırılmış */
        if (y > .64) { var kk = .9; px *= kk; py *= kk; pz *= kk; }   /* bere altında tepe saçı gömülü */
        p.setXYZ(i, px, py, pz);
        var cf = sm(.28, .62, y), mixc = [kisa.r + (uzun.r - kisa.r) * cf, kisa.g + (uzun.g - kisa.g) * cf, kisa.b + (uzun.b - kisa.b) * cf];
        col[i * 3] = mixc[0]; col[i * 3 + 1] = mixc[1]; col[i * 3 + 2] = mixc[2];
      }
      g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
      var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; var x2 = cv.getContext('2d'); x2.fillStyle = '#808080'; x2.fillRect(0, 0, 1024, 512);
      for (var k = 0; k < 2600; k++) { var a = r(), l = 20 + r() * 110, b = r() * 400; x2.strokeStyle = 'rgba(' + (r() < .5 ? '255,255,255,' : '0,0,0,') + (.12 + r() * .25) + ')'; x2.lineWidth = 1.2 + r() * 1.4; x2.beginPath(); x2.moveTo(a * 1024, b); x2.lineTo(a * 1024 + (r() - .5) * 8, b + l); x2.stroke(); }
      var bt = new T.CanvasTexture(cv); bt.wrapS = T.RepeatWrapping;
      var sacM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, bumpMap: bt, bumpScale: .12 });
      var sacK = new T.Mesh(g, sacM); sacK.position.set(0, HY, -.012); sacK.rotation.x = -.1; sacK.castShadow = true; bas.add(sacK);
    })();


    /* kasket (Peaky Blinders): yassı tüvit tepe, öne uzanan sert siperlik */
    (function () {
      var g = new T.SphereGeometry(1, 144, 96, 0, Math.PI * 2, 0, Math.PI * .72), p = g.attributes.position;
      var rim = [[0, .42], [30, .4], [60, .33], [90, .24], [130, .18], [180, .16]];
      function rimY(az) { for (var i = 1; i < rim.length; i++) if (az <= rim[i][0]) { var f = (az - rim[i - 1][0]) / (rim[i][0] - rim[i - 1][0]); return rim[i - 1][1] + (rim[i][1] - rim[i - 1][1]) * f; } return rim[rim.length - 1][1]; }
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i), az = Math.abs(Math.atan2(x, z)) * 180 / Math.PI, ry = rimY(az);
        if (y < ry) { var hr = Math.sqrt(Math.max(1e-6, x * x + z * z)), nr = Math.sqrt(1 - ry * ry); x = x / hr * nr; z = z / hr * nr; y = ry; }
        var up = sm(.3, 1, y);
        var rad = 1.07 + .05 * up;                               /* tepe hafif taşkın, kenarlar kafaya yakın */
        var bul = sm(.15, .55, y) * (1 - sm(.7, 1, y)); var px = x * .54 * rad * (1 + .2 * bul), py = y * .55 * rad * .6 + .21 * up - .08 * z * up, pz = z * .505 * rad * (1 + .12 * bul) + .07 * bul * Math.max(0, z) + .03 * up;
        p.setXYZ(i, px, py, pz);
      }
      g.computeVertexNormals();
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; var c2 = cv.getContext('2d');
      c2.fillStyle = '#5b5750'; c2.fillRect(0, 0, 512, 512);
      for (var k = 0; k < 60000; k++) { var v = Math.random(); c2.fillStyle = v < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; c2.fillRect(Math.random() * 512, Math.random() * 512, 1, 1); }
      var tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(2, 1); tx.anisotropy = 4;
      var bm = new T.MeshStandardMaterial({ map: tx, bumpMap: tx, bumpScale: .05, roughness: .95, side: T.DoubleSide });
      var bere = new T.Group(); bere.position.set(0, HY + .075, -.03); bere.rotation.x = -.16; bas.add(bere);
      var kapak = new T.Mesh(g, bm); kapak.castShadow = true; bere.add(kapak);
      /* siperlik */
      var sh = new T.Shape(); sh.absellipse(0, 0, .34, .31, 0, Math.PI, false); sh.lineTo(-.34, 0);
      var sg = new T.ExtrudeGeometry(sh, { depth: .026, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 32 });
      sg.rotateX(Math.PI / 2);
      var sip = new T.Mesh(sg, M(0x45423c, { p: .85 })); sip.position.set(0, .19, .44); sip.rotation.x = .12; sip.castShadow = true; bere.add(sip);
      var bp = []; for (var q = 0; q < 120; q++) { var aq = q / 120 * Math.PI * 2 - Math.PI, ryq = rimY(Math.abs(aq) * 180 / Math.PI), nq = Math.sqrt(1 - ryq * ryq), rq = 1.1; bp.push(new T.Vector3(Math.sin(aq) * nq * .54 * rq, ryq * .55 * rq - .01, Math.cos(aq) * nq * .505 * rq)); }
      var band = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(bp, true), 240, .03, 12, true), M(0x3c3934, { p: .9 })); band.castShadow = true; bere.add(band);
      /* tepe düğmesi + yan dikiş */
      bere.add(kure(.026, bm, 0, .6, .0, 1, .6, 1));
    })();

    /* --- kollar: kısa kollu tişört, ten rengi kol, basit parmaklı el --- */
    function kolKur(s) {
      var omuz = new T.Group(); omuz.position.set(s * .53, .86, 0); govde.add(omuz);
      var kolluk = mesh(new T.CylinderGeometry(.15, .145, .3, 24), tisort, 0, -.1, 0); omuz.add(kolluk); omuz.add(kure(.152, tisort, 0, 0, 0, 1, 1, .95));
      omuz.add(mesh(new T.CylinderGeometry(.118, .1, .42, 20), ten, 0, -.36, 0));
      var dirsek = new T.Group(); dirsek.position.set(0, -.55, 0); omuz.add(dirsek);
      dirsek.add(kure(.1, ten, 0, 0, 0));
      dirsek.add(mesh(new T.CylinderGeometry(.098, .078, .42, 20), ten, 0, -.21, 0));
      var bilek = new T.Group(); bilek.position.set(0, -.44, 0); dirsek.add(bilek);
      if (s === 1) { /* sol bilek: dijital kol saati */
        var kayis = mesh(new T.TorusGeometry(.074, .014, 10, 36), M(0x1a1a1d, { p: .5 }), 0, -.02, 0); kayis.rotation.x = Math.PI / 2; kayis.scale.set(1, 1, 1.5); bilek.add(kayis);
        var kut = yuvarlakKutu(.075, .06, .026, .008, M(0x16161a, { p: .35 })); kut.position.set(s * .082, -.02, 0); kut.rotation.y = Math.PI / 2 * s; bilek.add(kut);
        var cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; var cx = cv.getContext('2d'); cx.fillStyle = '#0c1a16'; cx.fillRect(0, 0, 128, 96);
        cx.fillStyle = '#9cf5d2'; cx.font = 'bold 54px monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('21:40', 64, 44); cx.fillStyle = 'rgba(156,245,210,.55)'; cx.fillRect(14, 78, 100, 5);
        var ekr = new T.Mesh(new T.PlaneGeometry(.058, .043), new T.MeshStandardMaterial({ map: new T.CanvasTexture(cv), emissive: new T.Color(0x9cf5d2), emissiveMap: new T.CanvasTexture(cv), emissiveIntensity: .75, roughness: .2 }));
        ekr.position.set(s * .0965, -.02, 0); ekr.rotation.y = Math.PI / 2 * s; bilek.add(ekr);
      } else { /* sağ bilek: ince zarif gümüş bileklik */
        var bk = new T.Mesh(new T.TorusGeometry(.073, .0055, 8, 40), gumus); bk.position.set(0, -.015, 0); bk.rotation.x = Math.PI / 2; bilek.add(bk);
        var bk2 = new T.Mesh(new T.TorusGeometry(.073, .0035, 8, 40), gumus); bk2.position.set(0, -.037, 0); bk2.rotation.x = Math.PI / 2; bilek.add(bk2);
        bilek.add(kure(.0085, gumus, s * .073, -.026, 0, 1, 1, 1));
      }
      var el = new T.Group(); bilek.add(el);
      el.add(kure(.075, ten, 0, -.065, 0, 1.05, 1.15, .55));
      var parmak = [];
      [-.05, -.017, .017, .05].forEach(function (x, k) {
        var u = [.07, .078, .074, .062][k];
        var kk = new T.Group(); kk.position.set(s * x, -.14, 0); el.add(kk);
        kk.add(mesh(new T.CylinderGeometry(.019, .02, u, 10), ten, 0, -u / 2, 0)); kk.add(kure(.02, ten, 0, 0, 0));
        var orta = new T.Group(); orta.position.set(0, -u, 0); kk.add(orta);
        orta.add(kure(.019, ten, 0, 0, 0)); orta.add(mesh(new T.CylinderGeometry(.017, .019, u * .8, 10), ten, 0, -u * .4, 0)); orta.add(kure(.017, ten, 0, -u * .8, 0));
        parmak.push({ kok: kk, orta: orta });
      });
      var bp = new T.Group(); bp.position.set(s * -.075, -.05, .025); bp.rotation.set(.3, 0, s * -.75); el.add(bp);
      bp.add(mesh(new T.CylinderGeometry(.021, .024, .06, 10), ten, 0, -.03, 0));
      var bp2 = new T.Group(); bp2.position.set(0, -.06, 0); bp.add(bp2); bp2.add(kure(.021, ten, 0, 0, 0)); bp2.add(mesh(new T.CylinderGeometry(.019, .021, .05, 10), ten, 0, -.025, 0)); bp2.add(kure(.019, ten, 0, -.05, 0));
      return { omuz: omuz, dirsek: dirsek, bilek: bilek, el: el, parmak: parmak, bp: bp2 };
    }
    var sag = kolKur(-1), sol = kolKur(1);

    var POZ = {
      konus:  { sO: [-.05, .12], sD: -.45, lO: [-.05, .12], lD: -.45, basX: 0, basY: 0, basZ: 0, kas: 0, goz: 0, isaret: 0, kivrim: .55, kivrim2: .55 },
      isaret: { sO: [-.6, -.05], sD: -2.35, lO: [-.05, .12], lD: -.5, basX: -.12, basY: -.14, basZ: .05, kas: .35, goz: .3, isaret: 1, kivrim: 1.35, kivrim2: .6 },
      sasir:  { sO: [-.75, -.2], sD: -1.75, lO: [-.75, -.2], lD: -1.75, basX: -.1, basY: 0, basZ: 0, kas: 1, goz: .9, isaret: 0, kivrim: .12, kivrim2: .12 },
      say:    { sO: [-.6, .08], sD: -1.2, lO: [-.45, .08], lD: -1.35, basX: .04, basY: .08, basZ: -.04, kas: .25, goz: .2, isaret: .7, kivrim: .35, kivrim2: .4 },
      el:     { sO: [-1.85, .7], sD: -.85, lO: [-.05, .12], lD: -.45, basX: 0, basY: -.06, basZ: .06, kas: .45, goz: .3, isaret: 0, kivrim: .1, kivrim2: .55 },
      dusun:  { sO: [-.55, -.15], sD: -2.2, lO: [-.35, -.2], lD: -1.5, basX: .06, basY: .14, basZ: -.08, kas: -.3, goz: -.15, isaret: .9, kivrim: 1.1, kivrim2: .7 },
      yaz:    { sO: [-.55, -.25], sD: -.95, lO: [-.55, -.25], lD: -.95, basX: .18, basY: 0, basZ: 0, kas: -.1, goz: -.1, isaret: 0, kivrim: .5, kivrim2: .5 }
    };
    function pozKaris(a, b, f) { var A = POZ[a] || POZ.konus, B = POZ[b] || POZ.konus, o = {}; Object.keys(A).forEach(function (k) { o[k] = Array.isArray(A[k]) ? [karis(A[k][0], B[k][0], f), karis(A[k][1], B[k][1], f)] : karis(A[k], B[k], f); }); return o; }

    function ciz(d) {
      d = d || {}; var t = d.t || 0, ag = Math.max(0, Math.min(1, d.agiz || 0));
      var P = pozKaris(d.onPoz || d.poz || 'konus', d.poz || 'konus', yum(d.pozGecis == null ? 1 : d.pozGecis));
      govde.position.y = (Math.sin(t * 2.1) * .5 + .5) * .01 + (d.ziplama || 0);
      govde.rotation.y = Math.sin(t * .7) * .04; govde.rotation.z = Math.sin(t * .9 + 1) * .01;
      bas.rotation.x = P.basX + Math.sin(t * 3.3) * .022 * (.3 + ag) - ag * .03;
      bas.rotation.y = P.basY + Math.sin(t * 1.1 + .4) * .05; bas.rotation.z = P.basZ + Math.sin(t * .8) * .02;
      var kp = (t + 1.3) % 3.6, kirp = kp < .14 ? Math.sin(kp / .14 * Math.PI) : 0; if (d.kirp != null) kirp = d.kirp;
      kapaklar.forEach(function (k) { k.rotation.x = karis(-.62 - P.goz * .3, Math.PI / 2 + .05, kirp); });
      var b = d.bak || { x: Math.sin(t * .6) * .08, y: 0 }; gozler.forEach(function (g) { g.position.x = b.x * .018; g.position.y = b.y * .012; });
      kaslar.forEach(function (k, i) { var s = i ? 1 : -1; k.position.y = BY + .1 + P.kas * .04 + ag * .006; k.rotation.z = s * -P.kas * .1; });
      var ac = ag * (1 + P.goz * .3); ic.scale.y = .15 + ac * 1.3; ic.position.y = -.012 - ac * .02; cizgi.position.y = ac * .012;
      function kol(k, O, D, s, ek) { var yon = s ? 1 : -1; k.omuz.rotation.x = O[0] + Math.sin(t * 1.7 + s) * .03; k.omuz.rotation.z = yon * O[1]; k.dirsek.rotation.x = D + (ek || 0); }
      kol(sag, P.sO, P.sD, 0, d.poz === 'el' ? 0 : Math.sin(t * 4.1) * .05 * ag); kol(sol, P.lO, P.lD, 1, Math.sin(t * 3.7 + 1) * .05 * ag);
      sag.bilek.rotation.z = d.poz === 'el' ? Math.sin(t * 9) * .45 : 0;
      if (d.poz === 'yaz') { sag.bilek.rotation.x = Math.sin(t * 14) * .15; sol.bilek.rotation.x = Math.sin(t * 13 + 1) * .15; } else { sag.bilek.rotation.x = sol.bilek.rotation.x = 0; }
      function elPoz(k, kv, duz) { k.parmak.forEach(function (f, j) { var c = j === 0 ? karis(kv, 0, duz) : kv + j * .08; f.kok.rotation.x = c; f.orta.rotation.x = c * 1.15; }); k.bp.rotation.x = kv * .5; }
      elPoz(sag, P.kivrim + Math.sin(t * 2.3) * .05, P.isaret); elPoz(sol, P.kivrim2, 0);
      bacaklar.forEach(function (b) { b.kalca.rotation.x = d.otur ? -1.45 : 0; b.diz.rotation.x = d.otur ? 1.45 : 0; });
      if (d.sabit) { bas.rotation.set(P.basX, P.basY, P.basZ); govde.rotation.set(0, 0, 0); govde.position.y = 0; }
      return sahne;
    }
    return { kok: sahne, bas: bas, govde: govde, ciz: ciz, POZLAR: Object.keys(POZ) };
  }
  kok.KARAKTER_OMER2 = { kur: kur };
})(typeof window !== 'undefined' ? window : this);
