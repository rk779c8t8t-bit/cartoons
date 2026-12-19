"""Builds the PIG_SAMPLES library (all 100% synthetic pig sounds)."""
import os, numpy as np, soundfile as sf, scipy.signal as ss
from pigsynth import pig_voice, env_adsr, SR, HOP

FPS = SR / HOP
def frames(sec): return max(2, int(sec * FPS))
def glide(a, b, n, curve=1.0):
    t = np.linspace(0, 1, n) ** curve
    return a * (b / a) ** t
def hp(x, fc, o=2): return ss.sosfilt(ss.butter(o, fc / (SR / 2), 'high', output='sos'), x)
def lp(x, fc, o=2): return ss.sosfilt(ss.butter(o, fc / (SR / 2), 'low', output='sos'), x)
def norm(x, pk=0.9):
    x = x - np.mean(x)
    fade = min(len(x) // 4, 256); x[-fade:] *= np.linspace(1, 0, fade)
    return x / (np.max(np.abs(x)) + 1e-9) * pk

def grunt_deep(seed):
    r = np.random.default_rng(seed); n = frames(0.32 + 0.1 * r.random())
    f0 = glide(95 + 20 * r.random(), 65 + 10 * r.random(), n)
    return pig_voice(f0, env_adsr(n, 3, n * 0.6, 2.5), form=0.8 + 0.1 * r.random(), mix=0, bright=.55,
                     rough=.75, noise=.2, seed=seed, jitter=.05, drive=2.5)

def oink(seed):
    r = np.random.default_rng(seed); n = frames(0.38 + 0.1 * r.random())
    t = np.linspace(0, 1, n)
    f0 = (120 + 30 * r.random()) * (1 + 0.35 * np.sin(np.pi * t ** 0.7))
    form = 0.75 + 0.55 * np.sin(np.pi * np.minimum(1, t * 1.4))
    return pig_voice(f0, env_adsr(n, 3, n * 0.8, 2.0), form=form, mix=0.15 * t, bright=.6, rough=.6,
                     noise=.15, seed=seed, jitter=.04, drive=2.2)

def squeal(seed, dur=0.6, f_lo=800, f_hi=1500):
    r = np.random.default_rng(seed); n = frames(dur)
    t = np.linspace(0, 1, n)
    f0 = f_lo + (f_hi - f_lo) * np.sin(np.pi * t ** 0.5) + 60 * np.sin(2 * np.pi * 11 * t * dur)
    return pig_voice(f0, env_adsr(n, 4, n * 0.9, 1.5), form=1.0 + 0.2 * r.random(), mix=0.95, bright=.85,
                     rough=.35, noise=.25, seed=seed, chaos=1.0, jitter=.03, drive=3.0)

def hysteric(seed):
    r = np.random.default_rng(seed); n = frames(0.9 + 0.4 * r.random()); t = np.linspace(0, 1, n)
    f0 = (650 + 300 * r.random()) * (1 + 1.4 * t ** 0.6) * (1 + 0.08 * np.sin(2 * np.pi * 13 * t))
    a = env_adsr(n, 2, n, 1.2) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * (4 + 3 * r.random()) * t)))
    return pig_voice(f0, a, form=1.1, mix=1, bright=.9, rough=.5, noise=.3, seed=seed, chaos=1.5, drive=4)

def kick(seed):
    r = np.random.default_rng(seed); n = frames(0.42)
    f0 = glide(170 + 20 * r.random(), 44, n, 0.25)
    body = pig_voice(f0, env_adsr(n, 1, n * 0.7, 2.2), form=0.35, mix=0, bright=.15, rough=.25,
                     noise=.05, seed=seed, jitter=.01, drive=2.0)
    click = pig_voice(f0 * 1.6, env_adsr(n, 1, 6, 3), form=0.9, mix=0, bright=.9, rough=.9, noise=.4, seed=seed + 7)
    return lp(body, 900) * 1.0 + hp(click, 400) * 0.35

def snare(seed):
    r = np.random.default_rng(seed); n = frames(0.2 + 0.05 * r.random())
    f0 = glide(1700 + 300 * r.random(), 850, n, 0.5)
    sq = pig_voice(f0, env_adsr(n, 1, n * 0.5, 3), form=1.05, mix=.9, bright=.9, rough=.6, noise=.45,
                   seed=seed, chaos=1.2, drive=4)
    snort = pig_voice(np.full(n, 140.), env_adsr(n, 1, n * 0.3, 4), form=1.4, mix=.3, bright=.9,
                      rough=1, noise=.85, seed=seed + 3, drive=3)
    return hp(sq, 300) + 0.8 * hp(snort, 1200)

def hat(seed, dur=0.045):
    r = np.random.default_rng(seed); n = frames(dur + 0.03)
    x = pig_voice(np.full(n, 220. + 80 * r.random()), env_adsr(n, 1, max(2, dur * FPS * 0.5), 3), form=2.6,
                  mix=.8, bright=1, rough=1, noise=.9, seed=seed, drive=3)
    return hp(x, 6500, 4)

def snort(seed):
    r = np.random.default_rng(seed); n = frames(0.28)
    x = pig_voice(np.full(n, 60. + 30 * r.random()), env_adsr(n, 4, n * 0.6, 2), form=1.6, mix=.2,
                  bright=.8, rough=1, noise=.8, seed=seed, jitter=.1, drive=3)
    return hp(x, 300)

