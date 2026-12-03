#!/usr/bin/env python3
"""Sinema modu kurgu: iki ses (Ömer + robot) satırlara bölünür, diyalog sırasına dizilir,
çekim listesi, altyazı ve ağız zarfları sinema.json'a yazılır; omer_iz.wav ve robot_iz.wav üretilir."""
import json, subprocess, numpy as np, wave

HIZ, SR, FPS, BOSLUK, BAS = 1.08, 48000, 30, .28, .45

def yukle(ad):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ad + '.mp3', '-af', f'atempo={HIZ}', '-ar', str(SR), '-ac', '1', ad + '.wav'], check=True)
    w = wave.open(ad + '.wav'); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    k = [q for q in json.load(open(ad + '_k.json'))['words'] if q['type'] == 'word' and not q['text'].startswith('[')]
    for q in k: q['bas'], q['son'] = q['start'] / HIZ, q['end'] / HIZ
    return x, k

import sys
SPEC=json.load(open(sys.argv[1]))
ses = {'omer': yukle('omer'), 'robot': yukle('robot')}
SATIR = {a: (v[0], [(k,1) for k in v[1].split()]) for a,v in SPEC['satir'].items()}
for kim, pre in [('omer','O'),('robot','R')]:
    sira=sorted([a for a in SATIR if a[0]==pre], key=lambda s:int(s[1:]))
    k = ses[kim][1]; i = 0
    for ad in sira:
        n = sum(c for _, c in SATIR[ad][1]); SATIR[ad] = SATIR[ad] + (k[i:i + n],); i += n
    assert i == len(k), (kim, 'kelime sayisi', i, len(k))
SIRA = SPEC['sira']
iz = {'omer': np.zeros(SR * 80, np.float32), 'robot': np.zeros(SR * 80, np.float32)}
t = BAS; yer = {}
for ad in SIRA:
    kim, alt, kel = SATIR[ad]
    a, b = max(0, kel[0]['bas'] - .06), kel[-1]['son'] + .12
    # komşu cümle sızıntısını kes: pencereyi önceki/sonraki cümleye ait kelimelerden uzak tut (zaman çizelgesi değişmez)
    kk = ses[kim][1]; i0 = next(q for q, w in enumerate(kk) if w is kel[0]); i1 = i0 + len(kel) - 1
    a2, b2 = a, b
    if i0 > 0:
        pe = kk[i0 - 1]['son']; g = kel[0]['bas'] - pe; a2 = max(a, kel[0]['bas'] - min(.06, max(.0, g * .4)))
    if i1 + 1 < len(kk):
        ns = kk[i1 + 1]['bas']; g = ns - kel[-1]['son']; b2 = min(b, kel[-1]['son'] + max(.02, min(.12, g * .35)))
    x = ses[kim][0][int(a2 * SR):int(b2 * SR)]
    n = len(x); f = np.ones(n); m = int(.02 * SR); f[:m] = np.linspace(0, 1, m); f[-m:] = np.linspace(1, 0, m)
    p0 = int((t + (a2 - a)) * SR)
    iz[kim][p0:p0 + n] += x * f
    off = t - a
    yer[ad] = {'bas': t, 'son': t + (b - a), 'kz': []}
    i = 0
    for k, c in alt:
        p = kel[i:i + c]; i += c
        yer[ad]['kz'].append({'k': k, 'bas': round(p[0]['bas'] + off, 3), 'son': round(p[-1]['son'] + off, 3)})
    t += (b - a) + (BOSLUK + (.25 if ad == 'O6' else 0))
TOPLAM = t + 1.2

def kel_t(ad, kelime, sira=0):
    """satırdaki kelimenin satır başına göre zamanı"""
    s = [w for w in yer[ad]['kz'] if w['k'].lower().startswith(kelime.lower())][sira]
    return round(s['bas'] - yer[ad]['bas'], 2)

C = []
def cekim(ad, ortam, kamera, **o):
    C.append(dict(satir=ad, ortam=ortam, kamera=kamera, **o))

# Ömer: ölçek .78; ayakta kök y 1.15 (baş merkezi ~2.48), oturunca kök y .96 (baş ~2.3). Dikey kadrajda karakterler |x| ≤ 1.15.
def ik(ad, idx=0):
    return round(yer[ad]['kz'][idx]['bas'] - yer[ad]['bas'], 2)
