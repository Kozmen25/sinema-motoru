/* Tahta kutu robot arkadaş — Stil Defteri stili (yumuşak parlak 3B). API: ROBOT_TAHTA.kur() -> group, userData {ic,gozler,kollar,top} (robotCiz ile uyumlu) */
(function (kok) {
  var T = THREE;
  function C(h) { return new T.Color(h).convertSRGBToLinear(); }
  function mat(h, o) { o = o || {}; var m = new T.MeshPhysicalMaterial({ color: C(h), roughness: o.p != null ? o.p : .5, metalness: o.m || 0, clearcoat: o.cc || 0, clearcoatRoughness: .3 }); if (o.map) m.map = o.map; if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bs || .2; } if (o.e) { m.emissive = C(o.e); m.emissiveIntensity = o.ei || 1; } return m; }
  function mesh(g, m, x, y, z) { var a = new T.Mesh(g, m); a.position.set(x || 0, y || 0, z || 0); a.castShadow = a.receiveShadow = true; return a; }
  function rkutu(w, h, d, r, bev, m) {
    var s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    s.moveTo(x, -h / 2); s.lineTo(x + ww, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, y); s.lineTo(w / 2, y + hh); s.quadraticCurveTo(w / 2, h / 2, x + ww, h / 2); s.lineTo(x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y + hh); s.lineTo(-w / 2, y); s.quadraticCurveTo(-w / 2, -h / 2, x, -h / 2);
    var g = new T.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 6, curveSegments: 14 });
    g.translate(0, 0, -(d - 2 * bev) / 2); return mesh(g, m);
  }
  function tahtaDoku() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 512; var x = cv.getContext('2d');
    x.fillStyle = '#c98f4f'; x.fillRect(0, 0, 512, 512);
    var kalas = [0, 128, 256, 384, 512];
    for (var k = 0; k < 4; k++) { x.fillStyle = ['#cf9556', '#c48848', '#d19a5c', '#c68c4c'][k]; x.fillRect(0, kalas[k], 512, 128); x.fillStyle = 'rgba(60,30,10,.4)'; x.fillRect(0, kalas[k], 512, 2); }
    for (var i = 0; i < 260; i++) { var yy = Math.random() * 512, l = 80 + Math.random() * 300, x0 = Math.random() * 512; x.strokeStyle = 'rgba(' + (Math.random() < .5 ? '90,50,20,' : '240,200,150,') + (.04 + Math.random() * .08) + ')'; x.lineWidth = .8 + Math.random() * 1.6; x.beginPath(); x.moveTo(x0, yy); x.bezierCurveTo(x0 + l * .3, yy + (Math.random() - .5) * 5, x0 + l * .7, yy + (Math.random() - .5) * 5, x0 + l, yy + (Math.random() - .5) * 3); x.stroke(); }
    [[60, 64], [452, 64], [60, 192], [452, 192], [60, 320], [452, 320], [60, 448], [452, 448]].forEach(function (p) { x.fillStyle = 'rgba(50,30,15,.7)'; x.beginPath(); x.arc(p[0], p[1], 4, 0, 7); x.fill(); });
    var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.2, 1.2); return t;
  }
  function kur() {
    var g = new T.Group(), ic = new T.Group(), sc = new T.Group(); sc.scale.setScalar(.72); sc.position.y = -.19; sc.add(ic); g.add(sc);
    var dk = tahtaDoku();
    var tahta = mat(0xffffff, { map: dk, bump: dk, bs: .25, p: .55, cc: .25 });
    var koyuT = mat(0xa86f3a, { p: .6, cc: .2 });
    var pirinc = mat(0xd9b24a, { p: .28, m: .75 }), siyah = mat(0x0b0b10, { p: .12, cc: 1 }), lastik = mat(0x2b2220, { p: .8 });
    var goz = new T.MeshBasicMaterial({ color: C(0xf6f6f2) });
    /* gövde: yuvarlatılmış tahta kutu */
    var govde = rkutu(.66, .6, .54, .1, .05, tahta); ic.add(govde);
    /* kapak çizgisi (üst kapak) */
    var kapak = rkutu(.7, .09, .58, .04, .03, koyuT); kapak.position.y = .27; ic.add(kapak);
    /* köşe pirinç braketler */
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (c) { var b = mesh(new T.SphereGeometry(.036, 16, 12), pirinc, c[0] * .31, c[1] * .27, .27); b.scale.set(1, 1, .55); ic.add(b); });
    /* vizör: siyah cam ekran, içeri gömülü çerçeveli */
    var cer = rkutu(.5, .26, .06, .09, .02, koyuT); cer.position.set(0, .06, .26); ic.add(cer);
    var viz = rkutu(.44, .2, .05, .08, .015, siyah); viz.position.set(0, .06, .292); ic.add(viz);
    var gozler = [-1, 1].map(function (s) { var e = mesh(new T.SphereGeometry(.04, 32, 20), goz, s * .1, .065, .325); e.scale.set(1, 1, .35); ic.add(e); return e; });
    /* alt panel: pirinç etiket + 3 çivi */
    var etk = rkutu(.3, .12, .03, .04, .012, pirinc); etk.position.set(0, -.14, .275); ic.add(etk);
    [-1, 0, 1].forEach(function (s) { ic.add(mesh(new T.SphereGeometry(.014, 12, 8), mat(0x6a4a1a, { p: .4, m: .5 }), s * .1, -.14, .295)); });
    /* anten */
    ic.add(mesh(new T.CylinderGeometry(.012, .012, .16, 10), pirinc, 0, .4, 0));
    var top = mesh(new T.SphereGeometry(.045, 24, 16), mat(0xffc24a, { e: 0xffa020, ei: 1.1 }), 0, .5, 0); ic.add(top);
    /* kollar: tahta silindir + pirinç halka + yuvarlak el */
    var kollar = [-1, 1].map(function (s) {
      var k = new T.Group(); k.position.set(s * .43, .1, 0);
      k.add(mesh(new T.SphereGeometry(.05, 20, 14), pirinc, 0, 0, 0));
      var kol = mesh(new T.CylinderGeometry(.05, .05, .24, 14), tahta, s * .05, -.14, 0); kol.rotation.z = s * .22; k.add(kol);
      var h1 = mesh(new T.TorusGeometry(.047, .012, 8, 20), pirinc, s * .05, -.12, 0); h1.rotation.x = Math.PI / 2; k.add(h1);
      var el = mesh(new T.SphereGeometry(.07, 20, 14), koyuT, s * .1, -.3, 0); el.scale.set(.9, 1, .9); k.add(el);
      ic.add(k); return k;
    });
    /* bacaklar: tahta blok + lastik ayak */
    [-1, 1].forEach(function (s) {
      ic.add(mesh(new T.CylinderGeometry(.06, .06, .14, 14), tahta, s * .15, -.37, .02));
      var h2 = mesh(new T.TorusGeometry(.062, .013, 8, 20), pirinc, s * .15, -.33, .02); h2.rotation.x = Math.PI / 2; ic.add(h2);
      var a = mesh(new T.SphereGeometry(.09, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), lastik, s * .15, -.45, .05); a.scale.set(1, .6, 1.4); ic.add(a);
    });
    g.userData = { ic: ic, gozler: gozler, kollar: kollar, top: top };
    return g;
  }
  kok.ROBOT_TAHTA = { kur: kur };
})(typeof window !== 'undefined' ? window : this);
