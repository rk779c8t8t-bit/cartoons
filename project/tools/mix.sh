#!/usr/bin/env bash
# Final audio mix + mux.  usage: tools/mix.sh <silent_video.mp4> <out.mp4> [voice.wav|mp3]
# Voice (ElevenLabs) is the lead element: music + ambience are side-chain ducked under it,
# music gets a presence-band dip (2–4 kHz) so the voice never fights the beat.
set -e
cd "$(dirname "$0")/.."
V="$1"; OUT="$2"; VO="${3:-}"
A=out/audio
if [ -n "$VO" ] && [ -f "$VO" ]; then
  ffmpeg -v error -y -i "$V" -i $A/music.wav -i $A/ambience.wav -i $A/sfx.wav -i "$VO" -filter_complex "
    [4:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.0,asplit=3[vo][sc1][sc2];
    [1:a]volume=0.85,equalizer=f=3000:width_type=o:w=1.5:g=-4[m0];
    [m0][sc1]sidechaincompress=threshold=0.03:ratio=8:attack=25:release=400:makeup=1[m];
    [2:a]volume=0.8[a0];[a0][sc2]sidechaincompress=threshold=0.03:ratio=4:attack=25:release=500[a];
    [3:a]volume=0.9[s];
    [vo][m][a][s]amix=inputs=4:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]" \
    -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 256k -t $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V") -movflags +faststart "$OUT"
else
  ffmpeg -v error -y -i "$V" -i $A/music.wav -i $A/ambience.wav -i $A/sfx.wav -filter_complex "
    [1:a]volume=0.85[m];[2:a]volume=0.8[a];[3:a]volume=0.9[s];
    [m][a][s]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]" \
    -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 256k -t $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V") -movflags +faststart "$OUT"
fi
echo "$OUT"
