#!/usr/bin/env bash
# Places an external voice file (ElevenLabs WAV/MP3) on the 90 s timeline at TIMINGS.voOffset.
# usage: tools/place_voice.sh path/to/voice.mp3 [offset_seconds]
set -e; cd "$(dirname "$0")/.."
OFF="${2:-$(node -e "const window={};eval(require('fs').readFileSync('src/timings.js','utf8'));console.log(window.TIMINGS.voOffset)")}"
MS=$(python3 -c "print(int(round($OFF*1000)))")
ffmpeg -v error -y -i "$1" -af "aresample=48000,adelay=${MS}|${MS},apad=whole_dur=90,atrim=0:90" -ac 2 -c:a pcm_s16le out/audio/voice.wav
echo "voice placed at ${OFF}s → out/audio/voice.wav"
