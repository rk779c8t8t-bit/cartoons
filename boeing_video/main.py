#!/usr/bin/env python3
"""«Сегодня учимся ставить Boeing во дворе твоего дома» — full pipeline.

  python3 main.py                 # run every stage that has not completed yet
  python3 main.py --from edit     # re-run from a stage
  python3 main.py --only voice    # run one stage
  python3 main.py --check         # only check environment / keys / models

Stages: check -> textures -> stills -> anims -> voice -> asr -> subtitles -> audio -> edit -> qa
Each stage writes its outputs to disk; completed stages are recorded in output/.state.json
so a failed run can be resumed without losing finished material."""
import argparse, importlib.util, json, os, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STATE = ROOT / "output/.state.json"
PY = sys.executable
sys.path.insert(0, str(ROOT / "scripts"))
from common import load_env  # noqa: E402

STAGES = ["check", "textures", "stills", "anims", "voice", "asr", "subtitles", "audio", "edit", "qa"]


def sh(*args):
    print(">>", " ".join(str(a) for a in args), flush=True)
    subprocess.run([str(a) for a in args], check=True, cwd=ROOT)


def check():
    load_env()
    ok = True
    print("== environment check")
    for tool in ("ffmpeg", "ffprobe", "fluidsynth"):
        f = shutil.which(tool); print(f"  {tool:12s} {'OK ' + f if f else 'MISSING'}"); ok &= bool(f)
    for mod in ("bpy", "piper", "sherpa_onnx", "numpy", "scipy", "PIL", "soundfile", "librosa", "mido"):
        f = importlib.util.find_spec(mod) is not None
        print(f"  py:{mod:10s} {'OK' if f else 'MISSING (pip install -r requirements.txt)'}"); ok &= f
    for p in ("models/tts/ru_RU-ruslan-medium.onnx", "models/tts/ru_RU-irina-medium.onnx",
              "models/asr/whisper-small/small-encoder.int8.onnx", "/usr/share/sounds/sf2/FluidR3_GM.sf2",
              "/usr/share/fonts/opentype/montserrat/Montserrat-Black.otf"):
        e = (ROOT / p).exists() or Path(p).exists()
        print(f"  {p:55s} {'OK' if e else 'MISSING (see README: scripts/fetch_models.sh)'}"); ok &= e
    print("== optional cloud providers (keys from .env)")
    for key, what in (("ELEVENLABS_API_KEY", "ElevenLabs TTS (set tts.provider=elevenlabs)"),
                      ("GEMINI_API_KEY", "Google Gemini / Imagen / Veo (image & video generation)"),
                      ("OPENAI_API_KEY", "OpenAI images / TTS")):
        print(f"  {key:20s} {'set' if os.environ.get(key) else 'not set'} - {what}")
    prov = json.loads((ROOT / "config/providers.json").read_text())
    if prov["tts"]["provider"] == "elevenlabs" and not os.environ.get("ELEVENLABS_API_KEY"):
        print("  ! tts.provider=elevenlabs but ELEVENLABS_API_KEY is missing -> local Piper voices are used")
    print("  visuals provider:", prov["visuals"]["provider"], "(local Blender/Cycles render)")
    if not ok:
        raise SystemExit("environment incomplete")


ACTIONS = {
    "check": check,
    "textures": lambda: sh(PY, "scripts/blender/textures.py", "assets/images/textures"),
    "stills": lambda: sh(PY, "scripts/blender/render_shots.py", "--mode", "still"),
    "anims": lambda: sh(PY, "scripts/blender/render_shots.py", "--mode", "anim"),
    "voice": lambda: sh(PY, "scripts/voice.py"),
    "asr": lambda: sh(PY, "scripts/asr_check.py"),
    "subtitles": lambda: sh(PY, "scripts/subtitles.py"),
    "audio": lambda: sh(PY, "scripts/audio.py"),
    "edit": lambda: sh(PY, "scripts/edit.py"),
    "qa": lambda: sh(PY, "scripts/qa.py"),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="frm"); ap.add_argument("--only"); ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    if a.check:
        return check()
    STATE.parent.mkdir(exist_ok=True)
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    todo = [a.only] if a.only else STAGES[STAGES.index(a.frm):] if a.frm else [s for s in STAGES if not state.get(s)]
    if a.frm:
        for s in todo:
            state.pop(s, None)
    for s in todo:
        t = time.time(); print(f"\n######## stage: {s}", flush=True)
        try:
            ACTIONS[s]()
        except (subprocess.CalledProcessError, SystemExit) as e:
            STATE.write_text(json.dumps(state, indent=1))
            print(f"\n!! stage '{s}' failed ({e}). Finished material is kept; fix and run `python3 main.py` again "
                  f"to resume from '{s}'.")
            sys.exit(1)
        state[s] = round(time.time() - t, 1); STATE.write_text(json.dumps(state, indent=1))
    print("\nDONE ->", ROOT / "output/boeing_final.mp4")


if __name__ == "__main__":
    main()
