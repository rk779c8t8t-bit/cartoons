#!/usr/bin/env python3
"""Original soundtrack generator (numpy only). Writes four stems + a mix:
   out/audio/music.wav, ambience.wav, sfx.wav  (voice stem = external ElevenLabs file)
The instrumental is an ORIGINAL composition in a dark melodic-trap mood (D minor),
used as a substitute for the reference track «Иней!» — no melody or arrangement is copied.

usage: python3 tools/gen_audio.py [--to 10]
"""
import json, sys, wave, os
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'out/timings.json')))
TM = CFG['timings']
DUR = float(sys.argv[sys.argv.index('--to') + 1]) if '--to' in sys.argv else float(TM['duration'])
N = int(DUR * SR)
rng = np.random.default_rng(1995)


# ---------------- helpers ----------------
def t_axis(n): return np.arange(n) / SR
def midi(m): return 440.0 * 2 ** ((m - 69) / 12)
def stereo(x, pan=0.0):
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l, x * r], 1) * np.sqrt(2)

def place(buf, sig, t0, gain=1.0):
    i0 = int(t0 * SR)
    if i0 >= len(buf): return
    if sig.ndim == 1: sig = stereo(sig)
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    n = min(len(sig), len(buf) - i0)
    buf[i0:i0 + n] += sig[:n] * gain

def env_adsr(n, a, d, s, r):
    e = np.ones(n) * s
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = min(A, n); e[:A] = np.linspace(0, 1, A, endpoint=False)
    D = min(D, max(0, n - A)); e[A:A + D] = np.linspace(1, s, D, endpoint=False)
    if R > 0 and R < n: e[-R:] *= np.linspace(1, 0, R)
    return e

def spec_filter(x, gain_fn, nfft=2048, hop=512):
    """Time-varying spectral filter: gain_fn(time_sec, freqs) -> gains. Works on mono arrays."""
    w = np.hanning(nfft)
    pad = np.concatenate([np.zeros(nfft), x, np.zeros(nfft)])
    out = np.zeros_like(pad); norm = np.zeros_like(pad)
    f = np.fft.rfftfreq(nfft, 1 / SR)
    for i in range(0, len(pad) - nfft, hop):
        seg = pad[i:i + nfft] * w
        tc = (i + nfft / 2 - nfft) / SR
        Y = np.fft.rfft(seg) * gain_fn(tc, f)
        out[i:i + nfft] += np.fft.irfft(Y) * w
        norm[i:i + nfft] += w * w
    out /= np.maximum(norm, 1e-6)
    return out[nfft:nfft + len(x)]

def lowpass(x, fc, q=0.7):
    return spec_filter(x, lambda t, f: 1 / np.sqrt(1 + (f / (fc(t) if callable(fc) else fc)) ** (4 * q)))
def highpass(x, fc):
    return spec_filter(x, lambda t, f: 1 / np.sqrt(1 + ((fc(t) if callable(fc) else fc) / np.maximum(f, 1)) ** 4))
def bandpass(x, lo, hi):
    return spec_filter(x, lambda t, f: (1 / np.sqrt(1 + (f / hi) ** 4)) * (1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4)))

def fft_conv(x, ir):
    n = len(x) + len(ir) - 1; m = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)]

def reverb(st, decay=2.5, mix=0.3, seed=0):
    r = np.random.default_rng(seed)
    n = int(decay * SR); tt = t_axis(n)
    out = st.copy()
    for ch in range(2):
        ir = r.standard_normal(n) * np.exp(-6.9 * tt / decay)
        ir = lowpass(ir, 6000); ir /= np.sqrt(np.sum(ir ** 2))
        out[:, ch] = st[:, ch] * (1 - mix) + fft_conv(st[:, ch], ir) * mix
    return out

def delay(st, t=0.43, fb=0.38, mix=0.35):
    d = int(t * SR); out = st.copy(); tap = st.copy()
    for k in range(1, 6):
        tap = np.roll(tap, d, axis=0); tap[:d] = 0; tap *= fb
        if k % 2: tap = tap[:, ::-1]  # ping-pong
        out += tap * mix / fb
    return out

def saw(freq, n, ph=0.0):
    tt = t_axis(n); p = (freq * tt + ph) % 1.0
    return 2 * p - 1

def noise(n): return rng.standard_normal(n)
def pink(n):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    X /= np.sqrt(np.maximum(f, 20)); y = np.fft.irfft(X, n); return y / np.abs(y).max()
def brown(n):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    X /= np.maximum(f, 35); X[f < 20] = 0; y = np.fft.irfft(X, n); return y / np.abs(y).max()


