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
    if x.ndim == 2: return x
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
I = TM['intro']; CH = TM['child']; ST = TM['steps']; RN = TM['rnb']; PO = TM['pop']; FI = TM['final']
SCN = {s['id']: s for s in TM['scenes']}
BPM = 140.0; B = 60 / BPM; BAR = 4 * B; S16 = B / 4
BEAT = 2 * B  # half-time pulse used in the intro (70 bpm feel)
def inside(t): return 0 <= t < DUR

# cached drum one-shots
K = kick(0.8); SN = snare(0.5); CL = clap(0.45); HH = hat(0.16); OH = hat(0.12, True)
def hit(buf, smp, t, g=1.0, pan=0.0):
    if inside(t): place(buf, stereo(smp, pan), t, g)

# chord progression (original): Dm9 – Bbmaj7 – Gm9 – A7sus4
PROG = [([50, 53, 57, 64], 38), ([46, 50, 53, 57], 34), ([43, 46, 50, 57], 31), ([45, 50, 52, 55], 33)]
# original lead motif (16th-step, semitone offset from chord root + 24)
MOTIF = [(0, 12), (3, 15), (6, 19), (8, 17), (10, 15), (12, 12), (14, 10)]

# ---- section intensity map: which layers play when
def layers(t):
    L_ = set()
    if SCN['child']['t0'] <= t < SCN['steps']['t0']: L_ |= {'pad', 'bell', 'kick_soft', 'snare_soft', 'sub'}
    if t >= SCN['child']['t0'] + 3.4 and t < SCN['steps']['t0']: L_ |= {'hat_soft'}
    if SCN['steps']['t0'] <= t < ST['tear']: L_ |= {'pad', 'pluck', 'kick', 'snare', 'hat', 'sub'}
    if ST['tear'] <= t < ST['platina']: L_ |= {'pad', 'bell'}                     # breakdown
    if ST['platina'] <= t < RN['styleStart']: L_ |= {'pad', 'pluck', 'kick', 'clap', 'hat', '808', 'perc'}
    if RN['styleStart'] <= t < FI['pull']: L_ |= {'pad', 'pluck', 'kick', 'clap', 'hat16', '808', 'perc', 'bell'}
    if FI['pull'] <= t < FI['platina']: L_ |= {'pad', 'pluck', 'kick', 'clap', 'hat16', '808', 'perc', 'bell', 'lead'}
    if FI['platina'] <= t < 87.4: L_ |= {'pad', 'pluck', 'kick', 'clap', 'hat16', '808', 'perc', 'bell', 'lead', 'choir'}
    return L_

# --- 0:00–0:11.9 intro: dark ambient → hit on «ТЫ ПЛАТИНА?» → «нет…» → poster → push into poster
Dm9 = [50, 53, 57, 64]; Bbmaj7 = [46, 50, 53, 57]
place(music, pad(Dm9, I['pushEnd'] + 0.3, bright=700, amp=0.22), 0.0)
place(music, stereo(sub808(I['pushEnd'], m=26, amp=0.18, drop=False) * np.minimum(1, t_axis(int(I['pushEnd'] * SR)) / 1.5)), 0.0)
place(music, riser(0.9, 0.25), I['title'] - 0.9)
place(music, boom(1.0), I['title'])
st = pad([38, 50, 53, 57, 62], 2.5, bright=1600, amp=0.3)
place(music, st * np.exp(-t_axis(len(st)) * 1.2)[:, None], I['title'])
for dt, m in [(0, 74), (0.5, 77), (1.0, 81), (2.0, 79), (2.5, 77), (3.0, 76), (4.5, 74), (5.0, 77), (5.5, 81), (6.5, 79)]:
    place(music, stereo(bell(m, 1.6, 0.1), 0.3 if m > 77 else -0.3), I['title'] + 1.4 + dt)
for k in range(int((I['pushStart'] - I['title']) / BEAT)):
    place(music, stereo(sub808(0.8, m=38, amp=0.22)), I['title'] + BEAT * 2 + k * BEAT)
place(music, impact(0.35), I['sub'])
for k, tt_ in enumerate(np.cumsum(np.geomspace(0.25, 0.04, 34))):
    if I['pushStart'] + tt_ < I['pushEnd']: place(music, stereo(hat(0.06 + 0.1 * k / 34), 0.4 * (-1) ** k), I['pushStart'] + tt_)
place(music, riser(I['pushEnd'] - I['pushStart'], 0.6), I['pushStart'])
for k in range(4): place(music, stereo(kick(0.35 + 0.1 * k)), I['pushStart'] + 0.8 + k * BEAT * 0.75)
place(music, impact(0.5), I['pushEnd'])

