"""Analyze the 00:44-01:25 excerpt: BPM, beats, onsets, vocal/energy envelope.
Writes src/timeline/audio-analysis.json (times relative to clip start)."""
import json, sys, numpy as np, librosa
SRC = sys.argv[1] if len(sys.argv) > 1 else "assets/audio/back-to-friends.mp3"
OUT = sys.argv[2] if len(sys.argv) > 2 else "src/timeline/audio-analysis.json"
START, DUR = 44.0, 41.0
y, sr = librosa.load(SRC, sr=22050, offset=START, duration=DUR, mono=True)
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
onset_env = librosa.onset.onset_strength(y=y, sr=sr)
onsets = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, units="time")
hop = 512
rms = librosa.feature.rms(y=y, hop_length=hop)[0]
# vocal-band energy (300-3400 Hz) from harmonic part
yh = librosa.effects.harmonic(y)
S = np.abs(librosa.stft(yh, hop_length=hop))
f = librosa.fft_frequencies(sr=sr)
voc = S[(f > 300) & (f < 3400)].mean(axis=0)
low = np.abs(librosa.stft(y, hop_length=hop))[(f < 150)].mean(axis=0)
t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
def per_frame(sig, fps=30):
    ft = np.arange(int(DUR * fps)) / fps
    v = np.interp(ft, t[:len(sig)], sig)
    v = (v - v.min()) / (v.max() - v.min() + 1e-9)
    return [round(float(x), 4) for x in v]
strength = np.interp(onsets, librosa.frames_to_time(np.arange(len(onset_env)), sr=sr), onset_env)
res = {
  "source_start": START, "duration": DUR,
  "bpm": round(float(np.atleast_1d(tempo)[0]), 2),
  "beats": [round(float(b), 3) for b in beats],
  "onsets": [{"t": round(float(o), 3), "s": round(float(s), 3)} for o, s in zip(onsets, strength)],
  "rms30": per_frame(rms), "vocal30": per_frame(voc), "low30": per_frame(low),
}
import os; os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(res, open(OUT, "w"))
print("BPM", res["bpm"], "beats", len(beats))
print("beats", res["beats"])
# 1-second summary
for s in range(41):
    a = res["rms30"][s*30:(s+1)*30]; v = res["vocal30"][s*30:(s+1)*30]; l = res["low30"][s*30:(s+1)*30]
    print(f"{s:2d}s ({s+44//1:>3}) rms {np.mean(a):.2f} voc {np.mean(v):.2f} low {np.mean(l):.2f}", "#"*int(np.mean(a)*40))
top = sorted(res["onsets"], key=lambda o: -o["s"])[:25]
print("top onsets", sorted([o["t"] for o in top]))