# ---------------- instruments ----------------
def pad(notes, dur, bright=900, amp=0.16):
    n = int(dur * SR); x = np.zeros((n, 2))
    for m in notes:
        for det, pan in [(-0.11, -0.7), (0.0, 0.0), (0.12, 0.7)]:
            x += stereo(saw(midi(m + det), n, rng.random()), pan) * 0.33
    e = env_adsr(n, min(1.2, dur / 3), 0.5, 0.85, min(1.5, dur / 3))
    for ch in range(2): x[:, ch] = lowpass(x[:, ch] * e, bright)
    return x * amp / len(notes) ** 0.5

def sub808(dur, m=38, amp=0.6, drop=True):
    n = int(dur * SR); tt = t_axis(n)
    f0 = midi(m); f = f0 * (1 + (2.2 if drop else 0.4) * np.exp(-tt * 28))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.25 * np.tanh(3 * np.sin(ph))
    return x * np.exp(-tt * (1.2 / dur)) * env_adsr(n, 0.002, 0, 1, 0.08) * amp

def kick(amp=0.8):
    n = int(0.45 * SR); tt = t_axis(n)
    f = 48 + 140 * np.exp(-tt * 40); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 7)
    click = highpass(noise(n), 2000) * np.exp(-tt * 300) * 0.3
    return (x + click) * amp

def snare(amp=0.5):
    n = int(0.35 * SR); tt = t_axis(n)
    body = np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 30)
    nz = bandpass(noise(n), 1200, 9000) * np.exp(-tt * 14)
    return (0.5 * body + nz) * amp

def clap(amp=0.45):
    n = int(0.4 * SR); tt = t_axis(n); e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]): e += (tt >= o) * np.exp(-np.maximum(tt - o, 0) * (60 if k < 2 else 12))
    return bandpass(noise(n), 900, 7000) * e * amp

def hat(amp=0.18, open_=False):
    n = int((0.3 if open_ else 0.06) * SR); tt = t_axis(n)
    return highpass(noise(n), 7000) * np.exp(-tt * (10 if open_ else 70)) * amp

def bell(m, dur=1.6, amp=0.16):
    n = int(dur * SR); tt = t_axis(n); f = midi(m)
    x = np.sin(2 * np.pi * f * tt + 1.6 * np.sin(2 * np.pi * f * 3.5 * tt) * np.exp(-tt * 5))
    x += 0.3 * np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt * 4)
    return x * np.exp(-tt * 3.2) * env_adsr(n, 0.004, 0, 1, 0.05) * amp

def pluck(m, dur=0.7, amp=0.14, bright=3500):
    n = int(dur * SR); tt = t_axis(n)
    x = saw(midi(m), n) * 0.6 + saw(midi(m + 12.05), n) * 0.25
    x = spec_filter(x * np.exp(-tt * 5), lambda t, f: 1 / np.sqrt(1 + (f / (300 + bright * np.exp(-max(t, 0) * 6))) ** 4))
    return x * amp

def riser(dur, amp=0.35, up=True):
    n = int(dur * SR); tt = t_axis(n); k = tt / dur
    if not up: k = 1 - k
    x = spec_filter(noise(n), lambda t, f: np.exp(-((np.log(np.maximum(f, 20)) - np.log(300 + 9000 * (min(max(t / dur, 0), 1) if up else 1 - min(max(t / dur, 0), 1)) ** 2)) ** 2) / 0.5))
    tone = np.sin(2 * np.pi * np.cumsum(200 + 900 * k ** 2) / SR) * 0.15
    return (x / (np.abs(x).max() + 1e-9) + tone) * (k ** 2 if up else (1 - tt / dur) ** 2) * amp

def boom(amp=1.0):
    """Big cinematic hit: 808 drop + low thud + noise crash."""
    n = int(3.2 * SR); tt = t_axis(n)
    s = sub808(3.2, m=26, amp=0.9)
    crash = highpass(noise(n), 2500) * np.exp(-tt * 2.2) * 0.25
    body = lowpass(noise(n), 180) * np.exp(-tt * 6) * 1.2
    return (s + crash + body) * amp

def impact(amp=0.7):
    n = int(1.2 * SR); tt = t_axis(n)
    return (np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-tt * 25)) / SR) * np.exp(-tt * 6) + lowpass(noise(n), 400) * np.exp(-tt * 14)) * amp