# --- 0:11.9 → 1:27: bar grid starting at the Riga reveal
t0g = SCN['child']['t0']
nbars = int((87.4 - t0g) / BAR) + 1
for b in range(nbars):
    tb = t0g + b * BAR
    chord, root = PROG[b % 4]
    lay = layers(tb + 0.01)
    if 'pad' in lay:
        bright = 1100 if 'kick' not in lay else 1800
        place(music, pad(chord, BAR + 0.4, bright=bright, amp=0.2 if 'choir' not in lay else 0.26), tb)
    if 'choir' in lay:
        place(music, pad([c + 12 for c in chord], BAR + 0.4, bright=3000, amp=0.12), tb)
    for i in range(16):
        ts = tb + i * S16
        lay = layers(ts)
        if not lay: continue
        sw = 0.012 if i % 2 else 0  # light swing
        # kicks
        if ('kick' in lay and i in (0, 6, 10)) or ('kick_soft' in lay and i in (0, 10)):
            hit(music, K, ts, 0.75 if 'kick' in lay else 0.45)
        # snare / clap on beat 3 (half-time)
        if i == 8:
            if 'clap' in lay: hit(music, CL, ts, 0.9); hit(music, SN, ts, 0.5)
            elif 'snare' in lay: hit(music, SN, ts, 0.65)
            elif 'snare_soft' in lay: hit(music, SN, ts, 0.35)
        # hats
        if 'hat16' in lay:
            g = 0.55 if i % 4 == 0 else 0.35
            hit(music, HH, ts + sw, g, 0.25)
            if b % 4 == 3 and i >= 12:   # trap rolls at the end of every 4th bar
                for r in range(1, 3): hit(music, HH, ts + r * S16 / 3, 0.3, -0.25)
        elif 'hat' in lay and i % 2 == 0: hit(music, HH, ts + sw, 0.45, 0.2)
        elif 'hat_soft' in lay and i % 2 == 0: hit(music, HH, ts + sw, 0.25, 0.2)
        if 'perc' in lay and i in (3, 11, 14): hit(music, tick(0.18, 900 + 300 * (i % 3)), ts, 1.0, -0.4)
        if 'perc' in lay and i == 12 and b % 2: hit(music, OH, ts, 0.6, 0.3)
        # 808 bass (follows the root; glides via the pitch-drop envelope)
        if '808' in lay and i in (0, 6, 10, 14 if b % 2 else 99):
            nxt = [j for j in (0, 6, 10, 14, 16) if j > i][0]
            place(music, stereo(sub808((nxt - i) * S16 + 0.05, m=root, amp=0.5, drop=(i == 0))), ts)
        elif 'sub' in lay and i == 0:
            place(music, stereo(sub808(BAR * 0.9, m=root, amp=0.3, drop=False)), ts)
        # melody
        for step, off in MOTIF:
            if step != i: continue
            if 'pluck' in lay: place(music, stereo(pluck(root + 24 + off, 0.6, 0.11), 0.3 * (-1) ** step), ts + sw)
            if 'bell' in lay and ('pluck' not in lay or b % 2 == 1): place(music, stereo(bell(root + 36 + off, 1.4, 0.07), -0.3 * (-1) ** step), ts + sw)
            if 'lead' in lay and step in (0, 6, 10): place(music, stereo(pad([root + 36 + off], 0.5, bright=4000, amp=0.16), 0.0), ts)

# transitions & accents in the music
place(music, riser(1.6, 0.4), ST['platina'] - 1.6)
place(music, boom(1.0), ST['platina'])
place(music, impact(0.5), RN['styleStart'])
place(music, riser(2.0, 0.35), RN['styleStart'] - 2.0)
place(music, impact(0.55), PO['phones'])
place(music, riser(1.8, 0.4), FI['pull'] - 1.8)
place(music, impact(0.6), FI['pull'])
place(music, riser(2.2, 0.55), FI['platina'] - 2.2)
place(music, boom(1.15), FI['platina'])
place(music, boom(0.9), 87.4)                         # final hit, then decay
place(music, pad([38, 50, 57, 62, 65], 2.6, bright=1500, amp=0.22), 87.4)

# ---------------- ambience ----------------
def seg(n): return int(n * SR)
def rain_bed(n):
    x = np.stack([bandpass(pink(n), 400, 11000), bandpass(pink(n), 400, 11000)], 1)
    drips = np.zeros(n); idx = rng.integers(0, n, int(n / SR * 40)); drips[idx] = rng.standard_normal(len(idx)) * 4
    return x * 0.22 + stereo(bandpass(drips, 2000, 8000), 0) * 0.06
