#!/usr/bin/env python3
"""
Сборка звуковой дорожки трейлера «NAVI — От вершины до падения».

Всё, кроме озвучки, синтезируется процедурно (numpy) — никаких сторонних
сэмплов, поэтому музыка и SFX юридически чистые.

Выход:
  public/audio/voiceover.wav  — озвучка, разложенная по таймлайну (отдельная дорожка)
  public/audio/music.wav      — оркестрово-синтезаторная музыка (с дакингом под голос)
  public/audio/sfx.wav        — звуковые эффекты (с лёгким дакингом под голос)
  src/data/subtitles.json     — русские субтитры, синхронизированные с таймлайном

Запуск:  python3 scripts/build_audio.py
"""
import json
import os
import subprocess
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
rng = np.random.default_rng(7)

TL = json.load(open(os.path.join(ROOT, "src/data/timeline.json")))
DUR = TL["durationSec"]
N = int(DUR * SR)


# ----------------------------------------------------------------- helpers
def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def t_arr(dur):
    return np.arange(int(dur * SR)) / SR


def fft_filter(x, gain_fn):
    """Статический фильтр в частотной области. gain_fn(freqs)->gain."""
    n = len(x)
    if n == 0:
        return x
    X = np.fft.rfft(x, n=n)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(X * gain_fn(f), n=n)


def lp(fc, order=2):
    return lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order))


def hp(fc, order=2):
    return lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order))


def bp(fc, q=1.0):
    return lambda f: 1 / np.sqrt(1 + (q * (f / fc - fc / np.maximum(f, 1e-3))) ** 2)


def tv_bandpass(x, fc_fn, q=2.0, block=2048):
    """Фильтр с меняющейся во времени частотой (overlap-add)."""
    hop = block // 2
    win = np.hanning(block)
    out = np.zeros(len(x) + block)
    xp = np.concatenate([x, np.zeros(block)])
    f = np.fft.rfftfreq(block, 1 / SR)
    for i in range(0, len(x), hop):
        seg = xp[i : i + block] * win
        fc = fc_fn((i + hop) / SR)
        g = 1 / np.sqrt(1 + (q * (f / fc - fc / np.maximum(f, 1e-3))) ** 2)
        out[i : i + block] += np.fft.irfft(np.fft.rfft(seg) * g, n=block)
    return out[: len(x)] / 1.0


def env_adsr(n, a=0.01, d=0.1, s=0.7, r=0.3):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n)
    e[:na] = np.linspace(0, 1, na) if na else e[:na]
    if nd and na + nd < n:
        e[na : na + nd] = np.linspace(1, s, nd)
    if nr and nr < n:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def saw(freq, t, phase=0.0):
    return 2 * ((freq * t + phase) % 1.0) - 1


def place(bus, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(bus) or i + len(sig) <= 0:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    j = min(len(bus), i + len(sig))
    bus[i:j] += sig[: j - i] * gain


def stereo(sig, pan=0.0):
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([sig * l, sig * r])


def reverb_ir(seconds=2.8, seed=1, bright=6000):
    r = np.random.default_rng(seed)
    t = t_arr(seconds)
    ir = r.standard_normal(len(t)) * np.exp(-t * 6.9 / seconds)
    ir = fft_filter(ir, lp(bright, 1))
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt(np.sum(ir**2))


def convolve(x, ir):
    n = len(x) + len(ir)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
    return y[: len(x)]


def add_reverb(st, wet=0.3, seconds=2.8):
    l = convolve(st[0], reverb_ir(seconds, 11))
    r = convolve(st[1], reverb_ir(seconds, 23))
    return st * (1 - wet * 0.5) + np.stack([l, r]) * wet


# ----------------------------------------------------------------- instruments
def string_pad(notes, dur, cutoff=1800, a=0.8, r=1.2, voices=5, detune=0.12):
    t = t_arr(dur + r)
    out = np.zeros(len(t))
    for m in notes:
        f0 = midi(m)
        for v in range(voices):
            det = 2 ** ((detune * (v - (voices - 1) / 2) / (voices)) / 12)
            vib = 1 + 0.003 * np.sin(2 * np.pi * (5 + v * 0.3) * t + v)
            out += saw(f0 * det, t * vib, rng.random())
    out = fft_filter(out, lp(cutoff, 2))
    out *= env_adsr(len(t), a=a, d=0.3, s=0.9, r=r)
    return out / (len(notes) * voices)


def brass(m, dur, cutoff=2400):
    t = t_arr(dur + 0.4)
    f0 = midi(m)
    sig = saw(f0, t) + 0.6 * saw(f0 * 1.003, t, 0.3) + 0.4 * saw(f0 * 0.5, t)
    # «раскрытие» тембра на атаке
    e = env_adsr(len(t), a=0.12, d=0.4, s=0.75, r=0.4)
    lo = fft_filter(sig, lp(cutoff * 0.35, 2))
    hi = fft_filter(sig, lp(cutoff, 2))
    mix = lo + (hi - lo) * np.clip(e, 0, 1) ** 2
    return mix * e * 0.5


def choir(notes, dur, a=1.0, r=1.5):
    t = t_arr(dur + r)
    out = np.zeros(len(t))
    for m in notes:
        for v in range(3):
            f0 = midi(m) * (1 + 0.004 * (v - 1))
            vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t + v * 2)
            out += saw(f0, t * vib, rng.random())
    # форманты «а»
    out = sum(fft_filter(out, bp(fc, 4)) * g for fc, g in ((750, 1.0), (1150, 0.6), (2800, 0.25)))
    out *= env_adsr(len(t), a=a, d=0.5, s=0.9, r=r)
    return out / (len(notes) * 3) * 2.2


