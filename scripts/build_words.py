"""Builds src/data/words.json (word-level timeline used by subtitles and scenes).

Input : data/transcript_raw.json  (faster-whisper output, word timestamps)
        public/audio/voiceover.mp3 (for silence-based refinement of word edges)
Only spelling is corrected (names / album titles in English, ё, punctuation).
Words, order and timings come from the real voiceover.
"""
import json, re, subprocess, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
raw = json.load(open(os.path.join(ROOT, "data/transcript_raw.json")))
words = []
for seg in raw:
    for w in seg["words"]:
        words.append({"w": w["w"].strip(), "s": w["s"], "e": w["e"]})

# --- spelling fixes by index (index -> new text). None = merge into previous word.
FIX = {
    20: "Это", 24: "доказал:", 32: "её", 33: "правила.",
    36: None, 53: "Сент-Джозеф,", 54: None,
    106: "Rap", 107: "Olympics", 109: "Лос-Анджелесе.", 110: None,
    115: "Dr.", 116: "Dre.", 117: "Dre", 120: "нём",
    142: None, 153: "Mathers", 173: "Mile.",
    189: "Рэп-исполнитель", 190: None, 204: "тяжёлый",
    244: "Mathers", 247: None, 252: "to", 253: "Be", 255: "By.",
    277: "рок-н-ролла.", 278: None, 279: None,
    301: "альтер-эго,", 302: None,
    312: "рэп-баттлов", 313: None, 325: "шанса,",
    335: "прошёл", 337: "взлёты,", 349: "рэп.", 351: "Мэтерс.",
}
out = []
for i, w in enumerate(words):
    if i in FIX and FIX[i] is None:
        prev = out[-1]
        if w["w"] in ("–", "-"):
            prev["w"] += " —"
        prev["e"] = max(prev["e"], w["e"])
        continue
    if i in FIX:
        w["w"] = FIX[i]
    out.append(w)

# --- refine edges with real pauses from the audio
log = subprocess.run(["ffmpeg", "-v", "info", "-i", os.path.join(ROOT, "public/audio/voiceover.mp3"),
                      "-af", "silencedetect=n=-40dB:d=0.12", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", log)]
en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", log)]
sil = list(zip(st, en))
for w in out:
    for a, b in sil:
        if a - 0.02 <= w["s"] < b:      # word marked as starting inside a pause
            w["s"] = round(b, 3)
        if w["s"] < a < w["e"]:         # word marked as running into a pause
            w["e"] = round(a, 3)
    if w["e"] <= w["s"]:
        w["e"] = round(w["s"] + 0.2, 3)
for i in range(1, len(out)):
    if out[i]["s"] < out[i-1]["s"]:
        out[i]["s"] = out[i-1]["s"] + 0.05
json.dump({"pauses": [[round(a, 3), round(b, 3)] for a, b in sil], "words": out},
          open(os.path.join(ROOT, "src/data/words.json"), "w"), ensure_ascii=False, indent=0)
print(len(out), "words")
print(" ".join(w["w"] for w in out))