def whoosh(dur=0.6, amp=0.4, lo=300, hi=5000):
    n = int(dur * SR); tt = t_axis(n); k = tt / dur
    x = spec_filter(noise(n), lambda t, f: np.exp(-((np.log(np.maximum(f, 20)) - np.log(lo + (hi - lo) * np.sin(np.pi * min(max(t / dur, 0), 1)) ** 2)) ** 2) / 0.6))
    return x / (np.abs(x).max() + 1e-9) * np.sin(np.pi * k) ** 2 * amp

def paper_rustle(dur=0.6, amp=0.4):
    n = int(dur * SR); tt = t_axis(n)
    crackle = (rng.random(n) < 0.012) * rng.standard_normal(n) * 3
    x = bandpass(noise(n) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 7 * tt + rng.random() * 6))) + crackle, 1500, 9000)
    return x / (np.abs(x).max() + 1e-9) * np.sin(np.pi * tt / dur) ** 0.5 * amp

def paper_slap(amp=0.6):
    n = int(0.35 * SR); tt = t_axis(n)
    return (bandpass(noise(n), 500, 6000) * np.exp(-tt * 28) + np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 30) * 0.6) * amp

def tick(amp=0.3, f=2400):
    n = int(0.12 * SR); tt = t_axis(n)
    return (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 60) + highpass(noise(n), 3000) * np.exp(-tt * 120) * 0.5) * amp

def zap(dur=0.18, amp=0.18):
    n = int(dur * SR); tt = t_axis(n)
    x = np.sign(np.sin(2 * np.pi * 100 * tt)) * (rng.random(n) < 0.5) + 0.3 * np.sin(2 * np.pi * 50 * tt)
    return bandpass(x, 80, 5000) * np.hanning(n) * amp

def thunder(dur=4.0, amp=0.5):
    n = int(dur * SR); tt = t_axis(n)
    x = lowpass(brown(n) + 0.3 * noise(n), 260)
    e = np.exp(-tt * 1.1) * (1 + 0.6 * np.sin(2 * np.pi * 1.7 * tt) ** 2) * np.minimum(1, tt / 0.25)
    return x / (np.abs(x).max() + 1e-9) * e * amp


# ---------------- tracks ----------------
music = np.zeros((N, 2)); amb = np.zeros((N, 2)); sfx = np.zeros((N, 2))
I = TM['intro']
BPM = 70.0; BEAT = 60 / BPM

# --- 0:00–0:10 intro: dark ambient → hit on «ТЫ ПЛАТИНА?» → build → push into poster
Dm9 = [50, 53, 57, 64]          # D3 F3 A3 E4
Bbmaj7 = [46, 50, 53, 57]       # Bb2 D3 F3 A3
place(music, pad(Dm9, 9.6, bright=700, amp=0.22), 0.0)
place(music, stereo(sub808(9.4, m=26, amp=0.18, drop=False) * np.minimum(1, t_axis(int(9.4 * SR)) / 1.5)), 0.0)
place(music, riser(0.9, 0.25), I['title'] - 0.9)
place(music, boom(1.0), I['title'])
st = pad([38, 50, 53, 57, 62], 2.5, bright=1600, amp=0.3)  # low stab chord with the hit
place(music, st * np.exp(-t_axis(len(st)) * 1.2)[:, None], I['title'])
# sparse bell motif after the hit (original)
motif = [(0, 74), (0.5, 77), (1.0, 81), (2.0, 79), (2.5, 77), (3.0, 76)]
for dt, m in motif:
    place(music, stereo(bell(m, 1.6, 0.11), 0.3 if m > 77 else -0.3), I['title'] + 1.4 + dt)
# soft sub pulse on beats
for k in range(int((I['pushStart'] - I['title']) / BEAT)):
    place(music, stereo(sub808(0.8, m=38, amp=0.22)), I['title'] + BEAT * 2 + k * BEAT)
place(music, impact(0.35), I['sub'])
# build: hats accelerate under the push, filtered
for k, tt_ in enumerate(np.cumsum(np.geomspace(0.25, 0.05, 30))):
    if I['pushStart'] + tt_ < I['pushEnd']:
        place(music, stereo(hat(0.06 + 0.1 * k / 30), 0.4 * (-1) ** k), I['pushStart'] + tt_)
