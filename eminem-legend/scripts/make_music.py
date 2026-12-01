"""Original background hip-hop beat + SFX, synthesized from scratch (no samples, no
commercial music). The beat's energy follows the story sections of the voiceover,
and the music is automatically ducked under the voice using the real voiceover
envelope (sidechain-style: fast attack, slow release).

Outputs:
  public/audio/music.wav        ducked music bed (what the video uses)
  public/audio/music_raw.wav    same bed without ducking (for re-mixing)
  public/audio/sfx/*.wav        whoosh, impact, cheer, scratch, riser, flash, stamp

Usage: python3 scripts/make_music.py
"""
import pathlib, subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public/audio"
SR = 44100
BPM = 90
BEAT = 60 / BPM
BAR = 4 * BEAT
DUR = 96.5
N = int(DUR * SR)
rng = np.random.default_rng(7)

# Story sections (seconds, from voiceover timings) -> energy profile
SECTIONS = [  # start, name
    (0.0, "hook"), (12.9, "child"), (26.4, "break"), (39.9, "golden"),
    (55.6, "dark"), (62.7, "recovery"), (70.5, "newera"), (81.7, "finale"),
]
END_HIT = 92.84  # "Легенда."


def section_at(t):
    name = SECTIONS[0][1]
    for s, n in SECTIONS:
        if t >= s - 0.05:
            name = n
    return name


def t_arr(d):
    return np.arange(int(d * SR)) / SR


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def add(buf, sig, t0, gain=1.0):
    i = int(t0 * SR)
    if i >= len(buf) or i + len(sig) <= 0:
        return
    j = min(len(buf), i + len(sig))
    buf[max(i, 0):j] += gain * sig[max(0, -i):j - i]


# ---------- instruments ----------
def kick():
    t = t_arr(0.5)
    f = 45 + 85 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7)
    click = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t * 300) * 0.3
    return np.tanh(1.6 * (body + click))


def snare():
    t = t_arr(0.35)
    n = bp(rng.standard_normal(len(t)), 1200, 7000) * np.exp(-t * 16)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 25)
    return 0.7 * n + 0.5 * tone


def hat(open_=False):
    t = t_arr(0.25 if open_ else 0.06)
    return hp(rng.standard_normal(len(t)), 7500) * np.exp(-t * (14 if open_ else 70)) * 0.5


def rim():
    t = t_arr(0.08)
    return bp(rng.standard_normal(len(t)), 1500, 4000) * np.exp(-t * 60) + 0.4 * np.sin(2 * np.pi * 800 * t) * np.exp(-t * 50)


def keys(freq, d=1.2, bright=1.0):
    """Electric-piano-ish tone: additive partials with inharmonic bell."""
    t = t_arr(d)
    s = np.zeros_like(t)
    for k, a in [(1, 1.0), (2, 0.45 * bright), (3, 0.18 * bright), (4, 0.08 * bright), (7.1, 0.03 * bright)]:
        s += a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * (2.2 + k * 0.9))
    att = np.minimum(1, t / 0.004)
    return s * att * 0.5


def bell(freq, d=1.6):
    t = t_arr(d)
    s = np.sin(2 * np.pi * freq * t) * np.exp(-t * 3) + 0.35 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 7)
    return s * np.minimum(1, t / 0.002) * 0.45


def bass(freq, d):
    t = t_arr(d)
    s = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * 2 * freq * t)
    env = np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.06) * (0.75 + 0.25 * np.exp(-t * 4))
    return np.tanh(1.4 * s) * env * 0.6


def pad_chord(freqs, d):
    t = t_arr(d)
    s = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0.0, 0.11):
            ff = f * (1 + det / 100 * 2)
            s += 2 * ((ff * t + rng.random()) % 1) - 1
    s = lp(s, 1500)
    env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.5)
    return s * env * 0.05


def note(n):  # midi -> Hz
    return 440 * 2 ** ((n - 69) / 12)


# Dm - Dm - Bb - A (dark, dramatic minor loop)
PROG = [
    dict(root=38, tones=[62, 65, 69]),  # Dm  (D2 bass; D4 F4 A4)
    dict(root=38, tones=[62, 65, 69]),
    dict(root=34, tones=[62, 65, 70]),  # Bb
    dict(root=33, tones=[61, 64, 69]),  # A
]
RIFF = [0, 2, 1, 2, 0, 2, 1, 2]  # 8th-note arpeggio indices into chord tones (+octave on 2nd half)

drums = np.zeros(N); keysb = np.zeros(N); bassb = np.zeros(N); padb = np.zeros(N); fx = np.zeros(N)

KICK, SNARE, HAT, OHAT, RIM = kick(), snare(), hat(), hat(True), rim()

