#!/usr/bin/env bash
# Downloads the local models (not committed: ~800 MB). Run from boeing_video/.
set -euo pipefail
mkdir -p models/tts models/asr
base=https://github.com/k2-fsa/sherpa-onnx/releases/download
for v in ruslan irina; do
  n=vits-piper-ru_RU-$v-medium
  [ -f models/tts/ru_RU-$v-medium.onnx ] && continue
  curl -L "$base/tts-models/$n.tar.bz2" | tar xj -C /tmp
  cp /tmp/$n/ru_RU-$v-medium.onnx /tmp/$n/ru_RU-$v-medium.onnx.json models/tts/
done
if [ ! -d models/asr/whisper-small ]; then
  curl -L "$base/asr-models/sherpa-onnx-whisper-small.tar.bz2" | tar xj -C models/asr
  mv models/asr/sherpa-onnx-whisper-small models/asr/whisper-small
fi
sudo apt-get install -y ffmpeg fluidsynth fluid-soundfont-gm fonts-montserrat fonts-roboto || true