place(music, riser(I['pushEnd'] - I['pushStart'], 0.6), I['pushStart'])
for k in range(4): place(music, stereo(kick(0.35 + 0.1 * k)), I['pushStart'] + 0.6 + k * BEAT * 0.75)
place(music, impact(0.5), I['pushEnd'])
place(music, pad(Bbmaj7, 3.0, bright=1400, amp=0.18), I['pushEnd'] - 0.1)
place(music, stereo(bell(74, 2.0, 0.1), 0.2), I['pushEnd'] + 0.1)

# ---------------- ambience ----------------
def rain_bed(n):
    x = np.stack([bandpass(pink(n), 400, 11000), bandpass(pink(n), 400, 11000)], 1)
    drips = np.zeros(n)
    idx = rng.integers(0, n, int(n / SR * 40)); drips[idx] = rng.standard_normal(len(idx)) * 4
    drips = bandpass(drips, 2000, 8000)
    return x * 0.22 + stereo(drips, 0) * 0.06
intro_n = int(min(DUR, 10.5) * SR)
rain = rain_bed(intro_n)
renv = np.ones(intro_n)
tt_i = t_axis(intro_n)
renv *= np.minimum(1, tt_i / 0.6)                                      # fade in with picture
renv *= 1 - 0.85 * np.clip((tt_i - I['rigaStart']) / (I['rigaEnd'] - I['rigaStart']), 0, 1)  # we dive into the poster
place(amb, rain * renv[:, None], 0)
city = stereo(lowpass(brown(intro_n), 120) * 0.25 * renv)
place(amb, city, 0)
place(amb, stereo(thunder(4.5, 0.45), -0.3), 0.2)
# Riga dawn: soft wind + far birds as the poster turns into the city
wn = int(2.0 * SR)
place(amb, stereo(bandpass(pink(wn), 200, 1500) * np.linspace(0, 1, wn) * 0.12), I['rigaStart'])
for k in range(4):
    n_ = int(0.18 * SR); tb = t_axis(n_)
    chirp = np.sin(2 * np.pi * np.cumsum(3200 + 1400 * np.sin(np.pi * tb / 0.18)) / SR) * np.hanning(n_) * 0.03
    place(amb, stereo(chirp, 0.6 - 0.4 * k), I['rigaEnd'] - 0.2 + k * 0.17)

# ---------------- sfx ----------------
place(sfx, stereo(paper_rustle(0.35, 0.25) + 0, 0), I['badge'] - 0.05)
place(sfx, stereo(tick(0.35, 1800)), I['badge'] + 0.22)
place(sfx, stereo(whoosh(0.5, 0.35, 400, 6000)), I['title'] - 0.45)
place(sfx, stereo(impact(0.6)), I['title'])
place(sfx, stereo(zap(0.16, 0.16), 0.7), 2.6)
place(sfx, stereo(zap(0.08, 0.12), 0.7), 6.3)
place(sfx, stereo(paper_rustle(0.55, 0.45), 0.25), I['poster'] - 0.15)
place(sfx, stereo(paper_slap(0.7), 0.25), I['poster'] + 0.3)
sub = [x for x in CFG['texts'] if x['id'] == 'sub'][0]
for i in range(len(sub['words'])):
    place(sfx, stereo(tick(0.22, 1500 + 300 * i), -0.2 + 0.2 * i), sub['t0'] + i * sub['stagger'])
place(sfx, stereo(whoosh(I['pushEnd'] - I['pushStart'], 0.3, 200, 3000)), I['pushStart'])
place(sfx, stereo(paper_rustle(0.6, 0.3)), I['rigaStart'])

# ---------------- master ----------------
music = reverb(delay(music, BEAT / 2, 0.3, 0.18), 3.0, 0.22, seed=1)
amb = reverb(amb, 1.6, 0.15, seed=2)
sfx = reverb(sfx, 1.2, 0.12, seed=3)

def write(path, x, peak=0.89):
    x = np.tanh(x * 1.1) / np.tanh(1.1)
    m = np.abs(x).max()
    if m > peak: x = x / m * peak
    d = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())

out = os.path.join(ROOT, 'out/audio'); os.makedirs(out, exist_ok=True)
# fade the very end of the requested range
f = int(0.05 * SR)
for x in (music, amb, sfx): x[-f:] *= np.linspace(1, 0, f)[:, None]
write(f'{out}/music.wav', music * 0.9)
write(f'{out}/ambience.wav', amb * 0.9)
write(f'{out}/sfx.wav', sfx * 0.9)
print('stems written', DUR, 's')
