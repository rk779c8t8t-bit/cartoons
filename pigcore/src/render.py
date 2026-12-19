"""PIGCORE renderer: turns the analysis of the original (control data only) into
a full arrangement performed exclusively by synthetic pigs."""
import sys, os, pickle, numpy as np, soundfile as sf, scipy.signal as ss, librosa
from pigsynth import pig_voice, SR, HOP
import gen_samples

WORK, OUT = sys.argv[1], sys.argv[2]
FPS = SR / HOP
feat = np.load(os.path.join(WORK, 'feat.npz'))
slots = pickle.load(open(os.path.join(WORK, 'slots.pkl'), 'rb'))
N = sf.info(os.path.join(WORK, 'orig.wav')).frames
NF = N // HOP + 1
rng = np.random.default_rng(1234)
lib = gen_samples.build(os.path.join(OUT, 'PIG_SAMPLES'))

def fit(c, n=NF):
    c = np.asarray(c, float)
    return c[:n] if len(c) >= n else np.pad(c, (0, n - len(c)), mode='edge')
def smooth(c, w):
    w = max(1, int(w)); return np.convolve(c, np.ones(w) / w, 'same')
def sos(kind, f, o=2):
    return ss.butter(o, np.array(f) / (SR / 2), kind, output='sos')
def filt(x, kind, f, o=2): return ss.sosfilt(sos(kind, f, o), x)
def st(x, pan=0.0, n=N):
    x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)
def place(buf, smp, t, gain=1.0, pan=0.0, semis=0.0):
    if semis:
        smp = librosa.resample(smp, orig_sr=SR, target_sr=int(SR / 2 ** (semis / 12)))
    i = int(t * SR)
    if i >= buf.shape[1] or i < 0: return
    seg = smp[: buf.shape[1] - i] * gain
    a = (pan + 1) * np.pi / 4
    buf[0, i:i + len(seg)] += seg * np.cos(a) * np.sqrt(2)
    buf[1, i:i + len(seg)] += seg * np.sin(a) * np.sqrt(2)
def fill_nan(x):
    x = x.copy(); idx = np.arange(len(x)); ok = ~np.isnan(x)
    x[~ok] = np.interp(idx[~ok], idx[ok], x[ok]); return x

# global energy of the original instrumental -> keeps the dynamics of the original
inst_e = fit(smooth(feat['low_env'] + feat['hat_env'] * 3 + feat['snare_env'], FPS))
inst_e = np.clip(inst_e / np.percentile(inst_e, 95), 0, 1.2)
def energy_at(t): return float(inst_e[min(NF - 1, int(t * FPS))])