nbars = int(DUR / BAR) + 1
for b in range(nbars):
    t0 = b * BAR
    if t0 >= END_HIT + 0.1:
        break
    ch = PROG[b % 4]
    sec = section_at(t0 + BAR / 2)
    full = sec in ("break", "golden", "recovery", "newera", "finale", "hook")
    for step in range(16):
        ts = t0 + step * BEAT / 4
        if ts >= END_HIT - 0.02:
            break
        st = section_at(ts)
        swing = 0.018 if step % 2 else 0
        ts += swing
        if st == "dark":
            continue
        if st == "child":
            if step in (0, 10):
                add(drums, KICK, ts, 0.45)
            if step in (4, 12):
                add(drums, RIM, ts, 0.5)
            if step % 4 == 2:
                add(drums, HAT, ts, 0.25)
            continue
        kg = {"hook": 0.75, "break": 0.95, "golden": 1, "recovery": 0.9, "newera": 1, "finale": 1}[st]
        if step in (0, 7, 10) or (st in ("newera", "finale") and step == 14):
            add(drums, KICK, ts, kg)
        if step in (4, 12):
            add(drums, SNARE, ts, 0.75 * kg)
        if st in ("newera", "finale"):
            add(drums, HAT, ts, 0.28 if step % 2 else 0.4)
        elif step % 2 == 0:
            add(drums, HAT, ts, 0.35)
        if step == 14 and st in ("golden", "finale"):
            add(drums, OHAT, ts, 0.25)
    # bass
    if sec not in ("child",):
        bg = 0.5 if sec == "dark" else 1
        add(bassb, bass(note(ch["root"]), BEAT * 1.7), t0, bg)
        add(bassb, bass(note(ch["root"]), BEAT * 0.9), t0 + BEAT * 1.75, 0.8 * bg)
        if sec != "dark":
            add(bassb, bass(note(ch["root"] + (7 if b % 2 else 12)), BEAT * 0.9), t0 + BEAT * 2.5, 0.7)
    # keys / bells
    for i in range(8):
        ts = t0 + i * BEAT / 2
        if ts >= END_HIT:
            break
        idx = RIFF[i]
        f = note(ch["tones"][idx] + (12 if i >= 4 and idx == 0 else 0))
        st = section_at(ts)
        if st == "child":
            add(keysb, bell(f * 2), ts, 0.55)
        elif st == "dark":
            if i % 4 == 0:
                add(keysb, keys(f, 2.5, 0.5), ts, 0.6)
        else:
            add(keysb, keys(f, 1.0), ts, 0.5 if st == "hook" else 0.62)
    # pads
    if sec in ("golden", "dark", "finale", "newera", "recovery"):
        g = {"golden": 0.8, "dark": 1.3, "finale": 1.5, "newera": 0.8, "recovery": 1.0}[sec]
        add(padb, pad_chord([note(n - 12) for n in ch["tones"]] + [note(ch["root"] + 12)], BAR + 0.4), t0, g)