def fade_env(n, fi, fo):
    e = np.ones(n); a, b = seg(fi), seg(fo)
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[-b:] *= np.linspace(1, 0, b)
    return e
def crowd_bed(n, amp):
    x = np.stack([bandpass(pink(n), 250, 4000), bandpass(pink(n), 250, 4000)], 1)
    mod = 1 + 0.3 * np.sin(2 * np.pi * 0.3 * t_axis(n))[:, None]
    return x * amp * mod
def cheer(dur, amp):
    n = seg(dur); tt = t_axis(n)
    x = np.stack([bandpass(pink(n), 500, 6000), bandpass(pink(n), 500, 6000)], 1)
    return x * (np.minimum(1, tt / 0.3) * np.exp(-tt * 1.2))[:, None] * amp

# intro rain
n_i = seg(SCN['intro']['t1'] + 0.3); tt_i = t_axis(n_i)
renv = np.minimum(1, tt_i / 0.6) * (1 - 0.9 * np.clip((tt_i - I['rigaStart']) / (I['rigaEnd'] - I['rigaStart']), 0, 1))
place(amb, rain_bed(n_i) * renv[:, None], 0)
place(amb, stereo(lowpass(brown(n_i), 120) * 0.25 * renv), 0)
place(amb, stereo(thunder(4.5, 0.45), -0.3), 0.2)
place(amb, stereo(thunder(3.5, 0.3), 0.4), 7.4)
# childhood morning city: wind, far traffic, birds, tram
d = SCN['child']['t1'] - I['rigaStart'] + 0.3; n = seg(d)
place(amb, np.stack([bandpass(pink(n), 200, 1500), bandpass(pink(n), 200, 1500)], 1) * 0.1 * fade_env(n, 1.0, 0.8)[:, None], I['rigaStart'])
place(amb, stereo(lowpass(brown(n), 300) * 0.18 * fade_env(n, 1.5, 0.8)), I['rigaStart'])
for k in range(22):
    n_ = seg(0.12 + rng.random() * 0.1); tb = t_axis(n_); f0 = 2800 + rng.random() * 1800
    chirp = np.sin(2 * np.pi * np.cumsum(f0 + 1200 * np.sin(np.pi * tb / tb[-1])) / SR) * np.hanning(n_) * 0.03
    place(amb, stereo(chirp, rng.random() * 1.6 - 0.8), I['rigaEnd'] - 0.2 + rng.random() * (SCN['child']['t1'] - I['rigaEnd'] - 1))
tr_n = seg(6.7); tram_snd = lowpass(brown(tr_n), 200) * np.sin(np.pi * t_axis(tr_n) / 6.7) ** 2 * 0.35
place(amb, np.stack([tram_snd * np.linspace(1, 0.2, tr_n), tram_snd * np.linspace(0.2, 1, tr_n)], 1), 12.8)
# room tone + soft rain on window (night studio)
n = seg(SCN['steps']['t1'] - SCN['steps']['t0'] + 0.4)
place(amb, (rain_bed(n) * 0.25 + stereo(lowpass(brown(n), 90) * 0.12)) * fade_env(n, 0.6, 0.3)[:, None], SCN['steps']['t0'])
# club street (РНБ) — muffled bass through a wall
n = seg(RN['sweetStart'] - 37.4)
place(amb, stereo(lowpass(brown(n), 140) * 0.25), 37.4)
# vinyl crackle (Сладких снов)
n = seg(RN['circleStart'] - RN['sweetStart']); cr = np.zeros(n); idx = rng.integers(0, n, int(n / SR * 90)); cr[idx] = rng.standard_normal(len(idx)) * 2
place(amb, stereo(bandpass(cr, 1000, 9000) * 0.06 + bandpass(pink(n), 2000, 9000) * 0.015), RN['sweetStart'])
# booth air
n = seg(58.1 - RN['styleStart']); place(amb, stereo(lowpass(brown(n), 200) * 0.06), RN['styleStart'])
# live club crowd
n = seg(PO['firstStart'] - PO['liveStart']); place(amb, crowd_bed(n, 0.14) * fade_env(n, 0.2, 0.25)[:, None], PO['liveStart'])
place(amb, cheer(2.5, 0.35), PO['liveStart'])
# arena crowd: grows with the pull-back, huge on ПЛАТИНА, fades at the end
n = seg(90 - FI['pull']); tt_ = t_axis(n) + FI['pull']
cenv = (0.35 + 0.65 * np.clip((tt_ - FI['pull']) / 8, 0, 1)) * (1 + 0.6 * (tt_ > FI['platina'])) * np.clip((89.8 - tt_) / 1.6, 0, 1)
place(amb, crowd_bed(n, 0.16) * cenv[:, None], FI['pull'])
place(amb, cheer(3.0, 0.3), FI['name'])
place(amb, cheer(5.0, 0.7), FI['platina'])
place(amb, cheer(4.0, 0.45), 87.4)

