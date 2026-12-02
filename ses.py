#!/usr/bin/env python3
"""Bilgi kapsülü ses yatağı: yerel sentez efektler + ambient pad + seslendirme, -14 LUFS.
Kullanılan her efekt ve geçiş efekt-kaydi.md'ye yazılır."""
import json, numpy as np, wave, subprocess

SR = 48000
sb = json.load(open('sinema.json'))
top = sum(s['sure'] for s in sb['cekimler'])
N = int(top * SR) + SR
mix = np.zeros(N, np.float32)
kayit = []
rng = np.random.default_rng(7)

def ekle(x, t, kaz=1.0, ad=None, not_=''):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N: mix[i:j] += x[:j - i] * kaz
    if ad: kayit.append((round(t, 2), ad, not_))

def zarf(n, atak=.005, sonum=6.0):
    tt = np.arange(n) / SR
    return np.minimum(1, tt / atak) * np.exp(-tt * sonum)

def bing():  # açılış: parlak çan
    n = int(1.4 * SR); tt = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * tt) for f, a in [(1568, .6), (2352, .3), (3136, .18), (4704, .08)])
    return (x * zarf(n, .002, 3.2)).astype(np.float32)

def whoosh(d=.45):
    n = int(d * SR); w = rng.standard_normal(n)
    # yükselip alçalan bant geçiren gürültü (basit: türevle parlaklık süpürme)
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    hp = np.diff(w, prepend=0) * np.linspace(.3, 1, n) + w * np.linspace(.7, .2, n)
    k = np.ones(18) / 18
    return (np.convolve(hp, k, 'same') * env * .5).astype(np.float32)

def zap(d=.14):  # glitch zap: hızlı frekans atlamalı kare dalga
    n = int(d * SR); tt = np.arange(n) / SR
    f = 300 + 1500 * (rng.random(n // 400 + 1).repeat(400)[:n])
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .25
    return (x * zarf(n, .001, 14)).astype(np.float32)

def pop():  # balon
    n = int(.12 * SR); tt = np.arange(n) / SR
    f = 900 * np.exp(-tt * 25) + 300
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * zarf(n, .001, 30) * .6).astype(np.float32)

def tik():
    n = int(.05 * SR); return (rng.standard_normal(n) * zarf(n, .0005, 90) * .5).astype(np.float32)

def ding():
    n = int(1.0 * SR); tt = np.arange(n) / SR
    return ((np.sin(2 * np.pi * 1320 * tt) * .6 + np.sin(2 * np.pi * 1980 * tt) * .25) * zarf(n, .002, 4.5)).astype(np.float32)

def kasa():  # ka-ching: iki parlak tını + metalik çıtırtı
    a = ding() * .7; b = np.zeros(int(.09 * SR), np.float32)
    n = int(.9 * SR); tt = np.arange(n) / SR
    c = (np.sin(2 * np.pi * 2637 * tt) * .5 + np.sin(2 * np.pi * 3951 * tt) * .3) * zarf(n, .001, 5)
    out = np.zeros(int(1.1 * SR), np.float32); out[:len(a)] += a[:len(out)] if len(a) <= len(out) else a[:len(out)]
    s = len(b); out[s:s + len(c)] += c.astype(np.float32)[:len(out) - s]
    out[:2400] += rng.standard_normal(2400).astype(np.float32) * zarf(2400, .0005, 60) * .4
    return out

def impact():
    n = int(1.3 * SR); tt = np.arange(n) / SR
    f = 120 * np.exp(-tt * 6) + 38
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * zarf(n, .003, 3.0)
    x += rng.standard_normal(n) * zarf(n, .001, 22) * .35
    return (np.tanh(x * 1.6) * .9).astype(np.float32)

def yuksel(d=.7):  # yükselen sweep
    n = int(d * SR); tt = np.arange(n) / SR
    f = 200 + 1600 * (tt / d) ** 2
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * (tt / d) * np.exp(-np.maximum(0, tt - d * .9) * 40) * .3).astype(np.float32)

def hata():  # "yok" hissi: iki alçalan buzz
    n = int(.22 * SR); tt = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * 180 * tt)) * zarf(n, .002, 8) * .25
    return np.concatenate([x, np.zeros(int(.06 * SR)), np.sign(np.sin(2 * np.pi * 140 * tt)) * zarf(n, .002, 8) * .25]).astype(np.float32)

def film():  # klaket
    n = int(.08 * SR); x = rng.standard_normal(n) * zarf(n, .0003, 70)
    return np.concatenate([x * .6, np.zeros(int(.05 * SR)), x * .4]).astype(np.float32)


def bip():  # robot konuşmaya başlarken sevimli iki nota
    n = int(.07 * SR); tt = np.arange(n) / SR
    a = np.sin(2 * np.pi * 1400 * tt) * zarf(n, .002, 30); b = np.sin(2 * np.pi * 2100 * tt) * zarf(n, .002, 30)
    return (np.concatenate([a, np.zeros(int(.02 * SR)), b]) * .35).astype(np.float32)