AY = 1.15
K = SPEC['kin']
def kin(ad, y, boy, renk, idx=0):
    return {'metin': K[ad], 'bas': ik(ad, idx), 'y': y, 'boy': boy, 'renk': renk}
TM = SPEC['tema']; KI = ['kutuphane','orman','uzay','studyo','sinema','atolye'].index(TM)
def E(v): return TM + '_' + v
SOLO=[dict(p=[0,1.3,3.6],p2=[0,1.28,3.1],h=[0,1.12,0],fov=36),dict(p=[1.1,1.4,3.5],p2=[.8,1.36,3.1],h=[0,1.15,0],fov=36),dict(p=[-1.1,1.25,3.4],p2=[-.8,1.3,3.0],h=[0,1.12,0],fov=36)]
TWO=[dict(p=[0,2.5,8.6],p2=[0,2.4,7.6],h=[0,1.9,.6],fov=50),dict(p=[-1.4,2.0,8.2],p2=[-.7,2.2,7.3],h=[0,1.9,.6],fov=48),dict(p=[1.3,3.2,8.4],p2=[.6,2.9,7.4],h=[0,1.7,.6],fov=50),dict(p=[0,1.4,8.4],p2=[0,1.6,7.4],h=[0,2.2,.6],fov=50)]
CLOSE=[dict(p=[.6,2.5,5.6],p2=[.45,2.45,5.0],h=[.25,2.0,.6],fov=44),dict(p=[-.7,2.3,4.8],p2=[-.5,2.3,4.3],h=[0,2.0,.6],fov=40),dict(p=[.15,2.45,3.6],p2=[.1,2.42,3.2],h=[0,2.2,.4],fov=36),dict(p=[.9,2.2,5.2],p2=[.6,2.3,4.5],h=[.1,2.0,.6],fov=42)]
OM={'p':[-.35,AY,1.2],'ry':.3}; RB={'p':[1.0,1.75,1.0],'ry':-.5}
def kin2(ad, y, base, renk, idx):
    ml = max(len(x) for x in K[ad].split('|')); boy = min(base, int(640 / (ml * .62)))
    return {'metin': K[ad], 'bas': ik(ad, idx), 'y': y, 'boy': boy, 'renk': renk}
def iki(ad, env, j, idx, y, boy, renk, poz, duygu):
    z = 1.5
    cekim(ad, E(env), TWO[(KI + j) % 4], omerPoz=poz, robotDuygu=duygu, omerYer={'p': [-1.15, AY, z], 'ry': .4}, robotYer={'p': [1.15, 1.6, z], 'ry': -.45}, kinetik=kin2(ad, y, boy, renk, idx))
def yakin(ad, j, poz, duygu='normal', **o):
    cekim(ad, E('oda'), CLOSE[(KI + j) % 4], omerPoz=poz, robotDuygu=duygu, omerYer=OM, robotYer=RB, **o)
def solo(ad, j, balon, dx):
    cekim(ad, E('para'), SOLO[(KI + j) % 3], robotGorunur=False, omerYer={'p': [0, 0, 0], 'ry': 0}, omerPoz='sasir', balon=balon, balonDx=dx)