def pluck(m, dur=0.16, cutoff=3000):
    t = t_arr(dur + 0.25)
    f0 = midi(m)
    sig = saw(f0, t) + 0.5 * saw(f0 * 2.002, t)
    sig *= np.exp(-t * 9)
    return fft_filter(sig, lp(cutoff, 2)) * 0.5


def piano(m, dur=3.0):
    t = t_arr(dur)
    f0 = midi(m)
    sig = np.zeros(len(t))
    for k in range(1, 8):
        fk = f0 * k * np.sqrt(1 + 0.0004 * k * k)
        sig += np.sin(2 * np.pi * fk * t) * np.exp(-t * (1.2 + k * 0.9)) / k**1.1
    sig *= np.minimum(1, t / 0.004)
    return sig * 0.5


def taiko(gain=1.0, pitch=1.0):
    t = t_arr(1.6)
    f = (55 + 70 * np.exp(-t * 28)) * pitch
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 4.0)
    skin = fft_filter(rng.standard_normal(len(t)), bp(180 * pitch, 1.2)) * np.exp(-t * 22) * 0.6
    return (body + skin) * gain


def boom(length=5.0, gain=1.0):
    """Кинематографический удар: суб-дроп + шумовой «хвост»."""
    t = t_arr(length)
    f = 32 + 90 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 0.9)
    crack = fft_filter(rng.standard_normal(len(t)), lp(2500, 1)) * np.exp(-t * 3.5) * 0.5
    thump = fft_filter(rng.standard_normal(len(t)), lp(200, 2)) * np.exp(-t * 10) * 2.0
    return (sub * 1.1 + crack + thump) * gain


def riser(length=3.0, f_start=200, f_end=6000, gain=1.0):
    t = t_arr(length)
    noise = rng.standard_normal(len(t))
    sig = tv_bandpass(noise, lambda tt: f_start * (f_end / f_start) ** (tt / length), q=2.5)
    tone_f = 110 * (4 ** (t / length))
    tone = saw(1, np.cumsum(tone_f) / SR) * 0.15
    tone = fft_filter(tone, lp(3000, 2))
    e = (t / length) ** 2.2
    return (sig * 0.8 + tone) * e * gain


def whoosh(length=0.9, gain=1.0, reverse=False):
    t = t_arr(length)
    noise = rng.standard_normal(len(t))
    peak = 0.55
    fc = lambda tt: 300 + 4200 * np.exp(-((tt / length - peak) ** 2) / 0.03)
    sig = tv_bandpass(noise, fc, q=1.4)
    e = np.exp(-((t / length - peak) ** 2) / 0.04)
    sig = sig * e
    if reverse:
        sig = sig[::-1]
    return sig * gain


