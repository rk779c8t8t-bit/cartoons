#!/usr/bin/env bash
# Full PIGCORE pipeline. Usage: ./run_all.sh path/to/original.mp3 [workdir]
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
IN="$1"; WORK="${2:-$SRC/work}"; mkdir -p "$WORK"; cd "$WORK"
pip install -q numpy scipy librosa soundfile onnxruntime numba
ffmpeg -y -loglevel error -i "$IN" -ar 44100 orig.wav
[ -f voc_ft.onnx ] || curl -sL -o voc_ft.onnx \
  https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/UVR-MDX-NET-Voc_FT.onnx
python3 "$SRC/src/separate.py"          # reference stems (analysis only)
python3 "$SRC/src/analyze.py"           # feat.npz
python3 "$SRC/src/drum_grid.py"         # slots.pkl
python3 "$SRC/src/render.py" . "$SRC"   # PIG_SAMPLES/ + pig buses
python3 "$SRC/src/mix.py" . "$SRC"      # DINASTIYA_PIGCORE_FINAL.wav
ffmpeg -y -loglevel error -i "$SRC/DINASTIYA_PIGCORE_FINAL.wav" -codec:a libmp3lame -b:a 320k \
  -metadata title="DINASTIYA (PIGCORE REMIX)" "$SRC/DINASTIYA_PIGCORE_FINAL.mp3"