# ---------------- sfx ----------------
def footstep(amp=0.12):
    n = seg(0.12); tt = t_axis(n)
    return lowpass(noise(n), 900) * np.exp(-tt * 40) * amp
def blip(f=1200, amp=0.2, dur=0.12):
    n = seg(dur); tt = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * tt / dur)) / SR) * np.exp(-tt * 25) * amp
def ding(f=1800, amp=0.18):
    n = seg(1.2); tt = t_axis(n)
    return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 2.76 * tt)) * np.exp(-tt * 4) * amp
def rip(amp=0.35, dur=0.35):
    n = seg(dur); tt = t_axis(n)
    cr = (rng.random(n) < 0.05) * rng.standard_normal(n) * 3
    x = bandpass(noise(n) * 0.5 + cr, 1200, 9000)
    return x / (np.abs(x).max() + 1e-9) * np.sin(np.pi * tt / dur) ** 0.4 * amp
def marker(amp=0.25, dur=0.22):
    n = seg(dur); tt = t_axis(n)
    return bandpass(noise(n), 2500, 8000) * np.sin(np.pi * tt / dur) * amp
def click(amp=0.25): return tick(amp, 3200)
def typing(dur, amp=0.15):
    n = seg(dur); x = np.zeros(n)
    for k in np.cumsum(rng.uniform(0.06, 0.16, int(dur * 10))):
        i = int(k * SR)
        if i < n - 2000: x[i:i + seg(0.03)] += bandpass(noise(seg(0.03)), 1500, 7000) * np.exp(-t_axis(seg(0.03)) * 150)
    return x * amp
def buzz(dur, amp=0.07):
    n = seg(dur); tt = t_axis(n)
    return bandpass(np.sign(np.sin(2 * np.pi * 100 * tt)) * 0.5 + 0.2 * noise(n), 90, 3000) * amp

# intro
place(sfx, stereo(paper_rustle(0.35, 0.25)), I['badge'] - 0.05); place(sfx, stereo(tick(0.35, 1800)), I['badge'] + 0.22)
place(sfx, stereo(whoosh(0.5, 0.35, 400, 6000)), I['title'] - 0.45); place(sfx, stereo(impact(0.6)), I['title'])
place(sfx, stereo(zap(0.16, 0.16), 0.7), 2.6); place(sfx, stereo(zap(0.08, 0.12), 0.7), 8.3)
place(sfx, stereo(whoosh(0.3, 0.15, 600, 3000), -0.5), I['no'])               # head shake
place(sfx, stereo(ding(2600, 0.2), 0.25), I['ingot'] + 0.1)                   # metal «ting»
place(sfx, stereo(marker(0.35), 0.25), 5.0); place(sfx, stereo(impact(0.3), 0.25), 5.05)
place(sfx, stereo(paper_rustle(0.55, 0.45), 0.25), I['poster'] - 0.15); place(sfx, stereo(paper_slap(0.7), 0.25), I['poster'] + 0.3)
place(sfx, stereo(whoosh(I['pushEnd'] - I['pushStart'], 0.3, 200, 3000)), I['pushStart'])
place(sfx, stereo(paper_rustle(0.6, 0.3)), I['rigaStart'])
# childhood: tram bell, footsteps, window whoosh + shimmer
place(sfx, stereo(ding(1500, 0.12), 0.2), 15.0); place(sfx, stereo(ding(1500, 0.1), 0.25), 15.25)
k = CH['walk']
while k < CH['rise']:
    place(sfx, stereo(footstep(0.05 + 0.1 * (k - CH['walk']) / (CH['rise'] - CH['walk'])), -0.2), k); k += 0.42
