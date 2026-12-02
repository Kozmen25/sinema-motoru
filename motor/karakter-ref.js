/*
  Stil Defteri — @omershowr anlatıcısı (referans videodaki karakter yapısı)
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
    var ten = M(0xc48a66, { p: .72 }), tenKoyu = M(0xa86a4c, { p: .75 }), burunM = M(0xb87457, { p: .7 });
    var tisort = M(0xe8e5df, { p: .9, harita: kumas('#e8e5df', false) }), pantolon = M(0x1f2538, { p: .85, harita: kumas('#1f2538') });
    var ayakkabi = M(0xe9e7e3, { p: .6 }), taban = M(0xc9c6c0, { p: .7 });
    var sac = M(0x1a120d, { p: .62 }), sacKisa = M(0x2a1f19, { p: .9 }), kasM = M(0x17100b, { p: .8 });
    var beyaz = new T.MeshStandardMaterial({ color: C(0xf3efe9), roughness: .25 }), iris = new T.MeshStandardMaterial({ color: C(0x3a2212), roughness: .15 }), bebek = new T.MeshStandardMaterial({ color: C(0x080503), roughness: .1 });
    var parilti = new T.MeshBasicMaterial({ color: 0xffffff }), agizM = M(0x4a1e1a, { p: .7 }), cizgiM = M(0x5a2a22, { p: .7 });

    var govde = new T.Group(); sahne.add(govde);
    /* --- gövde: beyaz tişört, yuvarlatılmış blok --- */
    /* fit gövde: geniş omuz, dar bel (V), tişört hafif oturan */
    var prof = [[0, -.12], [.3, -.12], [.31, .05], [.34, .3], [.42, .58], [.47, .8], [.46, .9], [.38, .98], [.24, 1.03], [.15, 1.05], [0, 1.05]].map(function (q) { return new T.Vector2(q[0], q[1]); });
    var gov = mesh(new T.LatheGeometry(prof, 64), tisort); gov.scale.set(1.08, 1, .56); govde.add(gov);
    var etek = mesh(new T.TorusGeometry(.31, .025, 10, 48), tisort, 0, -.1, 0); etek.rotation.x = Math.PI / 2; etek.scale.set(1.08, .56, 1); govde.add(etek);
    var kalca = mesh(new T.SphereGeometry(.33, 48, 24), pantolon, 0, -.2, 0); kalca.scale.set(1.0, .42, .58); govde.add(kalca);
    var bacaklar = [];
    [-1, 1].forEach(function (s) {
      var kb = new T.Group(); kb.position.set(s * .16, -.24, 0); govde.add(kb);
      kb.add(mesh(new T.CylinderGeometry(.14, .12, .56, 24), pantolon, 0, -.28, 0));
      var diz = new T.Group(); diz.position.set(0, -.56, 0); kb.add(diz); diz.add(kure(.12, pantolon, 0, 0, 0));
      diz.add(mesh(new T.CylinderGeometry(.115, .1, .54, 24), pantolon, 0, -.27, 0));
      var a = yuvarlakKutu(.2, .13, .36, .06, ayakkabi); a.position.set(0, -.57, .06); diz.add(a);
      var tb = yuvarlakKutu(.21, .04, .38, .015, taban); tb.position.set(0, -.635, .06); diz.add(tb);
      bacaklar.push({ kalca: kb, diz: diz });
    });
    /* --- baş: büyük yuvarlak, kısa boyun --- */
    var bas = new T.Group(); bas.position.set(0, 1.2, 0); govde.add(bas);
    govde.add(mesh(new T.CylinderGeometry(.13, .15, .3, 24), ten, 0, 1.12, 0));
    var yaka = mesh(new T.TorusGeometry(.155, .022, 10, 40), tisort, 0, 1.04, 0); yaka.rotation.x = Math.PI / 2; yaka.scale.set(1, .8, 1); govde.add(yaka);
    var BY = .5; /* baş merkezi */
    bas.add(kure(.56, ten, 0, BY, 0, .98, 1.0, .92));
    [-1, 1].forEach(function (s) { var k = kure(.1, tenKoyu, s * .545, BY - .02, 0, .45, .9, .7); bas.add(k); });
    /* burun: yuvarlak, biraz koyu (referans) */
    bas.add(kure(.085, burunM, 0, BY - .06, .5, 1.05, .9, .8));
    /* ağız: ince çizgi; konuşurken koyu iç açılır */
    var agiz = new T.Group(); agiz.position.set(0, BY - .25, .47); bas.add(agiz);
    var cizgi = tup([[-.09, .004, -.02], [-.04, -.004, .004], [.04, -.004, .004], [.09, .004, -.02]], .009, cizgiM); agiz.add(cizgi);
    var ic = kure(.06, agizM, 0, -.012, -.006, 1.3, .15, .4); agiz.add(ic);
    /* gözler (Ömer): badem, koyu kahve, hafif ağır üst kapak */
    var gozler = [], kapaklar = [], kaslar = [];
    [-1, 1].forEach(function (s) {
      var g = new T.Group(); g.position.set(s * .19, BY + .1, .425); bas.add(g);
      var sk = kure(.075, beyaz, 0, 0, 0, 1.25, .78, .55); g.add(sk);
      var ir = new T.Group(); g.add(ir);
      ir.add(kure(.046, iris, 0, 0, .032, 1, 1, .45)); ir.add(kure(.024, bebek, 0, 0, .046, 1, 1, .4)); ir.add(kure(.011, parilti, -.016, .017, .053, 1, 1, .4));
      gozler.push(ir);
      var kp = mesh(new T.SphereGeometry(.088, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), ten); kp.scale.set(1.2, .9, .62); g.add(kp); kapaklar.push(kp);
      var alt = mesh(new T.SphereGeometry(.086, 32, 12, 0, Math.PI * 2, Math.PI * .78, Math.PI * .22), ten); alt.scale.set(1.2, .9, .6); g.add(alt);
      /* kaş (Ömer): kalın, çok koyu, iç başı güçlü, yumuşak yüksek kemer */
      var kg = new T.Group(); kg.position.set(s * .19, BY + .1, .425); bas.add(kg);
      var kt = tup([[s * -.11, .105, .02], [s * -.04, .145, .03], [s * .05, .158, .02], [s * .13, .12, -.02]], .03, kasM); kt.scale.set(1, 1, .55); kg.add(kt);
      kg.add(kure(.036, kasM, s * -.112, .1, .02, 1.3, .95, .55));
      kaslar.push(kg);
    });
    /* saç (Ömer): yanlar ve ense kısa (fade), üst dokulu ve öne-yukarı kaldırılmış, hafif yana süpürülmüş */
    var fade = mesh(new T.SphereGeometry(.566, 64, 32, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .5), sacKisa, 0, BY + .0, -.005); fade.scale.set(.99, 1.01, .93); fade.rotation.x = -.12; bas.add(fade);
    var kep = mesh(new T.SphereGeometry(.57, 64, 32, 0, Math.PI * 2, 0, Math.PI * .32), sac, 0, BY + .01, -.01); kep.scale.set(.97, 1.04, .92); kep.rotation.x = -.3; bas.add(kep);
    [[-.16, .47, .2, .2, .08, .3, -.55, .1, -.25], [.0, .5, .2, .22, .085, .32, -.5, 0, -.1], [.16, .47, .17, .18, .08, .28, -.5, -.1, .15],
     [-.08, .52, -.02, .24, .08, .34, -.15, 0, -.08], [.12, .51, -.04, .22, .08, .32, -.12, 0, .06], [-.2, .44, -.14, .18, .08, .3, .1, 0, -.3], [.2, .43, -.16, .18, .08, .3, .1, 0, .3],
     [-.05, .48, .36, .26, .085, .14, -.85, 0, -.12], [.13, .46, .35, .17, .075, .12, -.8, 0, .2], [-.21, .44, .31, .14, .07, .12, -.75, 0, -.35]
    ].forEach(function (a) { var k = kure(1, sac, a[0], BY + a[1], a[2], a[3], a[4], a[5]); k.rotation.set(a[6], a[7], a[8]); bas.add(k); });

    /* --- kollar: kısa kollu tişört, ten rengi kol, basit parmaklı el --- */
    function kolKur(s) {
      var omuz = new T.Group(); omuz.position.set(s * .5, .86, 0); govde.add(omuz);
      var kolluk = mesh(new T.CylinderGeometry(.15, .14, .3, 24), tisort, 0, -.1, 0); omuz.add(kolluk); omuz.add(kure(.155, tisort, 0, 0, 0, 1, 1, .95));
      omuz.add(mesh(new T.CylinderGeometry(.1, .085, .42, 20), ten, 0, -.36, 0));
      var dirsek = new T.Group(); dirsek.position.set(0, -.55, 0); omuz.add(dirsek);
      dirsek.add(kure(.085, ten, 0, 0, 0));
      dirsek.add(mesh(new T.CylinderGeometry(.083, .07, .42, 20), ten, 0, -.21, 0));
      var bilek = new T.Group(); bilek.position.set(0, -.44, 0); dirsek.add(bilek);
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
      return sahne;
    }
    return { kok: sahne, bas: bas, govde: govde, ciz: ciz, POZLAR: Object.keys(POZ) };
  }
  kok.KARAKTER_REF = { kur: kur };
})(typeof window !== 'undefined' ? window : this);
