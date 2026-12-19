"""Mixdown + mastering of the pig buses."""
import sys, os, numpy as np, soundfile as sf, scipy.signal as ss
SR = 44100
WORK, OUT = sys.argv[1], sys.argv[2]
B = dict(np.load(os.path.join(WORK, 'buses.npz')))
def sos(kind, f, o=2): return ss.butter(o, np.array(f) / (SR / 2), kind, output='sos')
def f2(x, kind, f, o=2): return ss.sosfiltfilt(sos(kind, f, o), x, axis=-1)
def rms(x): return np.sqrt(np.mean(x ** 2) + 1e-12)
def comp(x, thr_db, ratio, att=0.005, rel=0.12, makeup=0.0, knee=6):
    lvl = np.sqrt(ss.lfilter([1 - np.exp(-1 / (0.01 * SR))], [1, -np.exp(-1 / (0.01 * SR))], (x ** 2).mean(0)))
    db = 20 * np.log10(lvl + 1e-9); over = db - thr_db
    gr = np.where(over > knee / 2, over * (1 - 1 / ratio),
                  np.where(over > -knee / 2, (1 - 1 / ratio) * (over + knee / 2) ** 2 / (2 * knee), 0))
    # attack/release smoothing of gain reduction
    g = np.empty_like(gr); a, r = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR)); s = 0.0
    from numba import njit
    @njit(cache=False)
    def run(gr, g, a, r):
        s = 0.0
        for i in range(len(gr)):
            c = a if gr[i] > s else r
            s = c * s + (1 - c) * gr[i]; g[i] = s
        return g
    g = run(gr, g, a, r)
    return x * 10 ** ((makeup - g) / 20)