def glitch(length=0.5, gain=1.0):
    t = t_arr(length)
    out = np.zeros(len(t))
    i = 0
    while i < len(t):
        seg = int(rng.uniform(0.008, 0.05) * SR)
        kind = rng.integers(0, 4)
        tt = np.arange(seg) / SR
        if kind == 0:
            s = np.sign(np.sin(2 * np.pi * rng.uniform(80, 1800) * tt))
        elif kind == 1:
            s = rng.standard_normal(seg)
        elif kind == 2:
            s = np.zeros(seg)
        else:
            s = np.round(np.sin(2 * np.pi * rng.uniform(200, 3000) * tt) * 3) / 3
        out[i : i + seg] = s[: len(out[i : i + seg])] * rng.uniform(0.3, 1)
        i += seg
    out = fft_filter(out, hp(150, 1))
    return out * 0.35 * gain


def click(kind="key"):
    t = t_arr(0.05)
    n = rng.standard_normal(len(t))
    if kind == "mouse":
        s = fft_filter(n, bp(3800, 3)) * np.exp(-t * 400)
        s += fft_filter(n, bp(1400, 3)) * np.exp(-np.maximum(t - 0.012, 0) * 500) * (t > 0.012) * 0.6
    else:
        s = fft_filter(n, bp(rng.uniform(1800, 3200), 2)) * np.exp(-t * 260)
        s += np.sin(2 * np.pi * 180 * t) * np.exp(-t * 120) * 0.3
    return s * 0.6


def crowd(length, intensity_fn, seed=3):
    """Шум толпы: модулированный розовый шум + отдельные «выкрики»."""
    r = np.random.default_rng(seed)
    t = t_arr(length)
    n = r.standard_normal(len(t))
    pink = fft_filter(n, lambda f: 1 / np.sqrt(np.maximum(f, 20) / 20))
    body = fft_filter(pink, bp(900, 0.7))
    mod = fft_filter(r.standard_normal(len(t)), lp(3, 1))
    mod = 1 + 0.35 * mod / (np.std(mod) + 1e-9)
    body = body / (np.std(body) + 1e-9) * mod
    # выкрики
    yells = np.zeros(len(t))
    for _ in range(int(length * 6)):
        at = r.uniform(0, length)
        d = r.uniform(0.25, 0.8)
        tt = t_arr(d)
        f0 = r.uniform(250, 600)
        v = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.15 * np.sin(2 * np.pi * 3 * tt))) / SR)
        v = fft_filter(v + 0.3 * r.standard_normal(len(tt)), bp(1100, 1.0))
        v *= np.sin(np.pi * tt / d) ** 2
        place(yells, v * r.uniform(0.1, 0.35), at)
    sig = body * 0.25 + yells
    return sig * intensity_fn(t)


def heartbeat():
    t = t_arr(0.6)
    def thump(delay, g):
        tt = np.maximum(t - delay, 0)
        return np.sin(2 * np.pi * 48 * tt) * np.exp(-tt * 18) * (t >= delay) * g
    return thump(0, 1.0) + thump(0.22, 0.7)


def computer_boot():
    """Включение ПК: щелчок питания, раскрутка вентилятора, POST-бип, HDD."""
    length = 6.0
    t = t_arr(length)
    out = np.zeros(len(t))
    # щелчок кнопки
    place(out, click("mouse") * 2.5, 0.0)
    # вентилятор: шум + тон, раскрутка
    spin = 1 - np.exp(-t * 1.4)
    fan_tone = np.sin(2 * np.pi * np.cumsum(30 + 140 * spin) / SR) * 0.08
    fan_noise = tv_bandpass(rng.standard_normal(len(t)), lambda tt: 200 + 900 * (1 - np.exp(-tt * 1.4)), q=1.2)
    fan = (fan_tone + fan_noise * 0.12) * np.minimum(1, t / 0.4) * np.clip((length - t) / 2.0, 0, 1)
    out += fan
    # гул блока питания
    out += np.sin(2 * np.pi * 100 * t) * 0.03 * np.minimum(1, t / 0.2) * np.clip((length - t) / 2, 0, 1)
    # POST-бип
    bt = t_arr(0.18)
    beep = np.sign(np.sin(2 * np.pi * 1000 * bt)) * 0.12 * np.minimum(1, (0.18 - bt) / 0.01)
    place(out, fft_filter(beep, lp(4000, 1)), 1.05)
    # HDD-щелчки
    for at in np.cumsum(rng.uniform(0.05, 0.22, 14)) + 1.4:
        place(out, click("key") * 0.5, at)
    return out


