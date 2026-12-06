"""QA: transcribes every voice line with Whisper (sherpa-onnx, offline) and
compares with the script text. Writes assets/audio/voice/asr_report.json."""
import json, re, sys, difflib
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from common import load_providers  # noqa


def norm(t):
    t = t.lower().replace("5-го", "пятого").replace("9-эт", "девятиэт").replace("ё", "е").replace("boeing", "боинг").replace("бойнг", "боинг").replace("́", "")
    return re.sub(r"[^а-яa-z ]+", " ", t).split()


def recognizer():
    import sherpa_onnx
    d = ROOT / load_providers()["asr"]["model_dir"]
    return sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=str(d / "small-encoder.int8.onnx"), decoder=str(d / "small-decoder.int8.onnx"),
        tokens=str(d / "small-tokens.txt"), language="ru", task="transcribe", num_threads=4)


def transcribe(rec, path):
    import librosa
    y, sr = librosa.load(str(path), sr=16000)
    s = rec.create_stream(); s.set_option("max_tokens_per_second", "20"); s.accept_waveform(16000, y.astype(np.float32)); rec.decode_stream(s)
    return s.result.text.strip()


def main():
    man = json.loads((ROOT / "assets/audio/voice/manifest.json").read_text())
    rec = recognizer()
    report, scores = [], []
    for m in man:
        hyp = transcribe(rec, ROOT / m["file"])
        r = difflib.SequenceMatcher(None, norm(m["text"]), norm(hyp)).ratio()
        scores.append(r)
        report.append({**m, "asr": hyp, "word_match": round(r, 3)})
        print(f"{r:.2f}  REF: {m['text']}\n      ASR: {hyp}")
    (ROOT / "assets/audio/voice/asr_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print("mean word match:", round(float(np.mean(scores)), 3))


if __name__ == "__main__":
    main()