def reverb_ir(sec, seed, damp=4000):
    rng = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((2, n)) * np.exp(-6.9 * t / sec)
    ir = ss.sosfilt(sos('low', damp), ir, axis=-1); ir[:, :int(0.012 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(1, keepdims=True))
def conv(x, ir): return np.stack([ss.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in range(2)])
def delay(x, sec, fb=0.35, n=4, pp=True):
    y = np.zeros_like(x); d = int(sec * SR)
    for k in range(1, n + 1):
        sh = x * fb ** k
        if pp and k % 2: sh = sh[::-1]
        y[:, d * k:] += sh[:, :-d * k]
    return y

# ---- per-bus processing
kick = comp(f2(B['kick'], 'high', 30), -14, 3, 0.002, 0.08, 2)
snare = comp(f2(B['snare'], 'high', 200), -16, 4, 0.001, 0.1, 3)
hat = f2(B['hat'], 'high', 5000)
bass = B['bass']
bass = np.tanh(2.0 * bass / (np.abs(bass).max() + 1e-9)) * 0.9          # saturated pig-808
lead = B['vox_lead']
lead = comp(lead / (np.abs(lead).max() + 1e-9), -18, 3, 0.003, 0.06, 4)
lead = np.tanh(1.6 * lead) / 1.6                                          # aggressive distortion
lead = lead + 0.1 * f2(np.tanh(6 * f2(lead, 'band', [800, 5000])), 'band', [800, 7000])  # parallel crunch
herd = B['vox_herd']; pads = B['pads']; ad = B['adlib']; fx = B['fx']
# ---- level balance (bus gains relative to rms)
def g(x, target_db): return x / rms(x) * 10 ** (target_db / 20)
kick, snare, hat = g(kick, -17), g(snare, -21), g(hat, -29)
bass, lead, herd = g(bass, -15.5), g(lead, -15.5), g(herd, -25)
pads, ad, fx = g(pads, -26), g(ad, -27), g(fx, -30)
# drum-bus soft clipping (trap-style) -> lower crest factor, less work for the limiter
def softclip(x, q=99.0):
    t = np.percentile(np.abs(x[x != 0]), q) if np.any(x) else 1.0
    return t * np.tanh(x / t)
kick, snare, hat = softclip(kick, 97), softclip(snare, 97), softclip(hat, 99)
# sidechain: ducks bass/pads on kicks so the low end stays tight
ken = np.abs(kick).mean(0); ken = ss.lfilter([1 - np.exp(-1 / (0.06 * SR))], [1, -np.exp(-1 / (0.06 * SR))], ken)
duck = 1 - 0.45 * np.clip(ken / (np.percentile(ken, 99.5) + 1e-9), 0, 1)
bass *= duck; pads *= duck
# ---- space
ir_s, ir_l = reverb_ir(1.1, 1), reverb_ir(2.4, 2, 3000)
wet = conv(snare * 0.25 + lead * 0.08 + herd * 0.35 + ad * 0.4, ir_s) + conv(pads * 0.45 + fx * 0.5 + ad * 0.3, ir_l)
dly = delay(ad * 0.5 + lead * 0.05, 60 / 155 * 0.75, 0.35, 4)
mixd = kick + snare + hat + bass + lead + herd + pads + ad + fx + wet + dly
# measured latency of pig attacks vs. original onsets (~11.6 ms) -> pull the whole performance forward
LAT = int(0.0116 * SR); mixd = np.concatenate([mixd[:, LAT:], np.zeros((2, LAT))], 1)
# ---- master: HPF, tilt, glue compressor, soft clip, look-ahead limiter
m = f2(mixd, 'high', 24)
m = m + 0.06 * f2(m, 'high', 9000)                                  # air
m = comp(m / (np.abs(m).max() + 1e-9), -14, 2.0, 0.02, 0.2, 2)
def limiter(x, ceil=0.89, look=0.005, rel=0.08):
    """True-peak look-ahead limiter: peaks measured on 4x oversampled signal,
    gain = moving-min over the look-ahead window, then smoothed (no steps -> no splatter)."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    upx = ss.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(upx).max(0)[: x.shape[1] * 4].reshape(-1, 4).max(1)
    need = np.minimum(1, ceil / (pk + 1e-9))
    L = int(look * SR)
    g = minimum_filter1d(need, 2 * L + 1)
    a = np.exp(-1 / (rel * SR))
    from numba import njit
    @njit(cache=False)
    def rel_(g, a):
        out = np.empty_like(g); s = 1.0
        for i in range(len(g)):
            s = g[i] if g[i] < s else a * s + (1 - a) * g[i]; out[i] = s
        return out
    g = rel_(g, a)
    g = uniform_filter1d(g, L)
    return x * g
# ---- macro dynamics + silences copied from the original (reference only, no audio of it is used)
ref, _ = sf.read(os.path.join(WORK, 'orig.wav')); ref = ref.T[:, :m.shape[1]]
def lcurve(x, win=1.2):
    p = (x ** 2).mean(0); h = int(0.05 * SR); k = int(win / 0.05)
    fr = np.sqrt(p[: len(p) // h * h].reshape(-1, h).mean(1) + 1e-12)
    return fr, np.convolve(fr, np.ones(k) / k, 'same'), h
rf, rs_, h = lcurve(ref); mf, ms_, _ = lcurve(m)
gdb = 20 * np.log10(rs_ + 1e-9) - 20 * np.log10(ms_ + 1e-9)
gdb = np.clip(1.6 * (gdb - np.median(gdb)), -14, 6)   # x1.6 pre-emphasis: the limiter eats part of the contrast
mute = np.clip((20 * np.log10(rf + 1e-9) + 42) / 10, 0, 1)            # original silence -> pigs shut up
mute = np.convolve(mute, np.ones(3) / 3, 'same')
gl = 10 ** (gdb / 20) * mute
gl = np.interp(np.arange(m.shape[1]), np.arange(len(gl)) * h + h / 2, gl)
m = m * gl
# loudness target: scale then limit
m = m / rms(m) * 10 ** (-10.3 / 20)
m = limiter(m); m = limiter(m, 0.87)
n = m.shape[1]; fade = int(0.02 * SR); m[:, :fade] *= np.linspace(0, 1, fade); m[:, -int(1.5 * SR):] *= np.linspace(1, 0, int(1.5 * SR)) ** 2
sf.write(os.path.join(OUT, 'DINASTIYA_PIGCORE_FINAL.wav'), m.T, SR, subtype='PCM_24')
# stems for QC
os.makedirs(os.path.join(WORK, 'stems'), exist_ok=True)
for k, v in dict(kick=kick, snare=snare, hat=hat, bass=bass, lead=lead, herd=herd, pads=pads, adlib=ad, fx=fx).items():
    sf.write(os.path.join(WORK, 'stems', k + '.wav'), (v / max(1, np.abs(v).max())).T, SR, subtype='PCM_16')
print('peak', np.abs(m).max(), 'rms db', 20 * np.log10(rms(m)))