# ----------------------------------------------------------------- MUSIC
music = np.zeros((2, N))
beat = 60 / 90
bar = beat * 4


def mplace(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    st = stereo(sig, pan)
    j = min(N, i + st.shape[1])
    if i < N:
        music[:, i:j] += st[:, : j - i] * gain


def drone(start, end, notes, cutoff=400, gain=0.5):
    d = end - start
    mplace(string_pad(notes, d, cutoff=cutoff, a=1.5, r=1.5, voices=4, detune=0.25), start, gain)


# --- Сцена 1: хук (0–8). Низкий бас, нарастание.
drone(0.6, 7.6, [26, 38], cutoff=180, gain=0.9)
mplace(riser(3.2, 120, 5000, 0.35), 4.8)

# --- Сцена 2: золотая эпоха (8–25). Эпичный оркестр.
golden_chords = [
    (8.0, [38, 50, 53, 57]),  # Dm
    (10.67, [34, 46, 50, 53]),  # Bb
    (13.33, [41, 48, 53, 57]),  # F
    (16.0, [36, 48, 52, 55]),  # C
    (18.67, [34, 46, 53, 58]),  # Bb
    (21.33, [38, 50, 54, 57]),  # D (мажор) — «вершина»
]
for i, (at, ch) in enumerate(golden_chords):
    d = bar if i < len(golden_chords) - 1 else 3.0
    mplace(string_pad(ch, d, cutoff=2200, a=0.35, r=0.9), at, 0.9, pan=-0.2)
    mplace(string_pad([n + 12 for n in ch[1:]], d, cutoff=3500, a=0.5, r=0.9, voices=3), at, 0.35, pan=0.3)
    if at >= 12.4:
        mplace(choir([n + 12 for n in ch[1:3]], d, a=0.6, r=1.0), at, 0.35, pan=0.1)
# героическая тема медных
horn = [(0, 1, 57), (1, 1, 62), (2, 1, 64), (3, 3, 65), (6, 1, 64), (7, 1, 62), (8, 4, 60), (12, 1, 57),
        (13, 1, 62), (14, 1, 64), (15, 3, 65), (18, 1, 67), (19, 1, 69), (20, 4, 66)]
for b0, bl, m in horn:
    at = 13.33 + b0 * beat
    if at < 24.5:
        mplace(brass(m - 12, bl * beat), at, 0.32, pan=0.15)
        mplace(brass(m - 24, bl * beat, 1500), at, 0.25, pan=-0.15)
# тайко
pattern = [(0, 1.0), (1.5, 0.55), (2, 0.8), (3, 0.6), (3.5, 0.5)]
t0 = 8.0
while t0 < 24.0:
    full = t0 >= 12.4
    for b, g in pattern if full else [(0, 1.0), (2, 0.6)]:
        mplace(taiko(g), t0 + b * beat, 0.55, pan=rng.uniform(-0.3, 0.3))
    t0 += bar
mplace(boom(4, 0.6), 8.0)
mplace(boom(3, 0.35), 12.4)
mplace(boom(3, 0.35), 16.15)
mplace(whoosh(1.0, 0.5, reverse=True), 24.1)

# --- Сцена 3: перелом (25–45.6). Тишина, низкие синтезаторы, диссонанс.
drone(25.2, 35.5, [26, 38, 39], cutoff=320, gain=0.85)  # D + Eb — тревога
drone(35.0, 45.6, [26, 38, 41, 44], cutoff=420, gain=0.8)  # уменьшённый
for k, m in enumerate([62, 63, 58, 57, 62, 61]):
    mplace(piano(m, 3.5) * 0.5, 27.0 + k * 3.0, 0.5, pan=rng.uniform(-0.4, 0.4))
hb = 26.0
while hb < 45:
    mplace(heartbeat(), hb, 0.55)
    hb += 1.05 if hb < 38 else 0.85
# нарастающее тремоло к концу перелома
t_tr = t_arr(6.0)
trem = string_pad([50, 51, 57], 6.0, cutoff=900, a=4.0, r=0.4)
trem = trem * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 7 * t_arr(len(trem) / SR))))
mplace(trem, 39.0, 0.55)
mplace(whoosh(1.2, 0.5, reverse=True), 44.6)