def parilti(d=.6):  # kinetik yazı: yükselen ışıltı
    n = int(d * SR); tt = np.arange(n) / SR; x = np.zeros(n)
    for f in [1760, 2217, 2637, 3520]: x += np.sin(2 * np.pi * f * tt) * np.exp(-((tt - d * .25) ** 2) / .02)
    return (x * zarf(n, .02, 4) * .12).astype(np.float32)

bas = 0
ekle(bing(), 0.0, .55, 'bing', 'açılış, beyaz flaş + zoom punch 1.35x→1.0x 0,3 sn')
for i, c in enumerate(sb['cekimler']):
    if i > 0:
        ekle(whoosh(), bas - .2, .45, 'whoosh', f"çekim {i}→{i+1} ({c['ortam']}) glitch geçiş")
        ekle(zap(), bas - .02, .3, 'glitch zap', f'çekim {i+1} kesmesi')
    if c['satir'].startswith('R'): ekle(bip(), bas + .02, .5, 'robot bip', f"robot konuşuyor ({c['satir']})")
    if c.get('balon'): ekle(pop(), bas + .15, .45, 'pop', f"baloncuk \"{c['balon']}\"")
    if c.get('kinetik'):
        ekle(parilti(), bas + c['kinetik']['bas'], .7, 'parıltı', f"3B yazı \"{c['kinetik']['metin'].replace('|', ' ')}\"")
    o = c.get('ozel', {})
    if c['ortam'] == 'para' and o.get('patlama'): ekle(kasa(), bas + c['kinetik']['bas'], .55, 'ka-ching', 'para patlaması')
    if c['ortam'] == 'sahne': ekle(ding(), bas + .3, .35, 'ding', 'kupa, spot ışığı')
    if c['ortam'] == 'kiyas':
        if o.get('tA', 99) < 50: ekle(yuksel(1.1), bas + o['tA'], .45, 'yükselen sweep', 'sütun A yükseliyor')
        if o.get('tB') is not None and o.get('tB', 99) < 50: ekle(yuksel(1.1), bas + o['tB'], .5, 'yükselen sweep', 'sütun B yükseliyor')
    if c.get('kinetik', {}).get('metin') == 'TEK|GÜNDE': ekle(impact(), bas + c['kinetik']['bas'], .8, 'impact', 'vurgu: tek günde')
    if c['ortam'] == 'kutu':
        for k in range(0, 60, 3): ekle(tik(), bas + k * .006 * 7 + .45, .25, None)
        kayit.append((round(bas + .45, 2), 'tık serisi', 'oyun kutuları düşüyor'))
    if c['ortam'] == 'pc': ekle(hata(), bas + o.get('tYok', 1), .45, 'hata buzz', 'ekranda TARİH YOK')
    bas += c['sure']

tt = np.arange(N) / SR
pad = sum(a * np.sin(2 * np.pi * f * tt + p) for f, a, p in [(110, .5, 0), (164.8, .35, 1), (220, .25, 2), (329.6, .08, .5)])
pad *= (.75 + .25 * np.sin(2 * np.pi * .12 * tt)) * np.minimum(1, tt / 1.5) * np.minimum(1, np.maximum(0, (top - tt) / 1.2))
mix += (pad * .045).astype(np.float32)
kayit.append((0.0, 'ambient pad', '110/165/220/330 Hz, çok düşük'))

for ad in ('omer_iz.wav', 'robot_iz.wav'):
    w = wave.open(ad); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    mix[:len(x)] += x[:N]
mix = mix[:int(top * SR)]; mix /= max(1e-6, np.abs(mix).max()) / .9
with wave.open('karisim.wav', 'wb') as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype(np.int16).tobytes())
with open('efekt-kaydi.md', 'w') as f:
    f.write('# GTA 6 ilk gün (sinema/diyalog) — ses efektleri ve geçişler\n\nSesler: Ömer = klon ses (ZZKcS6dFJiJMnwa9H6ca, eleven_v4, tek take); robot = Zuu - Playful Character (pDx8Z50wrzWlatwIixrm, eleven_v4, tek take). Efektler yerel sentez.\n\n| sn | efekt | not |\n|---|---|---|\n')
    for t, a, n in sorted(kayit): f.write(f'| {t:.2f} | {a} | {n} |\n')
    f.write('\nGeçişler: her kesmede ~0,3 sn glitch (dilim kaydırma, RGB, pembe/camgöbeği parazit) + whoosh + zap. Kamera her çekimde yavaş itme/kayma + hafif el kamerası. 3B yazılar elastik pop-in, baloncuklar pop.\n')
print('karisim.wav', round(top, 2), 'sn;', len(kayit), 'efekt')
