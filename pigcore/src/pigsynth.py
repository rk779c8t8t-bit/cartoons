"""PIGSYNTH — physical-ish source/filter model of a pig voice.

Source: jittery glottal pulse train (exp-cosine pulses) + period doubling
(subharmonics, typical of pig grunts) + chaotic AM roughness + breath noise.
Filter: time-varying formant bank applied in the STFT domain, with a nasal
anti-resonance (pig snout) for grunts and wide high formants for squeals.
All control curves are given at frame rate (hop = HOP samples).
"""
import numpy as np, librosa, scipy.signal as ss

SR = 44100
HOP = 256
NFFT = 2048
_freqs = np.fft.rfftfreq(NFFT, 1 / SR)
_HPF = ss.butter(2, 28 / (SR / 2), 'high', output='sos')

# formant sets: (centre Hz, bandwidth Hz, gain)
GRUNT_F = [(320, 140, 1.0), (900, 260, 0.7), (2100, 450, 0.35), (3400, 700, 0.18)]
GRUNT_ZERO = (620, 160, 0.75)          # nasal anti-resonance
SQUEAL_F = [(1500, 600, 1.0), (3000, 800, 0.8), (4700, 1100, 0.5), (7200, 1800, 0.25)]


def lpnoise(n, cutoff, rng, sr=SR):
    w = rng.standard_normal(n)
    b, a = ss.butter(2, min(cutoff / (sr / 2), 0.99))
    y = ss.lfilter(b, a, w)
    return y / (np.std(y) + 1e-9)


def up(c, n):
    c = np.asarray(c, float)
    if c.ndim == 0:
        return np.full(n, float(c))
    x = np.arange(len(c)) * HOP
    return np.interp(np.arange(n), x, c)


def source(f0, bright, rough, noise, n, rng, jitter=0.02, chaos=0.0):
    """Sample-rate excitation. f0/bright/rough/noise are per-sample arrays."""
    jit = 1 + jitter * lpnoise(n, 40, rng) + chaos * 0.08 * lpnoise(n, 300, rng)
    ph = np.cumsum(np.maximum(f0, 1) * jit / SR)
    k = 1.5 + 28 * bright                     # pulse sharpness -> harmonic richness
    pulse = np.exp(k * (np.cos(2 * np.pi * ph) - 1))
    pulse = pulse - ss.lfilter([0.002], [1, -0.998], pulse)  # remove DC drift
    sub = 1 + rough * np.cos(np.pi * ph)                      # period doubling
    am = 1 + 0.6 * rough * lpnoise(n, 55, rng)                 # creaky flutter
    x = pulse * sub * np.clip(am, 0.05, None)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
    nz = rng.standard_normal(n) * (0.35 + 0.65 * pulse / (pulse.max() + 1e-9))
    return (1 - noise) * x + noise * nz * 1.2


def formant_env(scale, mix, nframes):
    """Spectral envelope [freq, frames]; scale = formant shift, mix 0=grunt 1=squeal."""
    f = _freqs[:, None]
    s = scale[None, :]
    g = np.zeros((len(_freqs), nframes))
    for fc, bw, gain in GRUNT_F:
        g += (1 - mix)[None] * gain / (1 + ((f - fc * s) / (bw * np.sqrt(s))) ** 2)
    fz, bz, dz = GRUNT_ZERO
    g *= 1 - (1 - mix)[None] * dz * np.exp(-((f - fz * s) / bz) ** 2)
    for fc, bw, gain in SQUEAL_F:
        g += mix[None] * gain / (1 + ((f - fc * s) / (bw * np.sqrt(s))) ** 2)
    g += 0.01
    g *= 1 - mix[None] * (1 / (1 + (f / 450.0) ** 4))   # squeals have no chest
    g[_freqs < 35] *= 0.1
    return g


def pig_voice(f0, amp, form=1.0, mix=0.0, bright=0.5, rough=0.4, noise=0.15,
              seed=0, jitter=0.02, chaos=0.0, n=None, drive=1.5):
    """Render a pig voice from frame-rate curves. Returns mono float array."""
    rng = np.random.default_rng(seed)
    lens = [len(np.atleast_1d(c)) for c in (f0, amp, form, mix, bright, rough, noise)]
    nf = max(lens)
    if n is None:
        n = nf * HOP
    F0, BR, RO, NO = (up(c, n) for c in (f0, bright, rough, noise))
    x = source(F0, BR, RO, np.clip(NO, 0, 1), n, rng, jitter, up(chaos, n))
    X = librosa.stft(x, n_fft=NFFT, hop_length=HOP)
    T = X.shape[1]
    fr = lambda c: np.interp(np.arange(T), np.arange(len(np.atleast_1d(c))), np.atleast_1d(c).astype(float)) \
        if np.ndim(c) else np.full(T, float(c))
    E = formant_env(fr(form), np.clip(fr(mix), 0, 1), T)
    y = librosa.istft(X * E, hop_length=HOP, length=n)
    y = ss.sosfilt(_HPF, y)
    y = y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * 0.2
    y = np.tanh(drive * y) / np.tanh(drive)
    mm = float(np.mean(np.clip(fr(mix), 0, 1)))
    if mm > 0.3:   # distortion intermod -> remove sub rumble from squeals
        y = ss.sosfilt(ss.butter(2, (60 + 300 * mm) / (SR / 2), 'high', output='sos'), y)
    return y * up(amp, n)


def env_adsr(n_frames, a=2, d=None, curve=3.0):
    t = np.arange(n_frames, dtype=float)
    e = np.minimum(1, t / max(a, 1))
    if d is not None:
        e *= np.exp(-curve * np.maximum(0, t - a) / max(d, 1))
    return e