buses = {}
# instrumental presence (100 ms RMS of the reference instrumental) -> drums only play where the original had a beat
_ins, _ = sf.read(os.path.join(WORK, 'inst.wav')); _ins = _ins.mean(1); _h = SR // 10
inst_db = 20 * np.log10(np.sqrt((_ins[: len(_ins) // _h * _h].reshape(-1, _h) ** 2).mean(1)) + 1e-9)
inst_db = np.convolve(inst_db, np.ones(3) / 3, 'same')
def inst_on(t): return inst_db[min(len(inst_db) - 1, int(t * 10))] > -21
# ------------------------------------------------------------------ DRUMS
print('drums'); dr = {k: np.zeros((2, N)) for k in ['kick', 'snare', 'hat']}
TH = {'kick': (0.95, 0.5), 'snare': (1.0, 0.55), 'hat': (0.75, 0.35)}
counts = {k: 0 for k in TH}
for ts, F, bpm in slots:
    for k, (hi, lo) in TH.items():
        v = F[k]; n32 = len(v) // 32 * 32
        pat = np.resize(v[:n32].reshape(-1, 32).mean(0), len(v))
        for j, (t, s) in enumerate(zip(ts, v)):
            if 54.6 < t < 61.55: continue                    # original break: no drums until the drop
            if not inst_on(t): continue
            if s >= hi or (s >= lo and pat[j] >= 0.55):
                if k == 'hat' and j % 2 == 1 and s < 0.9: continue
                vel = np.clip(s, 0.35, 1.2) ** 0.7 * (0.55 + 0.45 * min(1, energy_at(t)))
                if k == 'kick':
                    place(dr[k], lib['kick_grunt'][counts[k] % 4], t, vel)
                elif k == 'snare':
                    sm = lib['snare_squeal'][rng.integers(6)]
                    place(dr[k], sm, t, vel, pan=-0.12, semis=rng.uniform(-0.5, 0.5))
                    place(dr[k], lib['snare_squeal'][rng.integers(6)], t + 0.004, vel * 0.7, pan=0.12)
                else:
                    smp = lib['openhat_snort'][rng.integers(2)] if (s > 1.1 and j % 4 == 2) else lib['hat_snort'][rng.integers(6)]
                    place(dr[k], smp, t + rng.normal(0, 0.002), vel * 0.8, pan=0.35 * (1 if j % 4 < 2 else -1))
                counts[k] += 1
print(counts)
buses.update(dr)

# ------------------------------------------------------------------ 808 PIG BASS
print('bass')
bf = fit(feat['b_f0']); bvp = fit(feat['b_vp'])
bf = fill_nan(np.where(bvp > 0.15, bf, np.nan))
bm = librosa.hz_to_midi(bf); bm = ss.medfilt(bm, 9)
bq = np.round(bm); bq = bq + 0.25 * (bm - bq)                    # snap to notes, keep 808 glides
bq = np.where(bq > 50, bq - 12, bq)                               # octave errors -> keep it sub
bf0 = librosa.midi_to_hz(bq)
benv = fit(feat['low_env']); benv = smooth(benv, 3); benv = np.clip(benv / np.percentile(benv, 98), 0, 1.3) ** 0.9
sub = pig_voice(bf0, benv, form=0.18, mix=0, bright=0.05, rough=0.15, noise=0.0, seed=5, jitter=0.004, n=N, drive=2.2)
sub = filt(sub, 'low', 140, 4)
growl = pig_voice(bf0 * 2, benv, form=0.55, mix=0, bright=0.5, rough=0.8, noise=0.1, seed=6, jitter=0.03, n=N, drive=4)
growl = filt(growl, 'band', [150, 1800], 2)
buses['bass'] = st(sub * 1.0 + growl * 0.35)

# ------------------------------------------------------------------ PADS / MELODY (pig choir wails)
print('pads')
C = feat['cqt']; Cd = librosa.amplitude_to_db(C, ref=np.max)
T = C.shape[1]; lanes = np.full((3, T), np.nan); lamp = np.zeros((3, T))
gthr = np.percentile(Cd.max(0), 30)
for t in range(T):
    col = Cd[12:, t]; mx = col.max()
    if mx < gthr: continue
    pk, _ = ss.find_peaks(col, height=mx - 14, distance=2)
    pk = [p for p in pk if not (p >= 12 and col[p - 12] > col[p] - 3)]       # drop octave harmonics
    pk = sorted(sorted(pk, key=lambda p: -col[p])[:3])
    for i, p in enumerate(pk):
        lanes[i, t] = 48 + p; lamp[i, t] = 10 ** ((col[p] - 0) / 20)
pads = np.zeros((2, N))
for i in range(3):
    m = lanes[i]
    if np.isnan(m).all(): continue
    m = ss.medfilt(fill_nan(m), 15)
    a = ss.medfilt(lamp[i], 9); a = smooth(a, 6); a = np.clip(a / (np.percentile(a, 95) + 1e-9), 0, 1)
    m = np.repeat(m, 2); a = np.repeat(a, 2)
    m = fit(m); a = fit(a)
    t = np.arange(NF) / FPS
    vib = 1 + 0.006 * np.sin(2 * np.pi * (5.2 + i * 0.4) * t)
    f0 = librosa.midi_to_hz(m) * vib
    for d, (det, pan) in enumerate([(-0.08, -0.6 + 0.3 * i), (0.08, 0.6 - 0.3 * i)]):
        v = pig_voice(f0 * 2 ** (det / 12), a, form=0.9 + 0.1 * i, mix=0.75, bright=0.35, rough=0.12, noise=0.08,
                      seed=20 + i * 3 + d, jitter=0.006, chaos=0.1, n=N, drive=1.6)
        pads += st(filt(v, 'low', 6000), pan) * (0.5 if i == 0 else 0.35)
buses['pads'] = pads

# ------------------------------------------------------------------ VOCALS: the pig rappers
print('vocals')
vr = fit(feat['v_rms']); vp = fit(feat['v_vp']); vf = fit(feat['v_f0']); side = fit(feat['v_side'])
cent = fit(feat['v_cent']); flat = fit(feat['v_flat'])
amp = np.clip(vr / np.percentile(vr, 99), 0, 1.2)
gate = np.clip((20 * np.log10(vr + 1e-9) + 44) / 8, 0, 1)
amp = amp ** 1.25 * gate                                        # expander: keep the rap articulation
f0 = fill_nan(np.where(vp > 0.25, vf, np.nan)); f0 = ss.medfilt(f0, 5)
mid = librosa.hz_to_midi(f0)
ons = np.unique(np.concatenate([[0], (feat['v_on'] * FPS).astype(int), [NF]]))
fq = mid.copy(); gest = np.ones(NF); acc = np.zeros(NF)
db = 20 * np.log10(vr + 1e-9); dbm = smooth(db, FPS * 1.2)
for a, b in zip(ons[:-1], ons[1:]):
    if b <= a: continue
    seg = slice(a, b); vv = vp[seg] > 0.25
    med = np.median(mid[seg][vv]) if vv.any() else np.median(mid[seg])
    snap = np.round(med)
    fq[seg] = snap + 0.4 * (mid[seg] - med)                     # pitch-correct each syllable
    L = b - a; tt = np.arange(L) / FPS
    gest[seg] = 0.8 + 0.5 * np.sin(np.pi * np.minimum(1, tt / max(0.06, min(L / FPS, 0.28))))  # "oi-nk"
    acc[seg] = np.clip((np.max(db[seg]) - dbm[a] - 2) / 6, 0, 1)
syl = np.ones(NF)
for a, b in zip(ons[:-1], ons[1:]):
    L = b - a
    if L <= 1: continue
    tt = np.arange(L) / FPS
    e = np.exp(-tt / max(0.05, 0.6 * L / FPS)); e[-min(L, 3):] *= np.linspace(1, 0.3, min(L, 3))
    syl[a:b] = 0.35 + 0.65 * e
amp = amp * syl
cf = np.clip((cent / (np.median(cent) + 1e-9)) ** 0.35, 0.7, 1.5)
voiced = smooth(np.clip((vp - 0.1) / 0.5, 0, 1), 3)
noise = 0.04 + 0.45 * (1 - voiced) * np.clip(flat * 20, 0, 1)
ratio = smooth(side / (vr + 1e-6), FPS * 2)
charB = smooth((ratio > 0.035).astype(float), FPS * 0.5)       # second rapper -> piglet
choir = np.clip((ratio - 0.2) / 0.25, 0, 1)                     # wide intro vocals -> pig choir
f_hz = librosa.midi_to_hz(fq)

gruntA = pig_voice(np.clip(f_hz / 2, 55, 170), amp, form=0.85 * gest * cf, mix=0.08, bright=0.6, rough=0.6,
                   noise=noise, seed=31, jitter=0.03, n=N, drive=3)
gruntB = pig_voice(np.clip(f_hz * 0.75, 90, 260), amp, form=1.05 * gest * cf, mix=0.2, bright=0.65, rough=0.5,
                   noise=noise, seed=32, jitter=0.03, n=N, drive=3)
sqA = pig_voice(f_hz * 4, amp * (0.35 + 0.9 * acc), form=0.95 * gest, mix=0.92, bright=0.7, rough=0.35,
                noise=noise * 0.8, seed=33, chaos=0.25, n=N, drive=3.5)
sqB = pig_voice(f_hz * 4, amp * (0.5 + 0.8 * acc), form=1.15 * gest, mix=1.0, bright=0.75, rough=0.45,
                noise=noise * 0.8, seed=34, chaos=0.35, n=N, drive=4)
from pigsynth import up
cB = up(charB, N); cA = 1 - cB
lead = (gruntA * cA + gruntB * cB * 0.85) + (sqA * cA * 0.55 + sqB * cB * 0.7)
lead = filt(filt(lead, 'high', 70), 'low', 9500)
buses['vox_lead'] = st(lead)
# the herd: detuned doubles everywhere (quiet) + big choir where the original vocals were wide
herd = np.zeros((2, N)); cw = up(0.22 + 0.9 * choir, N)
for k in range(6):
    det = 2 ** (rng.uniform(-0.3, 0.3) / 12); dl = int(rng.uniform(0.008, 0.04) * SR)
    oct_ = [0.5, 1, 2, 4, 0.5, 2][k]
    v = pig_voice(np.clip(f_hz * oct_ * det, 50, 4000), amp, form=gest * (0.8 + 0.1 * k), mix=min(1, 0.15 * k),
                  bright=0.5, rough=0.5, noise=noise, seed=40 + k, chaos=0.15, n=N, drive=2.5)
    v = np.concatenate([np.zeros(dl), v[:-dl]]) * cw
    herd += st(filt(v, 'low', 8000), pan=[-0.8, 0.8, -0.5, 0.5, -0.25, 0.25][k]) * 0.3
buses['vox_herd'] = herd

# ------------------------------------------------------------------ ADLIBS: hysterical squeals in the gaps
print('adlibs')
ad = np.zeros((2, N)); quiet = smooth((gate < 0.2).astype(float), FPS * 0.3) > 0.97
qi = np.flatnonzero(np.diff(quiet.astype(int)) == 1); last = -9
for q in qi:
    t = q / FPS
    if t - last < 3.0 or t < 3 or t > 148: continue
    last = t; kind = rng.random()
    smp = lib['adlib_hysteric'][rng.integers(6)] if kind < 0.6 else lib['oink'][rng.integers(4)]
    g = 0.5 * (0.6 + 0.4 * energy_at(t)); s = rng.integers(-3, 4)
    for e, (dt, pan) in enumerate([(0, 0), (0.19, -0.7), (0.38, 0.7), (0.57, -0.4)]):
        place(ad, smp, t - 0.05 + dt, g * 0.55 ** e, pan, semis=s)
buses['adlib'] = ad

# ------------------------------------------------------------------ FX: transition riser + drop scream
fx = np.zeros((2, N))
DROP = 61.626
rs = lib['fx_riser'][0][-int(2.2 * SR):]; rs = rs * np.linspace(0.3, 1, len(rs))
place(fx, rs, 58.4 - len(rs) / SR, 0.3)
place(fx, lib['fx_scream_impact'][0], DROP, 0.6, -0.2); place(fx, lib['fx_scream_impact'][0], DROP + 0.012, 0.5, 0.25, semis=-3)
place(fx, lib['grunt_deep'][0], DROP, 0.9); place(fx, lib['snort'][1], 54.62, 0.6)
buses['fx'] = fx

np.savez_compressed(os.path.join(WORK, 'buses.npz'), **{k: v.astype(np.float32) for k, v in buses.items()})
print('buses done')