EA, EB = ('sahne', 'kutu') if KI % 2 == 0 else ('kutu', 'sahne')
I3 = 0 if TM == 'studyo' else 2
yakin('O1', 0, 'konus')
cekim('R1', E('pc'), TWO[KI % 4], omerPoz='isaret', robotDuygu='mutlu', omerYer={'p': [-1.15, AY, 2.0], 'ry': .5}, robotYer={'p': [1.15, 2.3, 2.0], 'ry': -.55}, ozel={'tYok': 99, 'pcBas': SPEC['kisa'], 'pcAlt': 'açık kaynak · GitHub'}, kinetik=kin2('R1', .25, 84, '#ffcf4a', 1))
solo('O2', 0, '?!', 150)
iki('R2', EA, 1, 0, .25, 66, '#ffd27a', 'isaret', 'mutlu')
yakin('O3', 1, 'dusun')
iki('R3', EB, 2, I3, .2, 90, '#ff5db1', 'isaret', 'mutlu')
solo('O4', 1, '!!!', 140)
iki('R4', EA, 3, 0, .25, 66, '#ffd27a', 'say', 'normal')
iki('R5', EB, 0, 0, .2, 74, '#ff5db1', 'konus', 'mutlu')
yakin('O5', 2, 'say')
cekim('R6', E('pc'), TWO[(KI + 2) % 4], omerPoz='dusun', robotDuygu='omuz', omerYer={'p': [-1.15, AY, 2.0], 'ry': .5}, robotYer={'p': [1.15, 2.3, 2.0], 'ry': -.55}, ozel={'tYok': ik('R6', 2), 'pcBas': SPEC['kisa'], 'pcAlt': 'açık kaynak · GitHub', 'pcHata': 'KONTROL ET'})
yakin('O6', 2, 'dusun', 'omuz', balon='...', balonDx=150)
yakin('O7', 3, 'isaret', 'el', kinetik={'metin': 'YORUMA|REPO YAZ', 'bas': ik('O7', 3), 'y': .3, 'boy': 78, 'renk': '#ffd27a'})
# süreler: her çekim kendi satırından az önce başlar
cek = []
for j, c in enumerate(C):
    b0 = 0 if j == 0 else yer[c['satir']]['bas'] - .1
    b1 = yer[C[j + 1]['satir']]['bas'] - .1 if j + 1 < len(C) else TOPLAM
    c['sure'] = round(b1 - b0, 3)
    if j == 0: c['_ofs'] = 0
    # satır içi zamanlar (kinetik, tYok, tB) çekim başına göre: satır başı - çekim başı farkı eklenir
    fark = yer[c['satir']]['bas'] - b0
    if 'kinetik' in c: c['kinetik']['bas'] = round(c['kinetik']['bas'] + fark, 2)
    if 'ozel' in c:
        for k in ('tYok', 'tB'):
            if k in c['ozel'] and c['ozel'][k] < 50: c['ozel'][k] = round(c['ozel'][k] + fark, 2)
    cek.append(c)

alty = []
for ad in SIRA:
    kim = SATIR[ad][0]; p = None
    for w in yer[ad]['kz']:
        if p is None or len(p['metin']) + len(w['k']) > 40:
            p = {'bas': w['bas'], 'son': w['son'], 'kelimeler': [], 'metin': '', 'konusan': kim}; alty.append(p)
        p['kelimeler'].append(w); p['metin'] += (' ' if p['metin'] else '') + w['k']; p['son'] = w['son']
        if w['k'][-1] in '.!?' and len(p['metin']) > 22: p = None
for a, b in zip(alty, alty[1:] + [None]):
    a['son'] = min(b['bas'] - .02, a['son'] + .45) if b else a['son'] + .8

def kaydet(ad, x):
    x = x[:int(TOPLAM * SR)]
    with wave.open(ad, 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    return x
def zarf(x):
    n = int(TOPLAM * FPS) + 2; hop = SR // FPS
    r = np.array([np.sqrt(np.mean(x[k * hop:(k + 1) * hop] ** 2)) if k * hop < len(x) else 0 for k in range(n)])
    ref = np.percentile(r[r > .005], 92) if (r > .005).any() else 1
    a = np.clip(r / ref, 0, 1) ** .7; a[a < .12] = 0
    for k in range(1, len(a)): a[k] = max(a[k], a[k - 1] * .55)
    return [round(float(v), 3) for v in np.convolve(a, [.25, .5, .25], mode='same')]
xo, xr = kaydet('omer_iz.wav', iz['omer']), kaydet('robot_iz.wav', iz['robot'])
sb = {'genislik': 720, 'yukseklik': 1280, 'fps': FPS, 'cekimler': cek, 'altyazi': alty, 'agizO': zarf(xo), 'agizR': zarf(xr)}
json.dump(sb, open('sinema.json', 'w'), ensure_ascii=False, indent=1)
print('toplam', round(TOPLAM, 2), 'sn')
for c in cek: print(f"{c['sure']:5.2f} {c['ortam']:6s} {c['satir']}")
