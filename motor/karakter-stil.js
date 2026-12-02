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
    var harici = !!ayar.harici;
    var sahne = harici ? new T.Group() : new T.Scene();
    var kam = new T.PerspectiveCamera(24, w / h, .1, 50);
    kam.position.set(0, 1.55, 6.0); kam.lookAt(0, 1.42, 0);
    var tuval = null, r3 = null;
    if (!harici) {
      tuval = document.createElement('canvas');
      r3 = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r3.setPixelRatio(1); r3.setSize(w, h, false); r3.setClearColor(0x000000, 0);
      r3.outputEncoding = T.sRGBEncoding; r3.toneMapping = T.ACESFilmicToneMapping; r3.toneMappingExposure = 1.0;
    }

    if (!harici) {
    /* ışık: sıcak ana ışık soldan önden, serin dolgu, iki renkli kenar ışığı */
    var neon = ayar.isiklar === 'neon';
    sahne.add(new T.HemisphereLight(0xfff3e6, neon ? 0x3a2a5a : 0x6d6a70, .62));
    var ana = new T.DirectionalLight(0xffe7d0, 1.55); ana.position.set(-3, 4, 5); sahne.add(ana);
    var dolgu = new T.DirectionalLight(0xcfe0ff, .45); dolgu.position.set(4, 1.5, 4); sahne.add(dolgu);
    var kenar1 = new T.DirectionalLight(neon ? 0xff4fb0 : 0xffd9b0, neon ? 1.25 : .7); kenar1.position.set(-4, 3, -4); sahne.add(kenar1);
    var kenar2 = new T.DirectionalLight(neon ? 0x35e0ff : 0xbfd8ff, neon ? 1.1 : .55); kenar2.position.set(4, 2.5, -4); sahne.add(kenar2);

    }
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

    /* --- kafa --- */
    bas.add(kure(.42, ten, 0, Y + .2, 0, .92, 1.1, .95));
    bas.add(kure(.33, ten, 0, Y + .0, .05, .98, .98, 1));        /* çene ve yanak */
    bas.add(kure(.19, ten, 0, Y - .12, .12, 1.12, .66, 1));       /* güçlü çene hattı */
    var cenS = kure(.198, sakal, 0, Y - .12, .12, 1.12, .7, 1.02); bas.add(cenS);
    bas.add(kure(.075, ten, -.17, Y + .07, .22, 1, .75, .7));     /* elmacık */
    bas.add(kure(.075, ten, .17, Y + .07, .22, 1, .75, .7));
    [-1, 1].forEach(function (s) { /* kulak */
      var k = kure(.095, tenKoyu, s * .405, Y + .17, -.01, .42, 1, .72); k.rotation.y = s * -.35; bas.add(k);
    });

    /* --- gözler --- */
    var gozler = [], kapaklar = [], kaslar = [];
    [-1, 1].forEach(function (s) {
      var g = new T.Group(); g.position.set(s * .138, Y + .19, .318); bas.add(g);
      g.add(kure(.078, gozBeyaz, 0, 0, 0));
      var ir = new T.Group(); g.add(ir);
      ir.add(kure(.044, iris, 0, 0, .07, 1, 1, .32));
      ir.add(kure(.022, bebek, 0, 0, .079, 1, 1, .3));
      ir.add(kure(.009, parilti, -.015, .015, .085, 1, 1, .4));
      gozler.push(ir);
      /* üst göz kapağı: yarım küre, x ekseninde döner (açık ~0.35, kapalı π/2) */
      var kp = mesh(new T.SphereGeometry(.083, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), ten); g.add(kp); kapaklar.push(kp);
      /* alt kapak çizgisi */
      var alt = mesh(new T.SphereGeometry(.082, 32, 12, 0, Math.PI * 2, Math.PI * .8, Math.PI * .2), ten); alt.rotation.x = -.45; g.add(alt);
      /* kaş: kalın, iç başlangıcı güçlü, yumuşak yüksek kemer */
      var kg = new T.Group(); kg.position.set(s * .138, Y + .19, .318); bas.add(kg);
      var kasT = tup([[s * -.07, .092, .082], [s * -.015, .122, .088], [s * .045, .13, .072], [s * .1, .104, .035]], .024, kas);
      kasT.scale.set(1, 1, .6); kg.add(kasT);
      var kasIc = kure(.027, kas, s * -.073, .09, .082, 1.3, 1, .6); kg.add(kasIc);
      kaslar.push(kg);
    });

    /* --- burun: küçük, kısa, yuvarlak uç --- */
    bas.add(kure(.03, ten, 0, Y + .12, .4, .75, 2, .8));
    bas.add(kure(.045, ten, 0, Y + .055, .42, 1.05, .9, .85));
    bas.add(kure(.022, tenKoyu, -.028, Y + .04, .41, 1, .7, .8));
    bas.add(kure(.022, tenKoyu, .028, Y + .04, .41, 1, .7, .8));

    /* --- ağız --- */
    var agiz = new T.Group(); agiz.position.set(0, Y - .075, .37); bas.add(agiz);
    var ic = kure(.06, agizIc, 0, -.004, 0, 1.25, .2, .45); agiz.add(ic);
    var disler = kure(.05, dis, 0, .012, .012, 1.15, .18, .4); agiz.add(disler);
    var ustDudak = tup([[-.075, .006, -.012], [-.035, .014, .01], [0, .01, .016], [.035, .014, .01], [.075, .006, -.012]], .011, dudak); agiz.add(ustDudak);
    var altDudak = tup([[-.06, -.01, -.008], [-.025, -.024, .014], [.025, -.024, .014], [.06, -.01, -.008]], .016, dudak); agiz.add(altDudak);

    /* --- kirli sakal ve bıyık --- */
    var sakalK = mesh(new T.SphereGeometry(.352, 64, 32, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), sakal, 0, Y + .0, .05);
    sakalK.scale.set(.99, 1.0, 1.02); bas.add(sakalK);
    bas.add(tup([[-.085, Y - .052, .375], [-.04, Y - .04, .4], [0, Y - .038, .408], [.04, Y - .04, .4], [.085, Y - .052, .375]], .018, biyik));

    /* --- saç: fade yanlar, kaldırılmış dokulu üst --- */
    var kep = mesh(new T.SphereGeometry(.43, 64, 32, 0, Math.PI * 2, 0, Math.PI * .38), sac, 0, Y + .2, -.005);
    kep.scale.set(.94, 1.12, .97); kep.rotation.x = -.32; bas.add(kep);
    var fade = mesh(new T.SphereGeometry(.424, 64, 32, Math.PI / 2 + 1.05, Math.PI * 2 - 2.1, 0, Math.PI * .5), sacFade, 0, Y + .2, -.008);
    fade.scale.set(.935, 1.105, .962); fade.rotation.x = -.12; bas.add(fade);
    var sacUst = M(0x1f150f, { p: .4 });
    /* ana kütle: düz, yana (izleyicinin sağına) taranmış */
    var kutle = kure(1, sacUst, .02, Y + .54, .02, .34, .1, .38); kutle.rotation.set(-.28, 0, -.1); bas.add(kutle);
    /* ön kısım: hafif kaldırılmış, yana süpürülmüş */
    var on1 = kure(1, sacUst, -.04, Y + .535, .25, .27, .085, .15); on1.rotation.set(-.55, .15, -.16); bas.add(on1);
    var on2 = kure(1, sacUst, .12, Y + .51, .24, .17, .07, .13); on2.rotation.set(-.5, -.2, -.3); bas.add(on2);
    /* yana dökülen tutam ve tepe */
    var yan = kure(1, sacUst, .19, Y + .48, .06, .14, .07, .3); yan.rotation.set(-.2, 0, -.55); bas.add(yan);
    var arka = kure(1, sacUst, 0, Y + .5, -.17, .3, .09, .2); arka.rotation.set(.35, 0, 0); bas.add(arka);
    /* hafif doku çizgileri (tarak izi) */
    var iz = M(0x2c1e15, { p: .35 });
    [-.12, -.04, .04, .12].forEach(function (x, k) { var z = kure(1, iz, x + .02, Y + .595 - Math.abs(x) * .25, .1, .02, .012, .22); z.rotation.set(-.3, 0, -.25); bas.add(z); });

    /* --- boyun --- */
    var boyun = mesh(new T.CylinderGeometry(.13, .15, .3, 32), ten, 0, 1.28, -.01); govde.add(boyun);

    /* --- gövde (sweatshirt) --- */
    var profil = [[0, -.2], [.43, -.2], [.46, .3], [.475, .7], [.47, .9], [.44, 1.0], [.36, 1.08], [.24, 1.13], [.165, 1.16], [0, 1.16]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var gov = mesh(new T.LatheGeometry(profil, 64), kazak, 0, 0, 0); gov.scale.set(1, 1, .58); govde.add(gov);
    var yaka = mesh(new T.TorusGeometry(.162, .032, 16, 48), kazakRib, 0, 1.155, 0); yaka.rotation.x = Math.PI / 2; yaka.scale.set(1, .62, 1); govde.add(yaka);

    /* --- bacaklar: koyu antrasit kot, beyaz spor ayakkabı --- */
    var kot = M(0x2b2d33, { p: .85 }), ayakkabi = M(0xf1efea, { p: .5 }), taban = M(0xdedad2, { p: .6 });
    govde.add(kure(.43, kot, 0, -.22, 0, 1, .28, .58));
    [-1, 1].forEach(function (s) {
      var b = mesh(new T.CylinderGeometry(.165, .14, 1.05, 24), kot, s * .2, -.72, 0); govde.add(b);
      var a = kure(.16, ayakkabi, s * .21, -1.28, .07, .75, .5, 1.25); govde.add(a);
      var tb = mesh(new T.CylinderGeometry(.13, .13, .04, 24), taban, s * .21, -1.34, .07); tb.scale.set(.95, 1, 1.6); govde.add(tb);
    });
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
      konus:  { sO: [-.05, .1], sD: -.5, lO: [-.05, .1], lD: -.5, basX: 0, basY: 0, basZ: 0, kas: 0, goz: 0, isaret: 0 , kivrim: 0.55, kivrim2: 0.55 },
      isaret: { sO: [-.6, -.05], sD: -2.35, lO: [-.05, .1], lD: -.55, basX: -.14, basY: -.16, basZ: .05, kas: .35, goz: .3, isaret: 1, kivrim: 1.35, kivrim2: .6 },
      sasir:  { sO: [-.75, -.25], sD: -1.75, lO: [-.75, -.25], lD: -1.75, basX: -.1, basY: 0, basZ: 0, kas: 1, goz: .9, isaret: 0 , kivrim: 0.12, kivrim2: 0.12 },
      say:    { sO: [-.6, .05], sD: -1.2, lO: [-.45, .05], lD: -1.35, basX: .04, basY: .08, basZ: -.04, kas: .25, goz: .2, isaret: .7 , kivrim: 0.35, kivrim2: 0.4 },
      el:     { sO: [-1.85, .7], sD: -.85, lO: [-.05, .1], lD: -.5, basX: 0, basY: -.06, basZ: .06, kas: .45, goz: .3, isaret: 0 , kivrim: .1, kivrim2: .55 },
      dusun:  { sO: [-.55, -.15], sD: -2.2, lO: [-.35, -.2], lD: -1.5, basX: .06, basY: .14, basZ: -.08, kas: -.3, goz: -.1, isaret: .9 , kivrim: 1.1, kivrim2: 0.7 }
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
      var acik = .42 - P.goz * .3;
      kapaklar.forEach(function (k) { k.rotation.x = karis(acik, Math.PI / 2 + .05, kirp); });
      /* bakış */
      var b = d.bak || { x: Math.sin(t * .6) * .08, y: 0 };
      gozler.forEach(function (g) { g.rotation.y = b.x * .45; g.rotation.x = -b.y * .4; });
      /* kaşlar */
      kaslar.forEach(function (k, i) { var s = i ? 1 : -1; k.position.y = Y + .2 + P.kas * .035 + ag * .006; k.rotation.z = s * -P.kas * .1; });
      /* ağız: konuşma genliği */
      var acil = ag * (1 + P.goz * .3);
      ic.scale.y = .2 + acil * 1.25; ic.position.y = -.004 - acil * .022;
      disler.scale.y = .18 + acil * .35;
      altDudak.position.y = -acil * .045; ic.scale.x = 1.25 - acil * .2;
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
      if (r3) { r3.render(sahne, kam); return tuval; }
      return sahne;
    }
    sahne.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { tuval: tuval, ciz: ciz, POZLAR: Object.keys(POZ), kamera: kam, sahne: sahne, kok: sahne, bas: bas, govde: govde };
  }
  kok.KARAKTER_STIL = { kur: kur };
})(typeof window !== 'undefined' ? window : this);