place(sfx, stereo(riser(3.0, 0.3)), CH['rise'])
for i in range(8): place(sfx, stereo(bell(96 + (i % 4) * 2, 0.8, 0.03), 0.6 - 0.15 * i), 22.6 + i * 0.2)
place(sfx, stereo(whoosh(0.8, 0.3, 300, 5000)), 23.9)
# home studio
place(sfx, stereo(impact(0.15), -0.4), 25.7); place(sfx, stereo(impact(0.15), -0.4), 25.95)   # mic tap
place(sfx, stereo(typing(1.2), 0.5), 26.3); place(sfx, stereo(click(0.2), 0.5), 27.6); place(sfx, stereo(click(0.2), 0.5), 27.75)
for tt_ in (ST['roro'], ST['glock'], ST['pretty']): place(sfx, stereo(paper_slap(0.45), 0.3), tt_)
for tt_ in (ST['glock'], ST['pretty'], 31.0): place(sfx, stereo(marker(0.3)), tt_)
for i in range(3): place(sfx, stereo(rip(0.35), -0.3 + 0.3 * i), ST['tear'] + i * 0.12)
for i in range(26): place(sfx, stereo(blip(900 + (i * 137) % 900, 0.08), rng.random() * 1.4 - 0.7), ST['listeners'] - 0.4 + i * 0.054)
place(sfx, stereo(impact(0.7)), ST['platina'])
# РНБ клуб … релизы
for tc in TM['swipes']:
    place(sfx, stereo(whoosh(0.45, 0.3, 500, 7000)), tc - 0.25); place(sfx, stereo(paper_rustle(0.3, 0.2)), tc - 0.12)
place(sfx, stereo(buzz(RN['sweetStart'] - RN['club'] + 0.4, 0.05)), RN['club'] - 0.4)
for tt_ in (RN['club'] - 0.4, RN['club'] - 0.2, RN['club']): place(sfx, stereo(zap(0.08, 0.18)), tt_)
place(sfx, stereo(impact(0.4)), RN['sweet'] - 0.05); place(sfx, stereo(tick(0.2, 700)), RN['sweet'] + 0.05)
place(sfx, stereo(impact(0.5)), RN['circle'])
for i in range(9): place(sfx, stereo(blip(1400 + 200 * (i % 3), 0.12), -0.6 + 0.15 * i), RN['sosaStart'] + i * 0.1 + 0.25)
place(sfx, stereo(click(0.3), 0.4), RN['styleStart'] + 0.15)                    # talkback button
for i in range(4): place(sfx, stereo(blip(700 + 150 * i, 0.15, 0.2), [0.6, -0.6, 0.6, -0.6][i]), RN['adlibs'] + i * 0.18)
# популярность
for i in range(22): place(sfx, stereo(blip(1600 + (i % 4) * 180, 0.08), rng.random() * 1.6 - 0.8), 58.1 + i / 9)
place(sfx, stereo(impact(0.45)), PO['collab'] + 0.65)                            # fist bump
for i in range(8): place(sfx, stereo(paper_slap(0.25), rng.random() - 0.5), PO['releasesStart'] + i * 0.06)
place(sfx, stereo(typing(1.0, 0.12)), PO['firstStart'] + 0.1)
place(sfx, stereo(ding(1900, 0.18)), PO['firstStart'] + 1.75)
place(sfx, stereo(impact(0.55)), PO['bigStart'])
# финал
for k in range(5): place(sfx, stereo(whoosh(0.6, 0.35, 200, 2500), [-0.8, 0.8][k % 2]), FI['platina'] + k * 1.7)
place(sfx, stereo(impact(0.7)), FI['platina'])
for i in range(6): place(sfx, stereo(tick(0.25, 500), -0.8 + 0.3 * i), FI['platina'] + 0.05 + i * 0.03)  # confetti cannons
# text pops synced to the on-screen words
for tx in CFG['texts']:
    if tx['kind'] == 'badge':
        place(sfx, stereo(paper_rustle(0.3, 0.18)), tx['t0'] - 0.05); place(sfx, stereo(tick(0.22, 1700)), tx['t0'] + 0.22)
        continue
    if tx['id'] in ('title', 'platina', 'platinaEnd'): continue   # these already have big hits
    stg = tx.get('stagger', 0)
    for i in range(len(tx['words'])):
        o = stg[i] if isinstance(stg, list) else i * stg
        place(sfx, stereo(tick(0.16, 1300 + 250 * i), -0.2 + 0.2 * i), tx['t0'] + o)
        if tx.get('hit') and i == 0: place(sfx, stereo(impact(0.3)), tx['t0'])

# ---------------- master ----------------
music = reverb(delay(music, B * 1.5, 0.28, 0.14), 2.6, 0.15, seed=1)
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
# end of film: everything decays to silence in the last ~1.8 s (picture fades from fadeStart)
fs_ = int(min(TM['final']['fadeStart'], DUR - 0.05) * SR)
if fs_ < N:
    e = np.linspace(1, 0, N - fs_) ** 1.5
    for x in (music, amb, sfx): x[fs_:] *= e[:, None]
write(f'{out}/music.wav', music * 0.9)
write(f'{out}/ambience.wav', amb * 0.9)
write(f'{out}/sfx.wav', sfx * 0.9)
print('stems written', DUR, 's')