# --- Сцена 4: новая эпоха (45.6–61). Нарастающий оркестр.
arp_notes = [50, 53, 57, 62, 57, 53, 50, 53]
t0 = 46.2
k = 0
while t0 < 53.7:
    prog = (t0 - 46.2) / 7.5
    m = arp_notes[k % len(arp_notes)] + (3 if t0 > 50.7 and (k // 8) % 2 else 0)
    mplace(pluck(m, cutoff=700 + 4000 * prog), t0, 0.35 + 0.3 * prog, pan=0.35 * np.sin(k))
    t0 += beat / 4
    k += 1
drone(46.0, 53.7, [38, 50, 57], cutoff=900, gain=0.5)
t0 = 48.17
while t0 < 53.6:
    mplace(taiko(0.6 + 0.4 * (t0 - 48) / 5.5), t0, 0.5)
    t0 += beat if t0 < 51.5 else beat / 2
mplace(riser(3.0, 150, 7000, 0.5), 50.7)
mplace(boom(5, 0.85), 53.7)
cb_chords = [(53.7, [34, 46, 50, 53, 58]), (55.5, [41, 48, 53, 57, 60]), (57.3, [36, 48, 52, 55, 60]),
             (59.1, [38, 50, 54, 57, 62])]
for i, (at, ch) in enumerate(cb_chords):
    g = 1.0 if i < 2 else (0.7 if i == 2 else 0.45)
    mplace(string_pad(ch, 1.8 if i < 3 else 2.2, cutoff=3000, a=0.15, r=1.2), at, 0.9 * g)
    mplace(choir([n + 12 for n in ch[2:4]], 1.8, a=0.2, r=1.2), at, 0.45 * g)
    mplace(brass(ch[2], 1.6, 2600), at, 0.35 * g)
    mplace(taiko(0.9 * g), at, 0.5)

# --- Сцена 5: главный вопрос (61–78). Пустота, одинокое фортепиано.
drone(61.0, 77.5, [26, 38, 45], cutoff=260, gain=0.7)
mplace(string_pad([62, 65, 69, 76], 15.0, cutoff=1200, a=4.0, r=3.0, voices=3), 62.0, 0.28)
for at, m in [(62.0, 74), (63.6, 69), (65.2, 72), (66.8, 65), (69.2, 74), (70.8, 69), (72.4, 77), (74.0, 76),
              (75.6, 74)]:
    mplace(piano(m, 3.5), at, 0.35, pan=rng.uniform(-0.3, 0.3))
    mplace(piano(m - 24, 3.5), at, 0.2)
hb = 71.0
while hb < 77:
    mplace(heartbeat(), hb, 0.4)
    hb += 1.3
mplace(riser(2.4, 100, 6000, 0.55), 75.6)

# --- Сцена 6: финал (78–88). Нарезка, кульминация, удар, тишина.
for i, at in enumerate(np.arange(78.0, 80.0, 0.2667)):
    mplace(taiko(0.7 + 0.04 * i, 1.0 + 0.03 * i), at, 0.6, pan=0.3 * (-1) ** i)
mplace(boom(5, 0.7), 79.95)
fin_chords = [(80.0, [38, 50, 53, 57, 62]), (81.0, [34, 46, 50, 53, 58]), (82.0, [36, 48, 52, 55, 60]),
              (83.0, [38, 50, 54, 57, 62])]
for at, ch in fin_chords:
    fg = 0.5 if at < 82.5 else 0.8  # не перекрываем «NAVI. Born to win»
    mplace(string_pad(ch, 1.0 if at < 83 else 1.0, cutoff=3500, a=0.05, r=0.6), at, 1.0 * fg)
    mplace(choir([n + 12 for n in ch[2:]], 1.0, a=0.1, r=0.6), at, 0.5 * fg)
    mplace(brass(ch[2], 0.95, 3000), at, 0.45 * fg)
    mplace(brass(ch[2] - 12, 0.95, 2000), at, 0.35 * fg)
for i, b in enumerate(np.arange(80.0, 84.0, beat / 2)):
    mplace(taiko(0.5 + (0.4 if i % 4 == 0 else 0)), b, 0.5, pan=rng.uniform(-0.3, 0.3))
mplace(boom(4.0, 1.3), 84.0)
mplace(string_pad([26, 38], 2.5, cutoff=150, a=0.2, r=1.2), 84.1, 0.4)

music = add_reverb(music, wet=0.45, seconds=3.0)

# ----------------------------------------------------------------- SFX
sfx = np.zeros((2, N))


def splace(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    st = stereo(sig, pan)
    j = min(N, i + st.shape[1])
    if 0 <= i < N:
        sfx[:, i:j] += st[:, : j - i] * gain


splace(computer_boot(), 0.25, 1.0)
splace(glitch(0.35, 0.6), 2.4)  # мерцание логотипа
splace(whoosh(1.4, 0.6), 6.8)
splace(glitch(0.25, 0.8), 7.75)
# толпа в золотую эпоху
cr = crowd(17.5, lambda t: np.clip(t / 0.4, 0, 1) * (0.55 + 0.45 * np.exp(-((t - 10.0) ** 2) / 4)) * np.clip((17.5 - t) / 1.0, 0, 1))
splace(cr, 8.0, 0.55, -0.2)
splace(crowd(17.5, lambda t: np.clip(t / 0.4, 0, 1) * np.clip((17.5 - t) / 1.0, 0, 1), seed=9), 8.0, 0.4, 0.3)
for at in (8.0, 12.4, 16.1, 18.6, 21.2):
    splace(whoosh(0.8, 0.55), at - 0.45, pan=rng.uniform(-0.5, 0.5))
# конфетти-пушки
for at in (18.3, 18.35, 18.5):
    t = t_arr(0.4)
    pop = fft_filter(rng.standard_normal(len(t)), bp(900, 0.8)) * np.exp(-t * 30)
    splace(pop, at, 0.7, rng.uniform(-0.6, 0.6))
# перелом
splace(glitch(0.6, 1.0), 25.3)
t = t_arr(1.6)
crack_snd = fft_filter(rng.standard_normal(len(t)), hp(1500, 2)) * (rng.random(len(t)) > 0.985) * np.exp(-t * 2.5)
splace(crack_snd * 2.5, 25.5, 0.8)
splace(crack_snd[::-1] * 0.4, 27.0, 0.6, 0.4)
for at in (29.4, 32.0, 34.2, 36.9, 39.6, 42.0):
    splace(glitch(rng.uniform(0.2, 0.45), 0.7), at, pan=rng.uniform(-0.5, 0.5))
    splace(whoosh(0.7, 0.35), at - 0.35)
# клики мыши / клавиатуры в пустом зале
for at in np.cumsum(rng.uniform(0.07, 0.2, 26)) + 30.0:
    splace(click("key"), at, 0.45, rng.uniform(-0.3, 0.3))
for at in (31.0, 31.4, 33.3, 34.0):
    splace(click("mouse"), at, 0.6)
# отдалённая «реверсная» толпа
ghost = crowd(4.0, lambda t: np.sin(np.pi * t / 4.0) ** 2, seed=21)
splace(fft_filter(ghost, lp(700, 2))[::-1], 36.5, 0.35)
# возвращение
splace(whoosh(1.0, 0.5), 45.3)
for at in (47.0, 48.0, 49.2):
    splace(whoosh(0.6, 0.3), at, pan=rng.uniform(-0.6, 0.6))
splace(crowd(7.0, lambda t: np.clip(t / 0.15, 0, 1) * np.exp(-t / 3.0), seed=5), 53.7, 0.7)
# главный вопрос
for at in (63.0, 65.0, 67.4, 69.0):
    splace(whoosh(0.8, 0.45), at - 0.45, pan=rng.uniform(-0.5, 0.5))
    splace(glitch(0.15, 0.4), at)
for at in np.cumsum(rng.uniform(0.1, 0.35, 10)) + 69.5:
    splace(click("key"), at, 0.35)
splace(click("mouse"), 72.0, 0.5)
# финал
for at in np.arange(78.0, 80.0, 0.2667):
    splace(whoosh(0.35, 0.45), at - 0.17, pan=rng.uniform(-0.7, 0.7))
splace(glitch(0.2, 0.7), 79.85)
splace(crowd(3.0, lambda t: np.clip(t / 0.1, 0, 1) * np.exp(-t / 1.2), seed=33), 80.0, 0.5)
splace(whoosh(1.0, 0.5, reverse=True), 83.1)

sfx = add_reverb(sfx, wet=0.2, seconds=1.8)

# ----------------------------------------------------------------- VOICE-OVER
src_path = os.path.join(ROOT, "public/audio/voiceover_source.mp3")
raw = subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-i", src_path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
    check=True, capture_output=True,
).stdout
vo_src = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
vo = np.zeros(N)
fade = int(0.02 * SR)
for c in TL["voClips"]:
    a, b = int(c["srcStart"] * SR), int(c["srcEnd"] * SR)
    clip = vo_src[a:b].copy()
    clip[:fade] *= np.linspace(0, 1, fade)
    clip[-fade:] *= np.linspace(1, 0, fade)
    place(vo, clip, c["at"])
# лёгкая «радиоподача»: подрезаем низ, нормируем
vo = fft_filter(vo, hp(70, 2))
vo_rms_target = 0.1
active = np.abs(vo) > 0.01
vo *= vo_rms_target / (np.sqrt(np.mean(vo[active] ** 2)) + 1e-9)

# ----------------------------------------------------------------- DUCKING
blk = int(0.01 * SR)
env = np.sqrt(np.convolve(vo**2, np.ones(blk) / blk, mode="same"))
env = (env > 0.012).astype(float)
# атака 40 мс, отпускание 350 мс
smoothed = np.zeros_like(env)
a_att = 1 - np.exp(-1 / (0.04 * SR))
a_rel = 1 - np.exp(-1 / (0.35 * SR))
# векторизуем через блоки по 10 мс
envb = env[::blk]
sb = np.zeros_like(envb)
aa, ar = 1 - np.exp(-blk / (0.04 * SR)), 1 - np.exp(-blk / (0.35 * SR))
for i in range(1, len(envb)):
    k = aa if envb[i] > sb[i - 1] else ar
    sb[i] = sb[i - 1] + (envb[i] - sb[i - 1]) * k
duck = np.repeat(sb, blk)[:N]
duck = np.pad(duck, (0, N - len(duck)), mode="edge")
music *= 1 - 0.62 * duck  # ≈ -8.4 dB под голосом
sfx *= 1 - 0.45 * duck

# Финал: «мощный удар, затем тишина»
tail = np.arange(N) / SR
fade_out = np.clip((87.6 - tail) / 3.0, 0, 1) ** 1.5
music *= np.where(tail > 84.6, fade_out, 1)
sfx *= np.where(tail > 84.6, fade_out, 1)


# ----------------------------------------------------------------- OUTPUT
def soft_limit(x, ceiling=0.89):
    return np.tanh(x / ceiling) * ceiling


def write_wav(path, data):
    data = np.atleast_2d(data)
    pcm = (np.clip(data, -1, 1) * 32767).astype("<i2").T.copy()
    with wave.open(path, "wb") as w:
        w.setnchannels(data.shape[0])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


music_rms = np.sqrt(np.mean(music**2))
music *= 0.06 / music_rms  # музыка заметно тише голоса
sfx_rms = np.sqrt(np.mean(sfx**2))
sfx *= 0.03 / sfx_rms

out_dir = os.path.join(ROOT, "public/audio")
write_wav(os.path.join(out_dir, "voiceover.wav"), soft_limit(vo, 0.95))
write_wav(os.path.join(out_dir, "music.wav"), soft_limit(music))
write_wav(os.path.join(out_dir, "sfx.wav"), soft_limit(sfx))
# контрольный микс (для проверки громкости до рендера)
mix = soft_limit(music + sfx + np.stack([vo, vo]), 0.97)
write_wav(os.path.join(ROOT, "out/mix_preview.wav"), mix)

# ----------------------------------------------------------------- SUBTITLES
subs_src = json.load(open(os.path.join(ROOT, "scripts/subtitles_src.json")))
subs = []
for s0, s1, text in subs_src:
    clip = next(c for c in TL["voClips"] if c["srcStart"] - 0.05 <= s0 < c["srcEnd"])
    off = clip["at"] - clip["srcStart"]
    subs.append({"start": round(s0 + off, 3), "end": round(min(s1, clip["srcEnd"]) + off + 0.25, 3), "text": text})
# не допускаем наложений
for a, b in zip(subs, subs[1:]):
    if a["end"] > b["start"] - 0.05:
        a["end"] = round(b["start"] - 0.05, 3)
json.dump(subs, open(os.path.join(ROOT, "src/data/subtitles.json"), "w"), ensure_ascii=False, indent=1)
print("OK: audio + subtitles built;", len(subs), "subtitle cues")