# dark section drone
t = np.arange(N) / SR
dark_mask = ((t > 55.6) & (t < 63.2)).astype(float)
dark_mask = np.convolve(dark_mask, np.ones(SR // 2) / (SR // 2), "same")
drone = (np.sin(2 * np.pi * note(26) * t) + 0.4 * np.sin(2 * np.pi * note(38) * t * 1.003)) * 0.18
fx += drone * dark_mask

# snare roll into "new era" + finale build
for k in range(16):
    ts = 70.5 - BEAT * 2 + k * BEAT / 8
    add(drums, SNARE, ts, 0.15 + 0.55 * k / 15)

# final hit on "Легенда"
add(drums, KICK, END_HIT, 1.2)
add(drums, SNARE, END_HIT, 0.6)
add(padb, pad_chord([note(50), note(57), note(62), note(65), note(69)], 3.6), END_HIT, 2.2)
add(keysb, keys(note(50), 3.5), END_HIT, 0.8)
add(keysb, keys(note(62), 3.5), END_HIT, 0.6)
add(bassb, bass(note(38), 3.2), END_HIT, 1.0)

# hook/child sections are filtered (lo-fi "memory" feel); opens up at the breakthrough
lofi = lp(keysb + drums * 0.9, 2200, 1)
w_lofi = np.interp(t, [0, 26.0, 26.6, 96.5], [1, 1, 0, 0])
w_lofi += np.interp(t, [55.4, 56.0, 62.5, 63.2], [0, 1, 1, 0])  # dark section muffled too
w_lofi = np.clip(w_lofi, 0, 1)
mix = (keysb + drums * 0.9) * (1 - w_lofi) + lofi * w_lofi + bassb * 0.9 + padb + fx
# global energy ramp (gradual build across the film)
energy = np.interp(t, [0, 12.9, 26.4, 55.6, 62.7, 70.5, 81.7, 96.5], [0.8, 0.7, 0.88, 0.7, 0.85, 0.95, 1.0, 1.0])
mix *= energy
fade = np.interp(t, [0, 0.05, END_HIT + 2.6, DUR], [0, 1, 1, 0])
mix *= fade
mix = np.tanh(mix * 1.1)
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.89


# ---------- automatic ducking from the real voiceover ----------
def load_mono(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


vo = load_mono(OUT / "voiceover.mp3")
win = int(0.02 * SR)
rms = np.sqrt(np.convolve(np.pad(vo, (0, max(0, N - len(vo))))[:N] ** 2, np.ones(win) / win, "same"))
speech = (rms > 0.012).astype(float)
DUCK = 10 ** (-12 / 20)  # -12 dB under the voice
target = 1 - (1 - DUCK) * speech
gain = np.empty_like(target)
a_att = np.exp(-1 / (0.05 * SR))
a_rel = np.exp(-1 / (0.45 * SR))
g = 1.0
for i, x in enumerate(target):  # one-pole attack/release follower
    a = a_att if x < g else a_rel
    g = a * g + (1 - a) * x
    gain[i] = g
ducked = mix * gain


def write_wav(path, x, stereo=True):
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype(np.int16)
    if stereo:
        data = np.repeat(data[:, None], 2, axis=1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2 if stereo else 1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


write_wav(OUT / "music_raw.wav", mix)
write_wav(OUT / "music.wav", ducked)


# ---------- SFX ----------
def sfx_whoosh(d=0.55):
    tt = t_arr(d)
    n = rng.standard_normal(len(tt))
    out = np.zeros_like(tt)
    seg = 256
    for i in range(0, len(tt), seg):
        c = 400 + 3600 * np.sin(np.pi * i / len(tt))
        out[i:i + seg] = bp(n[i:i + seg + 0], max(100, c * 0.6), min(16000, c * 1.6), 1)[:len(out[i:i + seg])]
    env = np.sin(np.pi * tt / d) ** 2
    return lp(out, 6000) * env * 0.6


def sfx_impact():
    tt = t_arr(1.4)
    f = 38 + 60 * np.exp(-tt * 12)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.2)
    crack = lp(rng.standard_normal(len(tt)), 3000) * np.exp(-tt * 18) * 0.5
    return np.tanh(1.5 * (boom + crack)) * 0.8


def sfx_cheer(d=3.2):
    tt = t_arr(d)
    s = np.zeros_like(tt)
    for _ in range(40):
        f = rng.uniform(300, 1400)
        mod = 1 + 0.5 * np.sin(2 * np.pi * rng.uniform(3, 9) * tt + rng.uniform(0, 6))
        s += bp(rng.standard_normal(len(tt)), f, f * 1.5, 1) * mod
    s = s / 40
    env = np.minimum(1, tt / 0.35) * np.minimum(1, (d - tt) / 1.2)
    clap = np.zeros_like(tt)
    for _ in range(140):
        add(clap, hp(rng.standard_normal(600), 1500) * np.exp(-np.arange(600) / 90), rng.uniform(0, d - 0.1), rng.uniform(0.1, 0.3))
    return (s * 2.2 + clap) * env * 0.7


def sfx_scratch():
    tt = t_arr(0.7)
    rate = np.sin(2 * np.pi * 5.5 * tt) * np.sign(np.sin(2 * np.pi * 2.2 * tt))
    ph = np.cumsum(220 + 900 * rate) / SR
    s = (2 * (ph % 1) - 1) + 0.6 * bp(rng.standard_normal(len(tt)), 800, 5000)
    return bp(s, 300, 5000) * np.abs(rate) * 0.45


def sfx_riser(d=1.6):
    tt = t_arr(d)
    n = rng.standard_normal(len(tt))
    out = np.zeros_like(tt)
    seg = 512
    for i in range(0, len(tt), seg):
        c = 300 * (40 ** (i / len(tt)))
        out[i:i + seg] = bp(n[i:i + seg], c * 0.7, min(18000, c * 1.4), 1)[:len(out[i:i + seg])]
    tone = np.sin(2 * np.pi * np.cumsum(200 * 4 ** (tt / d)) / SR) * 0.15
    return (out * 0.8 + tone) * (tt / d) ** 2 * 0.8


def sfx_flash():
    tt = t_arr(0.4)
    click = hp(rng.standard_normal(len(tt)), 2000) * np.exp(-tt * 90)
    whine = np.sin(2 * np.pi * (2500 + 3000 * tt) * tt) * np.exp(-tt * 9) * 0.12
    return (click * 0.7 + whine) * 0.7


def sfx_stamp():
    tt = t_arr(0.5)
    thud = np.sin(2 * np.pi * (90 + 120 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14)
    slap = lp(rng.standard_normal(len(tt)), 2500) * np.exp(-tt * 40) * 0.6
    return np.tanh(2 * (thud + slap)) * 0.75


for name, sig in [("whoosh", sfx_whoosh()), ("impact", sfx_impact()), ("cheer", sfx_cheer()),
                  ("scratch", sfx_scratch()), ("riser", sfx_riser()), ("flash", sfx_flash()),
                  ("stamp", sfx_stamp())]:
    sig = sig / (np.max(np.abs(sig)) + 1e-9) * 0.9
    write_wav(OUT / "sfx" / f"{name}.wav", sig)

print("music.wav", round(len(ducked) / SR, 2), "s; speech coverage", round(speech.mean() * 100), "%")
