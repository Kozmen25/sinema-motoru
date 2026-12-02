    /* ================= v3: gerçekçi kafa =================
       Tek parça, radyal olarak şekillendirilmiş kafa yüzeyi + boyalı cilt dokusu (kaş, kirli sakal, dudak, kızarıklık),
       gerçek oranlı gözler (lifli iris, kornea parıltısı, kapak, kirpik), çene açılarak konuşma. */
    var HR = .42, HC = new T.Vector3(0, Y + .2, 0);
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
      r += kopru * (.025 + .085 * sst(.2, -.16, y));                                          /* burun köprüsü: kısa */
      r += .045 * gs(d, 0, -.165, .98, .08, .07, .3);                                         /* burun ucu: küçük */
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
      p.x *= .84; p.y *= 1.1; p.z *= .97;
      var alt = sst(0, -1, y);
      p.x *= 1 - .2 * Math.pow(alt, 1.4);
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
        var R = 198, G = 140, B = 106, n = gurultu(i / TW, j / TH) * 4 + (r() - .5) * 6;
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
          if (bant > 0 && bant < 1) { var dis = bant < .38 && ax < .15; R = dis ? 226 : 70; G = dis ? 216 : 24; B = dis ? 204 : 22; }
        }
        /* kirli sakal ve bıyık */
        var cizgi = -.47 + .72 * sst(.15, .95, ax), sak = sst(cizgi + .02, cizgi - .07, d.y) * sst(-.35, -.15, d.z);
        var biy = gs(d, 0, -.355, .95, .22, .035, .3) * sst(-.27, -.31, d.y);
        sak = Math.max(sak, biy * 1.1, sst(-.72, -.82, d.y) * sst(-.4, 0, d.z));
        sak *= 1 - Math.min(1, dud * 1.4);
        if (ax < .19 && d.y < AGIZ_Y + .012 && d.y > AGIZ_Y - .013) sak = 0;
        if (sak > 0) {
          var gol = sak * .22; R -= R * gol; G -= G * gol * 1.05; B -= B * gol * .9;  /* traş gölgesi */
          if (r() < sak * .6) { var q = .45 + r() * .35; R = R * (1 - q) + 30 * q; G = G * (1 - q) + 20 * q; B = B * (1 - q) + 14 * q; }
        }
        /* kafa derisi: kısa saç (fade); ön saç çizgisi */
        var sacCizgi = .6 - .55 * sst(.3, .95, ax) - .5 * sst(.3, -.6, d.z);
        var sacA = sst(sacCizgi - .03, sacCizgi + .05, d.y);
        if (sacA > 0) {
          var sg = sacA * .55; R -= R * sg; G -= G * sg; B -= B * sg * .95;
          if (r() < sacA * .85) { var q2 = .6 + r() * .3; R = R * (1 - q2) + 26 * q2; G = G * (1 - q2) + 18 * q2; B = B * (1 - q2) + 13 * q2; }
        }
        D[k] = Math.max(0, Math.min(255, R)); D[k + 1] = Math.max(0, Math.min(255, G)); D[k + 2] = Math.max(0, Math.min(255, B)); D[k + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      /* kaşlar: tel tel, iç başlangıç kalın ve dik, dış uç ince ve yana yatık */
      [-1, 1].forEach(function (s) {
        for (var n = 0; n < 900; n++) {
          var f = r(), ax2 = .07 + f * .43, ym = .35 + .072 * Math.sin(Math.PI * Math.min(1, (ax2 - .05) / .48)) - .01 * f;
          var kal = .052 * (1 - f) + .018 * f, yy = ym + (r() - .5) * kal;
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
      g.addColorStop(0, '#050302'); g.addColorStop(.34, '#060403'); g.addColorStop(.37, '#3a2212'); g.addColorStop(.6, '#6a4223'); g.addColorStop(.86, '#4a2c16'); g.addColorStop(.93, '#1d120a'); g.addColorStop(.97, '#e9e1da'); g.addColorStop(1, '#efe8e2');
      x.fillStyle = g; x.fillRect(0, 0, 256, 128);
      for (var i = 0; i < 700; i++) { var px = r() * 256, y0 = 46 + r() * 20; x.strokeStyle = 'rgba(' + (r() < .5 ? '140,95,55,' : '30,18,10,') + (.25 + r() * .35) + ')'; x.lineWidth = .6 + r(); x.beginPath(); x.moveTo(px, y0); x.lineTo(px + (r() - .5) * 2, y0 + 20 + r() * 40); x.stroke(); }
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
      var kir = mesh(new T.TorusGeometry(GR * 1.1, GR * .06, 6, 48, Math.PI * .9), kirpikM); kir.rotation.set(Math.PI / 2, 0, Math.PI * .05); kir.position.y = -.001; kir.scale.set(1, 1, 1); ust.add(kir);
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
    function tutam(px, py, pz, sx, sy, sz, rx, ry, rz) {
      var m = mesh(new T.SphereGeometry(1, 64, 40), sacM); m.scale.set(sx, sy, sz); m.position.set(px, py, pz);
      var q = new T.Group(); q.add(m); m.rotation.x = Math.PI / 2; /* kutuplar öne-arkaya: teller önden arkaya akar */
      q.position.set(0, 0, 0); var d = new T.Group(); d.add(q); d.rotation.set(rx, ry, rz); bas.add(d); return d;
    }
    /* ana kütle kafatasını sarar; ön kısım kaldırılmış ve yana süpürülmüş */
    var kep = mesh(new T.SphereGeometry(HR * 1.02, 96, 48, 0, Math.PI * 2, 0, Math.PI * .34), sacM, 0, HC.y + .005, -.01);
    kep.scale.set(.88, 1.13, .99); kep.rotation.x = -.34; bas.add(kep);
    tutam(.02, HC.y + .355, .03, .3, .3, .085, -.28, 0, -.08);
    tutam(-.04, HC.y + .345, .25, .25, .12, .075, -.55, .12, -.14);
    tutam(.12, HC.y + .32, .23, .16, .11, .062, -.5, -.18, -.3);
    tutam(.18, HC.y + .29, .05, .13, .26, .06, -.2, 0, -.55);
    tutam(-.15, HC.y + .3, .12, .12, .24, .06, -.25, 0, .35);