def riser(seed, dur):
    n = frames(dur); t = np.linspace(0, 1, n)
    outs = []
    for k in range(6):
        f0 = (300 + 40 * k) * 2 ** (3.2 * t ** 1.6) * (1 + 0.05 * np.sin(2 * np.pi * (5 + k) * t * dur))
        outs.append(pig_voice(f0, t ** 1.5, form=0.8 + 0.6 * t, mix=t, bright=.4 + .5 * t, rough=.5,
                              noise=.2 + .3 * t, seed=seed + k, chaos=t))
    return np.mean(outs, 0)

def scream(seed):
    outs = []
    for k in range(8):
        r = np.random.default_rng(seed + k); n = frames(1.6); t = np.linspace(0, 1, n)
        f0 = (900 + 400 * r.random()) * (1 - 0.35 * t) * (1 + 0.06 * np.sin(2 * np.pi * 9 * t))
        outs.append(pig_voice(f0, env_adsr(n, 2, n, 1.5), form=1 + .2 * r.random(), mix=1, bright=.9,
                              rough=.6, noise=.3, seed=seed + k, chaos=1.5, drive=4))
    return np.mean(outs, 0)

def bass808(seed, hz=36.7):
    n = frames(1.6); e = env_adsr(n, 2, n, 1.2); f0 = np.full(n, hz); f0[:8] *= np.linspace(1.5, 1, 8)
    sub = lp(pig_voice(f0, e, form=0.18, mix=0, bright=.05, rough=.15, noise=0, seed=seed, jitter=.004, drive=2.2), 140, 4)
    gr = pig_voice(f0 * 2, e, form=.55, mix=0, bright=.5, rough=.8, noise=.1, seed=seed + 1, jitter=.03, drive=4)
    return sub + 0.35 * ss.sosfilt(ss.butter(2, [150 / (SR / 2), 1800 / (SR / 2)], 'band', output='sos'), gr)

def wail(seed, hz):
    n = frames(2.5); t = np.arange(n) / FPS
    return lp(pig_voice(hz * (1 + .006 * np.sin(2 * np.pi * 5.2 * t)), env_adsr(n, 25, n, 1.0), form=.9, mix=.75,
                        bright=.35, rough=.12, noise=.08, seed=seed, jitter=.006, chaos=.1, drive=1.6), 6000)

def rap_voice(seed, boar=True):
    n = frames(1.6); t = np.arange(n) / FPS; syl = (t * 6.5) % 1
    amp = (0.35 + 0.65 * np.exp(-syl * 3)) * env_adsr(n, 2)
    g = 0.8 + 0.5 * np.sin(np.pi * np.minimum(1, syl * 2))
    f = 110 * 2 ** (np.round(np.sin(2 * np.pi * 0.7 * t) * 3) / 12)
    if boar:
        gr = pig_voice(f / 2, amp, form=.85 * g, mix=.08, bright=.6, rough=.6, noise=.05, seed=seed, jitter=.03, drive=3)
        sq = pig_voice(f * 4, amp * .5, form=.95 * g, mix=.92, bright=.7, rough=.35, noise=.04, seed=seed + 1, chaos=.25, drive=3.5)
        return gr + .55 * sq
    gr = pig_voice(f * .75, amp, form=1.05 * g, mix=.2, bright=.65, rough=.5, noise=.05, seed=seed, jitter=.03, drive=3)
    sq = pig_voice(f * 4, amp * .7, form=1.15 * g, mix=1, bright=.75, rough=.45, noise=.04, seed=seed + 1, chaos=.35, drive=4)
    return .85 * gr + .7 * sq

def build(outdir):
    os.makedirs(outdir, exist_ok=True)
    lib = {}
    spec = {
        'kick_grunt': [kick(i) for i in range(4)],
        'snare_squeal': [snare(10 + i) for i in range(6)],
        'hat_snort': [hat(20 + i) for i in range(6)],
        'openhat_snort': [hat(30 + i, 0.22) for i in range(2)],
        'grunt_deep': [grunt_deep(40 + i) for i in range(4)],
        'oink': [oink(50 + i) for i in range(4)],
        'squeal': [squeal(60 + i) for i in range(4)],
        'adlib_hysteric': [hysteric(70 + i) for i in range(6)],
        'snort': [snort(80 + i) for i in range(3)],
        'fx_riser': [riser(90, 5.5)],
        'fx_scream_impact': [scream(100)],
        'bass808_grunt_D1': [bass808(110, 36.71)], 'bass808_grunt_A1': [bass808(111, 55.0)],
        'pad_wail_D4': [wail(120, 293.66)], 'pad_wail_Fs4': [wail(121, 369.99)], 'pad_wail_A4': [wail(122, 440.0)],
        'vox_boar_rap': [rap_voice(130, True)], 'vox_piglet_rap': [rap_voice(140, False)],
    }
    for name, lst in spec.items():
        lib[name] = []
        for i, x in enumerate(lst):
            x = norm(x)
            lib[name].append(x)
            sf.write(os.path.join(outdir, f'{name}_{i + 1:02d}.wav'), x, SR, subtype='PCM_24')
    return lib

if __name__ == '__main__':
    import sys
    build(sys.argv[1])
