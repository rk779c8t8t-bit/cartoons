"""Stage: voice. Synthesizes every line of config/script.json.

Provider is chosen in config/providers.json ("tts"): "piper" (local, offline)
or "elevenlabs" (needs ELEVENLABS_API_KEY). Output: assets/audio/voice/<scene>_<n>.wav
(48 kHz mono) and assets/audio/voice/manifest.json with durations.
"""
import json, os, subprocess, sys, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from common import load_providers, run  # noqa: E402

OUT = ROOT / "assets/audio/voice"


def piper_synth(text, model, out_wav, length_scale, noise_scale, noise_w):
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(str(ROOT / model))
    cfg = SynthesisConfig(length_scale=length_scale, noise_scale=noise_scale,
                          noise_w_scale=noise_w, sentence_silence=0.18)
    with wave.open(str(out_wav), "wb") as wf:
        voice.synthesize_wav(text, wf, syn_config=cfg)


def elevenlabs_synth(text, voice_id, out_wav):
    import urllib.request
    key = os.environ["ELEVENLABS_API_KEY"]
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=pcm_44100",
        data=json.dumps({"text": text, "model_id": "eleven_multilingual_v2",
                         "voice_settings": {"stability": 0.8, "similarity_boost": 0.8}}).encode(),
        headers={"xi-api-key": key, "Content-Type": "application/json"})
    pcm = urllib.request.urlopen(req, timeout=120).read()
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(44100); wf.writeframes(pcm)


def duration(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "csv=p=0", str(path)])
    return float(out)


def main():
    prov = load_providers()["tts"]
    script = json.loads((ROOT / "config/script.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = []
    for scene in script["scenes"]:
        for i, line in enumerate(scene["lines"]):
            spk = line["speaker"]
            vcfg = prov["voices"][spk]
            raw = OUT / f"{scene['id']}_{i}_raw.wav"
            final = OUT / f"{scene['id']}_{i}.wav"
            if prov["provider"] == "elevenlabs" and os.environ.get("ELEVENLABS_API_KEY"):
                elevenlabs_synth(line["tts"], vcfg["elevenlabs_voice_id"], raw)
            else:
                piper_synth(line["tts"], vcfg["piper_model"], raw,
                            vcfg.get("length_scale", 1.0), vcfg.get("noise_scale", 0.667),
                            vcfg.get("noise_w", 0.8))
            # post-processing chain per speaker (EQ / pitch / room), 48 kHz mono
            run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                 vcfg["post_filter"] + ",aresample=48000", "-ac", "1", "-c:a", "pcm_s16le", str(final)])
            d = duration(final)
            manifest.append({"scene": scene["id"], "index": i, "speaker": spk,
                             "text": line["text"], "file": str(final.relative_to(ROOT)),
                             "duration": round(d, 3)})
            print(f"  {final.name}: {d:.2f}s  {line['text']}")
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    print("total speech:", round(sum(m["duration"] for m in manifest), 2), "s")


if __name__ == "__main__":
    main()
