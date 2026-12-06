"""Stage: music + sound effects + mix.

Music : original MIDI composition (calm "educational TV" piano/strings/bass),
        rendered with FluidSynth + FluidR3 GM soundfont (MIT-licensed).
SFX   : synthesized with numpy (no samples): yard ambience, aircraft APU hum,
        Lada start/drive-away, building-move rumble, window latch.
Mix   : voice placed per config/timeline.json, music auto-ducked under speech,
        loudness normalised to -14 LUFS / -1.5 dBTP, 48 kHz.
Outputs: assets/music/music.wav, assets/audio/{voice_track,music_ducked,sfx,mix}.wav"""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
rng = np.random.default_rng(7)


# ----------------------------------------------------------------------------- music
def compose_midi(path, seconds):
    import mido
    bpm = 88; tpb = 480
    mid = mido.MidiFile(ticks_per_beat=tpb)
    beat = 60 / bpm
    bars = int(np.ceil(seconds / (4 * beat))) + 1
    prog = [  # (bass, chord tones)
        (48, [60, 64, 67, 74]),  # Cadd9
        (45, [57, 60, 64, 67]),  # Am7
        (41, [57, 60, 65, 64]),  # Fmaj7
        (43, [55, 59, 62, 67]),  # G
        (48, [60, 64, 67, 71]),  # Cmaj7
        (45, [57, 60, 64, 69]),  # Am
        (41, [53, 57, 60, 65]),  # F
        (43, [55, 60, 62, 67]),  # Gsus4
    ]

    def track(program, ch, name):
        t = mido.MidiTrack(); mid.tracks.append(t)
        t.append(mido.MetaMessage("track_name", name=name))
        t.append(mido.Message("program_change", program=program, channel=ch, time=0))
        return t

    tempo = mido.MidiTrack(); mid.tracks.insert(0, tempo)
    tempo.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(bpm)))
    events = {0: [], 1: [], 2: [], 3: []}  # channel -> (tick, on/off, note, vel)
    for b in range(bars):
        bass, ch = prog[b % len(prog)]
        t0 = b * 4 * tpb
        # piano: gentle 8th-note broken chord (enters bar 0)
        pattern = [ch[0], ch[2], ch[1], ch[3], ch[2], ch[1], ch[3] + 12 if b % 2 else ch[2], ch[1]]
        for i, n in enumerate(pattern):
            v = 46 + (8 if i == 0 else 0) + int(rng.integers(-4, 4))
            events[0].append((t0 + i * tpb // 2, 1, n + 12, v)); events[0].append((t0 + i * tpb // 2 + tpb // 2 - 10, 0, n + 12, 0))
        # strings pad from bar 1
        if b >= 1:
            for n in ch[:3]:
                events[1].append((t0, 1, n, 40)); events[1].append((t0 + 4 * tpb - 20, 0, n, 0))
        # bass from bar 2: half notes
        if b >= 2:
            for k in (0, 2):
                events[2].append((t0 + k * tpb, 1, bass - 12 + (0 if k == 0 else 7), 58))
                events[2].append((t0 + (k + 2) * tpb - 30, 0, bass - 12 + (0 if k == 0 else 7), 0))
        # soft celesta/glock accent on bar starts from bar 4
        if b >= 4 and b % 2 == 0:
            events[3].append((t0, 1, ch[3] + 12, 34)); events[3].append((t0 + 2 * tpb, 0, ch[3] + 12, 0))
    for chn, (prg, name) in {0: (0, "piano"), 1: (49, "strings"), 2: (32, "bass"), 3: (8, "celesta")}.items():
        t = track(prg, chn, name)
        t.append(mido.Message("control_change", channel=chn, control=91, value=60, time=0))  # reverb
        t.append(mido.Message("control_change", channel=chn, control=7, value=[100, 70, 85, 60][chn], time=0))
        last = 0
        for tick, on, n, v in sorted(events[chn], key=lambda e: (e[0], e[1])):
            t.append(mido.Message("note_on" if on else "note_off", note=int(n), velocity=int(v), channel=chn, time=tick - last))
            last = tick
    mid.save(path)


def render_music(seconds):
    out = ROOT / "assets/music"; out.mkdir(parents=True, exist_ok=True)
    mid, wav = out / "music.mid", out / "music.wav"
    compose_midi(str(mid), seconds)
    subprocess.run(["fluidsynth", "-ni", "-g", "0.6", "-r", str(SR), "-F", str(wav), SF2, str(mid)], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    y, sr = sf.read(str(wav))
    return y.mean(1) if y.ndim > 1 else y


# ----------------------------------------------------------------------------- sfx synthesis
def bandnoise(n, lo, hi, order=2):
    x = rng.standard_normal(n)
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lownoise(n, f):
    sos = signal.butter(2, f, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, rng.standard_normal(n))


def lfo(n, f, depth, phase=0.0):
    t = np.arange(n) / SR
    return 1 - depth / 2 + depth / 2 * np.sin(2 * np.pi * f * t + phase)


def smooth_env(n, points):
    """points: [(t, gain)] -> linear envelope."""
    t = np.arange(n) / SR
    ts, gs = zip(*points)
    return np.interp(t, ts, gs)


def norm(x, peak=1.0):
    return x / (np.abs(x).max() + 1e-9) * peak


def ambience(n):
    city = norm(lownoise(n, 180)) * 0.5
    wind = norm(bandnoise(n, 300, 1800)) * lfo(n, 0.11, 0.8) * lfo(n, 0.37, 0.4, 1.0) * 0.18
    amb = city + wind
    # distant cars passing
    for t0 in (2.0, 13.5, 24.0, 37.5):
        L = int(5 * SR); s = int(t0 * SR)
        if s + L > n:
            continue
        env = np.hanning(L) ** 2
        amb[s:s + L] += norm(bandnoise(L, 120, 900)) * env * 0.35
    # sparse water drips near puddles
    for t0 in rng.uniform(0, n / SR - 0.2, 26):
        s = int(t0 * SR); L = int(0.05 * SR)
        f = rng.uniform(1400, 2600)
        tt = np.arange(L) / SR
        amb[s:s + L] += np.sin(2 * np.pi * (f + 3000 * tt) * tt) * np.exp(-tt * 90) * 0.12
    return amb


def apu_hum(n):
    t = np.arange(n) / SR
    wob = 1 + 0.002 * np.sin(2 * np.pi * 0.3 * t)
    x = sum(a * np.sin(2 * np.pi * f * wob * t) for f, a in ((412, 0.5), (824, 0.25), (1236, 0.12), (3180, 0.05)))
    x += norm(bandnoise(n, 2000, 6000)) * 0.25 + norm(lownoise(n, 120)) * 0.4
    return norm(x)


def lada(n, t_start, t_go, t_end):
    """Engine idle then drive-away. Returns mono signal of length n."""
    t = np.arange(n) / SR
    rpm = np.where(t < t_go, 850, 850 + 2400 * np.clip((t - t_go) / (t_end - t_go), 0, 1) ** 0.7)
    rpm += 25 * np.sin(2 * np.pi * 2.3 * t)
    f = rpm / 60 * 2
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 14))
    x *= 1 + 0.4 * np.sin(ph * 0.5)  # uneven cylinders
    exh = bandnoise(n, 60, 700) * (0.6 + 0.4 * np.sin(ph))
    eng = norm(signal.sosfilt(signal.butter(2, 900, fs=SR, output="sos"), x)) + 0.5 * norm(exh)
    tires = norm(bandnoise(n, 900, 7000)) * np.clip((t - t_go) / 0.6, 0, 1) * 0.35
    env = smooth_env(n, [(0, 0), (t_start, 0), (t_start + 0.05, 1), (t_go + 0.8, 1.0), (t_end, 0.0), (t[-1], 0)])
    return norm(eng + tires) * env


def building_move(n, t0, t1):
    t = np.arange(n) / SR
    env = smooth_env(n, [(0, 0), (t0 - 0.2, 0), (t0 + 0.4, 1), (t1 - 0.3, 1), (t1, 0.3), (t1 + 0.8, 0), (t[-1], 0)])
    rumble = norm(lownoise(n, 70)) * 1.0
    grind = norm(bandnoise(n, 180, 700)) * (0.6 + 0.4 * np.abs(lownoise(n, 6) / 3).clip(0, 1)) * 0.45
    x = (rumble + grind) * env
    # creaks: gliding resonant tones
    for c in rng.uniform(t0 + 0.2, t1 - 0.4, 5):
        L = int(rng.uniform(0.35, 0.7) * SR); s = int(c * SR)
        tt = np.arange(L) / SR
        f0 = rng.uniform(140, 260); f = f0 * (1 + 0.6 * tt / tt[-1])
        ph = 2 * np.pi * np.cumsum(f) / SR
        cr = sum(np.sin(k * ph) / k for k in range(1, 7)) * np.hanning(L) * (0.7 + 0.3 * np.sign(np.sin(2 * np.pi * 38 * tt)))
        x[s:s + L] += cr * 0.18
    # gravel crackle
    for c in rng.uniform(t0, t1, 60):
        s = int(c * SR); L = int(0.01 * SR)
        x[s:s + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / 60) * 0.25
    # final settle thump
    s = int(t1 * SR); L = int(0.9 * SR); tt = np.arange(L) / SR
    x[s:s + L] += np.sin(2 * np.pi * 48 * tt) * np.exp(-tt * 6) * 0.9 + norm(lownoise(L, 200)) * np.exp(-tt * 9) * 0.4
    return x


def window_latch(n, t0):
    x = np.zeros(n); s = int(t0 * SR)
    for k, dt in enumerate((0.0, 0.07, 0.42)):
        L = int(0.03 * SR); ss = s + int(dt * SR)
        x[ss:ss + L] += bandnoise(L, 1500, 5000) * np.exp(-np.arange(L) / 120) * (0.8 if k < 2 else 0.5)
    L = int(0.35 * SR); ss = s + int(0.08 * SR); tt = np.arange(L) / SR  # hinge squeak
    f = 900 + 500 * tt / tt[-1]
    x[ss:ss + L] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(L) * 0.12
    return x


# ----------------------------------------------------------------------------- mix
def place(dst, src, t, gain=1.0):
    s = int(round(t * SR)); e = min(len(dst), s + len(src))
    dst[s:e] += src[:e - s] * gain


def shot_window(tl, sid):
    for i, a, b in tl["shots"]:
        if i == sid:
            return a, b
    raise KeyError(sid)


def db(x):
    return 10 ** (x / 20)


def main():
    tl = json.loads((ROOT / "config/timeline.json").read_text())
    man = {(m["scene"], m["index"]): m for m in json.loads((ROOT / "assets/audio/voice/manifest.json").read_text())}
    D = tl["duration"]; n = int(D * SR)
    out = ROOT / "assets/audio"; out.mkdir(parents=True, exist_ok=True)

    # voice track
    voice = np.zeros(n)
    for scene, idx, t0 in tl["voice"]:
        y, sr = sf.read(str(ROOT / man[(scene, idx)]["file"]))
        assert sr == SR
        place(voice, y, t0, db(2.0) if man[(scene, idx)]["speaker"] == "grandma" else 1.0)

    # music with sidechain ducking from voice envelope
    mus = render_music(D + 3)[:n]
    mus = np.pad(mus, (0, max(0, n - len(mus))))
    env = np.abs(voice)
    env = signal.sosfilt(signal.butter(1, 4, fs=SR, output="sos"), env)
    env = env / (env.max() + 1e-9)
    act = np.clip(env * 12, 0, 1)
    att = signal.sosfiltfilt(signal.butter(1, 1.5, fs=SR, output="sos"), act).clip(0, 1)
    duck = db(-9) ** att  # -9 dB under speech
    gtl = smooth_env(n, [(0, 0.0), (0.6, 1.0), (41.2, 1.0), (41.5, 0.0), (D, 0.0)])  # music stops before grandma
    music = norm(mus) * db(-18) * duck * gtl

    # sfx
    sfx = np.zeros(n)
    sfx += norm(ambience(n)) * db(-27)
    hum = apu_hum(n)
    hum_env = smooth_env(n, [(0, 0.35), (21.5, 0.35), (24.0, 0.35), (24.1, 1.0), (25.5, 1.0), (25.6, 0.35), (D, 0.35)])
    sfx += hum * hum_env * db(-33)
    a, b = shot_window(tl, "s2b_lada")
    sfx += lada(n, a - 0.4, a + 0.12 * (b - a), b + 0.3) * db(-19)
    a, b = shot_window(tl, "s5b_moveB")
    sfx += building_move(n, a + 0.18 * (b - a), a + 0.92 * (b - a)) * db(-15)
    a, _ = shot_window(tl, "s7a_window")
    sfx += window_latch(n, a + 0.25) * db(-16)
    # hard cut at the very end (no fade) as requested; tiny 15 ms anti-click
    k = int(0.015 * SR)
    for x in (voice, music, sfx):
        x[-k:] *= np.linspace(1, 0, k)

    sf.write(str(out / "voice_track.wav"), voice, SR, subtype="PCM_24")
    sf.write(str(out / "music_ducked.wav"), music, SR, subtype="PCM_24")
    sf.write(str(out / "sfx.wav"), sfx, SR, subtype="PCM_24")
    mix = voice * db(-1) + music + sfx
    sf.write(str(out / "mix_raw.wav"), mix / (np.abs(mix).max() + 1e-9) * 0.7, SR, subtype="PCM_24")
    # two-pass-ish loudness normalisation
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out / "mix_raw.wav"), "-af",
                    "acompressor=threshold=-18dB:ratio=2:attack=10:release=200,loudnorm=I=-14:TP=-1.5:LRA=9",
                    "-ar", str(SR), "-c:a", "pcm_s24le", str(out / "mix.wav")], check=True)
    print("audio stems + mix written to assets/audio/")


if __name__ == "__main__":
    main()
